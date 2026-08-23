"""Read-only local verification for source cohorts and statement weighting.

This command intentionally has no persistence imports. It runs the same snapshot and
numerical code as the Hatchet worker inside a read-only Postgres transaction and emits
only compact JSON diagnostics.
"""

from __future__ import annotations

import argparse
import itertools
import json
import math
import os
import sys
from datetime import datetime
from pathlib import Path
from typing import Any

import psycopg
from psycopg.rows import dict_row

from analysis_worker.algorithm import run_clustering
from analysis_worker.contracts import ClusteringInput, StatementWeight, Vote, VoteValue
from analysis_worker.snapshot import Snapshot, load_snapshot

VERIFY_ALGORITHM_VERSION = "local-verification"


def _load_local_database_url() -> str:
    configured = os.environ.get("ORGANIZATION_DATABASE_URL")
    if configured:
        return configured

    env_path = Path(__file__).resolve().parents[4] / ".dev.vars"
    if env_path.exists():
        for raw_line in env_path.read_text().splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            if key.strip() == "ORGANIZATION_DATABASE_URL":
                return value.strip().strip("'\"")
    raise RuntimeError(
        "ORGANIZATION_DATABASE_URL is required (or must be present in .dev.vars)."
    )


def _parse_statement_weight(raw: str) -> StatementWeight:
    statement_id, separator, value = raw.rpartition("=")
    if not separator or not statement_id:
        raise argparse.ArgumentTypeError("Expected STATEMENT_ID=WEIGHT.")
    try:
        return StatementWeight(statement_id=statement_id, weight=float(value))
    except ValueError as error:
        raise argparse.ArgumentTypeError(str(error)) from error


def _publication(
    conn: psycopg.Connection, organization_id: str, conversation_id: str
) -> Any:
    row = conn.execute(
        """
        select active_result_id, revision
        from conversation_analysis_publication
        where organization_id = %s and conversation_id = %s
        """,
        (organization_id, conversation_id),
    ).fetchone()
    return dict(row) if row else None


def _snapshot_votes(snapshot: Snapshot) -> list[Vote]:
    return [
        Vote(
            participant_id=vote.participant_id,
            statement_id=vote.statement_id,
            value=VoteValue(vote.value),
            cast_at=vote.cast_at,
        )
        for vote in snapshot.votes
    ]


def _run(
    snapshot: Snapshot,
    *,
    organization_id: str,
    conversation_id: str,
    weights: list[StatementWeight],
    cluster_count: int | None,
):
    return run_clustering(
        ClusteringInput(
            job_id="local-verification",
            organization_id=organization_id,
            conversation_id=conversation_id,
            vote_version=max((vote.vote_version for vote in snapshot.votes), default=1),
            algorithm_version=VERIFY_ALGORITHM_VERSION,
            votes=_snapshot_votes(snapshot),
            statement_weights=weights,
            specific_cluster_count=cluster_count,
        )
    )


def _participant_rows(result: Any) -> dict[str, tuple[str, float, float]]:
    return {
        participant.participant_id: (
            participant.cluster_name,
            participant.x,
            participant.y,
        )
        for center in result.centers
        for participant in center.participants
    }


def _best_label_change_count(
    baseline: dict[str, tuple[str, float, float]],
    weighted: dict[str, tuple[str, float, float]],
) -> int | None:
    baseline_labels = sorted({row[0] for row in baseline.values()})
    weighted_labels = sorted({row[0] for row in weighted.values()})
    if len(baseline_labels) != len(weighted_labels):
        return None
    return min(
        sum(
            baseline[participant_id][0] != mapping[weighted[participant_id][0]]
            for participant_id in baseline
        )
        for permutation in itertools.permutations(baseline_labels)
        for mapping in [dict(zip(weighted_labels, permutation, strict=True))]
    )


def _count_clustered_votes(result: Any) -> int:
    return sum(
        statement.agreement_count + statement.disagreement_count + statement.skip_count
        for center in result.centers
        for statement in center.statements
    )


def _assert_finite_numbers(value: Any, path: str = "result") -> None:
    if isinstance(value, float) and not math.isfinite(value):
        raise AssertionError(f"Non-finite number at {path}.")
    if isinstance(value, dict):
        for key, child in value.items():
            _assert_finite_numbers(child, f"{path}.{key}")
    elif isinstance(value, list):
        for index, child in enumerate(value):
            _assert_finite_numbers(child, f"{path}[{index}]")


