"""Privacy-safe, result-frozen card projections, independent of output opt-in.

The cohort is Snapshot.participant_ids, NOT the sparse clustering assignments. No
respondent evidence or Other text is returned. Ambiguous or malformed card evidence
omits only that card's projection, never the underlying analysis result.
"""

from __future__ import annotations

import json
from collections.abc import Mapping, Sequence
from typing import Any

from analysis_worker.snapshot import (
    CardAnswer,
    Participant,
    SnapshotConnection,
    resolve_merge_roots,
)

SUPPORTED_KINDS = ("single-select", "multiple-select", "rating", "agreement")


class CardProjectionUnavailable(ValueError):
    """This card cannot safely be projected; identity/cohort/DB errors are separate."""


def _object(value: Any) -> Mapping[str, Any]:
    if isinstance(value, str):
        try:
            value = json.loads(value)
        except json.JSONDecodeError as error:
            raise CardProjectionUnavailable("Malformed card JSON.") from error
    if not isinstance(value, Mapping):
        raise CardProjectionUnavailable("Card evidence must be an object.")
    return value


def _integer(value: Any) -> int:
    if type(value) is not int:
        raise CardProjectionUnavailable("Expected an integer.")
    return value


def _text(value: Any, minimum: int, maximum: int) -> str:
    # Match canonical JS string bounds, including astral characters (UTF-16 units).
    if (
        not isinstance(value, str)
        or not minimum
        <= len(value.encode("utf-16-le", errors="surrogatepass")) // 2
        <= maximum
    ):
        raise CardProjectionUnavailable("Malformed descriptor text.")
    return value


def _choices(card: Mapping[str, Any]) -> tuple[dict[str, Any], dict[str, Any] | None]:
    config = _object(card.get("config"))
    kind = card.get("kind")
    number = _integer(card.get("number"))
    prompt = _text(config.get("prompt"), 1, 2000)
    if number < 1:
        raise CardProjectionUnavailable("Malformed card descriptor.")
    descriptor = {"id": card["id"], "number": number, "kind": kind, "prompt": prompt}
    rating = None
    if kind in ("single-select", "multiple-select"):
        options = config.get("options")
        if not isinstance(options, list) or not 1 <= len(options) <= 100:
            raise CardProjectionUnavailable("Missing categorical options.")
        choices = []
        for option in options:
            if (
                not isinstance(option, Mapping)
                or not isinstance(option.get("value"), str)
                or not isinstance(option.get("label"), str)
            ):
                raise CardProjectionUnavailable("Malformed categorical option.")
            choices.append(
                {
                    "value": _text(option["value"], 1, 200),
                    "label": _text(option["label"], 1, 500),
                }
            )
        if len({o["value"] for o in choices}) != len(choices):
            raise CardProjectionUnavailable("Ambiguous categorical options.")
    elif kind == "agreement":
        choices = [{"value": v, "label": v} for v in ("agree", "disagree", "skip")]
    elif kind == "rating":
        low, high = _integer(config.get("min")), _integer(config.get("max"))
        if not 0 <= low <= 10 or not 1 <= high <= 10 or high < low:
            raise CardProjectionUnavailable("Invalid rating scale.")
        choices = [{"value": str(v), "label": str(v)} for v in range(low, high + 1)]
        rating = {"min": low, "max": high, "count": 0, "sum": 0, "mean": None}
        for key in ("lowLabel", "highLabel"):
            if key in config:
                descriptor[key] = _text(config[key], 0, 2000)
    else:
        raise CardProjectionUnavailable("Unsupported card kind.")
    descriptor["choices"] = choices
    return descriptor, rating


def _answer_signature(
    answer: CardAnswer, kind: str, choices: set[str]
) -> tuple[frozenset[str], bool]:
    """Aggregate equivalence only: option sets and Other presence, never raw text."""
    if answer.kind != kind:
        raise CardProjectionUnavailable("Stored answer kind differs from card.")
    data = _object(answer.answer)
    other_text = data.get("otherText")
    if other_text is not None and not isinstance(other_text, str):
        raise CardProjectionUnavailable("Malformed Other evidence.")
    other = isinstance(other_text, str) and bool(other_text.strip())
    if kind == "multiple-select":
        values = data.get("values")
        if not isinstance(values, list) or any(not isinstance(v, str) for v in values):
            raise CardProjectionUnavailable("Malformed multiselect answer.")
        tokens = frozenset(values)
    else:
        if "value" not in data:
            raise CardProjectionUnavailable("Missing scalar answer.")
        value = data["value"]
        if value is None:
            if kind == "agreement":
                raise CardProjectionUnavailable(
                    "Agreement requires agree, disagree or skip."
                )
            tokens = frozenset()
        elif kind == "rating":
            tokens = frozenset([str(_integer(value))])
        elif isinstance(value, str):
            tokens = frozenset([value])
        else:
            raise CardProjectionUnavailable("Malformed scalar answer.")
    if not tokens <= choices or (
        other
        and (kind in ("rating", "agreement") or (kind == "single-select" and tokens))
    ):
        raise CardProjectionUnavailable("Answer does not match card choices.")
    return tokens, other


