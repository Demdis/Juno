from datetime import datetime, timedelta, timezone

from analysis_worker.algorithm import run_clustering
from analysis_worker.contracts import (
    ClusteringInput,
    StatementWeight,
    Vote,
    VoteValue,
)

VOTE_ROWS = {
    "p1": [1, 1, 1, 1, -1, 0],
    "p2": [1, 1, 1, 0, -1, 1],
    "p3": [1, 1, 0, 1, -1, 1],
    "p4": [1, 0, 1, 1, -1, 1],
    "p5": [-1, -1, -1, -1, 1, 0],
    "p6": [-1, -1, -1, 0, 1, -1],
    "p7": [-1, -1, 0, -1, 1, -1],
    "p8": [-1, 0, -1, 0, 1, -1],
}
VOTE_VALUES = {-1: VoteValue.DISAGREE, 0: VoteValue.SKIP, 1: VoteValue.AGREE}


def _request(weights: dict[str, float] | None = None) -> ClusteringInput:
    started_at = datetime(2026, 1, 1, tzinfo=timezone.utc)
    votes = [
        Vote(
            participant_id=participant_id,
            statement_id=f"s{statement_index}",
            value=VOTE_VALUES[value],
            cast_at=started_at + timedelta(seconds=vote_index),
        )
        for vote_index, (participant_id, statement_index, value) in enumerate(
            (
                (participant_id, statement_index, value)
                for participant_id, row in VOTE_ROWS.items()
                for statement_index, value in enumerate(row, start=1)
            )
        )
    ]
    return ClusteringInput(
        job_id="job-1",
        organization_id="org-1",
        conversation_id="conversation-1",
        vote_version=1,
        algorithm_version="test",
        votes=votes,
        statement_weights=[
            StatementWeight(statement_id=statement_id, weight=weight)
            for statement_id, weight in (weights or {}).items()
        ],
        specific_cluster_count=2,
    )


def _participants(result: object) -> dict[str, tuple[str, float, float]]:
    return {
        participant.participant_id: (
            participant.cluster_name,
            participant.x,
            participant.y,
        )
        for center in result.centers
        for participant in center.participants
    }


def test_weighted_clustering_is_deterministic() -> None:
    request = _request({"s1": 3.5, "s3": 0.4, "s6": 1.75})

    first = run_clustering(request)
    second = run_clustering(request)

    assert first.model_dump() == second.model_dump()


def test_statement_weight_changes_participant_coordinates() -> None:
    unweighted = run_clustering(_request())
    weighted = run_clustering(_request({"s1": 4.0}))

    unweighted_participants = _participants(unweighted)
    weighted_participants = _participants(weighted)

    assert any(
        unweighted_participants[participant_id][1:]
        != weighted_participants[participant_id][1:]
        for participant_id in unweighted_participants
    )


def test_weights_do_not_change_raw_statement_aggregates_or_metrics() -> None:
    unweighted = run_clustering(_request())
    uniformly_weighted = run_clustering(
        _request({f"s{index}": 2.0 for index in range(1, 7)})
    )

    assert {
        participant_id: cluster
        for participant_id, (cluster, _x, _y) in _participants(unweighted).items()
    } == {
        participant_id: cluster
        for participant_id, (cluster, _x, _y) in _participants(
            uniformly_weighted
        ).items()
    }
    assert unweighted.statement_metrics == uniformly_weighted.statement_metrics
    assert unweighted.participant_count == uniformly_weighted.participant_count
    assert unweighted.vote_count == uniformly_weighted.vote_count
    assert unweighted.statement_count == uniformly_weighted.statement_count
    assert {center.name: center.statements for center in unweighted.centers} == {
        center.name: center.statements for center in uniformly_weighted.centers
    }