def _source_diagnostics(
    conn: psycopg.Connection,
    *,
    organization_id: str,
    conversation_id: str,
    source_ids: list[str],
    snapshot: Snapshot,
) -> dict[str, Any]:
    if not source_ids:
        return {
            "selectedSourceIds": [],
            "selectedSourceVoteCount": None,
            "offSourceVoteCount": None,
            "rawEvidenceParticipantsByKind": {},
        }

    existing = conn.execute(
        """
        select id from organization_source
        where organization_id = %s and id = any(%s)
        """,
        (organization_id, source_ids),
    ).fetchall()
    found = {str(row["id"]) for row in existing}
    missing = sorted(set(source_ids) - found)
    if missing:
        raise ValueError("Unknown source IDs: " + ", ".join(missing))

    evidence = conn.execute(
        """
        select kind, count(distinct participant_id)::int as participants
        from (
            select 'participant-attribution' as kind, participant_id
            from conversation_participant_attribution
            where organization_id = %s and conversation_id = %s and source_id = any(%s)
            union all
            select 'card-submission' as kind, participant_id
            from conversation_card_submission
            where organization_id = %s and conversation_id = %s and source_id = any(%s)
            union all
            select 'participant-statement' as kind, participant_id
            from statement
            where organization_id = %s and conversation_id = %s
              and participant_id is not null and source_id = any(%s)
        ) evidence
        group by kind
        order by kind
        """,
        (
            organization_id,
            conversation_id,
            source_ids,
            organization_id,
            conversation_id,
            source_ids,
            organization_id,
            conversation_id,
            source_ids,
        ),
    ).fetchall()

    vote_ids = [vote.vote_id for vote in snapshot.votes]
    if vote_ids:
        provenance = conn.execute(
            """
            select
                count(*) filter (where cs.source_id = any(%s))::int as selected_source_votes,
                count(*) filter (
                    where cs.source_id is null or not (cs.source_id = any(%s))
                )::int as off_source_votes
            from vote v
            left join conversation_card_submission cs
              on cs.organization_id = v.organization_id
             and cs.conversation_id = v.conversation_id
             and cs.id = v.idempotency_key
            where v.organization_id = %s and v.conversation_id = %s and v.id = any(%s)
            """,
            (source_ids, source_ids, organization_id, conversation_id, vote_ids),
        ).fetchone()
    else:
        provenance = {"selected_source_votes": 0, "off_source_votes": 0}

    return {
        "selectedSourceIds": source_ids,
        "selectedSourceVoteCount": int(provenance["selected_source_votes"]),
        "offSourceVoteCount": int(provenance["off_source_votes"]),
        "rawEvidenceParticipantsByKind": {
            str(row["kind"]): int(row["participants"]) for row in evidence
        },
    }


