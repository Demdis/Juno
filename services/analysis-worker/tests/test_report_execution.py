from __future__ import annotations

from datetime import UTC, datetime
from typing import Any, Self

import pytest
from analysis_worker import persist
from analysis_worker.algorithm import NotEnoughVotesError
from analysis_worker.snapshot import Snapshot, SnapshotVote


class Result:
    def __init__(
        self,
        *,
        one: dict[str, Any] | None = None,
        many: list[dict[str, Any]] | None = None,
    ):
        self.one = one
        self.many = many or []

    def fetchone(self) -> dict[str, Any] | None:
        return self.one

    def fetchall(self) -> list[dict[str, Any]]:
        return self.many


class ReportProcessConnection:
    def __init__(self) -> None:
        self.queries: list[tuple[str, tuple[Any, ...] | None]] = []
        self.committed = False
        self.request = {
            "organization_id": "org-1",
            "conversation_id": "conversation-1",
            "report_id": "report-1",
            "window_id": "window-1",
            "status": "pending",
            "eligible_at": 0,
            "target_input_version": 21,
            "target_vote_version": 18,
            "target_configuration_revision": 4,
            "request_revision": 7,
            "publication_generation": 1,
        }
        self.revision = {
            "organization_id": "org-1",
            "conversation_id": "conversation-1",
            "report_id": "report-1",
            "configuration_revision": 4,
            "configuration": {
                "sourceIds": ["source-a", "source-b"],
                "statementWeights": [{"statementId": "statement-1", "weight": 3.5}],
            },
            "sha256": "a" * 64,
        }

    def __enter__(self) -> Self:
        return self

    def __exit__(self, *_args: object) -> None:
        return None

    def commit(self) -> None:
        self.committed = True

    def execute(self, query: str, params: tuple[Any, ...] | None = None) -> Result:
        normalized = " ".join(query.split())
        self.queries.append((normalized, params))
        if "from conversation_report_analysis_request" in normalized:
            return Result(one=self.request)
        if "from conversation_report_revision" in normalized:
            return Result(one=self.revision)
        if "from conversation_report" in normalized:
            return Result(
                one={
                    "id": "report-1",
                    "deleted_at": None,
                    "current_configuration_revision": 4,
                }
            )
        if "from analysis_result" in normalized:
            return Result()
        if "select * from analysis_job where" in normalized:
            return Result()
        if "max(attempt_number)" in normalized:
            return Result(one={"n": 0})
        return Result()


class PublicationConnection:
    def __init__(self) -> None:
        self.queries: list[tuple[str, tuple[Any, ...] | None]] = []
        self.current_request = {
            "window_id": "window-1",
            "request_revision": 7,
            "status": "processing",
            "target_input_version": 21,
            "target_configuration_revision": 4,
        }

    def execute(self, query: str, params: tuple[Any, ...] | None = None) -> Result:
        normalized = " ".join(query.split())
        self.queries.append((normalized, params))
        if "from conversation_report_analysis_request" in normalized:
            return Result(one=self.current_request)
        if "from conversation_report_revision" in normalized:
            return Result(
                one={
                    "revision": 4,
                    "configuration": {"sourceIds": ["source-a"]},
                    "sha256": "a" * 64,
                }
            )
        if "from conversation_report_publication" in normalized:
            return Result()
        if "from conversation_report" in normalized:
            return Result(
                one={
                    "deleted_at": None,
                    "current_configuration_revision": 4,
                }
            )
        return Result()


