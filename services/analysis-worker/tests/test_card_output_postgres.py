"""Opt-in real Postgres verification. NEVER consumes application DB configuration.

Set JUNO_COHORT_POSTGRES_TEST=CREATE_OWNED_LOCAL_DATABASE and supply
JUNO_COHORT_POSTGRES_ADMIN_DSN explicitly (loopback /postgres only). The fixture
creates a UUID database, applies organization migrations, and drops only that DB.
No existing fixtures, seeds, imports, live algorithm, queue or network are used.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import uuid
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import urlsplit

import psycopg
import pytest
from analysis_worker import persist
from analysis_worker.contracts import ClusteringResult
from analysis_worker.snapshot import CardAnswerFilter, load_snapshot
from psycopg import sql
from psycopg.conninfo import conninfo_to_dict, make_conninfo
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

ROOT = Path(__file__).resolve().parents[3]
OPT_IN = "CREATE_OWNED_LOCAL_DATABASE"
MIGRATION_HASH = "7d0edacf41da176edbf1d2cc4c685bb3b86681594f6da54eb33f3364da7dec12"


def validate_admin_dsn(value):
    # Reject DSN keyword options, URI routing overrides, services, and Unix sockets.
    url = urlsplit(value)
    if (
        url.scheme not in ("postgres", "postgresql")
        or url.hostname not in ("127.0.0.1", "localhost", "::1")
        or url.path != "/postgres"
        or url.query
        or url.fragment
    ):
        raise ValueError(
            "Explicit loopback /postgres admin URI without options required"
        )
    options = conninfo_to_dict(value)
    # libpq PGHOSTADDR / service defaults must not reroute a loopback URI.
    options["hostaddr"] = "::1" if url.hostname == "::1" else "127.0.0.1"
    return options


def test_admin_guard_rejects_existing_or_remote_targets():
    for value in (
        "postgresql://localhost/juno_organization",
        "postgresql://localhost/juno_control",
        "postgresql://staging/postgres",
        "postgresql://localhost/postgres?host=staging",
        "service=production",
        "postgresql:///postgres",
    ):
        with pytest.raises(ValueError):
            validate_admin_dsn(value)


@pytest.fixture(scope="module")
def owned_database():
    if os.environ.get("JUNO_COHORT_POSTGRES_TEST") != OPT_IN:
        pytest.skip("real PG requires explicit owned-local-database opt-in")
    value = os.environ.get("JUNO_COHORT_POSTGRES_ADMIN_DSN")
    if not value:
        pytest.fail("explicit local admin DSN required; no .dev.vars fallback")
    options = validate_admin_dsn(value)
    name = "juno_cohort_test_" + uuid.uuid4().hex
    assert re.fullmatch(r"juno_cohort_test_[0-9a-f]{32}", name)
    connections = []
    created = False
    # This admin connection only creates/drops/checks our generated database.
    with psycopg.connect(
        make_conninfo(**options), autocommit=True, connect_timeout=5
    ) as admin:
        try:
            admin.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(name)))
            created = True
            print(f"\nCREATED owned local database {name}")

            def connect():
                assert created
                target = {**options, "dbname": name}
                conn = psycopg.connect(
                    make_conninfo(**target),
                    row_factory=dict_row,
                    connect_timeout=5,
                    options="-c statement_timeout=15000 -c lock_timeout=3000",
                )
                connections.append(conn)
                assert (
                    conn.execute("select current_database() as name").fetchone()["name"]
                    == name
                )
                conn.commit()  # Allow production SET TRANSACTION as first statement.
                return conn

            with connect() as conn:
                folder = ROOT / "drizzle/organization"
                journal = json.loads((folder / "meta/_journal.json").read_text())
                # 0000–0022 are released and immutable; later migrations apply on top.
                assert [e["idx"] for e in journal["entries"]][:23] == list(range(23))
                assert (
                    hashlib.sha256(
                        (folder / "0022_tired_rocket_raccoon.sql").read_bytes()
                    ).hexdigest()
                    == MIGRATION_HASH
                )
                conn.execute("create schema drizzle")
                conn.execute(
                    "create table drizzle.__drizzle_migrations "
                    "(id serial primary key, hash text not null, created_at bigint)"
                )
                for entry in journal["entries"]:
                    body = (folder / (entry["tag"] + ".sql")).read_text()
                    for statement in body.split("--> statement-breakpoint"):
                        if statement.strip():
                            conn.execute(statement)
                    conn.execute(
                        "insert into drizzle.__drizzle_migrations(hash,created_at) "
                        "values (%s,%s)",
                        (hashlib.sha256(body.encode()).hexdigest(), entry["when"]),
                    )
                conn.commit()
                assert conn.execute(
                    "select count(*) as n from drizzle.__drizzle_migrations"
                ).fetchone()["n"] == len(journal["entries"])
            print("MIGRATED organization migrations; reviewed 0022 SHA256 verified")
            yield connect
        finally:
            for conn in connections:
                conn.close()
            if created:
                admin.execute(sql.SQL("DROP DATABASE {}").format(sql.Identifier(name)))
                assert (
                    admin.execute(
                        "select count(*) from pg_database where datname=%s", (name,)
                    ).fetchone()[0]
                    == 0
                )
                created = False
                print(f"\nDISPOSED {name}; pg_database count=0")


class Cohort:
    def __init__(self, connect):
        self.connect = connect
        self.prefix = uuid.uuid4().hex
        with connect() as conn:
            self.insert(conn, "organization_state", organization_id=self.id("org"))
            self.insert(
                conn,
                "conversation",
                id=self.id("conv"),
                organization_id=self.id("org"),
                slug=self.id("conv"),
                title="Owned test",
            )
            for p in ("a", "sparse", "source-only", "answer-only", "alias"):
                self.insert(
                    conn,
                    "participant",
                    id=self.id(p),
                    organization_id=self.id("org"),
                    status="merged" if p == "alias" else "anonymous",
                    merged_into_id=self.id("a") if p == "alias" else None,
                )
            self.insert(
                conn,
                "organization_source",
                id=self.id("source"),
                organization_id=self.id("org"),
                name="Owned source",
                slug="owned-source",
            )
            for p in ("a", "alias", "sparse", "source-only"):
                self.insert(
                    conn,
                    "conversation_participant_attribution",
                    **self.scope,
                    participant_id=self.id(p),
                    source_id=self.id("source"),
                )
            self.insert(
                conn,
                "statement",
                **self.scope,
                id=self.id("statement"),
                body="Owned",
            )
            for version, p in enumerate(("a", "source-only", "answer-only"), 1):
                self.insert(
                    conn,
                    "vote",
                    **self.scope,
                    id=self.id("vote-" + p),
                    participant_id=self.id(p),
                    statement_id=self.id("statement"),
                    value="agree",
                    vote_version=version,
                    idempotency_key=self.id(p),
                )
            choices = [
                {"value": "uni", "label": "University"},
                {"value": "school", "label": "School"},
            ]
            for number, (card, kind, config) in enumerate(
                (
                    ("education", "single-select", {"options": choices}),
                    ("multi", "multiple-select", {"options": choices}),
                    (
                        "rating",
                        "rating",
                        {"min": 1, "max": 5, "lowLabel": "Low", "highLabel": "High"},
                    ),
                    ("agreement", "agreement", {}),
                ),
                1,
            ):
                self.insert(
                    conn,
                    "conversation_flow_card",
                    **self.scope,
                    id=self.id(card),
                    number=number,
                    kind=kind,
                    config=Jsonb({"prompt": card, **config}),
                )
                for p in ("a", "alias", "sparse", "source-only", "answer-only"):
                    value = "school" if p == "source-only" else "uni"
                    answer = (
                        {"values": [value]}
                        if card == "multi"
                        else {
                            "value": 4
                            if card == "rating"
                            else "skip"
                            if card == "agreement"
                            else value
                        }
                    )
                    self.answer(conn, p, card, kind, answer)
            persist._ensure_algorithm(conn)
            conn.commit()

    def id(self, value):
        return self.prefix + "_" + value

    @property
    def scope(self):
        return {"organization_id": self.id("org"), "conversation_id": self.id("conv")}

    @staticmethod
    def insert(conn, table, **row):
        conn.execute(
            sql.SQL("insert into {} ({}) values ({})").format(
                sql.Identifier(table),
                sql.SQL(",").join(map(sql.Identifier, row)),
                sql.SQL(",").join(sql.Placeholder() for _ in row),
            ),
            tuple(row.values()),
        )

    def answer(self, conn, p, card, kind, answer):
        submission = self.id(p + "-" + card)
        self.insert(
            conn,
            "conversation_card_submission",
            **self.scope,
            id=submission,
            participant_id=self.id(p),
            subject_type="flow-card",
            subject_id=self.id(card),
            answer_fingerprint="a" * 64,
        )
        self.insert(
            conn,
            "metadata_answer",
            **self.scope,
            id=submission,
            participant_id=self.id(p),
            flow_card_id=self.id(card),
            submission_id=submission,
            kind=kind,
            answer_json=Jsonb(answer),
        )

    def snapshot(self, conn, sources=True, answers=True):
        return load_snapshot(
            conn,
            **self.scope,
            source_ids=[self.id("source")] if sources else [],
            card_answer_filters=[
                CardAnswerFilter(self.id("education"), frozenset(["uni"]))
            ]
            if answers
            else [],
            vote_version_cutoff=3,
            analysis_input_version_cutoff=3,
            include_card_outputs=True,
        )

    def configuration(self):
        return {
            "sourceIds": [self.id("source")],
            "cardAnswerFilters": [
                {"flowCardId": self.id("education"), "values": ["uni"]}
            ],
        }

    def prepare(self, purpose):
        configuration = self.configuration()
        digest = hashlib.sha256(json.dumps(configuration).encode()).hexdigest()
        with self.connect() as conn:
            if purpose == "canonical":
                self.insert(
                    conn,
                    "conversation_analysis_request",
                    **self.scope,
                    window_id=self.id("window"),
                    request_revision=0,
                    status="pending",
                    reason="manual",
                    target_input_version=3,
                    target_vote_version=3,
                    publication_generation=0,
                    eligible_at=0,
                )
            elif purpose == "exploratory":
                self.insert(
                    conn,
                    "conversation_exploratory_analysis_run",
                    **self.scope,
                    id=self.id("run"),
                    requested_by_user_id="test",
                    configuration=Jsonb(configuration),
                    configuration_schema_version=1,
                    configuration_sha256=digest,
                    target_input_version=3,
                    target_vote_version=3,
                    publication_generation=0,
                    status="pending",
                    expires_at=2_000_000_000_000,
                )
            else:
                self.insert(
                    conn,
                    "conversation_report",
                    **self.scope,
                    id=self.id("report"),
                    locator=str(uuid.uuid4()),
                    configuration=Jsonb(configuration),
                    created_by_user_id="test",
                    updated_by_user_id="test",
                )
                self.insert(
                    conn,
                    "conversation_report_revision",
                    **self.scope,
                    report_id=self.id("report"),
                    revision=1,
                    schema_version=1,
                    configuration=Jsonb(configuration),
                    sha256=digest,
                    created_by_user_id="test",
                )
                self.insert(
                    conn,
                    "conversation_report_analysis_request",
                    **self.scope,
                    report_id=self.id("report"),
                    window_id=self.id("window"),
                    request_revision=0,
                    status="pending",
                    reason="config-edit",
                    target_configuration_revision=1,
                    target_input_version=3,
                    target_vote_version=3,
                    publication_generation=0,
                    eligible_at=0,
                )
            conn.commit()

    def run(self, monkeypatch, purpose="exploratory", edit=None):
        monkeypatch.setattr(persist, "_connect", self.connect)
        monkeypatch.setattr(persist, "_notify_live_publication", lambda *_: None)

        def algorithm(value):
            expected = (
                ("a", "source-only", "answer-only")
                if purpose == "canonical"
                else ("a",)
            )
            assert {v.participant_id for v in value.votes} == {
                self.id(p) for p in expected
            }
            if edit:
                edit()
            # Valid minimal typed output isolates SQL/publisher, not live Themis.
            return ClusteringResult(
                job_id=value.job_id,
                organization_id=value.organization_id,
                conversation_id=value.conversation_id,
                vote_version=value.vote_version,
                algorithm_version=value.algorithm_version,
                participant_count=1,
                participants_clustered=1,
                vote_count=1,
                statement_count=1,
                last_vote_at=datetime(2026, 1, 1, tzinfo=UTC),
                statement_metrics=[],
                centers=[
                    {
                        "name": "A",
                        "x": 0,
                        "y": 0,
                        "participantCount": 1,
                        "participants": [
                            {
                                "participantId": self.id("a"),
                                "clusterName": "A",
                                "x": 0,
                                "y": 0,
                            }
                        ],
                        "statements": [],
                    }
                ],
            )

        monkeypatch.setattr(persist, "run_clustering", algorithm)
        if purpose == "exploratory":
            return persist.process_exploratory_run(
                run_id=self.id("run"), hatchet_run_id=None
            )
        if purpose == "canonical":
            return persist.process_window(
                **self.scope,
                window_id=self.id("window"),
                hatchet_run_id=None,
            )
        return persist.process_report_window(
            **self.scope,
            report_id=self.id("report"),
            window_id=self.id("window"),
            hatchet_run_id=None,
        )

    def outputs(self, conn, result_id):
        return {
            r["flow_card_id"]: r["aggregate"]
            for r in conn.execute(
                "select flow_card_id,aggregate from cluster_result_card_output "
                "where organization_id=%s and conversation_id=%s and result_id=%s",
                (*self.scope.values(), result_id),
            ).fetchall()
        }


@pytest.fixture
def cohort(owned_database):
    return Cohort(owned_database)


def test_real_source_answer_intersection_and_voter_seed(cohort):
    with cohort.connect() as conn:
        combined = cohort.snapshot(conn)
        assert combined.participant_ids == tuple(
            sorted(cohort.id(p) for p in ("a", "sparse"))
        )
        assert [v.participant_id for v in combined.votes] == [cohort.id("a")]
        assert set(cohort.snapshot(conn, answers=False).participant_ids) == {
            cohort.id(p) for p in ("a", "sparse", "source-only")
        }
        assert set(cohort.snapshot(conn, sources=False).participant_ids) == {
            cohort.id(p) for p in ("a", "sparse", "answer-only")
        }
        assert set(
            cohort.snapshot(conn, sources=False, answers=False).participant_ids
        ) == {cohort.id(p) for p in ("a", "source-only", "answer-only")}
        output = next(
            o
            for o in combined.card_outputs
            if o["card"]["id"] == cohort.id("education")
        )
        assert (
            output["participantCount"]
            == output["answeredCount"]
            == output["submittedCount"]
            == 2
        )
        assert output["buckets"] == [
            {"value": "uni", "count": 2},
            {"value": "school", "count": 0},
        ]


@pytest.mark.parametrize("purpose", ["exploratory", "report"])
def test_real_publisher_frozen_descriptors_answers_and_sparse_denominator(
    cohort, monkeypatch, purpose
):
    cohort.prepare(purpose)
    with cohort.connect() as conn:
        frozen = {o["card"]["id"]: o for o in cohort.snapshot(conn).card_outputs}

    def edit():
        with cohort.connect() as writer:
            writer.execute(
                "update conversation_flow_card set config = config || %s where organization_id=%s",
                (
                    Jsonb(
                        {
                            "prompt": "Edited",
                            "lowLabel": "Changed",
                            "highLabel": "Changed",
                        }
                    ),
                    cohort.id("org"),
                ),
            )
            writer.execute(
                "update metadata_answer set answer_json=%s where organization_id=%s and flow_card_id=%s",
                (Jsonb({"value": 1}), cohort.id("org"), cohort.id("rating")),
            )
            cohort.insert(
                writer,
                "conversation_flow_card",
                **cohort.scope,
                id=cohort.id("new-card"),
                number=5,
                kind="agreement",
                config=Jsonb({"prompt": "New"}),
            )
            writer.commit()

    result = cohort.run(monkeypatch, purpose, edit)
    assert result["status"] == "succeeded", result
    with cohort.connect() as conn:
        assert cohort.outputs(conn, result["resultId"]) == frozen
        assert len(frozen) == 4
        current = {o["card"]["id"]: o for o in cohort.snapshot(conn).card_outputs}
        assert len(current) == 5
        assert current[cohort.id("rating")]["rating"]["sum"] == 2
        assert current[cohort.id("rating")]["card"]["lowLabel"] == "Changed"
        assert current[cohort.id("education")]["card"]["prompt"] == "Edited"
        rating = frozen[cohort.id("rating")]
        assert rating["card"]["lowLabel"] == "Low"
        assert rating["card"]["highLabel"] == "High"
        assert rating["rating"]["sum"] == 8
        assert rating["participantCount"] == 2
        assert (
            conn.execute(
                "select count(*) as n from cluster_result_participant where result_id=%s",
                (result["resultId"],),
            ).fetchone()["n"]
            == 1
        )
        row = conn.execute(
            "select status,retention_class from analysis_result where id=%s",
            (result["resultId"],),
        ).fetchone()
        assert row["status"] == "ready"
        assert row["retention_class"] == (
            "transient" if purpose == "exploratory" else "standard"
        )
        assert (
            conn.execute(
                "select count(*) as n from conversation_analysis_publication where conversation_id=%s",
                (cohort.id("conv"),),
            ).fetchone()["n"]
            == 0
        )


@pytest.mark.parametrize("bad", ["malformed", "conflicting"])
def test_optional_bad_card_omits_only_it_real_persistence(cohort, monkeypatch, bad):
    with cohort.connect() as conn:
        conn.execute(
            "update metadata_answer set answer_json=%s where id=%s",
            (
                Jsonb({"value": "school"} if bad == "conflicting" else {"value": []}),
                cohort.id("alias-education"),
            ),
        )
        conn.commit()
    cohort.prepare("exploratory")
    result = cohort.run(monkeypatch)
    assert result["status"] == "succeeded", result
    with cohort.connect() as conn:
        outputs = cohort.outputs(conn, result["resultId"])
        assert set(outputs) == {cohort.id(c) for c in ("multi", "rating", "agreement")}
        assert all(o["participantCount"] == 2 for o in outputs.values())
        assert cohort.id("education") not in outputs


def test_two_real_connections_repeatable_read_between_snapshot_queries(cohort):
    with cohort.connect() as reader, cohort.connect() as writer:
        reader.execute("set transaction isolation level repeatable read")
        # Establish PG snapshot BEFORE edits, but before loading any card evidence.
        before = reader.execute(
            "select count(*) as n from metadata_answer where organization_id=%s",
            (cohort.id("org"),),
        ).fetchone()["n"]
        writer.execute(
            "update metadata_answer set answer_json=%s where organization_id=%s and flow_card_id=%s",
            (Jsonb({"value": "school"}), cohort.id("org"), cohort.id("education")),
        )
        writer.execute(
            "update conversation_flow_card set config=config || %s where id=%s",
            (Jsonb({"prompt": "Concurrent edit"}), cohort.id("education")),
        )
        writer.commit()
        frozen = cohort.snapshot(reader)
        assert len(frozen.participant_ids) == 2
        education = next(
            o for o in frozen.card_outputs if o["card"]["id"] == cohort.id("education")
        )
        assert education["card"]["prompt"] == "education"
        assert education["answeredCount"] == 2
        assert before == 20
        reader.commit()
        assert cohort.snapshot(reader).participant_ids == ()


def test_real_scoped_foreign_keys_retention_and_missing_projection(
    cohort, owned_database, monkeypatch
):
    cohort.prepare("exploratory")
    result = cohort.run(monkeypatch)
    assert result["status"] == "succeeded", result
    foreign = Cohort(owned_database)
    other_scope = {**cohort.scope, "conversation_id": cohort.id("other-conv")}
    with cohort.connect() as conn:
        cohort.insert(
            conn,
            "conversation",
            id=other_scope["conversation_id"],
            organization_id=cohort.id("org"),
            slug="other-conv",
            title="Other",
        )
        cohort.insert(
            conn,
            "conversation_flow_card",
            **other_scope,
            id=cohort.id("other-card"),
            number=1,
            kind="agreement",
            config=Jsonb({"prompt": "Other"}),
        )
        conn.commit()
        output = cohort.outputs(conn, result["resultId"])[cohort.id("education")]
        for scope, card, constraint in (
            (
                other_scope,
                cohort.id("other-card"),
                "cluster_result_card_output_result_fk",
            ),
            (
                cohort.scope,
                cohort.id("other-card"),
                "cluster_result_card_output_card_fk",
            ),
            (
                foreign.scope,
                foreign.id("education"),
                "cluster_result_card_output_result_fk",
            ),
            (
                cohort.scope,
                foreign.id("education"),
                "cluster_result_card_output_card_fk",
            ),
        ):
            with (
                pytest.raises(psycopg.errors.ForeignKeyViolation) as error,
                conn.transaction(),
            ):
                cohort.insert(
                    conn,
                    "cluster_result_card_output",
                    **scope,
                    result_id=result["resultId"],
                    flow_card_id=card,
                    aggregate=Jsonb({**output, "card": {**output["card"], "id": card}}),
                )
            assert error.value.diag.constraint_name == constraint
        # Simulate old result lacking a projection; DB read must remain absent.
        conn.execute(
            "delete from cluster_result_card_output where result_id=%s",
            (result["resultId"],),
        )
        conn.commit()
        assert cohort.outputs(conn, result["resultId"]) == {}
        assert (
            len(cohort.snapshot(conn).card_outputs) == 4
        )  # live evidence still exists
        assert cohort.outputs(conn, result["resultId"]) == {}
        # Use an answer-free card to isolate projection RESTRICT from metadata FKs.
        card = cohort.id("retention-card")
        cohort.insert(
            conn,
            "conversation_flow_card",
            **cohort.scope,
            id=card,
            number=5,
            kind="agreement",
            config=Jsonb({"prompt": "Retention"}),
        )
        cohort.insert(
            conn,
            "cluster_result_card_output",
            **cohort.scope,
            result_id=result["resultId"],
            flow_card_id=card,
            aggregate=Jsonb({**output, "card": {**output["card"], "id": card}}),
        )
        conn.commit()
        with (
            pytest.raises(psycopg.errors.RestrictViolation) as error,
            conn.transaction(),
        ):
            conn.execute("delete from conversation_flow_card where id=%s", (card,))
        assert error.value.diag.constraint_name == "cluster_result_card_output_card_fk"
        conn.execute("delete from analysis_result where id=%s", (result["resultId"],))
        conn.commit()
        assert cohort.outputs(conn, result["resultId"]) == {}
        conn.execute("delete from conversation_flow_card where id=%s", (card,))
        conn.commit()


@pytest.mark.parametrize("purpose", ["canonical", "report"])
def test_failure_reconciliation_preserves_newer_target_and_generation(cohort, purpose):
    """Real SQL handler guard, not a concurrent stale-worker/race simulation."""
    cohort.prepare(purpose)
    table = (
        "conversation_analysis_request"
        if purpose == "canonical"
        else "conversation_report_analysis_request"
    )
    with cohort.connect() as conn:
        original = conn.execute(
            sql.SQL("select * from {} where conversation_id=%s").format(
                sql.Identifier(table)
            ),
            (cohort.id("conv"),),
        ).fetchone()
        conn.execute(
            sql.SQL(
                "update {} set target_input_version=4, publication_generation=7, "
                "request_revision=8 where conversation_id=%s"
            ).format(sql.Identifier(table)),
            (cohort.id("conv"),),
        )
        if purpose == "canonical":
            persist._close_or_reopen(
                conn, original, 3, 1234, "processing-failed", "original-error"
            )
        else:
            persist._close_or_reopen_report(
                conn, original, 3, 1, 1234, "processing-failed", "original-error"
            )
        conn.commit()
    with cohort.connect() as observer:
        current = observer.execute(
            sql.SQL("select * from {} where conversation_id=%s").format(
                sql.Identifier(table)
            ),
            (cohort.id("conv"),),
        ).fetchone()
        assert current["status"] == "pending"
        assert current["target_input_version"] == 4
        assert current["publication_generation"] == 7
        assert current["request_revision"] == 9
        assert current["window_id"] != original["window_id"]
        assert current["last_completed_input_version"] == 3
        assert current["last_error_message"] == "original-error"


def assert_failed_publication(cohort, conn, purpose, message):
    for table in (
        "analysis_result",
        "analysis_artifact",
        "cluster_result_card_output",
        "cluster_result_cluster",
        "cluster_result_participant",
        "cluster_result_statement",
        "cluster_result_cluster_statement",
        "conversation_analysis_publication",
        "conversation_report_publication",
        "conversation_exploratory_analysis_run_result",
    ):
        assert (
            conn.execute(
                sql.SQL("select count(*) as n from {} where conversation_id=%s").format(
                    sql.Identifier(table)
                ),
                (cohort.id("conv"),),
            ).fetchone()["n"]
            == 0
        ), table
    for table in ("analysis_job", "analysis_job_attempt"):
        rows = conn.execute(
            sql.SQL(
                "select status,error_code,error_message,completed_at from {} "
                "where conversation_id=%s"
            ).format(sql.Identifier(table)),
            (cohort.id("conv"),),
        ).fetchall()
        assert len(rows) == 1, (table, rows)
        assert rows[0]["status"] == "failed"
        assert rows[0]["error_code"] == "processing-failed"
        assert message in rows[0]["error_message"]
        assert rows[0]["completed_at"] is not None
    if purpose == "exploratory":
        run = conn.execute(
            "select * from conversation_exploratory_analysis_run where id=%s",
            (cohort.id("run"),),
        ).fetchone()
        assert run["status"] == "failed"
        assert run["error_code"] == "processing-failed"
        assert message in run["error_message"]
        assert run["completed_at"] is not None
    elif purpose == "canonical":
        request = conn.execute(
            "select * from conversation_analysis_request where conversation_id=%s",
            (cohort.id("conv"),),
        ).fetchone()
        assert request["status"] == "idle"
        assert request["window_id"] is None
        assert request["last_error_code"] == "processing-failed"
        assert message in request["last_error_message"]
        assert request["last_completed_input_version"] == 3
    else:
        request = conn.execute(
            "select * from conversation_report_analysis_request where report_id=%s",
            (cohort.id("report"),),
        ).fetchone()
        assert request["status"] == "idle"
        assert request["window_id"] is None
        assert request["last_error_code"] == "processing-failed"
        assert message in request["last_error_message"]
        assert request["last_completed_input_version"] == 3
        assert request["last_completed_configuration_revision"] == 1


@pytest.mark.parametrize("purpose", ["exploratory", "report", "canonical"])
def test_python_failure_between_projection_and_ready_rolls_back(
    cohort, monkeypatch, purpose
):
    """Regression: a non-SQL failure must not commit partial staging projections."""
    cohort.prepare(purpose)
    original_connect = cohort.connect
    active = []
    injected = False
    original_clock = persist._now_ms

    def tracked_connect():
        conn = original_connect()
        active.append(conn)
        return conn

    def fail_after_projection():
        nonlocal injected
        if active and not injected:
            count = (
                active[-1]
                .execute(
                    "select count(*) as n from cluster_result_card_output where conversation_id=%s",
                    (cohort.id("conv"),),
                )
                .fetchone()["n"]
            )
            if count:
                assert count == 4
                injected = True
                raise RuntimeError("owned-test-python-failure-after-projection")
        return original_clock()

    cohort.connect = tracked_connect
    monkeypatch.setattr(persist, "_now_ms", fail_after_projection)
    result = cohort.run(monkeypatch, purpose)
    assert injected
    assert result["status"] == "failed", result
    with original_connect() as observer:
        rows = observer.execute(
            "select status from analysis_result where conversation_id=%s",
            (cohort.id("conv"),),
        ).fetchall()
        count = observer.execute(
            "select count(*) as n from cluster_result_card_output where conversation_id=%s",
            (cohort.id("conv"),),
        ).fetchone()["n"]
        # Keep this red if production commits the staged result after Python failure.
        assert (rows, count) == ([], 0), (
            f"Partial transaction committed: {rows=}, projections={count}"
        )
        assert_failed_publication(
            cohort, observer, purpose, "owned-test-python-failure-after-projection"
        )


@pytest.mark.parametrize("purpose", ["exploratory", "report", "canonical"])
def test_sql_failure_between_projection_and_ready_rolls_back(
    cohort, monkeypatch, purpose
):
    cohort.prepare(purpose)
    with cohort.connect() as conn:
        conn.execute("""create or replace function cohort_reject_ready() returns trigger language plpgsql as $$
        begin
          if NEW.status = 'ready' then
            if not exists (select 1 from cluster_result_card_output where result_id=NEW.id) then
              raise exception 'test did not reach projection boundary';
            end if;
            raise exception 'owned-test-ready-failure' using errcode='P0001';
          end if;
          return NEW;
        end $$""")
        trigger = "cohort_reject_" + cohort.prefix
        conn.execute(
            sql.SQL(
                "create trigger {} before update on analysis_result for each row "
                "when (NEW.conversation_id = {}) execute function cohort_reject_ready()"
            ).format(sql.Identifier(trigger), sql.Literal(cohort.id("conv")))
        )
        conn.commit()
    result = cohort.run(monkeypatch, purpose)
    assert result["status"] == "failed", result
    assert "owned-test-ready-failure" in result["errorMessage"]
    with cohort.connect() as conn:
        assert_failed_publication(cohort, conn, purpose, "owned-test-ready-failure")
        conn.execute(
            sql.SQL("drop trigger {} on analysis_result").format(
                sql.Identifier(trigger)
            )
        )
        conn.commit()
