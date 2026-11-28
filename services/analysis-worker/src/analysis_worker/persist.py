from __future__ import annotations

import hashlib
import json
import os
import urllib.error
import urllib.request
import uuid
from datetime import UTC, datetime
from typing import Any

import psycopg
from psycopg.rows import dict_row

from analysis_worker.algorithm import NotEnoughVotesError, run_clustering
from analysis_worker.contracts import ClusteringInput, StatementWeight, Vote, VoteValue
from analysis_worker.flatten import flatten_clustering_result
from analysis_worker.snapshot import CardAnswerFilter, load_snapshot

ALGORITHM_VERSION = "2026-08-a"
ALGORITHM_VERSION_ID = "algorithm_clustering_2026-08-a"
SELECTION_STRATEGY_VERSION = "cluster-rank/v1"
WINDOW_MS = 5_000
REPORT_WINDOW_MS = 60_000


def _card_answer_filters(value: Any) -> tuple[CardAnswerFilter, ...]:
    if not isinstance(value, list):
        raise TypeError("Report cardAnswerFilters must be an array.")
    filters: list[CardAnswerFilter] = []
    for item in value:
        if not isinstance(item, dict):
            raise TypeError("Report cardAnswerFilters entries must be objects.")
        if set(item) - {"flowCardId", "values", "includeOther"}:
            raise ValueError("Report cardAnswerFilters entries have unknown fields.")
        flow_card_id = item.get("flowCardId")
        values = item.get("values", [])
        include_other = item.get("includeOther", False)
        if not isinstance(flow_card_id, str) or not flow_card_id:
            raise ValueError("Report cardAnswerFilters require a flowCardId.")
        if not isinstance(values, list) or not all(
            isinstance(entry, str) and entry for entry in values
        ):
            raise ValueError(
                "Report cardAnswerFilters values must be non-empty strings."
            )
        if not isinstance(include_other, bool):
            raise TypeError("Report cardAnswerFilters includeOther must be a boolean.")
        if not values and not include_other:
            raise ValueError("Report cardAnswerFilters entries must select an answer.")
        filters.append(
            CardAnswerFilter(
                flow_card_id=flow_card_id,
                values=frozenset(values),
                include_other=include_other,
            )
        )
    if len(filters) != len({entry.flow_card_id for entry in filters}):
        raise ValueError("Report cardAnswerFilters must have unique flow card IDs.")
    return tuple(filters)


def _string_set(configuration: dict[str, Any], key: str) -> tuple[str, ...]:
    value = configuration.get(key, [])
    if not isinstance(value, list) or not all(
        isinstance(entry, str) and entry for entry in value
    ):
        raise ValueError(f"Report {key} must be an array of non-empty strings.")
    if len(value) != len(set(value)):
        raise ValueError(f"Report {key} must be unique.")
    return tuple(value)


def _report_configuration(
    configuration: Any,
) -> tuple[
    tuple[str, ...],
    tuple[str, ...],
    list[StatementWeight],
    tuple[CardAnswerFilter, ...],
]:
    if isinstance(configuration, str):
        configuration = json.loads(configuration)
    if not isinstance(configuration, dict):
        raise TypeError("Report configuration must be a JSON object.")

    source_ids = _string_set(configuration, "sourceIds")
    channels = _string_set(configuration, "channels")
    weights_value = configuration.get("statementWeights", [])
    if not isinstance(weights_value, list):
        raise TypeError("Report statementWeights must be an array.")

    weights = [StatementWeight.model_validate(value) for value in weights_value]
    # ClusteringInput also enforces uniqueness, but fail before loading a potentially
    # expensive snapshot when a stored revision is malformed.
    if len(weights) != len({weight.statement_id for weight in weights}):
        raise ValueError("Report statementWeights must have unique statement IDs.")
    card_filters = _card_answer_filters(configuration.get("cardAnswerFilters", []))
    return source_ids, channels, weights, card_filters


def _configuration_is_empty(configuration: Any) -> bool:
    source_ids, channels, weights, card_filters = _report_configuration(configuration)
    return not source_ids and not channels and not weights and not card_filters


def _row_configuration_revision(row: dict[str, Any]) -> int | None:
    value = row.get("current_configuration_revision", row.get("configuration_revision"))
    return int(value) if value is not None else None


def _row_configuration_sha256(row: dict[str, Any]) -> str:
    value = row.get("configuration_sha256", row.get("sha256"))
    if value is None:
        raise ValueError("Report configuration revision is missing its SHA-256.")
    return str(value)


def _now_ms() -> int:
    return int(datetime.now(UTC).timestamp() * 1000)


def _sha256(body: str) -> str:
    return hashlib.sha256(body.encode()).hexdigest()


def _connect() -> psycopg.Connection:
    url = os.environ.get("ORGANIZATION_DATABASE_URL")
    if not url:
        raise RuntimeError(
            "ORGANIZATION_DATABASE_URL is required for the analysis worker."
        )
    return psycopg.connect(url, row_factory=dict_row)


def _ensure_algorithm(conn: psycopg.Connection) -> None:
    configuration = "{}"
    conn.execute(
        """
        insert into analysis_algorithm_version (
            id, kind, version, publication_generation, input_schema_version,
            output_schema_version, selection_strategy_version, worker_image_digest,
            configuration, configuration_sha256
        ) values (
            %s, 'clustering', %s, 1, 1, 1, %s, 'sha256:local-analysis-worker',
            %s::jsonb, %s
        ) on conflict (id) do nothing
        """,
        (
            ALGORITHM_VERSION_ID,
            ALGORITHM_VERSION,
            SELECTION_STRATEGY_VERSION,
            configuration,
            _sha256(configuration),
        ),
    )