def test_report_process_passes_frozen_sources_and_weights_to_pipeline(
    monkeypatch,
) -> None:
    connection = ReportProcessConnection()
    snapshot_calls: list[dict[str, Any]] = []
    clustering_inputs: list[Any] = []
    publish_calls: list[dict[str, Any]] = []
    snapshot = Snapshot(
        participant_ids=("participant-1",),
        votes=(
            SnapshotVote(
                vote_id="vote-1",
                participant_id="participant-1",
                statement_id="statement-1",
                value="agree",
                cast_at=datetime(2026, 8, 21, tzinfo=UTC),
                vote_version=18,
            ),
        ),
    )

    def load_snapshot(_conn: Any, **kwargs: Any) -> Snapshot:
        snapshot_calls.append(kwargs)
        return snapshot

    def run_clustering(value: Any) -> object:
        clustering_inputs.append(value)
        return object()

    def publish(_conn: Any, **kwargs: Any) -> dict[str, Any]:
        publish_calls.append(kwargs)
        return {"status": "succeeded", "jobId": kwargs["job_id"]}

    monkeypatch.setattr(persist, "_connect", lambda: connection)
    monkeypatch.setattr(persist, "load_snapshot", load_snapshot)
    monkeypatch.setattr(persist, "run_clustering", run_clustering)
    monkeypatch.setattr(
        persist, "_insert_artifact", lambda *_args, **_kwargs: "artifact-1"
    )
    monkeypatch.setattr(persist, "_publish_result", publish)
    monkeypatch.setattr(persist, "_notify_live_publication", lambda *_args: None)

    result = persist.process_report_window(
        organization_id="org-1",
        conversation_id="conversation-1",
        report_id="report-1",
        window_id="window-1",
        hatchet_run_id="hatchet-1",
    )

    assert result["status"] == "succeeded"
    assert snapshot_calls == [
        {
            "organization_id": "org-1",
            "conversation_id": "conversation-1",
            "source_ids": ("source-a", "source-b"),
            "channels": (),
            "card_answer_filters": (),
            "vote_version_cutoff": 18,
            "analysis_input_version_cutoff": 21,
            "include_card_outputs": True,
        }
    ]
    assert [
        weight.model_dump(by_alias=True)
        for weight in clustering_inputs[0].statement_weights
    ] == [{"statementId": "statement-1", "weight": 3.5}]
    assert publish_calls[0]["purpose"] == "report"
    assert publish_calls[0]["report_configuration_revision"] == 4
    assert publish_calls[0]["configuration_sha256"] == "a" * 64
    assert "/report-1/4/" in publish_calls[0]["artifact_root"]
    job_insert = next(
        query for query, _ in connection.queries if "insert into analysis_job" in query
    )
    assert "purpose, report_id, report_configuration_revision" in job_insert
    assert "'report'" in job_insert


@pytest.mark.parametrize(
    ("error", "expected_status"),
    [
        (NotEnoughVotesError("not enough votes"), "insufficient-data"),
        (RuntimeError("algorithm failed"), "failed"),
    ],
)
def test_report_failure_retains_existing_publication(
    monkeypatch, error: Exception, expected_status: str
) -> None:
    connection = ReportProcessConnection()
    monkeypatch.setattr(persist, "_connect", lambda: connection)
    monkeypatch.setattr(
        persist,
        "load_snapshot",
        lambda *_args, **_kwargs: Snapshot(participant_ids=(), votes=()),
    )
    monkeypatch.setattr(
        persist,
        "run_clustering",
        lambda _value: (_ for _ in ()).throw(error),
    )
    monkeypatch.setattr(
        persist, "_insert_artifact", lambda *_args, **_kwargs: "artifact-1"
    )

    result = persist.process_report_window(
        organization_id="org-1",
        conversation_id="conversation-1",
        report_id="report-1",
        window_id="window-1",
        hatchet_run_id="hatchet-1",
    )

    assert result["status"] == expected_status
    statements = [query for query, _ in connection.queries]
    assert not any("conversation_report_publication" in query for query in statements)
    assert not any("conversation_analysis_publication" in query for query in statements)


