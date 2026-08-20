from __future__ import annotations

import os
import time
from datetime import timedelta
from pathlib import Path

from hatchet_sdk import Context, Hatchet
from pydantic import BaseModel, ConfigDict, Field

from analysis_worker.persist import list_eligible_windows, process_window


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


def load_dev_vars() -> None:
    path = Path(__file__).resolve().parents[4] / ".dev.vars"
    if not path.exists():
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


@workflow.task(name="process-window", execution_timeout=timedelta(minutes=10))
def process_conversation_window(window: WindowInput, ctx: Context) -> dict:
    if window.eligible_at:
        from datetime import datetime

        eligible = datetime.fromisoformat(window.eligible_at.replace("Z", "+00:00"))
        wait_seconds = max(eligible.timestamp() - time.time() + 0.05, 0)
        if wait_seconds:
            time.sleep(wait_seconds)
    return process_window(
        organization_id=window.organization_id,
        conversation_id=window.conversation_id,
        window_id=window.window_id,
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


def main() -> None:
    worker = hatchet.worker("juno-analysis-worker", workflows=[workflow])
    print("Python analysis worker listening for conversation-analysis")

    def _reconcile() -> None:
        while True:
            try:
                reconcile_once()
            except Exception as error:  # noqa: BLE001
                print(f"analysis reconciliation failed: {error}")
            time.sleep(5)

    import threading

    threading.Thread(target=_reconcile, name="analysis-reconcile", daemon=True).start()
    worker.start()


if __name__ == "__main__":
    main()
