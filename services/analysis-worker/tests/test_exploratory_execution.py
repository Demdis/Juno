from __future__ import annotations

from datetime import UTC, datetime
from typing import Any, Self

import pytest
from analysis_worker import persist
from analysis_worker.algorithm import NotEnoughVotesError
from analysis_worker.snapshot import CardAnswerFilter, Snapshot, SnapshotVote


class Result:
    def __init__(
        self,
        *,
        one: dict[str, Any] | None = None,
        many: list[dict[str, Any]] | None = None,
    ) -> None:
        self.one = one
        self.many = many or []

    def fetchone(self) -> dict[str, Any] | None:
        return self.one

    def fetchall(self) -> list[dict[str, Any]]:
        return self.many


class ExploratoryConnection:
    def __init__(self) -> None:
        self.queries: list[tuple[str, tuple[Any, ...] | None]] = []
        self.committed = False
        self.claimed = False
        self.deleted_count = 0
        self.run = {
            "id": "run-1",
            "organization_id": "org-1",
            "conversation_id": "conversation-1",
            "configuration": {
                "sourceIds": ["source-a", "source-b"],
                "cardAnswerFilters": [
                    {"flowCardId": "card-gender", "values": ["male"]},
                    {
                        "flowCardId": "card-education",
                        "values": ["high-school", "university"],
                        "includeOther": True,
                    },
                ],
                "statementWeights": [{"statementId": "statement-1", "weight": 3.5}],
            },
            "configuration_sha256": "a" * 64,
            "target_input_version": 21,
            "target_vote_version": 18,
            "desired_algorithm_version_id": persist.ALGORITHM_VERSION_ID,
            "publication_generation": 1,
            "expires_at": 2_000_000_000_000,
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
        if (
            "update conversation_exploratory_analysis_run" in normalized
            and "returning *" in normalized
        ):
            if self.claimed:
                return Result()
            self.claimed = True
            return Result(one=self.run)
        if "max(attempt_number)" in normalized:
            return Result(one={"n": 0})
        if "delete from conversation_exploratory_analysis_run" in normalized:
            return Result(many=[{"id": f"run-{index}"} for index in range(self.deleted_count)])
        return Result()


def _snapshot() -> Snapshot:
    return Snapshot(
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


def test_exploratory_process_claims_run_and_uses_frozen_configuration(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    connection = ExploratoryConnection()
    snapshot_calls: list[dict[str, Any]] = []
    clustering_inputs: list[Any] = []
    publish_calls: list[dict[str, Any]] = []

    def load_snapshot(_conn: Any, **kwargs: Any) -> Snapshot:
        snapshot_calls.append(kwargs)
        return _snapshot()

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

    result = persist.process_exploratory_run(run_id="run-1", hatchet_run_id="hatchet-1")

    assert result["status"] == "succeeded"
    assert snapshot_calls == [
        {
            "organization_id": "org-1",
            "conversation_id": "conversation-1",
            "source_ids": ("source-a", "source-b"),
            "channels": (),
            "card_answer_filters": (
                CardAnswerFilter("card-gender", frozenset({"male"})),
                CardAnswerFilter(
                    "card-education",
                    frozenset({"high-school", "university"}),
                    include_other=True,
                ),
            ),
            "vote_version_cutoff": 18,
            "analysis_input_version_cutoff": 21,
            "include_card_outputs": True,
        }
    ]
    assert [
        weight.model_dump(by_alias=True)
        for weight in clustering_inputs[0].statement_weights
    ] == [{"statementId": "statement-1", "weight": 3.5}]
    assert publish_calls[0]["purpose"] == "exploratory"
    assert publish_calls[0]["exploratory_run_id"] == "run-1"
    assert publish_calls[0]["delete_after"] == connection.run["expires_at"]
    assert "/run-1/" in publish_calls[0]["artifact_root"]

    claim_query = next(
        query
        for query, _ in connection.queries
        if "update conversation_exploratory_analysis_run" in query
        and "returning *" in query
    )
    assert "status in ('pending', 'dispatched')" in claim_query
    job_insert = next(
        query for query, _ in connection.queries if "insert into analysis_job" in query
    )
    assert "purpose, exploratory_run_id, configuration_sha256" in job_insert
    assert "'exploratory'" in job_insert
    assert not any(
        "conversation_analysis_publication" in query
        or "conversation_report_publication" in query
        for query, _ in connection.queries
    )


def test_exploratory_insufficient_data_is_terminal_without_result(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    connection = ExploratoryConnection()
    monkeypatch.setattr(persist, "_connect", lambda: connection)
    monkeypatch.setattr(persist, "load_snapshot", lambda *_args, **_kwargs: _snapshot())
    monkeypatch.setattr(
        persist, "_insert_artifact", lambda *_args, **_kwargs: "artifact-1"
    )
    monkeypatch.setattr(
        persist,
        "run_clustering",
        lambda _value: (_ for _ in ()).throw(NotEnoughVotesError("too little data")),
    )

    result = persist.process_exploratory_run(run_id="run-1", hatchet_run_id=None)

    assert result["status"] == "insufficient-data"
    terminal_update = next(
        (query, params)
        for query, params in connection.queries
        if "update conversation_exploratory_analysis_run" in query
        and "set status = %s" in query
    )
    assert terminal_update[1] is not None
    assert terminal_update[1][0] == "insufficient-data"
    assert not any(
        "conversation_exploratory_analysis_run_result" in query
        or "conversation_analysis_publication" in query
        or "conversation_report_publication" in query
        for query, _ in connection.queries
    )


def test_exploratory_publication_failure_preserves_claim_and_attempt(monkeypatch):
    connection = ExploratoryConnection()
    monkeypatch.setattr(persist, "_connect", lambda: connection)
    monkeypatch.setattr(persist, "load_snapshot", lambda *_args, **_kwargs: _snapshot())
    monkeypatch.setattr(persist, "run_clustering", lambda _: object())
    monkeypatch.setattr(
        persist, "_insert_artifact", lambda *_args, **_kwargs: "artifact-1"
    )

    def fail_publication(*_args, **_kwargs):
        raise RuntimeError("publication failed")

    monkeypatch.setattr(persist, "_publish_result", fail_publication)
    result = persist.process_exploratory_run(run_id="run-1", hatchet_run_id=None)
    assert result["status"] == "failed"
    statements = [q for q, _ in connection.queries]
    savepoint = statements.index("savepoint analysis_publication")
    rollback = statements.index("rollback to savepoint analysis_publication")
    claim = next(i for i, q in enumerate(statements) if "returning *" in q)
    attempt = next(
        i for i, q in enumerate(statements) if "insert into analysis_job_attempt" in q
    )
    failed = next(
        i
        for i, q in enumerate(statements)
        if "update analysis_job set status = %s" in q
    )
    assert claim < attempt < savepoint < rollback < failed
    run_update = statements[-1]
    assert "where id = %s and status = 'processing'" in run_update
    assert connection.committed
    assert not any("_publication" in q for q in statements if "savepoint" not in q)


def test_exploratory_result_is_transient_attached_and_never_published(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    connection = ExploratoryConnection()
    flat = {
        "summary": {
            "participantCount": 0,
            "participantsClustered": 0,
            "voteCount": 0,
            "statementCount": 0,
            "lastVoteAt": None,
        },
        "clusters": [],
        "participants": [],
        "statements": [],
        "clusterStatements": [],
    }

    class Raw:
        def model_dump(self, **_kwargs: Any) -> dict[str, Any]:
            return {}

    monkeypatch.setattr(persist, "flatten_clustering_result", lambda _raw: flat)
    monkeypatch.setattr(
        persist, "_insert_artifact", lambda *_args, **_kwargs: "artifact-1"
    )

    result = persist._publish_result(
        connection,  # type: ignore[arg-type]
        raw=Raw(),
        organization_id="org-1",
        conversation_id="conversation-1",
        request={"publication_generation": 1},
        job_id="job-1",
        attempt_id="attempt-1",
        target_input=21,
        target_vote=18,
        purpose="exploratory",
        exploratory_run_id="run-1",
        configuration_sha256="a" * 64,
        artifact_root="analysis/exploratory/run-1",
        delete_after=2_000_000_000_000,
    )

    assert result["status"] == "succeeded"
    result_insert = next(
        (query, params)
        for query, params in connection.queries
        if "insert into analysis_result" in query
    )
    assert "retention_class, delete_after" in result_insert[0]
    assert result_insert[1] is not None
    assert result_insert[1][-2:] == ("transient", 2_000_000_000_000)
    assert any(
        "insert into conversation_exploratory_analysis_run_result" in query
        for query, _ in connection.queries
    )
    assert not any(
        "conversation_analysis_publication" in query
        or "conversation_report_publication" in query
        for query, _ in connection.queries
    )


def test_cleanup_deletes_only_expired_terminal_runs(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    connection = ExploratoryConnection()
    connection.deleted_count = 2
    monkeypatch.setattr(persist, "_connect", lambda: connection)

    assert persist.cleanup_expired_exploratory_runs() == 2
    assert connection.committed is True
    cleanup_query = next(
        query
        for query, _ in connection.queries
        if "delete from conversation_exploratory_analysis_run" in query
    )
    assert "status in ('succeeded', 'insufficient-data', 'failed')" in cleanup_query
    assert "expires_at <=" in cleanup_query


def test_unknown_purpose_fails_before_persistence() -> None:
    connection = ExploratoryConnection()

    with pytest.raises(ValueError, match="Unsupported analysis purpose"):
        persist._publish_result(
            connection,  # type: ignore[arg-type]
            raw=object(),
            organization_id="org-1",
            conversation_id="conversation-1",
            request={"publication_generation": 1},
            job_id="job-1",
            attempt_id="attempt-1",
            target_input=1,
            target_vote=1,
            purpose="unknown",
        )

    assert connection.queries == []