@pytest.mark.parametrize("purpose", ["canonical", "report"])
@pytest.mark.parametrize("newer_input", [False, True])
def test_publication_failure_rolls_back_before_recording_claimed_attempt(
    monkeypatch, purpose, newer_input
) -> None:
    class Connection(ReportProcessConnection):
        def execute(self, query, params=None):
            normalized = " ".join(query.split())
            if "from conversation_analysis_request" in normalized:
                self.queries.append((normalized, params))
                return Result(one=self.request.copy())
            return super().execute(query, params)

    connection = Connection()
    events = []
    monkeypatch.setattr(persist, "_connect", lambda: connection)
    monkeypatch.setattr(
        persist,
        "load_snapshot",
        lambda *_args, **_kwargs: Snapshot(participant_ids=(), votes=()),
    )
    monkeypatch.setattr(persist, "run_clustering", lambda _: object())

    def artifact(*_args, **_kwargs):
        events.append(len(connection.queries))
        return "artifact-1"

    def fail_publication(*_args, **_kwargs):
        if newer_input:
            # Model a newer target already carried by the claimed request. The
            # savepoint must preserve it; failure must schedule a follow-up.
            connection.request["target_input_version"] = 22
        raise RuntimeError("publication failed")

    monkeypatch.setattr(persist, "_insert_artifact", artifact)
    monkeypatch.setattr(persist, "_publish_result", fail_publication)
    monkeypatch.setattr(
        persist,
        "_notify_live_publication",
        lambda *_: pytest.fail("failed publication must not notify"),
    )
    args = {
        "organization_id": "org-1",
        "conversation_id": "conversation-1",
        "window_id": "window-1",
        "hatchet_run_id": "hatchet-1",
    }
    result = (
        persist.process_report_window(**args, report_id="report-1")
        if purpose == "report"
        else persist.process_window(**args)
    )
    assert result["status"] == "failed"
    statements = [q for q, _ in connection.queries]
    savepoint = statements.index("savepoint analysis_publication")
    rollback = statements.index("rollback to savepoint analysis_publication")
    assert (
        next(
            i
            for i, q in enumerate(statements)
            if "insert into analysis_job_attempt" in q
        )
        < savepoint
    )
    assert savepoint < events[0] <= rollback
    failed = next(
        i
        for i, q in enumerate(statements)
        if "update analysis_job set status = %s" in q
    )
    assert rollback < failed
    assert connection.committed
    request_update = next(
        q for q in statements[rollback:] if "last_error_code = %s" in q
    )
    assert (
        "status = 'pending'" if newer_input else "status = 'idle'"
    ) in request_update
    assert "target_input_version =" not in request_update
    assert not any("_publication" in q for q in statements if "savepoint" not in q)


def test_report_publication_never_updates_canonical_pointer() -> None:
    connection = PublicationConnection()
    request = {
        "window_id": "window-1",
        "request_revision": 7,
        "organization_id": "org-1",
        "conversation_id": "conversation-1",
        "report_id": "report-1",
    }

    result = persist._advance_report_publication(
        connection,  # type: ignore[arg-type]
        organization_id="org-1",
        conversation_id="conversation-1",
        report_id="report-1",
        request=request,
        result_id="result-report",
        target_input=21,
        configuration_revision=4,
        configuration_sha256="a" * 64,
        published_at=1234,
    )

    assert result == {"activated": True}
    statements = [query for query, _ in connection.queries]
    assert any(
        "insert into conversation_report_publication" in query for query in statements
    )
    assert not any("conversation_analysis_publication" in query for query in statements)


def test_stale_report_result_does_not_replace_previous_publication() -> None:
    connection = PublicationConnection()
    connection.current_request["target_input_version"] = 22

    result = persist._advance_report_publication(
        connection,  # type: ignore[arg-type]
        organization_id="org-1",
        conversation_id="conversation-1",
        report_id="report-1",
        request={"window_id": "window-1", "request_revision": 7},
        result_id="result-stale",
        target_input=21,
        configuration_revision=4,
        configuration_sha256="a" * 64,
        published_at=1234,
    )

    assert result == {"activated": False, "reason": "request-stale"}
    statements = [query for query, _ in connection.queries]
    assert not any("conversation_report_publication" in query for query in statements)
    assert not any("conversation_analysis_publication" in query for query in statements)


def test_report_follow_up_delays_votes_but_runs_configuration_immediately() -> None:
    base_request = {
        "organization_id": "org-1",
        "conversation_id": "conversation-1",
        "report_id": "report-1",
        "target_input_version": 10,
        "target_configuration_revision": 2,
    }

    for current, expected_reason, expected_eligible in (
        (
            {"target_input_version": 11, "target_configuration_revision": 2},
            "vote-window",
            70_000,
        ),
        (
            {"target_input_version": 10, "target_configuration_revision": 3},
            "config-edit",
            10_000,
        ),
    ):
        connection = PublicationConnection()
        connection.execute = (
            lambda query, params=None, current=current, connection=connection: (  # type: ignore[method-assign]
                connection.queries.append((" ".join(query.split()), params))
                or Result(
                    one=current if "select target_input_version" in query else None
                )
            )
        )
        persist._close_or_reopen_report(
            connection,  # type: ignore[arg-type]
            base_request,
            completed_input=10,
            completed_configuration_revision=2,
            now=10_000,
        )
        update = next(
            (query, params)
            for query, params in connection.queries
            if "update conversation_report_analysis_request" in query
        )
        assert update[1] is not None
        assert update[1][1] == expected_reason
        assert update[1][2] == expected_eligible