def process_window(
    *,
    organization_id: str,
    conversation_id: str,
    window_id: str,
    hatchet_run_id: str | None,
) -> dict[str, Any]:
    with _connect() as conn:
        conn.execute("set transaction isolation level repeatable read")
        _ensure_algorithm(conn)
        request = conn.execute(
            """
            select * from conversation_analysis_request
            where organization_id = %s and conversation_id = %s and window_id = %s
            """,
            (organization_id, conversation_id, window_id),
        ).fetchone()
        if not request or request["status"] not in ("pending", "dispatched"):
            return {"status": "ignored", "reason": "window-not-claimable"}

        eligible_at = int(request["eligible_at"] or 0)
        now = _now_ms()
        if eligible_at > now:
            return {
                "status": "ignored",
                "reason": "window-not-eligible",
                "eligibleAt": eligible_at,
            }

        target_input = int(request["target_input_version"])
        target_vote = int(request["target_vote_version"])
        claim_run_id = hatchet_run_id or f"reconciler_{window_id}"
        job_id = f"job_{organization_id}_{conversation_id}_{target_input}_{ALGORITHM_VERSION_ID}"

        existing_result = conn.execute(
            """
            select id, status from analysis_result
            where job_id = %s
            order by generated_at desc
            limit 1
            """,
            (job_id,),
        ).fetchone()
        existing_job = conn.execute(
            "select * from analysis_job where id = %s", (job_id,)
        ).fetchone()
        if (existing_result and existing_result["status"] == "ready") or (
            existing_job
            and existing_job["status"] in ("succeeded", "insufficient-data")
        ):
            _close_or_reopen(conn, request, target_input, now)
            conn.commit()
            return {
                "status": "reused",
                "jobId": job_id,
                "resultId": (existing_result or {}).get("id"),
            }

        attempt_id = f"attempt_{uuid.uuid4()}"
        latest = conn.execute(
            """
            select coalesce(max(attempt_number), 0) as n
            from analysis_job_attempt
            where job_id = %s
            """,
            (job_id,),
        ).fetchone()
        attempt_number = int(latest["n"]) + 1
        fencing = uuid.uuid4().hex + uuid.uuid4().hex

        conn.execute(
            """
            insert into analysis_job (
                id, organization_id, conversation_id, window_id, request_revision,
                analysis_input_version, source_vote_version, algorithm_version_id,
                publication_generation, purpose, status, hatchet_run_id, started_at, updated_at
            ) values (
                %s, %s, %s, %s, %s, %s, %s, %s, %s, 'canonical', 'running', %s, %s, %s
            )
            on conflict (id) do update set
                status = 'running',
                hatchet_run_id = excluded.hatchet_run_id,
                started_at = excluded.started_at,
                updated_at = excluded.updated_at,
                error_code = null,
                error_message = null,
                completed_at = null
            """,
            (
                job_id,
                organization_id,
                conversation_id,
                window_id,
                request["request_revision"],
                target_input,
                target_vote,
                ALGORITHM_VERSION_ID,
                request["publication_generation"],
                claim_run_id,
                now,
                now,
            ),
        )
        conn.execute(
            """
            insert into analysis_job_attempt (
                id, organization_id, conversation_id, job_id, attempt_number, status,
                fencing_token_sha256, lease_expires_at, claimed_at, heartbeat_at
            ) values (%s, %s, %s, %s, %s, 'active', %s, %s, %s, %s)
            """,
            (
                attempt_id,
                organization_id,
                conversation_id,
                job_id,
                attempt_number,
                _sha256(fencing),
                now + 10 * 60 * 1000,
                now,
                now,
            ),
        )
        conn.execute(
            """
            update conversation_analysis_request
            set status = 'processing',
                dispatched_at = coalesce(dispatched_at, %s),
                hatchet_run_id = coalesce(%s, hatchet_run_id),
                updated_at = %s
            where organization_id = %s and conversation_id = %s
            """,
            (now, claim_run_id, now, organization_id, conversation_id),
        )

        # Preserve the claim/job/attempt if publication fails, while rolling
        # back input artifacts and every publication write together. SQL
        # savepoints permit _publish_result's explicit success commit (unlike
        # psycopg transaction contexts) and keep the repeatable-read snapshot.
        conn.execute("savepoint analysis_publication")
        snapshot = load_snapshot(
            conn,
            organization_id=organization_id,
            conversation_id=conversation_id,
            vote_version_cutoff=target_vote,
            analysis_input_version_cutoff=target_input,
            include_card_outputs=True,
        )

        input_votes = [
            {
                "participantId": vote.participant_id,
                "statementId": vote.statement_id,
                "value": vote.value,
                "castAt": vote.cast_at.isoformat(),
                "voteVersion": vote.vote_version,
            }
            for vote in snapshot.votes
        ]
        input_body = (
            ""
            if not input_votes
            else "\n".join(json.dumps(vote) for vote in input_votes) + "\n"
        )
        input_key = f"analysis/{organization_id}/{conversation_id}/{target_input}/{ALGORITHM_VERSION}/input.ndjson"
        _insert_artifact(
            conn,
            kind="input-data",
            organization_id=organization_id,
            conversation_id=conversation_id,
            job_id=job_id,
            attempt_id=None,
            object_key=input_key,
            media_type="application/x-ndjson",
            body=input_body,
            row_count=len(input_votes),
            now=now,
        )

        votes = [
            Vote(
                participant_id=vote.participant_id,
                statement_id=vote.statement_id,
                value=VoteValue(vote.value),
                cast_at=vote.cast_at,
            )
            for vote in snapshot.votes
        ]
        try:
            raw = run_clustering(
                ClusteringInput(
                    job_id=job_id,
                    organization_id=organization_id,
                    conversation_id=conversation_id,
                    vote_version=max(target_vote, 1),
                    algorithm_version=ALGORITHM_VERSION,
                    votes=votes,
                )
            )
        except NotEnoughVotesError as error:
            _fail_job(
                conn,
                job_id,
                attempt_id,
                request,
                target_input,
                now,
                "insufficient-data",
                str(error),
            )
            conn.commit()
            return {
                "status": "insufficient-data",
                "jobId": job_id,
                "errorMessage": str(error),
            }
        except Exception as error:  # noqa: BLE001 - persist the worker's terminal failure
            _fail_job(
                conn,
                job_id,
                attempt_id,
                request,
                target_input,
                now,
                "processing-failed",
                str(error),
            )
            conn.commit()
            return {"status": "failed", "jobId": job_id, "errorMessage": str(error)}

        try:
            published = _publish_result(
                conn,
                raw=raw,
                organization_id=organization_id,
                conversation_id=conversation_id,
                request=request,
                job_id=job_id,
                attempt_id=attempt_id,
                target_input=target_input,
                target_vote=target_vote,
                card_outputs=snapshot.card_outputs,
            )
        except Exception as error:  # noqa: BLE001 - persist the worker's terminal failure
            conn.execute("rollback to savepoint analysis_publication")
            _fail_job(
                conn,
                job_id,
                attempt_id,
                request,
                target_input,
                _now_ms(),
                "processing-failed",
                str(error),
            )
            conn.commit()
            return {"status": "failed", "jobId": job_id, "errorMessage": str(error)}

        if published.get("status") == "succeeded":
            _notify_live_publication(organization_id, conversation_id)
        return published