def _aggregate_card(
    card: Mapping[str, Any],
    answers: Sequence[tuple[str, CardAnswer]],
    submitted: set[str],
    participant_count: int,
) -> dict[str, Any]:
    descriptor, rating = _choices(card)
    counts = dict.fromkeys((o["value"] for o in descriptor["choices"]), 0)
    selected: dict[str, tuple[frozenset[str], bool]] = {}
    for root, answer in answers:
        signature = _answer_signature(answer, descriptor["kind"], set(counts))
        if root in selected and selected[root] != signature:
            raise CardProjectionUnavailable("Conflicting canonical card answers.")
        selected[root] = signature
    answered = other_count = 0
    for tokens, other in selected.values():
        answered += int(bool(tokens) or other)
        other_count += int(other)
        for token in tokens:
            counts[token] += 1
        if rating is not None and tokens:
            rating["count"] += 1
            rating["sum"] += int(next(iter(tokens)))
    if rating is not None and rating["count"]:
        rating["mean"] = rating["sum"] / rating["count"]
    return {
        "schemaVersion": 1,
        "card": descriptor,
        "participantCount": participant_count,
        "submittedCount": len(submitted | selected.keys()),
        "answeredCount": answered,
        "otherCount": other_count,
        "buckets": [{"value": v, "count": n} for v, n in counts.items()],
        "rating": rating,
    }


def aggregate_card_outputs(
    *,
    participant_ids: Sequence[str],
    participants: Sequence[Participant],
    cards: Sequence[Mapping[str, Any]],
    answers: Sequence[CardAnswer],
    submissions: Sequence[Mapping[str, Any]] = (),
) -> tuple[dict[str, Any], ...]:
    """Count canonical respondents once/card; omit unsupported/identifying kinds.

    submittedCount counts accepted submission evidence or a stored metadata answer.
    answeredCount counts nonempty recognized answers (including explicit agreement
    skip and categorical Other). Neither count claims skipped/not-reached semantics.
    """
    # Identity resolution and evidence scoping stay outside the optional per-card
    # boundary. Never downgrade identity/cohort integrity or database failures.
    roots = resolve_merge_roots(participants)
    cohort = set(participant_ids)
    by_card: dict[str, list[tuple[str, CardAnswer]]] = {}
    for answer in answers:
        root = roots[answer.participant_id]
        if root in cohort:
            by_card.setdefault(answer.flow_card_id, []).append((root, answer))
    submitted: dict[str, set[str]] = {}
    for row in submissions:
        root = roots[str(row["participant_id"])]
        if root in cohort:
            submitted.setdefault(str(row["flow_card_id"]), set()).add(root)
    outputs = []
    for card in sorted(cards, key=lambda c: str(c["id"])):
        card_id = str(card["id"])
        if card.get("kind") not in SUPPORTED_KINDS:
            continue
        try:
            output = _aggregate_card(
                card,
                by_card.get(card_id, []),
                submitted.get(card_id, set()),
                len(cohort),
            )
        except CardProjectionUnavailable:
            # Omit the entire card, not just problematic respondents: retaining a
            # partial distribution would silently invent an answer-conflict policy.
            continue
        outputs.append(output)
    return tuple(outputs)


def load_card_outputs(
    conn: SnapshotConnection,
    *,
    organization_id: str,
    conversation_id: str,
    participant_ids: Sequence[str],
) -> tuple[dict[str, Any], ...]:
    """Load within the caller's repeatable-read snapshot, including reverse aliases.

    Reverse aliases supply answer evidence only; they never add cohort members.
    """
    scope = (organization_id, conversation_id)
    cards = conn.execute(
        """select id, number, kind, config from conversation_flow_card
        where organization_id = %s and conversation_id = %s and kind = any(%s)""",
        (*scope, list(SUPPORTED_KINDS)),
    ).fetchall()
    if not cards:
        return ()
    card_ids = [str(c["id"]) for c in cards]
    aliases = conn.execute(
        """with recursive aliases as (
            select id, merged_into_id from participant
            where organization_id = %s and id = any(%s)
            union
            select p.id, p.merged_into_id from participant p
            join aliases a on p.merged_into_id = a.id where p.organization_id = %s
        ) select id, merged_into_id from aliases""",
        (organization_id, list(participant_ids), organization_id),
    ).fetchall()
    alias_ids = [str(p["id"]) for p in aliases]
    answers = conn.execute(
        """select participant_id, flow_card_id, kind, answer_json from metadata_answer
        where organization_id = %s and conversation_id = %s
          and participant_id = any(%s) and flow_card_id = any(%s)""",
        (*scope, alias_ids, card_ids),
    ).fetchall()
    submissions = conn.execute(
        """select participant_id, subject_id as flow_card_id from conversation_card_submission
        where organization_id = %s and conversation_id = %s
          and subject_type = 'flow-card' and participant_id = any(%s)
          and subject_id = any(%s)""",
        (*scope, alias_ids, card_ids),
    ).fetchall()
    return aggregate_card_outputs(
        participant_ids=participant_ids,
        participants=[Participant(str(p["id"]), p["merged_into_id"]) for p in aliases],
        cards=cards,
        answers=[
            CardAnswer(
                str(a["participant_id"]),
                str(a["flow_card_id"]),
                str(a["kind"]),
                a["answer_json"],
            )
            for a in answers
        ],
        submissions=submissions,
    )
