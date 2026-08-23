from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

import pytest
from analysis_worker.snapshot import (
    DuplicateEffectiveVoteError,
    MergeCycleError,
    MissingMergeTargetError,
    Participant,
    SourceEvidence,
    StoredVote,
    build_snapshot,
    load_snapshot,
    resolve_merge_roots,
)

NOW = datetime(2026, 8, 20, 12, 0, tzinfo=timezone.utc)


def vote(
    vote_id: str,
    participant_id: str,
    statement_id: str,
    *,
    version: int,
    invalidated_at: int | None = None,
    value: str = "agree",
) -> StoredVote:
    return StoredVote(
        vote_id=vote_id,
        participant_id=participant_id,
        statement_id=statement_id,
        value=value,
        cast_at=NOW,
        vote_version=version,
        invalidation_analysis_input_version=invalidated_at,
    )


def test_selected_source_on_any_alias_includes_all_canonical_votes() -> None:
    snapshot = build_snapshot(
        participants=[
            Participant("alias-a", "alias-b"),
            Participant("alias-b", "root"),
            Participant("root"),
            Participant("other"),
        ],
        source_evidence=[
            SourceEvidence("alias-a", "selected", "participant-attribution"),
            SourceEvidence("alias-b", "different", "card-submission"),
            SourceEvidence("root", "third", "participant-statement"),
            SourceEvidence("other", "different", "participant-attribution"),
        ],
        votes=[
            vote("v1", "alias-a", "s1", version=1),
            vote("v2", "alias-b", "s2", version=2),
            vote("v3", "root", "s3", version=3),
            vote("v4", "other", "s4", version=4),
        ],
        source_ids=["selected"],
        vote_version_cutoff=4,
        analysis_input_version_cutoff=4,
    )

    assert snapshot.participant_ids == ("root",)
    assert [(item.vote_id, item.participant_id) for item in snapshot.votes] == [
        ("v1", "root"),
        ("v2", "root"),
        ("v3", "root"),
    ]


def test_multiple_selected_sources_form_a_union_of_participants() -> None:
    snapshot = build_snapshot(
        participants=[Participant("first"), Participant("second"), Participant("other")],
        source_evidence=[
            SourceEvidence("first", "source-a", "participant-attribution"),
            SourceEvidence("second", "source-b", "card-submission"),
            SourceEvidence("other", "source-c", "participant-statement"),
        ],
        votes=[
            vote("v1", "first", "s1", version=1),
            vote("v2", "second", "s2", version=2),
            vote("v3", "other", "s3", version=3),
        ],
        source_ids=["source-a", "source-b"],
        vote_version_cutoff=3,
        analysis_input_version_cutoff=3,
    )

    assert snapshot.participant_ids == ("first", "second")
    assert [item.vote_id for item in snapshot.votes] == ["v1", "v2"]


def test_empty_sources_use_canonical_all_participant_behavior() -> None:
    snapshot = build_snapshot(
        participants=[
            Participant("merged", "root"),
            Participant("root"),
            Participant("other"),
            Participant("entered-without-vote"),
        ],
        source_evidence=[SourceEvidence("entered-without-vote", "source")],
        votes=[
            vote("v1", "merged", "s1", version=1),
            vote("v2", "other", "s2", version=2),
        ],
        source_ids=[],
        vote_version_cutoff=2,
        analysis_input_version_cutoff=2,
    )

    assert snapshot.participant_ids == ("entered-without-vote", "other", "root")
    assert [(item.vote_id, item.participant_id) for item in snapshot.votes] == [
        ("v1", "root"),
        ("v2", "other"),
    ]


def test_vote_and_analysis_input_cutoffs_define_effective_votes() -> None:
    snapshot = build_snapshot(
        participants=[Participant("p")],
        source_evidence=[],
        votes=[
            vote("kept", "p", "s1", version=1),
            vote("future-invalidation", "p", "s2", version=2, invalidated_at=8),
            vote("effective-invalidation", "p", "s3", version=3, invalidated_at=7),
            vote("legacy-invalidation", "p", "s4", version=4, invalidated_at=0),
            vote("future-vote", "p", "s5", version=6),
        ],
        vote_version_cutoff=5,
        analysis_input_version_cutoff=7,
    )

    assert [item.vote_id for item in snapshot.votes] == ["kept", "future-invalidation"]