def process_report_window(
    *,
    organization_id: str,
    conversation_id: str,
    report_id: str,
    window_id: str,
    hatchet_run_id: str | None,
) -> dict[str, Any]:
    with _connect() as conn:
        conn.execute("set transaction isolation level repeatable read")
        _ensure_algorithm(conn)
        request = conn.execute(
            """
            select * from conversation_report_analysis_request
            where organization_id = %s and conversation_id = %s
              and report_id = %s and window_id = %s
            """,
            (organization_id, conversation_id, report_id, window_id),
        ).fetchone()
        if not request or request["status"] not in ("pending", "dispatched"):
            return {"status": "ignored", "reason": "window-not-claimable"}

        eligible_at = int(request["eligible_at"] or 0)
        now = _now_ms()
        if eligible_at > now:
            return {
                "status": "ignored",
                "reason": "window-not-eligible",
                "eligibleAt": eligible_at,
            }

        target_input = int(request["target_input_version"])
        target_vote = int(request["target_vote_version"])
        configuration_revision = int(request["target_configuration_revision"])
        report = conn.execute(
            """
            select * from conversation_report
            where organization_id = %s and conversation_id = %s and id = %s
            """,
            (organization_id, conversation_id, report_id),
        ).fetchone()
        revision = _find_report_revision(
            conn,
            organization_id=organization_id,
            conversation_id=conversation_id,
            report_id=report_id,
            configuration_revision=configuration_revision,
        )
        if not report or report.get("deleted_at") is not None:
            _close_or_reopen_report(
                conn, request, target_input, configuration_revision, now
            )
            conn.commit()
            return {"status": "ignored", "reason": "report-deleted"}
        if _row_configuration_revision(report) != configuration_revision:
            _close_or_reopen_report(
                conn, request, target_input, configuration_revision, now
            )
            conn.commit()
            return {"status": "ignored", "reason": "configuration-changed"}
        if "configuration" in report and _configuration_is_empty(
            report["configuration"]
        ):
            _close_or_reopen_report(
                conn, request, target_input, configuration_revision, now
            )
            conn.commit()
            return {"status": "ignored", "reason": "configuration-empty"}
        if not revision:
            _close_or_reopen_report(
                conn, request, target_input, configuration_revision, now
            )
            conn.commit()
            return {"status": "ignored", "reason": "configuration-revision-missing"}

        try:
            source_ids, channels, statement_weights, card_filters = (
                _report_configuration(revision["configuration"])
            )
        except (TypeError, ValueError) as error:
            _close_or_reopen_report(
                conn,
                request,
                target_input,
                configuration_revision,
                now,
                "invalid-configuration",
                str(error),
            )
            conn.commit()
            return {
                "status": "failed",
                "reason": "invalid-configuration",
                "errorMessage": str(error),
            }
        if (
            not source_ids
            and not channels
            and not statement_weights
            and not card_filters
        ):
            _close_or_reopen_report(
                conn, request, target_input, configuration_revision, now
            )
            conn.commit()
            return {"status": "ignored", "reason": "configuration-empty"}

        configuration_sha256 = _row_configuration_sha256(revision)
        claim_run_id = hatchet_run_id or f"report-reconciler_{window_id}"
        identity = (
            f"{organization_id}_{conversation_id}_{report_id}_{configuration_revision}_"
            f"{target_input}_{configuration_sha256}_{ALGORITHM_VERSION_ID}"
        )
        job_id = f"job_report_{identity}"
        artifact_root = (
            f"analysis/report/{organization_id}/{conversation_id}/{report_id}/"
            f"{configuration_revision}/{configuration_sha256}/{target_input}/{ALGORITHM_VERSION}"
        )

        existing_result = conn.execute(
            """
            select id, status from analysis_result
            where job_id = %s order by generated_at desc limit 1
            """,
            (job_id,),
        ).fetchone()
        existing_job = conn.execute(
            "select * from analysis_job where id = %s", (job_id,)
        ).fetchone()
        if (existing_result and existing_result["status"] == "ready") or (
            existing_job
            and existing_job["status"] in ("succeeded", "insufficient-data")
        ):
            _close_or_reopen_report(
                conn, request, target_input, configuration_revision, now
            )
            conn.commit()
            return {
                "status": "reused",
                "jobId": job_id,
                "resultId": (existing_result or {}).get("id"),
            }

        attempt_id = f"attempt_{uuid.uuid4()}"
        latest = conn.execute(
            """
            select coalesce(max(attempt_number), 0) as n
            from analysis_job_attempt where job_id = %s
            """,
            (job_id,),
        ).fetchone()
        attempt_number = int(latest["n"]) + 1
        fencing = uuid.uuid4().hex + uuid.uuid4().hex

        conn.execute(
            """
            insert into analysis_job (
                id, organization_id, conversation_id, window_id, request_revision,
                analysis_input_version, source_vote_version, algorithm_version_id,
                publication_generation, purpose, report_id, report_configuration_revision,
                configuration_sha256, status, hatchet_run_id, started_at, updated_at
            ) values (
                %s, %s, %s, %s, %s, %s, %s, %s, %s,
                'report', %s, %s, %s, 'running', %s, %s, %s
            )
            on conflict (id) do update set
                status = 'running', hatchet_run_id = excluded.hatchet_run_id,
                started_at = excluded.started_at, updated_at = excluded.updated_at,
                error_code = null, error_message = null, completed_at = null
            """,
            (
                job_id,
                organization_id,
                conversation_id,
                window_id,
                request["request_revision"],
                target_input,
                target_vote,
                ALGORITHM_VERSION_ID,
                request["publication_generation"],
                report_id,
                configuration_revision,
                configuration_sha256,
                claim_run_id,
                now,
                now,
            ),
        )
        conn.execute(
            """
            insert into analysis_job_attempt (
                id, organization_id, conversation_id, job_id, attempt_number, status,
                fencing_token_sha256, lease_expires_at, claimed_at, heartbeat_at
            ) values (%s, %s, %s, %s, %s, 'active', %s, %s, %s, %s)
            """,
            (
                attempt_id,
                organization_id,
                conversation_id,
                job_id,
                attempt_number,
                _sha256(fencing),
                now + 10 * 60 * 1000,
                now,
                now,
            ),
        )
        conn.execute(
            """
            update conversation_report_analysis_request
            set status = 'processing', dispatched_at = coalesce(dispatched_at, %s),
                hatchet_run_id = coalesce(%s, hatchet_run_id), updated_at = %s
            where organization_id = %s and conversation_id = %s and report_id = %s
              and window_id = %s and request_revision = %s
            """,
            (
                now,
                claim_run_id,
                now,
                organization_id,
                conversation_id,
                report_id,
                window_id,
                request["request_revision"],
            ),
        )

        # As in the canonical path, retain claims but isolate all artifacts.
        conn.execute("savepoint analysis_publication")
        snapshot = load_snapshot(
            conn,
            organization_id=organization_id,
            conversation_id=conversation_id,
            source_ids=source_ids,
            channels=channels,
            card_answer_filters=card_filters,
            vote_version_cutoff=target_vote,
            analysis_input_version_cutoff=target_input,
            include_card_outputs=True,
        )
        input_votes = [
            {
                "participantId": vote.participant_id,
                "statementId": vote.statement_id,
                "value": vote.value,
                "castAt": vote.cast_at.isoformat(),
                "voteVersion": vote.vote_version,
            }
            for vote in snapshot.votes
        ]
        input_body = (
            ""
            if not input_votes
            else "\n".join(json.dumps(vote) for vote in input_votes) + "\n"
        )
        _insert_artifact(
            conn,
            kind="input-data",
            organization_id=organization_id,
            conversation_id=conversation_id,
            job_id=job_id,
            attempt_id=None,
            object_key=f"{artifact_root}/input.ndjson",
            media_type="application/x-ndjson",
            body=input_body,
            row_count=len(input_votes),
            now=now,
        )

        votes = [
            Vote(
                participant_id=vote.participant_id,
                statement_id=vote.statement_id,
                value=VoteValue(vote.value),
                cast_at=vote.cast_at,
            )
            for vote in snapshot.votes
        ]
        try:
            raw = run_clustering(
                ClusteringInput(
                    job_id=job_id,
                    organization_id=organization_id,
                    conversation_id=conversation_id,
                    vote_version=max(target_vote, 1),
                    algorithm_version=ALGORITHM_VERSION,
                    votes=votes,
                    statement_weights=statement_weights,
                )
            )
        except NotEnoughVotesError as error:
            _fail_report_job(
                conn,
                job_id,
                attempt_id,
                request,
                target_input,
                configuration_revision,
                now,
                "insufficient-data",
                str(error),
            )
            conn.commit()
            return {
                "status": "insufficient-data",
                "jobId": job_id,
                "errorMessage": str(error),
            }
        except Exception as error:  # noqa: BLE001
            _fail_report_job(
                conn,
                job_id,
                attempt_id,
                request,
                target_input,
                configuration_revision,
                now,
                "processing-failed",
                str(error),
            )
            conn.commit()
            return {"status": "failed", "jobId": job_id, "errorMessage": str(error)}

        try:
            published = _publish_result(
                conn,
                raw=raw,
                organization_id=organization_id,
                conversation_id=conversation_id,
                request=request,
                job_id=job_id,
                attempt_id=attempt_id,
                target_input=target_input,
                target_vote=target_vote,
                purpose="report",
                card_outputs=snapshot.card_outputs,
                report_id=report_id,
                report_configuration_revision=configuration_revision,
                configuration_sha256=configuration_sha256,
                artifact_root=artifact_root,
            )
        except Exception as error:  # noqa: BLE001
            conn.execute("rollback to savepoint analysis_publication")
            _fail_report_job(
                conn,
                job_id,
                attempt_id,
                request,
                target_input,
                configuration_revision,
                _now_ms(),
                "processing-failed",
                str(error),
            )
            conn.commit()
            return {"status": "failed", "jobId": job_id, "errorMessage": str(error)}

        if published.get("status") == "succeeded":
            _notify_live_publication(organization_id, conversation_id)
        return published