def _verify(args: argparse.Namespace) -> dict[str, Any]:
    with psycopg.connect(_load_local_database_url(), row_factory=dict_row) as conn:
        conn.read_only = True
        with conn.transaction():
            read_only = conn.execute("show transaction_read_only").fetchone()
            if not read_only or read_only["transaction_read_only"] != "on":
                raise RuntimeError("Verification requires a read-only transaction.")

            conversation = conn.execute(
                """
                select vote_version, analysis_input_version
                from conversation
                where organization_id = %s and id = %s
                """,
                (args.organization_id, args.conversation_id),
            ).fetchone()
            if not conversation:
                raise ValueError("Conversation not found in the selected organization.")

            publication_before = _publication(
                conn, args.organization_id, args.conversation_id
            )
            snapshot = load_snapshot(
                conn,
                organization_id=args.organization_id,
                conversation_id=args.conversation_id,
                source_ids=args.source_id,
                vote_version_cutoff=int(conversation["vote_version"]),
                analysis_input_version_cutoff=int(
                    conversation["analysis_input_version"]
                ),
            )
            source_diagnostics = _source_diagnostics(
                conn,
                organization_id=args.organization_id,
                conversation_id=args.conversation_id,
                source_ids=args.source_id,
                snapshot=snapshot,
            )

            baseline = _run(
                snapshot,
                organization_id=args.organization_id,
                conversation_id=args.conversation_id,
                weights=[],
                cluster_count=args.cluster_count,
            )
            explicit_ones = _run(
                snapshot,
                organization_id=args.organization_id,
                conversation_id=args.conversation_id,
                weights=[
                    StatementWeight(statement_id=item.statement_id, weight=1.0)
                    for item in args.statement_weight
                ],
                cluster_count=args.cluster_count,
            )
            weighted = _run(
                snapshot,
                organization_id=args.organization_id,
                conversation_id=args.conversation_id,
                weights=args.statement_weight,
                cluster_count=args.cluster_count,
            )

            baseline_rows = _participant_rows(baseline)
            explicit_one_rows = _participant_rows(explicit_ones)
            explicit_one_coordinate_delta = max(
                (
                    max(
                        abs(
                            baseline_rows[participant_id][1]
                            - explicit_one_rows[participant_id][1]
                        ),
                        abs(
                            baseline_rows[participant_id][2]
                            - explicit_one_rows[participant_id][2]
                        ),
                    )
                    for participant_id in baseline_rows
                ),
                default=0.0,
            )
            if (
                explicit_one_coordinate_delta > 1e-12
                or _best_label_change_count(baseline_rows, explicit_one_rows) != 0
            ):
                raise AssertionError("Explicit weight 1.0 changed clustering output.")
            _assert_finite_numbers(baseline.model_dump(mode="json"), "baseline")
            _assert_finite_numbers(
                explicit_ones.model_dump(mode="json"), "explicitOnes"
            )
            _assert_finite_numbers(weighted.model_dump(mode="json"), "weighted")
            if _count_clustered_votes(baseline) != baseline.vote_count:
                raise AssertionError(
                    "Baseline cluster aggregates do not cover raw clustered votes."
                )
            if _count_clustered_votes(weighted) != weighted.vote_count:
                raise AssertionError(
                    "Weighted cluster aggregates do not cover raw clustered votes."
                )

            weighted_rows = _participant_rows(weighted)
            max_coordinate_delta = max(
                (
                    max(
                        abs(
                            baseline_rows[participant_id][1]
                            - weighted_rows[participant_id][1]
                        ),
                        abs(
                            baseline_rows[participant_id][2]
                            - weighted_rows[participant_id][2]
                        ),
                    )
                    for participant_id in baseline_rows
                ),
                default=0.0,
            )
            if args.statement_weight and max_coordinate_delta == 0:
                raise AssertionError(
                    "Configured statement weights did not affect eligible PCA coordinates."
                )

            publication_after = _publication(
                conn, args.organization_id, args.conversation_id
            )
            if publication_after != publication_before:
                raise AssertionError(
                    "Canonical publication changed during read-only verification."
                )

            return {
                "verifiedAt": datetime.now().astimezone().isoformat(),
                "organizationId": args.organization_id,
                "conversationId": args.conversation_id,
                "cutoff": {
                    "voteVersion": int(conversation["vote_version"]),
                    "analysisInputVersion": int(conversation["analysis_input_version"]),
                },
                "sourceSelection": {
                    **source_diagnostics,
                    "selectedCanonicalParticipants": len(snapshot.participant_ids),
                    "effectiveVotes": len(snapshot.votes),
                },
                "weights": [
                    item.model_dump(by_alias=True) for item in args.statement_weight
                ],
                "baseline": {
                    "participantsClustered": baseline.participants_clustered,
                    "votesClustered": baseline.vote_count,
                    "statementsClustered": baseline.statement_count,
                    "clusterCount": len(baseline.centers),
                },
                "weighted": {
                    "participantsClustered": weighted.participants_clustered,
                    "votesClustered": weighted.vote_count,
                    "statementsClustered": weighted.statement_count,
                    "clusterCount": len(weighted.centers),
                    "maxCoordinateDelta": max_coordinate_delta,
                    "participantClusterChangesAfterLabelMatching": _best_label_change_count(
                        baseline_rows, weighted_rows
                    ),
                },
                "checks": {
                    "explicitOneWeightsMatchBaseline": True,
                    "rawVoteAggregatesRemainIntegral": True,
                    "allNumbersFinite": True,
                    "weightsAffectCoordinates": (
                        max_coordinate_delta > 0 if args.statement_weight else None
                    ),
                    "canonicalPublicationUnchanged": True,
                    "transactionReadOnly": True,
                },
                "canonicalPublication": publication_before,
            }


def _parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--organization-id", required=True)
    parser.add_argument("--conversation-id", required=True)
    parser.add_argument("--source-id", action="append", default=[])
    parser.add_argument(
        "--statement-weight",
        action="append",
        default=[],
        type=_parse_statement_weight,
        metavar="STATEMENT_ID=WEIGHT",
    )
    parser.add_argument("--cluster-count", type=int, choices=(2, 3, 4))
    return parser


def main() -> None:
    try:
        print(json.dumps(_verify(_parser().parse_args()), indent=2, sort_keys=True))
    except Exception as error:
        print(f"analysis verification failed: {error}", file=sys.stderr)
        raise SystemExit(1) from error


if __name__ == "__main__":
    main()
