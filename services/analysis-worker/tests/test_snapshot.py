from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

import pytest
from analysis_worker.snapshot import (
    CardAnswer,
    CardAnswerFilter,
    DuplicateEffectiveVoteError,
    MergeCycleError,
    MissingMergeTargetError,
    MissingParticipantError,
    Participant,
    SourceEvidence,
    StoredVote,
    build_snapshot,
    card_answer_matches,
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


def answer(
    participant_id: str, card: str, kind: str, payload: dict[str, Any]
) -> CardAnswer:
    return CardAnswer(participant_id, card, kind, payload)


@pytest.mark.parametrize(
    ("kind", "payload", "condition", "expected"),
    [
        ("single-select", {"value": "male"}, CardAnswerFilter("c", frozenset({"male"})), True),
        ("single-select", {"value": "female"}, CardAnswerFilter("c", frozenset({"male"})), False),
        ("single-select", {"value": None}, CardAnswerFilter("c", frozenset({"male"})), False),
        (
            "single-select",
            {"value": None, "otherText": "Scooter"},
            CardAnswerFilter("c", frozenset(), include_other=True),
            True,
        ),
        (
            "single-select",
            {"value": None, "otherText": "Scooter"},
            CardAnswerFilter("c", frozenset({"Scooter"})),
            False,
        ),
        (
            "single-select",
            {"value": None, "otherText": "   "},
            CardAnswerFilter("c", frozenset(), include_other=True),
            False,
        ),
        (
            "multiple-select",
            {"values": ["housing", "economy"]},
            CardAnswerFilter("c", frozenset({"economy", "nature"})),
            True,
        ),
        (
            "multiple-select",
            {"values": ["housing"]},
            CardAnswerFilter("c", frozenset({"nature"})),
            False,
        ),
        ("rating", {"value": 3}, CardAnswerFilter("c", frozenset({"3", "4"})), True),
        ("rating", {"value": 3.0}, CardAnswerFilter("c", frozenset({"3"})), True),
        ("rating", {"value": None}, CardAnswerFilter("c", frozenset({"0"})), False),
        ("agreement", {"value": "agree"}, CardAnswerFilter("c", frozenset({"agree"})), True),
        ("consent", {"value": True}, CardAnswerFilter("c", frozenset({"True"})), False),
    ],
)
def test_card_answer_matching(
    kind: str, payload: dict[str, Any], condition: CardAnswerFilter, expected: bool
) -> None:
    assert card_answer_matches(answer("p", "c", kind, payload), condition) is expected


def test_card_answer_filters_or_within_card_and_across_cards() -> None:
    participants = [Participant(name) for name in ("a", "b", "c", "d")]
    answers = [
        answer("a", "gender", "single-select", {"value": "male"}),
        answer("a", "education", "single-select", {"value": "university"}),
        answer("b", "gender", "single-select", {"value": "male"}),
        answer("b", "education", "single-select", {"value": "high-school"}),
        answer("c", "gender", "single-select", {"value": "male"}),
        answer("c", "education", "single-select", {"value": "primary"}),
        answer("d", "gender", "single-select", {"value": "female"}),
        answer("d", "education", "single-select", {"value": "university"}),
    ]
    snapshot = build_snapshot(
        participants=participants,
        source_evidence=[],
        votes=[vote(f"v-{name}", name, "s1", version=1) for name in "abcd"],
        card_answers=answers,
        card_answer_filters=[
            CardAnswerFilter("gender", frozenset({"male"})),
            CardAnswerFilter("education", frozenset({"high-school", "university"})),
        ],
        vote_version_cutoff=1,
        analysis_input_version_cutoff=1,
    )

    assert snapshot.participant_ids == ("a", "b")
    assert [item.participant_id for item in snapshot.votes] == ["a", "b"]


def test_card_answer_filters_intersect_sources_and_follow_merges() -> None:
    snapshot = build_snapshot(
        participants=[
            Participant("alias", "root"),
            Participant("root"),
            Participant("other"),
        ],
        source_evidence=[
            SourceEvidence("root", "selected", "participant-attribution"),
            SourceEvidence("other", "selected", "participant-attribution"),
        ],
        votes=[vote("v1", "root", "s1", version=1), vote("v2", "other", "s1", version=2)],
        source_ids=["selected"],
        card_answers=[
            # The answer was given before the alias merged into the canonical participant.
            answer("alias", "gender", "single-select", {"value": "male"}),
            answer("other", "gender", "single-select", {"value": "female"}),
        ],
        card_answer_filters=[CardAnswerFilter("gender", frozenset({"male"}))],
        vote_version_cutoff=2,
        analysis_input_version_cutoff=2,
    )

    assert snapshot.participant_ids == ("root",)
    assert [item.vote_id for item in snapshot.votes] == ["v1"]


def test_card_answers_must_reference_loaded_participants() -> None:
    with pytest.raises(MissingParticipantError):
        build_snapshot(
            participants=[Participant("p")],
            source_evidence=[],
            votes=[],
            card_answers=[answer("ghost", "c", "single-select", {"value": "x"})],
            card_answer_filters=[CardAnswerFilter("c", frozenset({"x"}))],
            vote_version_cutoff=1,
            analysis_input_version_cutoff=1,
        )


def test_db_loader_seeds_card_answer_participants_and_scopes_answer_query() -> None:
    conn = FakeConnection(
        [
            [
                {"participant_id": "voter", "merged_into_id": None},
                {"participant_id": "answer-alias", "merged_into_id": "voter"},
                {"participant_id": "other", "merged_into_id": None},
            ],
            [
                {
                    "participant_id": "answer-alias",
                    "flow_card_id": "card-1",
                    "kind": "multiple-select",
                    "answer_json": '{"values": ["a", "b"]}',
                },
                {
                    "participant_id": "other",
                    "flow_card_id": "card-1",
                    "kind": "multiple-select",
                    "answer_json": {"values": ["c"]},
                },
            ],
            [
                {
                    "vote_id": "vote-1",
                    "participant_id": "voter",
                    "statement_id": "statement-1",
                    "value": "agree",
                    "cast_at": NOW,
                    "vote_version": 1,
                    "invalidation_analysis_input_version": None,
                },
                {
                    "vote_id": "vote-2",
                    "participant_id": "other",
                    "statement_id": "statement-1",
                    "value": "agree",
                    "cast_at": NOW,
                    "vote_version": 2,
                    "invalidation_analysis_input_version": None,
                },
            ],
        ]
    )

    snapshot = load_snapshot(
        conn,
        organization_id="org",
        conversation_id="conversation",
        card_answer_filters=[CardAnswerFilter("card-1", frozenset({"b"}))],
        vote_version_cutoff=2,
        analysis_input_version_cutoff=2,
    )

    assert snapshot.participant_ids == ("voter",)
    assert [item.vote_id for item in snapshot.votes] == ["vote-1"]
    assert len(conn.calls) == 3
    participant_query, participant_params = conn.calls[0]
    answer_query, answer_params = conn.calls[1]
    assert "metadata_answer" in participant_query.lower()
    assert "conversation_participant_attribution" not in participant_query.lower()
    assert participant_query.count("%s") == len(participant_params)
    assert "ma.organization_id = %s and ma.conversation_id = %s" in answer_query
    assert answer_params == ("org", "conversation", ["card-1"])


def test_db_loader_combines_sources_and_card_answers() -> None:
    conn = FakeConnection([[{"participant_id": "p", "merged_into_id": None}], [], [], []])

    load_snapshot(
        conn,
        organization_id="org",
        conversation_id="conversation",
        source_ids=["source-1"],
        card_answer_filters=[CardAnswerFilter("card-1", frozenset({"x"}))],
        vote_version_cutoff=1,
        analysis_input_version_cutoff=1,
    )

    participant_query, participant_params = conn.calls[0]
    assert "conversation_participant_attribution" in participant_query.lower()
    assert "metadata_answer" in participant_query.lower()
    assert participant_query.count("%s") == len(participant_params)
    assert len(conn.calls) == 4


def test_channel_selection_requires_source_and_channel_on_the_same_evidence_row() -> None:
    participants = [Participant(p) for p in ("live", "mixed", "other-source", "direct")]
    evidence = [
        # Selected source through the selected channel: included.
        SourceEvidence("live", "source-a", "participant-attribution", "live demo"),
        # Selected source and selected channel only on different rows: excluded.
        SourceEvidence("mixed", "source-a", "participant-attribution", "instagram"),
        SourceEvidence("mixed", "source-b", "card-submission", "live demo"),
        # Selected channel under another source: excluded when a source is selected.
        SourceEvidence("other-source", "source-b", "participant-attribution", "live demo"),
        # Selected channel without any source.
        SourceEvidence("direct", None, "participant-attribution", "live demo"),
    ]
    votes = [vote(f"v-{p.participant_id}", p.participant_id, "s", version=1) for p in participants]

    def selected(**filters: Any) -> tuple[str, ...]:
        return build_snapshot(
            participants=participants,
            source_evidence=evidence,
            votes=votes,
            vote_version_cutoff=1,
            analysis_input_version_cutoff=1,
            **filters,
        ).participant_ids

    assert selected(source_ids=["source-a"], channels=["live demo"]) == ("live",)
    assert selected(channels=["live demo"]) == ("direct", "live", "mixed", "other-source")
    assert selected(source_ids=["source-a"]) == ("live", "mixed")


def test_db_loader_filters_channels_per_evidence_row_with_matching_parameters() -> None:
    conn = FakeConnection(
        [
            [{"participant_id": "p", "merged_into_id": None}],
            [
                {
                    "participant_id": "p",
                    "source_id": "source-1",
                    "channel": "live demo",
                    "kind": "participant-attribution",
                }
            ],
            [],
            [],
        ]
    )

    snapshot = load_snapshot(
        conn,
        organization_id="org",
        conversation_id="conversation",
        source_ids=["source-1"],
        channels=["live demo"],
        card_answer_filters=[CardAnswerFilter("card-1", frozenset({"x"}))],
        vote_version_cutoff=1,
        analysis_input_version_cutoff=1,
    )

    assert snapshot.participant_ids == ()  # no card answer matched
    for query, params in conn.calls:
        assert query.count("%s") == len(params)
    participant_query = conn.calls[0][0].lower()
    evidence_query = conn.calls[1][0].lower()
    for alias in ("a", "cs", "s"):
        assert f"{alias}.source_id = any(%s) and {alias}.channel = any(%s)" in evidence_query
        assert f"{alias}.channel = any(%s)" in participant_query
    assert conn.calls[1][1].count(["live demo"]) == 3


def test_db_loader_selects_channel_without_sources() -> None:
    conn = FakeConnection(
        [
            [{"participant_id": "p", "merged_into_id": None}],
            [
                {
                    "participant_id": "p",
                    "source_id": None,
                    "channel": "qr",
                    "kind": "participant-attribution",
                }
            ],
            [],
        ]
    )

    snapshot = load_snapshot(
        conn,
        organization_id="org",
        conversation_id="conversation",
        channels=["qr"],
        vote_version_cutoff=1,
        analysis_input_version_cutoff=1,
    )

    assert snapshot.participant_ids == ("p",)
    for query, params in conn.calls:
        assert query.count("%s") == len(params)
    assert "source_id = any" not in conn.calls[1][0]