def _prepare_exploratory_clustering_input(
    conn: psycopg.Connection,
    *,
    organization_id: str,
    conversation_id: str,
    job_id: str,
    target_input: int,
    target_vote: int,
    source_ids: tuple[str, ...],
    statement_weights: list[StatementWeight],
    channels: tuple[str, ...] = (),
    card_filters: tuple[CardAnswerFilter, ...] = (),
    artifact_root: str,
    now: int,
    card_outputs: list[dict[str, Any]] | None = None,
) -> ClusteringInput:
    snapshot = load_snapshot(
        conn,
        organization_id=organization_id,
        conversation_id=conversation_id,
        source_ids=source_ids,
        channels=channels,
        card_answer_filters=card_filters,
        vote_version_cutoff=target_vote,
        analysis_input_version_cutoff=target_input,
        include_card_outputs=card_outputs is not None,
    )
    if card_outputs is not None:
        card_outputs.extend(snapshot.card_outputs)
    input_votes = [
        {
            "participantId": vote.participant_id,
            "statementId": vote.statement_id,
            "value": vote.value,
            "castAt": vote.cast_at.isoformat(),
            "voteVersion": vote.vote_version,
        }
        for vote in snapshot.votes
    ]
    input_body = (
        ""
        if not input_votes
        else "\n".join(json.dumps(vote) for vote in input_votes) + "\n"
    )
    _insert_artifact(
        conn,
        kind="input-data",
        organization_id=organization_id,
        conversation_id=conversation_id,
        job_id=job_id,
        attempt_id=None,
        object_key=f"{artifact_root}/input.ndjson",
        media_type="application/x-ndjson",
        body=input_body,
        row_count=len(input_votes),
        now=now,
    )
    votes = [
        Vote(
            participant_id=vote.participant_id,
            statement_id=vote.statement_id,
            value=VoteValue(vote.value),
            cast_at=vote.cast_at,
        )
        for vote in snapshot.votes
    ]
    return ClusteringInput(
        job_id=job_id,
        organization_id=organization_id,
        conversation_id=conversation_id,
        vote_version=max(target_vote, 1),
        algorithm_version=ALGORITHM_VERSION,
        votes=votes,
        statement_weights=statement_weights,
    )


def process_exploratory_run(
    *,
    run_id: str,
    hatchet_run_id: str | None,
) -> dict[str, Any]:
    with _connect() as conn:
        conn.execute("set transaction isolation level repeatable read")
        _ensure_algorithm(conn)
        now = _now_ms()
        claim_run_id = hatchet_run_id or f"exploratory-reconciler_{run_id}"
        run = conn.execute(
            """
            update conversation_exploratory_analysis_run
            set status = 'processing',
                dispatched_at = coalesce(dispatched_at, %s),
                started_at = coalesce(started_at, %s),
                hatchet_run_id = coalesce(%s, hatchet_run_id),
                updated_at = %s,
                error_code = null,
                error_message = null
            where id = %s and status in ('pending', 'dispatched')
            returning *
            """,
            (now, now, claim_run_id, now, run_id),
        ).fetchone()
        if not run:
            return {"status": "ignored", "reason": "run-not-claimable"}

        organization_id = str(run["organization_id"])
        conversation_id = str(run["conversation_id"])
        target_input = int(run["target_input_version"])
        target_vote = int(run["target_vote_version"])
        configuration_sha256 = str(run["configuration_sha256"])
        expires_at = int(run["expires_at"])
        algorithm_version_id = run.get("desired_algorithm_version_id")
        if algorithm_version_id not in (None, ALGORITHM_VERSION_ID):
            message = f"Unsupported analysis algorithm version: {algorithm_version_id}"
            _fail_exploratory_run_without_job(
                conn,
                run_id=run_id,
                now=now,
                error_code="unsupported-algorithm-version",
                error_message=message,
            )
            conn.commit()
            return {
                "status": "failed",
                "reason": "unsupported-algorithm-version",
                "errorMessage": message,
            }

        job_id = f"job_exploratory_{run_id}"
        artifact_root = (
            f"analysis/exploratory/{organization_id}/{conversation_id}/{run_id}/"
            f"{configuration_sha256}/{target_input}/{ALGORITHM_VERSION}"
        )
        attempt_id = f"attempt_{uuid.uuid4()}"
        latest = conn.execute(
            """
            select coalesce(max(attempt_number), 0) as n
            from analysis_job_attempt where job_id = %s
            """,
            (job_id,),
        ).fetchone()
        attempt_number = int(latest["n"]) + 1
        fencing = uuid.uuid4().hex + uuid.uuid4().hex

        conn.execute(
            """
            insert into analysis_job (
                id, organization_id, conversation_id, window_id, request_revision,
                analysis_input_version, source_vote_version, algorithm_version_id,
                publication_generation, purpose, exploratory_run_id, configuration_sha256,
                status, hatchet_run_id, started_at, updated_at
            ) values (
                %s, %s, %s, %s, 0, %s, %s, %s, %s,
                'exploratory', %s, %s, 'running', %s, %s, %s
            )
            on conflict (id) do update set
                status = 'running', hatchet_run_id = excluded.hatchet_run_id,
                started_at = excluded.started_at, updated_at = excluded.updated_at,
                error_code = null, error_message = null, completed_at = null
            """,
            (
                job_id,
                organization_id,
                conversation_id,
                run_id,
                target_input,
                target_vote,
                ALGORITHM_VERSION_ID,
                run["publication_generation"],
                run_id,
                configuration_sha256,
                claim_run_id,
                now,
                now,
            ),
        )
        conn.execute(
            """
            insert into analysis_job_attempt (
                id, organization_id, conversation_id, job_id, attempt_number, status,
                fencing_token_sha256, lease_expires_at, claimed_at, heartbeat_at
            ) values (%s, %s, %s, %s, %s, 'active', %s, %s, %s, %s)
            """,
            (
                attempt_id,
                organization_id,
                conversation_id,
                job_id,
                attempt_number,
                _sha256(fencing),
                now + 10 * 60 * 1000,
                now,
                now,
            ),
        )

        try:
            source_ids, channels, statement_weights, card_filters = (
                _report_configuration(run["configuration"])
            )
        except (TypeError, ValueError, json.JSONDecodeError) as error:
            _fail_exploratory_job(
                conn,
                job_id=job_id,
                attempt_id=attempt_id,
                run_id=run_id,
                now=now,
                error_code="invalid-configuration",
                error_message=str(error),
            )
            conn.commit()
            return {
                "status": "failed",
                "jobId": job_id,
                "reason": "invalid-configuration",
                "errorMessage": str(error),
            }

        conn.execute("savepoint analysis_publication")
        card_outputs: list[dict[str, Any]] = []
        try:
            raw = run_clustering(
                _prepare_exploratory_clustering_input(
                    conn,
                    organization_id=organization_id,
                    conversation_id=conversation_id,
                    job_id=job_id,
                    target_input=target_input,
                    target_vote=target_vote,
                    source_ids=source_ids,
                    channels=channels,
                    statement_weights=statement_weights,
                    card_filters=card_filters,
                    artifact_root=artifact_root,
                    now=now,
                    card_outputs=card_outputs,
                )
            )
        except NotEnoughVotesError as error:
            _fail_exploratory_job(
                conn,
                job_id=job_id,
                attempt_id=attempt_id,
                run_id=run_id,
                now=now,
                error_code="insufficient-data",
                error_message=str(error),
            )
            conn.commit()
            return {
                "status": "insufficient-data",
                "jobId": job_id,
                "errorMessage": str(error),
            }
        except Exception as error:  # noqa: BLE001
            _fail_exploratory_job(
                conn,
                job_id=job_id,
                attempt_id=attempt_id,
                run_id=run_id,
                now=now,
                error_code="processing-failed",
                error_message=str(error),
            )
            conn.commit()
            return {"status": "failed", "jobId": job_id, "errorMessage": str(error)}

        try:
            return _publish_result(
                conn,
                raw=raw,
                organization_id=organization_id,
                conversation_id=conversation_id,
                request=run,
                job_id=job_id,
                attempt_id=attempt_id,
                target_input=target_input,
                target_vote=target_vote,
                purpose="exploratory",
                card_outputs=tuple(card_outputs),
                exploratory_run_id=run_id,
                configuration_sha256=configuration_sha256,
                artifact_root=artifact_root,
                delete_after=expires_at,
            )
        except Exception as error:  # noqa: BLE001
            conn.execute("rollback to savepoint analysis_publication")
            _fail_exploratory_job(
                conn,
                job_id=job_id,
                attempt_id=attempt_id,
                run_id=run_id,
                now=_now_ms(),
                error_code="processing-failed",
                error_message=str(error),
            )
            conn.commit()
            return {"status": "failed", "jobId": job_id, "errorMessage": str(error)}


