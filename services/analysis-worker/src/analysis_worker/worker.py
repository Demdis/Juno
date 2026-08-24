from __future__ import annotations

import os
import time
from datetime import timedelta
from pathlib import Path

from hatchet_sdk import Context, Hatchet
from pydantic import BaseModel, ConfigDict, Field

from analysis_worker.persist import (
    cleanup_expired_exploratory_runs,
    list_eligible_exploratory_runs,
    list_eligible_report_windows,
    list_eligible_windows,
    process_exploratory_run,
    process_report_window,
    process_window,
)


class WindowInput(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    organization_id: str = Field(alias="organizationId")
    conversation_id: str = Field(alias="conversationId")
    window_id: str = Field(alias="windowId")
    request_revision: int | None = Field(default=None, alias="requestRevision")
    reason: str | None = None
    eligible_at: str | None = Field(default=None, alias="eligibleAt")
    target_input_version: int | None = Field(default=None, alias="targetInputVersion")
    target_vote_version: int | None = Field(default=None, alias="targetVoteVersion")


class ReportWindowInput(WindowInput):
    report_id: str = Field(alias="reportId")
    target_configuration_revision: int | None = Field(
        default=None, alias="targetConfigurationRevision"
    )


class ExploratoryRunInput(BaseModel):
    model_config = ConfigDict(populate_by_name=True, extra="forbid")

    run_id: str = Field(alias="runId")


def load_dev_vars() -> None:
    path = next(
        (
            candidate
            for parent in Path(__file__).resolve().parents
            if (candidate := parent / ".dev.vars").is_file()
        ),
        None,
    )
    if path is None:
        return
    for line in path.read_text().splitlines():
        if "=" not in line or line.lstrip().startswith("#"):
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip("'\""))


load_dev_vars()
os.environ.setdefault("HATCHET_CLIENT_TLS_STRATEGY", "none")
os.environ.setdefault("HATCHET_CLIENT_HOST_PORT", "127.0.0.1:7077")

hatchet = Hatchet()
workflow = hatchet.workflow(name="conversation-analysis", input_validator=WindowInput)
report_workflow = hatchet.workflow(
    name="conversation-report-analysis", input_validator=ReportWindowInput
)
exploratory_workflow = hatchet.workflow(
    name="conversation-exploratory-analysis", input_validator=ExploratoryRunInput
)


@workflow.task(name="process-window", execution_timeout=timedelta(minutes=10))
def process_conversation_window(window: WindowInput, ctx: Context) -> dict:
    return process_window(
        organization_id=window.organization_id,
        conversation_id=window.conversation_id,
        window_id=window.window_id,
        hatchet_run_id=ctx.workflow_run_id,
    )


@report_workflow.task(
    name="process-report-window", execution_timeout=timedelta(minutes=10)
)
def process_conversation_report_window(window: ReportWindowInput, ctx: Context) -> dict:
    return process_report_window(
        organization_id=window.organization_id,
        conversation_id=window.conversation_id,
        report_id=window.report_id,
        window_id=window.window_id,
        hatchet_run_id=ctx.workflow_run_id,
    )


@exploratory_workflow.task(
    name="process-exploratory-run", execution_timeout=timedelta(minutes=10)
)
def process_conversation_exploratory_run(
    run: ExploratoryRunInput, ctx: Context
) -> dict:
    return process_exploratory_run(
        run_id=run.run_id,
        hatchet_run_id=ctx.workflow_run_id,
    )


def reconcile_once() -> None:
    for pending in list_eligible_windows():
        if not pending.get("window_id"):
            continue
        result = process_window(
            organization_id=pending["organization_id"],
            conversation_id=pending["conversation_id"],
            window_id=pending["window_id"],
            hatchet_run_id=pending.get("hatchet_run_id"),
        )
        print(f"reconciled {pending['window_id']}: {result.get('status')}")
    for pending in list_eligible_report_windows():
        if not pending.get("window_id"):
            continue
        result = process_report_window(
            organization_id=pending["organization_id"],
            conversation_id=pending["conversation_id"],
            report_id=pending["report_id"],
            window_id=pending["window_id"],
            hatchet_run_id=pending.get("hatchet_run_id"),
        )
        print(f"reconciled report {pending['window_id']}: {result.get('status')}")
    for pending in list_eligible_exploratory_runs():
        result = process_exploratory_run(
            run_id=pending["run_id"],
            hatchet_run_id=pending.get("hatchet_run_id"),
        )
        print(f"reconciled exploratory run {pending['run_id']}: {result.get('status')}")


def main() -> None:
    worker = hatchet.worker(
        "juno-analysis-worker",
        workflows=[workflow, report_workflow, exploratory_workflow],
    )
    print("Python analysis worker listening for conversation analysis workflows")

    def _reconcile() -> None:
        cleanup_due_at = 0.0
        while True:
            try:
                reconcile_once()
                if time.monotonic() >= cleanup_due_at:
                    deleted = cleanup_expired_exploratory_runs()
                    if deleted:
                        print(f"cleaned up {deleted} expired exploratory analysis runs")
                    cleanup_due_at = time.monotonic() + 60
            except Exception as error:  # noqa: BLE001
                print(f"analysis reconciliation failed: {error}")
            time.sleep(1)

    import threading

    threading.Thread(target=_reconcile, name="analysis-reconcile", daemon=True).start()
    worker.start()


if __name__ == "__main__":
    main()
