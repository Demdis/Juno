"""Frozen vote snapshot selection for canonical and source-cohort analysis.

The core functions in this module are database independent.  The loader deliberately
reads immutable provenance without joining current source or statement status: source
membership is historical evidence, while the exported votes are the complete set of
effective votes belonging to the selected canonical participants.
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Protocol


class SnapshotIntegrityError(ValueError):
    """The stored identity or vote graph cannot produce an unambiguous snapshot."""


class MergeCycleError(SnapshotIntegrityError):
    """A participant merge chain contains a cycle."""


class MissingMergeTargetError(SnapshotIntegrityError):
    """A participant merge references a participant that was not loaded."""


class MissingParticipantError(SnapshotIntegrityError):
    """Conversation evidence references a participant that was not loaded."""


class DuplicateEffectiveVoteError(SnapshotIntegrityError):
    """Two effective votes resolve to the same canonical participant and statement."""


@dataclass(frozen=True, slots=True)
class Participant:
    participant_id: str
    merged_into_id: str | None = None


@dataclass(frozen=True, slots=True)
class SourceEvidence:
    participant_id: str
    source_id: str
    kind: str = "unspecified"


@dataclass(frozen=True, slots=True)
class StoredVote:
    vote_id: str
    participant_id: str
    statement_id: str
    value: str
    cast_at: datetime
    vote_version: int
    invalidation_analysis_input_version: int | None = None


@dataclass(frozen=True, slots=True)
class SnapshotVote:
    vote_id: str
    participant_id: str
    statement_id: str
    value: str
    cast_at: datetime
    vote_version: int


@dataclass(frozen=True, slots=True)
class Snapshot:
    """Canonical participants and effective votes selected for one conversation."""

    participant_ids: tuple[str, ...]
    votes: tuple[SnapshotVote, ...]


class _Result(Protocol):
    def fetchall(self) -> Sequence[Mapping[str, Any]]: ...


class SnapshotConnection(Protocol):
    def execute(self, query: str, params: Sequence[Any]) -> _Result: ...


def resolve_merge_roots(participants: Iterable[Participant]) -> dict[str, str]:
    """Resolve every participant alias to its terminal merge root.

    Resolution is intentionally performed in Python rather than with an unbounded SQL
    recursive walk so cycles and missing targets are reported as integrity failures.
    """

    targets: dict[str, str | None] = {}
    for participant in participants:
        previous = targets.get(participant.participant_id)
        if (
            participant.participant_id in targets
            and previous != participant.merged_into_id
        ):
            raise SnapshotIntegrityError(
                f"Conflicting merge targets for participant {participant.participant_id!r}."
            )
        targets[participant.participant_id] = participant.merged_into_id

    roots: dict[str, str] = {}
    for start in sorted(targets):
        if start in roots:
            continue
        path: list[str] = []
        positions: dict[str, int] = {}
        current = start
        while current not in roots:
            if current not in targets:
                referrer = path[-1] if path else start
                raise MissingMergeTargetError(
                    f"Participant {referrer!r} merges into missing participant {current!r}."
                )
            if current in positions:
                cycle = path[positions[current] :] + [current]
                raise MergeCycleError("Participant merge cycle: " + " -> ".join(cycle))
            positions[current] = len(path)
            path.append(current)
            target = targets[current]
            if target is None:
                root = current
                break
            current = target
        else:
            root = roots[current]

        for participant_id in path:
            roots[participant_id] = root

    return roots


def is_vote_effective(
    vote: StoredVote,
    *,
    vote_version_cutoff: int,
    analysis_input_version_cutoff: int,
) -> bool:
    """Return whether a vote belongs to the frozen analysis input.

    Invalidation version zero is legacy/unversioned evidence and is therefore never
    historically reproducible.  A versioned invalidation only takes effect at and after
    its analysis-input version.
    """

    if vote.vote_version > vote_version_cutoff:
        return False
    invalidated_at = vote.invalidation_analysis_input_version
    if invalidated_at is None:
        return True
    if invalidated_at == 0:
        return False
    return invalidated_at > analysis_input_version_cutoff


def build_snapshot(
    *,
    participants: Iterable[Participant],
    source_evidence: Iterable[SourceEvidence],
    votes: Iterable[StoredVote],
    source_ids: Iterable[str] = (),
    vote_version_cutoff: int,
    analysis_input_version_cutoff: int,
) -> Snapshot:
    """Select a canonical or source-cohort snapshot from pre-scoped records.

    All inputs must already be scoped to one organization and conversation.  Empty
    ``source_ids`` selects every canonical participant represented by those records.
    Otherwise, source evidence on any merged alias selects that alias's root.  Vote
    provenance is not considered after membership has been selected.
    """

    if vote_version_cutoff < 0:
        raise ValueError("vote_version_cutoff must be non-negative")
    if analysis_input_version_cutoff < 0:
        raise ValueError("analysis_input_version_cutoff must be non-negative")

    participant_rows = tuple(participants)
    evidence_rows = tuple(source_evidence)
    vote_rows = tuple(votes)
    roots = resolve_merge_roots(participant_rows)

    # Validate every conversation reference even when a source filter would otherwise
    # hide it.  Corrupt identity data must not produce a plausible partial snapshot.
    for evidence in evidence_rows:
        if evidence.participant_id not in roots:
            raise MissingParticipantError(
                f"Source evidence references missing participant {evidence.participant_id!r}."
            )
    for vote in vote_rows:
        if vote.participant_id not in roots:
            raise MissingParticipantError(
                f"Vote {vote.vote_id!r} references missing participant {vote.participant_id!r}."
            )

    selected_sources = frozenset(source_ids)
    if selected_sources:
        selected = {
            roots[evidence.participant_id]
            for evidence in evidence_rows
            if evidence.source_id in selected_sources
        }
    else:
        selected = set(roots.values())

    effective: list[SnapshotVote] = []
    vote_keys: dict[tuple[str, str], str] = {}
    for vote in vote_rows:
        canonical_id = roots[vote.participant_id]
        if canonical_id not in selected or not is_vote_effective(
            vote,
            vote_version_cutoff=vote_version_cutoff,
            analysis_input_version_cutoff=analysis_input_version_cutoff,
        ):
            continue
        key = (canonical_id, vote.statement_id)
        previous_vote_id = vote_keys.get(key)
        if previous_vote_id is not None:
            raise DuplicateEffectiveVoteError(
                "Duplicate effective votes for canonical participant "
                f"{canonical_id!r} and statement {vote.statement_id!r}: "
                f"{previous_vote_id!r}, {vote.vote_id!r}."
            )
        vote_keys[key] = vote.vote_id
        effective.append(
            SnapshotVote(
                vote_id=vote.vote_id,
                participant_id=canonical_id,
                statement_id=vote.statement_id,
                value=vote.value,
                cast_at=vote.cast_at,
                vote_version=vote.vote_version,
            )
        )

    effective.sort(key=lambda vote: (vote.vote_version, vote.vote_id))
    return Snapshot(participant_ids=tuple(sorted(selected)), votes=tuple(effective))


# Each seed relation is tenant- and conversation-scoped.  The recursive branch only
# follows merge targets within the same organization; it cannot introduce a root from
# another tenant.  UNION (rather than UNION ALL) makes the SQL finite even for corrupt
# cycles, which the core resolver then reports precisely.
_CANONICAL_PARTICIPANTS_SQL = """
with recursive participant_chain (participant_id, merged_into_id) as (
    select p.id, p.merged_into_id
    from participant p
    join (
        select distinct v.participant_id
        from vote v
        where v.organization_id = %s and v.conversation_id = %s
    ) voters on voters.participant_id = p.id
    where p.organization_id = %s
    union
    select target.id, target.merged_into_id
    from participant target
    join participant_chain chain on chain.merged_into_id = target.id
    where target.organization_id = %s
)
select participant_id, merged_into_id
from participant_chain
"""

_COHORT_PARTICIPANTS_SQL = """
with recursive conversation_aliases (participant_id) as (
    select v.participant_id
    from vote v
    where v.organization_id = %s and v.conversation_id = %s
    union
    select a.participant_id
    from conversation_participant_attribution a
    where a.organization_id = %s and a.conversation_id = %s and a.source_id = any(%s)
    union
    select cs.participant_id
    from conversation_card_submission cs
    where cs.organization_id = %s and cs.conversation_id = %s and cs.source_id = any(%s)
    union
    select s.participant_id
    from statement s
    where s.organization_id = %s and s.conversation_id = %s
      and s.participant_id is not null and s.source_id = any(%s)
), participant_chain (participant_id, merged_into_id) as (
    select p.id, p.merged_into_id
    from participant p
    join conversation_aliases ca on ca.participant_id = p.id
    where p.organization_id = %s
    union
    select target.id, target.merged_into_id
    from participant target
    join participant_chain chain on chain.merged_into_id = target.id
    where target.organization_id = %s
)
select participant_id, merged_into_id
from participant_chain
"""

_SOURCE_EVIDENCE_SQL = """
select a.participant_id, a.source_id, 'participant-attribution' as kind
from conversation_participant_attribution a
where a.organization_id = %s and a.conversation_id = %s and a.source_id = any(%s)
union all
select cs.participant_id, cs.source_id, 'card-submission' as kind
from conversation_card_submission cs
where cs.organization_id = %s and cs.conversation_id = %s and cs.source_id = any(%s)
union all
select s.participant_id, s.source_id, 'participant-statement' as kind
from statement s
where s.organization_id = %s and s.conversation_id = %s
  and s.participant_id is not null and s.source_id = any(%s)