def _notify_live_publication(organization_id: str, conversation_id: str) -> None:
    base_url = os.environ.get("JUNO_ANALYSIS_API_URL") or os.environ.get(
        "BETTER_AUTH_URL"
    )
    secret = os.environ.get("ANALYSIS_WORKER_SECRET")
    if not base_url or not secret:
        return
    request = urllib.request.Request(
        f"{base_url.rstrip('/')}/api/internal/live/published",
        data=json.dumps(
            {"organizationId": organization_id, "conversationId": conversation_id}
        ).encode(),
        headers={
            "content-type": "application/json",
            "authorization": f"Bearer {secret}",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=5) as response:
            response.read()
    except (urllib.error.URLError, TimeoutError, OSError):
        return


def _publish_result(
    conn: psycopg.Connection,
    *,
    raw: Any,
    organization_id: str,
    conversation_id: str,
    request: dict[str, Any],
    job_id: str,
    attempt_id: str,
    target_input: int,
    target_vote: int,
    purpose: str = "canonical",
    report_id: str | None = None,
    report_configuration_revision: int | None = None,
    exploratory_run_id: str | None = None,
    configuration_sha256: str | None = None,
    artifact_root: str | None = None,
    delete_after: int | None = None,
    card_outputs: tuple[dict[str, Any], ...] = (),
) -> dict[str, Any]:
    if purpose not in ("canonical", "report", "exploratory"):
        raise ValueError(f"Unsupported analysis purpose: {purpose}")
    if purpose == "canonical" and any(
        value is not None
        for value in (
            report_id,
            report_configuration_revision,
            exploratory_run_id,
            configuration_sha256,
            delete_after,
        )
    ):
        raise ValueError("Canonical result received purpose-specific metadata.")
    if purpose == "report" and (
        report_id is None
        or report_configuration_revision is None
        or exploratory_run_id is not None
        or configuration_sha256 is None
        or delete_after is not None
    ):
        raise ValueError("Report result metadata is incomplete or inconsistent.")
    if purpose == "exploratory" and (
        exploratory_run_id is None
        or report_id is not None
        or report_configuration_revision is not None
        or configuration_sha256 is None
        or delete_after is None
    ):
        raise ValueError("Exploratory result metadata is incomplete or inconsistent.")

    flat = flatten_clustering_result(raw)
    result_id = f"result_{uuid.uuid4()}"
    generated_at = _now_ms()
    result_body = {
        "schemaVersion": 1,
        "jobId": job_id,
        "attemptId": attempt_id,
        "organizationId": organization_id,
        "conversationId": conversation_id,
        "analysisInputVersion": target_input,
        "sourceVoteVersion": target_vote,
        "algorithmVersion": ALGORITHM_VERSION,
        "selectionStrategyVersion": SELECTION_STRATEGY_VERSION,
        "generatedAt": datetime.fromtimestamp(generated_at / 1000, tz=UTC).isoformat(),
        **flat,
    }
    if purpose != "canonical":
        result_body["purpose"] = purpose
    result_json = json.dumps(result_body, indent="\t") + "\n"
    diagnostics_json = (
        json.dumps(raw.model_dump(mode="json", by_alias=True), indent="\t") + "\n"
    )
    artifact_root = artifact_root or (
        f"analysis/{organization_id}/{conversation_id}/{target_input}/{ALGORITHM_VERSION}"
    )
    result_key = f"{artifact_root}/attempts/{attempt_id}/result.json"
    diagnostics_key = f"{artifact_root}/attempts/{attempt_id}/diagnostics.json"
    result_artifact_id = _insert_artifact(
        conn,
        kind="result-data",
        organization_id=organization_id,
        conversation_id=conversation_id,
        job_id=job_id,
        attempt_id=attempt_id,
        object_key=result_key,
        media_type="application/json",
        body=result_json,
        row_count=len(flat["participants"]),
        now=generated_at,
    )
    manifest_body = (
        json.dumps(
            {
                "schemaVersion": 1,
                "jobId": job_id,
                "attemptId": attempt_id,
                "analysisInputVersion": target_input,
                "sourceVoteVersion": target_vote,
                "algorithmVersion": ALGORITHM_VERSION,
                "resultObjectKey": result_key,
                "generatedAt": result_body["generatedAt"],
                "byteSize": len(result_json.encode()),
                "sha256": _sha256(result_json),
                "counts": {
                    "clusters": len(flat["clusters"]),
                    "participants": len(flat["participants"]),
                    "statements": len(flat["statements"]),
                    "clusterStatements": len(flat["clusterStatements"]),
                },
            },
            indent="\t",
        )
        + "\n"
    )
    manifest_id = _insert_artifact(
        conn,
        kind="result-manifest",
        organization_id=organization_id,
        conversation_id=conversation_id,
        job_id=job_id,
        attempt_id=attempt_id,
        object_key=f"{artifact_root}/attempts/{attempt_id}/result-manifest.json",
        media_type="application/json",
        body=manifest_body,
        row_count=None,
        now=generated_at,
    )
    _insert_artifact(
        conn,
        kind="diagnostics",
        organization_id=organization_id,
        conversation_id=conversation_id,
        job_id=job_id,
        attempt_id=attempt_id,
        object_key=diagnostics_key,
        media_type="application/json",
        body=diagnostics_json,
        row_count=None,
        now=generated_at,
    )

    last_vote_at = None
    if flat["summary"]["lastVoteAt"]:
        last_vote_at = int(
            datetime.fromisoformat(flat["summary"]["lastVoteAt"]).timestamp() * 1000
        )
    conn.execute(
        """
            insert into analysis_result (
                id, organization_id, conversation_id, job_id, attempt_id, status,
                analysis_input_version, source_vote_version, algorithm_version_id,
                publication_generation, result_artifact_id, result_manifest_artifact_id,
                participant_count, participants_clustered, vote_count, statement_count,
                cluster_count, expected_cluster_projection_count,
                expected_participant_projection_count, expected_statement_projection_count,
                expected_cluster_statement_projection_count, last_vote_at, generated_at,
                validated_at, retention_class, delete_after
            ) values (
                %s, %s, %s, %s, %s, 'staging', %s, %s, %s, %s, %s, %s,
                %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s
            )
            """,
        (
            result_id,
            organization_id,
            conversation_id,
            job_id,
            attempt_id,
            target_input,
            target_vote,
            ALGORITHM_VERSION_ID,
            request["publication_generation"],
            result_artifact_id,
            manifest_id,
            flat["summary"]["participantCount"],
            flat["summary"]["participantsClustered"],
            flat["summary"]["voteCount"],
            flat["summary"]["statementCount"],
            len(flat["clusters"]),
            len(flat["clusters"]),
            len(flat["participants"]),
            len(flat["statements"]),
            len(flat["clusterStatements"]),
            last_vote_at,
            generated_at,
            generated_at,
            "transient" if purpose == "exploratory" else "standard",
            delete_after,
        ),
    )
    for cluster in flat["clusters"]:
        conn.execute(
            """
                insert into cluster_result_cluster (
                    organization_id, conversation_id, result_id, cluster_id, label, summary,
                    participant_count, center_x, center_y
                ) values (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                """,
            (
                organization_id,
                conversation_id,
                result_id,
                cluster["id"],
                cluster["label"],
                cluster["summary"],
                cluster["participantCount"],
                cluster["centerX"],
                cluster["centerY"],
            ),
        )
    for participant in flat["participants"]:
        conn.execute(
            """
                insert into cluster_result_participant (
                    organization_id, conversation_id, result_id, participant_id, cluster_id, x, y
                ) values (%s, %s, %s, %s, %s, %s, %s)
                """,
            (
                organization_id,
                conversation_id,
                result_id,
                participant["participantId"],
                participant["clusterId"],
                participant["x"],
                participant["y"],
            ),
        )
    for statement in flat["statements"]:
        conn.execute(
            """
                insert into cluster_result_statement (
                    organization_id, conversation_id, result_id, statement_id,
                    mean_agreement_percentage, consensus_points, polarization_measurement,
                    consensus_rank, polarization_rank, global_selection_score, global_selection_rank
                ) values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """,
            (
                organization_id,
                conversation_id,
                result_id,
                statement["statementId"],
                statement["meanAgreementPercentage"],
                statement["consensusPoints"],
                statement["polarizationMeasurement"],
                statement["consensusRank"],
                statement["polarizationRank"],
                statement["globalSelectionScore"],
                statement["globalSelectionRank"],
            ),
        )
    for row in flat["clusterStatements"]:
        conn.execute(
            """
                insert into cluster_result_cluster_statement (
                    organization_id, conversation_id, result_id, cluster_id, statement_id,
                    agreement_count, disagreement_count, skip_count, unseen_count,
                    agreement_percentage, cluster_defining_pos_coefficient,
                    cluster_defining_neg_coefficient, cluster_defining_skip_coefficient,
                    selection_score, selection_rank
                ) values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """,
            (
                organization_id,
                conversation_id,
                result_id,
                row["clusterId"],
                row["statementId"],
                row["agreementCount"],
                row["disagreementCount"],
                row["skipCount"],
                row["unseenCount"],
                row["agreementPercentage"],
                row["clusterDefiningPosCoefficient"],
                row["clusterDefiningNegCoefficient"],
                row["clusterDefiningSkipCoefficient"],
                row["selectionScore"],
                row["selectionRank"],
            ),
        )

    for output in card_outputs:
        conn.execute(
            """insert into cluster_result_card_output (
                organization_id, conversation_id, result_id, flow_card_id, aggregate
            ) values (%s, %s, %s, %s, %s::jsonb)""",
            (
                organization_id,
                conversation_id,
                result_id,
                output["card"]["id"],
                json.dumps(output),
            ),
        )

    published_at = _now_ms()
    conn.execute(
        "update analysis_result set status = 'ready', projection_verified_at = %s where id = %s",
        (published_at, result_id),
    )
    if purpose == "canonical":
        _advance_canonical_publication(
            conn,
            organization_id=organization_id,
            conversation_id=conversation_id,
            result_id=result_id,
            published_at=published_at,
        )
        activation = {"activated": True}
    elif purpose == "report":
        activation = _advance_report_publication(
            conn,
            organization_id=organization_id,
            conversation_id=conversation_id,
            report_id=report_id,
            request=request,
            result_id=result_id,
            target_input=target_input,
            configuration_revision=report_configuration_revision,
            configuration_sha256=configuration_sha256,
            published_at=published_at,
        )
    elif purpose == "exploratory":
        conn.execute(
            """
            insert into conversation_exploratory_analysis_run_result (
                organization_id, conversation_id, run_id, result_id, attached_at
            ) values (%s, %s, %s, %s, %s)
            """,
            (
                organization_id,
                conversation_id,
                exploratory_run_id,
                result_id,
                published_at,
            ),
        )
        conn.execute(
            """
            update conversation_exploratory_analysis_run
            set status = 'succeeded', completed_at = %s, updated_at = %s,
                error_code = null, error_message = null
            where organization_id = %s and conversation_id = %s and id = %s
              and status = 'processing'
            """,
            (
                published_at,
                published_at,
                organization_id,
                conversation_id,
                exploratory_run_id,
            ),
        )
        activation = {"activated": True}
    else:  # pragma: no cover - guarded before any persistence
        raise AssertionError("Exhaustive purpose handling failed.")
    conn.execute(
        """
            update analysis_job
            set status = 'succeeded', completed_at = %s, updated_at = %s
            where id = %s
            """,
        (published_at, published_at, job_id),
    )
    conn.execute(
        """
            update analysis_job_attempt
            set status = 'succeeded', completed_at = %s
            where id = %s
            """,
        (published_at, attempt_id),
    )
    if purpose == "canonical":
        _close_or_reopen(conn, request, target_input, published_at)
    elif purpose == "report":
        _close_or_reopen_report(
            conn,
            request,
            target_input,
            report_configuration_revision,
            published_at,
            force_reconcile=activation.get("reason") == "request-stale",
        )
    elif purpose != "exploratory":  # pragma: no cover - guarded above
        raise AssertionError("Exhaustive purpose handling failed.")
    conn.commit()
    return {
        "status": "succeeded" if activation["activated"] else "stale",
        "jobId": job_id,
        "resultId": result_id,
        "analysisInputVersion": target_input,
        "sourceVoteVersion": target_vote,
    }


def _advance_canonical_publication(
    conn: psycopg.Connection,
    *,
    organization_id: str,
    conversation_id: str,
    result_id: str,
    published_at: int,
) -> None:
    publication = conn.execute(
        """
        select * from conversation_analysis_publication
        where organization_id = %s and conversation_id = %s
        """,
        (organization_id, conversation_id),
    ).fetchone()
    if publication:
        conn.execute(
            "update analysis_result set superseded_at = %s where id = %s",
            (published_at, publication["active_result_id"]),
        )
        conn.execute(
            """
            update conversation_analysis_publication
            set active_result_id = %s, revision = revision + 1, published_at = %s, updated_at = %s
            where organization_id = %s and conversation_id = %s
            """,
            (result_id, published_at, published_at, organization_id, conversation_id),
        )
    else:
        conn.execute(
            """
            insert into conversation_analysis_publication (
                organization_id, conversation_id, active_result_id, revision, published_at, updated_at
            ) values (%s, %s, %s, 1, %s, %s)
            """,
            (organization_id, conversation_id, result_id, published_at, published_at),
        )


def _find_report_revision(
    conn: psycopg.Connection,
    *,
    organization_id: str,
    conversation_id: str,
    report_id: str,
    configuration_revision: int,
) -> dict[str, Any] | None:
    return conn.execute(
        """
        select * from conversation_report_revision
        where organization_id = %s and conversation_id = %s
          and report_id = %s and revision = %s
        """,
        (organization_id, conversation_id, report_id, configuration_revision),
    ).fetchone()


def _advance_report_publication(
    conn: psycopg.Connection,
    *,
    organization_id: str,
    conversation_id: str,
    report_id: str,
    request: dict[str, Any],
    result_id: str,
    target_input: int,
    configuration_revision: int,
    configuration_sha256: str | None,
    published_at: int,
) -> dict[str, Any]:
    report = conn.execute(
        """
        select * from conversation_report
        where organization_id = %s and conversation_id = %s and id = %s
        """,
        (organization_id, conversation_id, report_id),
    ).fetchone()
    if not report or report.get("deleted_at") is not None:
        return {"activated": False, "reason": "report-deleted"}
    if _row_configuration_revision(report) != configuration_revision:
        return {"activated": False, "reason": "configuration-changed"}
    if "configuration" in report and _configuration_is_empty(report["configuration"]):
        return {"activated": False, "reason": "configuration-empty"}

    current_request = conn.execute(
        """
        select * from conversation_report_analysis_request
        where organization_id = %s and conversation_id = %s and report_id = %s
        """,
        (organization_id, conversation_id, report_id),
    ).fetchone()
    if (
        not current_request
        or current_request.get("status") != "processing"
        or current_request.get("window_id") != request.get("window_id")
        or int(current_request["request_revision"]) != int(request["request_revision"])
        or int(current_request["target_input_version"]) != target_input
        or int(current_request["target_configuration_revision"])
        != configuration_revision
    ):
        return {"activated": False, "reason": "request-stale"}

    revision = _find_report_revision(
        conn,
        organization_id=organization_id,
        conversation_id=conversation_id,
        report_id=report_id,
        configuration_revision=configuration_revision,
    )
    if not revision or _configuration_is_empty(revision["configuration"]):
        return {"activated": False, "reason": "configuration-empty"}
    if (
        configuration_sha256 is not None
        and _row_configuration_sha256(revision) != configuration_sha256
    ):
        return {"activated": False, "reason": "configuration-changed"}

    publication = conn.execute(
        """
        select * from conversation_report_publication
        where organization_id = %s and conversation_id = %s and report_id = %s
        """,
        (organization_id, conversation_id, report_id),
    ).fetchone()
    if publication:
        conn.execute(
            "update analysis_result set superseded_at = %s where id = %s",
            (published_at, publication["active_result_id"]),
        )
        conn.execute(
            """
            update conversation_report_publication
            set active_result_id = %s, active_configuration_revision = %s,
                revision = revision + 1, published_at = %s, updated_at = %s
            where organization_id = %s and conversation_id = %s and report_id = %s
            """,
            (
                result_id,
                configuration_revision,
                published_at,
                published_at,
                organization_id,
                conversation_id,
                report_id,
            ),
        )
    else:
        conn.execute(
            """
            insert into conversation_report_publication (
                organization_id, conversation_id, report_id, active_result_id,
                active_configuration_revision, revision, published_at, updated_at
            ) values (%s, %s, %s, %s, %s, 1, %s, %s)
            """,
            (
                organization_id,
                conversation_id,
                report_id,
                result_id,
                configuration_revision,
                published_at,
                published_at,
            ),
        )
    return {"activated": True}


def cleanup_expired_exploratory_runs() -> int:
    with _connect() as conn:
        deleted = conn.execute(
            """
            delete from conversation_exploratory_analysis_run
            where status in ('succeeded', 'insufficient-data', 'failed')
              and expires_at <= %s
            returning id
            """,
            (_now_ms(),),
        ).fetchall()
        conn.commit()
        return len(deleted)


def list_eligible_exploratory_runs() -> list[dict[str, Any]]:
    with _connect() as conn:
        rows = conn.execute(
            """
            select id as run_id, hatchet_run_id
            from conversation_exploratory_analysis_run
            where status in ('pending', 'dispatched')
            order by requested_at, id
            """
        ).fetchall()
        return list(rows)


def list_eligible_windows() -> list[dict[str, Any]]:
    now = _now_ms()
    with _connect() as conn:
        rows = conn.execute(
            """
            select organization_id, conversation_id, window_id, hatchet_run_id, eligible_at
            from conversation_analysis_request
            where status in ('pending', 'dispatched')
              and window_id is not null
              and eligible_at <= %s
            """,
            (now,),
        ).fetchall()
        return list(rows)


def list_eligible_report_windows() -> list[dict[str, Any]]:
    now = _now_ms()
    with _connect() as conn:
        rows = conn.execute(
            """
            select organization_id, conversation_id, report_id, window_id,
                   hatchet_run_id, eligible_at
            from conversation_report_analysis_request
            where status in ('pending', 'dispatched')
              and window_id is not null
              and eligible_at <= %s
            """,
            (now,),
        ).fetchall()
        return list(rows)


def _insert_artifact(
    conn: psycopg.Connection,
    *,
    kind: str,
    organization_id: str,
    conversation_id: str,
    job_id: str,
    attempt_id: str | None,
    object_key: str,
    media_type: str,
    body: str,
    row_count: int | None,
    now: int,
) -> str:
    artifact_id = f"artifact_{uuid.uuid4()}"
    conn.execute(
        """
        insert into analysis_artifact (
            id, organization_id, conversation_id, job_id, attempt_id, kind, object_key,
            schema_version, media_type, content, byte_size, sha256, row_count, created_at, verified_at
        ) values (%s, %s, %s, %s, %s, %s, %s, 1, %s, %s, %s, %s, %s, %s, %s)
        on conflict (object_key) do nothing
        """,
        (
            artifact_id,
            organization_id,
            conversation_id,
            job_id,
            attempt_id,
            kind,
            object_key,
            media_type,
            body,
            len(body.encode()),
            _sha256(body),
            row_count,
            now,
            now,
        ),
    )
    existing = conn.execute(
        "select id from analysis_artifact where object_key = %s", (object_key,)
    ).fetchone()
    return existing["id"] if existing else artifact_id


def _fail_exploratory_run_without_job(
    conn: psycopg.Connection,
    *,
    run_id: str,
    now: int,
    error_code: str,
    error_message: str,
) -> None:
    conn.execute(
        """
        update conversation_exploratory_analysis_run
        set status = 'failed', completed_at = %s, updated_at = %s,
            error_code = %s, error_message = %s
        where id = %s and status = 'processing'
        """,
        (now, now, error_code, error_message, run_id),
    )


def _fail_exploratory_job(
    conn: psycopg.Connection,
    *,
    job_id: str,
    attempt_id: str,
    run_id: str,
    now: int,
    error_code: str,
    error_message: str,
) -> None:
    status = "insufficient-data" if error_code == "insufficient-data" else "failed"
    conn.execute(
        """
        update analysis_job
        set status = %s, completed_at = %s, error_code = %s,
            error_message = %s, updated_at = %s
        where id = %s and purpose = 'exploratory'
        """,
        (status, now, error_code, error_message, now, job_id),
    )
    conn.execute(
        """
        update analysis_job_attempt
        set status = 'failed', completed_at = %s, error_code = %s, error_message = %s
        where id = %s
        """,
        (now, error_code, error_message, attempt_id),
    )
    conn.execute(
        """
        update conversation_exploratory_analysis_run
        set status = %s, completed_at = %s, updated_at = %s,
            error_code = %s, error_message = %s
        where id = %s and status = 'processing'
        """,
        (status, now, now, error_code, error_message, run_id),
    )


def _fail_report_job(
    conn: psycopg.Connection,
    job_id: str,
    attempt_id: str,
    request: dict[str, Any],
    target_input: int,
    configuration_revision: int,
    now: int,
    error_code: str,
    error_message: str,
) -> None:
    status = "insufficient-data" if error_code == "insufficient-data" else "failed"
    conn.execute(
        """
        update analysis_job
        set status = %s, completed_at = %s, error_code = %s, error_message = %s, updated_at = %s
        where id = %s
        """,
        (status, now, error_code, error_message, now, job_id),
    )
    conn.execute(
        """
        update analysis_job_attempt
        set status = 'failed', completed_at = %s, error_code = %s, error_message = %s
        where id = %s
        """,
        (now, error_code, error_message, attempt_id),
    )
    _close_or_reopen_report(
        conn,
        request,
        target_input,
        configuration_revision,
        now,
        error_code,
        error_message,
    )


def _fail_job(
    conn: psycopg.Connection,
    job_id: str,
    attempt_id: str,
    request: dict[str, Any],
    target_input: int,
    now: int,
    error_code: str,
    error_message: str,
) -> None:
    status = "insufficient-data" if error_code == "insufficient-data" else "failed"
    conn.execute(
        """
        update analysis_job
        set status = %s, completed_at = %s, error_code = %s, error_message = %s, updated_at = %s
        where id = %s
        """,
        (status, now, error_code, error_message, now, job_id),
    )
    conn.execute(
        """
        update analysis_job_attempt
        set status = 'failed', completed_at = %s, error_code = %s, error_message = %s
        where id = %s
        """,
        (now, error_code, error_message, attempt_id),
    )
    _close_or_reopen(conn, request, target_input, now, error_code, error_message)


def _close_or_reopen_report(
    conn: psycopg.Connection,
    request: dict[str, Any],
    completed_input: int,
    completed_configuration_revision: int,
    now: int,
    error_code: str | None = None,
    error_message: str | None = None,
    *,
    force_reconcile: bool = False,
) -> None:
    current = conn.execute(
        """
        select target_input_version, target_configuration_revision
        from conversation_report_analysis_request
        where organization_id = %s and conversation_id = %s and report_id = %s
        """,
        (request["organization_id"], request["conversation_id"], request["report_id"]),
    ).fetchone()
    target_input = int((current or request)["target_input_version"])
    target_configuration_revision = int(
        (current or request)["target_configuration_revision"]
    )
    configuration_changed = (
        target_configuration_revision != completed_configuration_revision
    )
    input_changed = target_input > completed_input
    if configuration_changed or input_changed or force_reconcile:
        conn.execute(
            """
            update conversation_report_analysis_request
            set window_id = %s, request_revision = request_revision + 1, status = 'pending',
                reason = %s, eligible_at = %s, dispatched_at = null, hatchet_run_id = null,
                last_completed_configuration_revision = %s,
                last_completed_input_version = %s, last_completed_at = %s,
                last_error_code = %s, last_error_message = %s, updated_at = %s
            where organization_id = %s and conversation_id = %s and report_id = %s
            """,
            (
                str(uuid.uuid4()),
                (
                    "config-edit"
                    if configuration_changed
                    else "vote-window"
                    if input_changed
                    else "reconcile"
                ),
                now
                if configuration_changed or force_reconcile
                else now + REPORT_WINDOW_MS,
                completed_configuration_revision,
                completed_input,
                now,
                error_code,
                error_message,
                now,
                request["organization_id"],
                request["conversation_id"],
                request["report_id"],
            ),
        )
        return
    conn.execute(
        """
        update conversation_report_analysis_request
        set window_id = null, status = 'idle', reason = null, eligible_at = null,
            dispatched_at = null, hatchet_run_id = null,
            last_completed_configuration_revision = %s,
            last_completed_input_version = %s, last_completed_at = %s,
            last_error_code = %s, last_error_message = %s, updated_at = %s
        where organization_id = %s and conversation_id = %s and report_id = %s
        """,
        (
            completed_configuration_revision,
            completed_input,
            now,
            error_code,
            error_message,
            now,
            request["organization_id"],
            request["conversation_id"],
            request["report_id"],
        ),
    )


def _close_or_reopen(
    conn: psycopg.Connection,
    request: dict[str, Any],
    completed_input: int,
    now: int,
    error_code: str | None = None,
    error_message: str | None = None,
) -> None:
    current = conn.execute(
        """
        select target_input_version from conversation_analysis_request
        where organization_id = %s and conversation_id = %s
        """,
        (request["organization_id"], request["conversation_id"]),
    ).fetchone()
    target_input = int((current or request)["target_input_version"])
    if target_input > completed_input:
        conn.execute(
            """
            update conversation_analysis_request
            set window_id = %s, request_revision = request_revision + 1, status = 'pending',
                reason = 'vote-window', eligible_at = %s, dispatched_at = null, hatchet_run_id = null,
                last_completed_input_version = %s, last_completed_at = %s,
                last_error_code = %s, last_error_message = %s, updated_at = %s
            where organization_id = %s and conversation_id = %s
            """,
            (
                str(uuid.uuid4()),
                now + WINDOW_MS,
                completed_input,
                now,
                error_code,
                error_message,
                now,
                request["organization_id"],
                request["conversation_id"],
            ),
        )
        return
    conn.execute(
        """
        update conversation_analysis_request
        set window_id = null, status = 'idle', reason = null, eligible_at = null,
            dispatched_at = null, hatchet_run_id = null,
            last_completed_input_version = %s, last_completed_at = %s,
            last_error_code = %s, last_error_message = %s, updated_at = %s
        where organization_id = %s and conversation_id = %s
        """,
        (
            completed_input,
            now,
            error_code,
            error_message,
            now,
            request["organization_id"],
            request["conversation_id"],
        ),
    )
