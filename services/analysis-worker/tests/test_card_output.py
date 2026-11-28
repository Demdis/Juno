import json
from datetime import datetime, timezone

import pytest
from analysis_worker.card_output import aggregate_card_outputs, load_card_outputs
from analysis_worker.snapshot import (
    CardAnswer,
    CardAnswerFilter,
    Participant,
    SnapshotIntegrityError,
    SourceEvidence,
    StoredVote,
    build_snapshot,
)

CARD = {
    "id": "education",
    "number": 1,
    "kind": "single-select",
    "config": {
        "prompt": "Education?",
        "options": [
            {"value": "uni", "label": "University"},
            {"value": "school", "label": "School"},
        ],
        "privateConfig": "do not copy",
    },
}


def answer(participant, value="uni", card="education"):
    return CardAnswer(participant, card, "single-select", {"value": value})


def test_source_answer_intersection_includes_selected_unclustered_and_aliases():
    participants = [
        Participant("a"),
        Participant("alias", "a"),
        Participant("sparse"),
        Participant("other"),
        Participant("outside"),
    ]
    answers = [
        answer("alias"),
        answer("a"),
        answer("sparse"),
        answer("other", "school"),
        answer("outside"),
    ]
    snapshot = build_snapshot(
        participants=participants,
        source_evidence=[
            SourceEvidence(p, "source") for p in ("alias", "sparse", "other")
        ],
        votes=[StoredVote("v", "a", "s", "agree", datetime.now(timezone.utc), 1)],
        source_ids=["source"],
        card_answers=answers,
        card_answer_filters=[CardAnswerFilter("education", frozenset(["uni"]))],
        vote_version_cutoff=1,
        analysis_input_version_cutoff=1,
    )
    assert snapshot.participant_ids == ("a", "sparse")
    assert {v.participant_id for v in snapshot.votes} == {"a"}
    (output,) = aggregate_card_outputs(
        participant_ids=snapshot.participant_ids,
        participants=participants,
        cards=[CARD],
        answers=answers,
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


def test_conflicting_merged_answers_omit_card_without_inventing_winner():
    neighbor = {**CARD, "id": "neighbor"}
    outputs = aggregate_card_outputs(
        participant_ids=["a", "sparse"],
        participants=[
            Participant("a"),
            Participant("alias", "a"),
            Participant("sparse"),
        ],
        cards=[CARD, neighbor],
        answers=[answer("a"), answer("alias", "school"), answer("a", card="neighbor")],
    )
    (output,) = outputs
    assert output["card"]["id"] == "neighbor"
    assert output["participantCount"] == 2
    assert output["answeredCount"] == 1


def test_reordered_multiselect_and_distinct_other_text_dedup_by_aggregate_meaning():
    multi = {**CARD, "kind": "multiple-select"}
    outputs = aggregate_card_outputs(
        participant_ids=["a"],
        participants=[Participant("a"), Participant("alias", "a")],
        cards=[multi],
        answers=[
            CardAnswer(
                "a",
                "education",
                "multiple-select",
                {"values": ["uni", "school"], "otherText": "private one"},
            ),
            CardAnswer(
                "alias",
                "education",
                "multiple-select",
                {"values": ["school", "uni"], "otherText": "private two"},
            ),
        ],
    )
    (output,) = outputs
    assert (
        output["submittedCount"] == output["answeredCount"] == output["otherCount"] == 1
    )
    assert all(bucket["count"] == 1 for bucket in output["buckets"])
    assert "private" not in json.dumps(outputs)
    (single,) = aggregate_card_outputs(
        participant_ids=["a"],
        participants=[Participant("a"), Participant("alias", "a")],
        cards=[CARD],
        answers=[
            CardAnswer(
                "a",
                "education",
                "single-select",
                {"value": None, "otherText": "private one"},
            ),
            CardAnswer(
                "alias",
                "education",
                "single-select",
                {"value": None, "otherText": "private two"},
            ),
        ],
    )
    assert single["otherCount"] == single["answeredCount"] == 1
    assert "private" not in json.dumps(single)


@pytest.mark.parametrize(
    "card, evidence",
    [
        ({**CARD, "config": "not json"}, answer("a")),
        ({**CARD, "config": []}, answer("a")),
        ({**CARD, "config": {"options": [None]}}, answer("a")),
        (
            {
                **CARD,
                "config": {
                    "options": [
                        {"value": "uni", "label": "A"},
                        {"value": "uni", "label": "B"},
                    ]
                },
            },
            answer("a"),
        ),
        ({**CARD, "number": False}, answer("a")),
        (
            {**CARD, "kind": "rating", "config": {"min": 5, "max": 1}},
            CardAnswer("a", "education", "rating", {"value": 4}),
        ),
        (
            {**CARD, "kind": "rating", "config": {"min": 1, "max": 5}},
            CardAnswer("a", "education", "rating", {"value": True}),
        ),
        (
            {**CARD, "kind": "rating", "config": {"min": 1}},
            CardAnswer("a", "education", "rating", {"value": 1}),
        ),
        (CARD, answer("a", "unknown")),
        (CARD, CardAnswer("a", "education", "rating", {"value": 1})),
        (CARD, CardAnswer("a", "education", "single-select", [])),
        (CARD, CardAnswer("a", "education", "single-select", "invalid json")),
        (
            {**CARD, "kind": "multiple-select"},
            CardAnswer("a", "education", "multiple-select", {"values": "uni"}),
        ),
    ],
)
def test_malformed_card_evidence_isolated_from_valid_neighbor(card, evidence):
    outputs = aggregate_card_outputs(
        participant_ids=["a"],
        participants=[Participant("a")],
        cards=[card, {**CARD, "id": "neighbor"}],
        answers=[evidence, answer("a", card="neighbor")],
    )
    assert [output["card"]["id"] for output in outputs] == ["neighbor"]


def test_identity_integrity_and_database_errors_are_not_projection_unavailability():
    with pytest.raises(SnapshotIntegrityError):
        aggregate_card_outputs(
            participant_ids=["a"],
            participants=[Participant("a", "missing")],
            cards=[CARD],
            answers=[],
        )

    class BrokenConnection:
        def execute(self, query, params):
            raise RuntimeError("database unavailable")

    with pytest.raises(RuntimeError, match="database unavailable"):
        load_card_outputs(
            BrokenConnection(),
            organization_id="org",
            conversation_id="conv",
            participant_ids=["a"],
        )


def test_safe_other_counts_and_unsupported_text_omission():
    outputs = aggregate_card_outputs(
        participant_ids=["a"],
        participants=[Participant("a")],
        cards=[CARD, {"id": "text", "kind": "email", "config": {"prompt": "secret"}}],
        answers=[
            CardAnswer(
                "a",
                "education",
                "single-select",
                {"value": None, "otherText": "private@example.test"},
            ),
            CardAnswer("a", "text", "email", {"value": "private@example.test"}),
        ],
    )
    (output,) = outputs
    assert output["otherCount"] == output["answeredCount"] == 1
    serialized = json.dumps(outputs)
    for secret in (
        "private@example",
        "privateConfig",
        "participant_id",
        "otherText",
        "answer_json",
    ):
        assert secret not in serialized


def test_frozen_descriptor_and_old_result_cannot_gain_new_card_or_answer():
    cards = [json.loads(json.dumps(CARD))]
    answers = [answer("a")]
    kwargs = {
        "participant_ids": ["a"],
        "participants": [Participant("a")],
        "cards": cards,
        "answers": answers,
    }
    old = aggregate_card_outputs(**kwargs)
    cards[0]["config"]["options"][0]["label"] = "Edited"
    cards.append({**CARD, "id": "new"})
    answers.append(answer("a", card="new"))
    new = aggregate_card_outputs(**kwargs)
    assert len(old) == 1 and len(new) == 2
    assert old[0]["card"]["choices"][0]["label"] == "University"


def test_rating_multiselect_and_submission_without_answer():
    cards = [
        {
            "id": "rating",
            "number": 1,
            "kind": "rating",
            "config": {"prompt": "Rate", "min": 1, "max": 5},
        },
        {
            "id": "multi",
            "number": 2,
            "kind": "multiple-select",
            "config": {"prompt": "Select", "options": [{"value": "x", "label": "X"}]},
        },
        {
            "id": "agree",
            "number": 3,
            "kind": "agreement",
            "config": {"prompt": "Agree?"},
        },
    ]
    outputs = aggregate_card_outputs(
        participant_ids=["a", "b"],
        participants=[Participant("a"), Participant("b")],
        cards=cards,
        answers=[
            CardAnswer("a", "rating", "rating", {"value": 4}),
            CardAnswer(
                "a",
                "multi",
                "multiple-select",
                {"values": ["x"], "otherText": "secret"},
            ),
            CardAnswer("a", "agree", "agreement", {"value": "skip"}),
        ],
        submissions=[{"participant_id": "b", "flow_card_id": "rating"}],
    )
    rating = next(o for o in outputs if o["card"]["id"] == "rating")
    assert rating["submittedCount"] == 2 and rating["answeredCount"] == 1
    assert rating["rating"] == {"min": 1, "max": 5, "count": 1, "sum": 4, "mean": 4}


@pytest.mark.parametrize(
    "config",
    [
        {"min": -1, "max": 5},
        {"min": 0, "max": 11},
        {"min": 5, "max": 1},
        {"min": 0, "max": 5, "lowLabel": "x" * 2001},
        {"min": 0, "max": 5, "highLabel": None},
    ],
)
def test_invalid_rating_descriptor_retains_neighbor(config):
    outputs = aggregate_card_outputs(
        participant_ids=["a"],
        participants=[Participant("a")],
        cards=[
            CARD,
            {
                "id": "bad",
                "number": 2,
                "kind": "rating",
                "config": {"prompt": "Rate", **config},
            },
        ],
        answers=[],
    )
    assert [o["card"]["id"] for o in outputs] == ["education"]


@pytest.mark.parametrize("value", [None, "arbitrary"])
def test_invalid_agreement_retains_neighbor(value):
    outputs = aggregate_card_outputs(
        participant_ids=["a"],
        participants=[Participant("a")],
        cards=[
            CARD,
            {
                "id": "bad",
                "number": 2,
                "kind": "agreement",
                "config": {"prompt": "Agree?"},
            },
        ],
        answers=[CardAnswer("a", "bad", "agreement", {"value": value})],
    )
    assert [o["card"]["id"] for o in outputs] == ["education"]


def test_rating_endpoint_labels_are_frozen_without_copying_private_config():
    config = {
        "prompt": "Rate",
        "min": 0,
        "max": 10,
        "lowLabel": "Not at all",
        "highLabel": "Completely",
        "private": "secret",
    }
    (output,) = aggregate_card_outputs(
        participant_ids=["a"],
        participants=[Participant("a")],
        cards=[{"id": "rating", "number": 1, "kind": "rating", "config": config}],
        answers=[CardAnswer("a", "rating", "rating", {"value": 0})],
    )
    config.update(lowLabel="Changed low", highLabel="Changed high")
    assert output["schemaVersion"] == 1
    assert output["card"]["lowLabel"] == "Not at all"
    assert output["card"]["highLabel"] == "Completely"
    assert "secret" not in json.dumps(output)


@pytest.mark.parametrize(
    "config",
    [
        {"prompt": ""},
        {"prompt": "x" * 2001},
        {"options": []},
        {"options": [{"value": "x", "label": "X"}] * 101},
        {"options": [{"value": "x" * 201, "label": "X"}]},
        {"options": [{"value": "x", "label": "X" * 501}]},
    ],
)
def test_descriptor_bounds_omit_only_bad_card(config):
    bad = {**CARD, "config": {**CARD["config"], **config}}
    outputs = aggregate_card_outputs(
        participant_ids=["a"],
        participants=[Participant("a")],
        cards=[bad, {**CARD, "id": "neighbor"}],
        answers=[],
    )
    assert [o["card"]["id"] for o in outputs] == ["neighbor"]


def test_loader_with_no_supported_cards_only_queries_cards():
    class Connection:
        def __init__(self):
            self.calls = []

        def execute(self, query, params):
            self.calls.append((query, params))
            return self

        def fetchall(self):
            return []

    conn = Connection()
    assert (
        load_card_outputs(
            conn, organization_id="org", conversation_id="conv", participant_ids=["a"]
        )
        == ()
    )
    assert len(conn.calls) == 1
    assert "conversation_flow_card" in conn.calls[0][0]
    assert set(conn.calls[0][1][2]) == {
        "single-select",
        "multiple-select",
        "agreement",
        "rating",
    }


def test_loader_is_tenant_conversation_scoped_and_reverse_aliases_do_not_add_members():
    class Result:
        def __init__(self, rows):
            self.rows = rows

        def fetchall(self):
            return self.rows

    class Connection:
        def __init__(self):
            self.calls = []

        def execute(self, query, params):
            self.calls.append((query, params))
            if "conversation_flow_card" in query:
                return Result([CARD, {**CARD, "id": "malformed"}])
            if "recursive aliases" in query:
                return Result(
                    [
                        {"id": "a", "merged_into_id": None},
                        {"id": "alias", "merged_into_id": "a"},
                    ]
                )
            if "metadata_answer" in query:
                return Result(
                    [
                        {
                            "participant_id": "alias",
                            "flow_card_id": "education",
                            "kind": "single-select",
                            "answer_json": {"value": "uni"},
                        },
                        {
                            "participant_id": "alias",
                            "flow_card_id": "malformed",
                            "kind": "single-select",
                            "answer_json": "invalid JSON must be decoded inside per-card boundary",
                        },
                    ]
                )
            return Result([])

    conn = Connection()
    (output,) = load_card_outputs(
        conn, organization_id="org", conversation_id="conv", participant_ids=["a"]
    )
    assert output["participantCount"] == 1 and output["answeredCount"] == 1
    assert len(conn.calls) == 4
    for query, params in conn.calls:
        if "metadata_answer" in query or "conversation_card_submission" in query:
            assert params[-1] == ["education", "malformed"]
        if "conversation_card_submission" in query:
            assert "subject_id = any(%s)" in query
        assert "org" in params
        if "recursive aliases" not in query:
            assert params[:2] == ("org", "conv")


@pytest.mark.parametrize("purpose", ["canonical", "report", "exploratory"])
def test_projection_is_inserted_before_ready_and_publication_for_every_purpose(
    monkeypatch, purpose
):
    from analysis_worker import persist

    class Connection:
        def __init__(self):
            self.calls = []

        def execute(self, query, params=None):
            self.calls.append((query, params))

        def commit(self):
            self.calls.append(("commit", None))

    class Raw:
        def model_dump(self, **kwargs):
            return {}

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
    monkeypatch.setattr(persist, "flatten_clustering_result", lambda raw: flat)
    monkeypatch.setattr(persist, "_insert_artifact", lambda *args, **kwargs: "artifact")
    monkeypatch.setattr(persist, "_close_or_reopen", lambda *args, **kwargs: None)
    monkeypatch.setattr(
        persist, "_close_or_reopen_report", lambda *args, **kwargs: None
    )
    monkeypatch.setattr(
        persist,
        "_advance_canonical_publication",
        lambda conn, **kwargs: conn.execute("publish"),
    )

    def advance_report(conn, **kwargs):
        conn.execute("publish")
        return {"activated": True}

    monkeypatch.setattr(persist, "_advance_report_publication", advance_report)
    participants = [Participant("a"), Participant("alias", "a"), Participant("sparse")]
    snapshot = build_snapshot(
        participants=participants,
        source_evidence=[],
        votes=[StoredVote("v", "a", "s", "agree", datetime.now(timezone.utc), 1)],
        vote_version_cutoff=1,
        analysis_input_version_cutoff=1,
    )
    outputs = aggregate_card_outputs(
        participant_ids=snapshot.participant_ids,
        participants=participants,
        cards=[CARD, {**CARD, "id": "conflicted"}],
        answers=[
            answer("a"),
            answer("a", card="conflicted"),
            answer("alias", "school", card="conflicted"),
        ],
    )
    assert snapshot.participant_ids == ("a", "sparse")
    assert len(snapshot.votes) == 1
    flat["summary"].update(
        participantCount=len(snapshot.participant_ids),
        voteCount=len(snapshot.votes),
        statementCount=1,
    )
    (output,) = outputs
    assert output["card"]["id"] == "education"
    assert output["participantCount"] == 2
    extras = {}
    if purpose == "report":
        extras = {
            "report_id": "report",
            "report_configuration_revision": 1,
            "configuration_sha256": "hash",
        }
    if purpose == "exploratory":
        extras = {
            "exploratory_run_id": "run",
            "configuration_sha256": "hash",
            "delete_after": 100,
        }
    conn = Connection()
    result = persist._publish_result(
        conn,
        raw=Raw(),
        organization_id="org",
        conversation_id="conv",
        request={"publication_generation": 1},
        job_id="job",
        attempt_id="attempt",
        target_input=1,
        target_vote=1,
        purpose=purpose,
        card_outputs=outputs,
        **extras,
    )
    insert = next(
        i
        for i, (q, _) in enumerate(conn.calls)
        if "insert into cluster_result_card_output" in q
    )
    ready = next(
        i
        for i, (q, _) in enumerate(conn.calls)
        if "update analysis_result set status = 'ready'" in q
    )
    assert insert < ready < len(conn.calls) - 1
    params = conn.calls[insert][1]
    assert params[:4] == ("org", "conv", result["resultId"], "education")
    assert json.loads(params[4]) == output
    assert conn.calls[-1][0] == "commit"
    assert result["status"] == "succeeded"
    assert (
        len([q for q, _ in conn.calls if "insert into cluster_result_card_output" in q])
        == 1
    )
    assert not any("conflicted" in str(params) for _, params in conn.calls)
    if purpose == "exploratory":
        assert any(
            "insert into conversation_exploratory_analysis_run_result" in q
            for q, _ in conn.calls
        )
    else:
        assert any(q == "publish" for q, _ in conn.calls)