def test_duplicate_effective_vote_after_merge_is_rejected() -> None:
    with pytest.raises(
        DuplicateEffectiveVoteError,
        match="canonical participant 'root'.*statement 's'",
    ):
        build_snapshot(
            participants=[Participant("alias", "root"), Participant("root")],
            source_evidence=[],
            votes=[
                vote("old", "alias", "s", version=1),
                vote("new", "root", "s", version=2),
            ],
            vote_version_cutoff=2,
            analysis_input_version_cutoff=2,
        )


def test_invalidated_duplicate_does_not_conflict() -> None:
    snapshot = build_snapshot(
        participants=[Participant("alias", "root"), Participant("root")],
        source_evidence=[],
        votes=[
            vote("old", "alias", "s", version=1, invalidated_at=2),
            vote("new", "root", "s", version=2),
        ],
        vote_version_cutoff=2,
        analysis_input_version_cutoff=2,
    )
    assert [item.vote_id for item in snapshot.votes] == ["new"]


def test_merge_cycle_and_missing_target_are_rejected() -> None:
    with pytest.raises(MergeCycleError, match=r"a -> b -> a"):
        resolve_merge_roots([Participant("a", "b"), Participant("b", "a")])

    with pytest.raises(MissingMergeTargetError, match="missing participant 'gone'"):
        resolve_merge_roots([Participant("a", "gone")])


class FakeResult:
    def __init__(self, rows: list[dict[str, Any]]) -> None:
        self.rows = rows

    def fetchall(self) -> list[dict[str, Any]]:
        return self.rows


class FakeConnection:
    def __init__(self, result_sets: list[list[dict[str, Any]]]) -> None:
        self.result_sets = iter(result_sets)
        self.calls: list[tuple[str, tuple[Any, ...]]] = []

    def execute(self, query: str, params: tuple[Any, ...]) -> FakeResult:
        self.calls.append((query, params))
        return FakeResult(next(self.result_sets))


def test_canonical_db_loader_skips_source_evidence_queries() -> None:
    conn = FakeConnection(
        [
            [{"participant_id": "p", "merged_into_id": None}],
            [
                {
                    "vote_id": "vote-1",
                    "participant_id": "p",
                    "statement_id": "statement-1",
                    "value": "agree",
                    "cast_at": NOW,
                    "vote_version": 1,
                    "invalidation_analysis_input_version": None,
                }
            ],
        ]
    )

    snapshot = load_snapshot(
        conn,
        organization_id="org",
        conversation_id="conversation",
        vote_version_cutoff=1,
        analysis_input_version_cutoff=1,
    )

    assert snapshot.participant_ids == ("p",)
    assert len(conn.calls) == 2
    assert "conversation_card_submission" not in conn.calls[0][0].lower()
    assert "conversation_participant_attribution" not in conn.calls[0][0].lower()


def test_db_loader_scopes_queries_and_uses_all_historical_evidence_paths() -> None:
    conn = FakeConnection(
        [
            [
                {"participant_id": "alias", "merged_into_id": "root"},
                {"participant_id": "root", "merged_into_id": None},
            ],
            [
                {
                    "participant_id": "alias",
                    "source_id": "archived-source",
                    "kind": "participant-statement",
                }
            ],
            [
                {
                    "vote_id": "vote-1",
                    "participant_id": "root",
                    "statement_id": "archived-statement",
                    "value": "disagree",
                    "cast_at": 1_777_777_777_000,
                    "vote_version": 4,
                    "invalidation_analysis_input_version": None,
                }
            ],
        ]
    )

    snapshot = load_snapshot(
        conn,
        organization_id="org",
        conversation_id="conversation",
        source_ids=["archived-source"],
        vote_version_cutoff=5,
        analysis_input_version_cutoff=6,
    )

    assert snapshot.participant_ids == ("root",)
    assert snapshot.votes[0].participant_id == "root"
    assert snapshot.votes[0].cast_at.tzinfo is timezone.utc
    assert len(conn.calls) == 3
    for query, params in conn.calls:
        lowered = query.lower()
        assert "organization_id" in lowered
        assert "conversation_id" in lowered
        assert "org" in params
        assert "conversation" in params

    participant_query = conn.calls[0][0].lower()
    evidence_query = conn.calls[1][0].lower()
    vote_query = conn.calls[2][0].lower()
    assert "conversation_participant_attribution" in participant_query
    assert "conversation_card_submission" in participant_query
    assert "statement" in participant_query
    assert "conversation_participant_attribution" in evidence_query
    assert "conversation_card_submission" in evidence_query
    assert "participant-statement" in evidence_query
    assert ".status" not in evidence_query
    assert "vote_version <= %s" in vote_query
    assert "i.organization_id = v.organization_id" in vote_query
    assert "i.conversation_id = v.conversation_id" in vote_query