"""

_VOTES_SQL = """
select v.id as vote_id, v.participant_id, v.statement_id, v.value,
       v.cast_at, v.vote_version,
       i.analysis_input_version as invalidation_analysis_input_version
from vote v
left join vote_invalidation i
  on i.organization_id = v.organization_id
 and i.conversation_id = v.conversation_id
 and i.vote_id = v.id
where v.organization_id = %s
  and v.conversation_id = %s
  and v.vote_version <= %s
"""


def load_snapshot(
    conn: SnapshotConnection,
    *,
    organization_id: str,
    conversation_id: str,
    source_ids: Iterable[str] = (),
    vote_version_cutoff: int,
    analysis_input_version_cutoff: int,
) -> Snapshot:
    """Load scoped records from Postgres and build a frozen snapshot.

    The caller owns the connection and transaction, allowing canonical and future cohort
    workflows to freeze request metadata and snapshot reads in the same transaction.
    """

    if not organization_id or not conversation_id:
        raise ValueError("organization_id and conversation_id are required")

    selected_source_ids = tuple(source_ids)
    source_id_parameter = list(selected_source_ids)
    if selected_source_ids:
        participant_rows = conn.execute(
            _COHORT_PARTICIPANTS_SQL,
            (
                organization_id,
                conversation_id,
                organization_id,
                conversation_id,
                source_id_parameter,
                organization_id,
                conversation_id,
                source_id_parameter,
                organization_id,
                conversation_id,
                source_id_parameter,
                organization_id,
                organization_id,
            ),
        ).fetchall()
        evidence_rows = conn.execute(
            _SOURCE_EVIDENCE_SQL,
            (
                organization_id,
                conversation_id,
                source_id_parameter,
                organization_id,
                conversation_id,
                source_id_parameter,
                organization_id,
                conversation_id,
                source_id_parameter,
            ),
        ).fetchall()
    else:
        participant_rows = conn.execute(
            _CANONICAL_PARTICIPANTS_SQL,
            (organization_id, conversation_id, organization_id, organization_id),
        ).fetchall()
        evidence_rows = []
    vote_rows = conn.execute(
        _VOTES_SQL, (organization_id, conversation_id, vote_version_cutoff)
    ).fetchall()

    return build_snapshot(
        participants=(
            Participant(
                participant_id=str(row["participant_id"]),
                merged_into_id=(
                    str(row["merged_into_id"])
                    if row["merged_into_id"] is not None
                    else None
                ),
            )
            for row in participant_rows
        ),
        source_evidence=(
            SourceEvidence(
                participant_id=str(row["participant_id"]),
                source_id=str(row["source_id"]),
                kind=str(row["kind"]),
            )
            for row in evidence_rows
        ),
        votes=(
            StoredVote(
                vote_id=str(row["vote_id"]),
                participant_id=str(row["participant_id"]),
                statement_id=str(row["statement_id"]),
                value=str(row["value"]),
                cast_at=_coerce_datetime(row["cast_at"]),
                vote_version=int(row["vote_version"]),
                invalidation_analysis_input_version=(
                    int(row["invalidation_analysis_input_version"])
                    if row["invalidation_analysis_input_version"] is not None
                    else None
                ),
            )
            for row in vote_rows
        ),
        source_ids=selected_source_ids,
        vote_version_cutoff=vote_version_cutoff,
        analysis_input_version_cutoff=analysis_input_version_cutoff,
    )


def _coerce_datetime(value: Any) -> datetime:
    if isinstance(value, datetime):
        return value
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return datetime.fromtimestamp(value / 1000, tz=timezone.utc)
    raise TypeError(
        f"cast_at must be a datetime or epoch milliseconds, got {type(value).__name__}"
    )


# A descriptive alias for callers that treat selection as the core operation.
select_snapshot = build_snapshot


__all__ = [
    "DuplicateEffectiveVoteError",
    "MergeCycleError",
    "MissingMergeTargetError",
    "MissingParticipantError",
    "Participant",
    "Snapshot",
    "SnapshotIntegrityError",
    "SnapshotVote",
    "SourceEvidence",
    "StoredVote",
    "build_snapshot",
    "is_vote_effective",
    "load_snapshot",
    "resolve_merge_roots",
    "select_snapshot",
]
