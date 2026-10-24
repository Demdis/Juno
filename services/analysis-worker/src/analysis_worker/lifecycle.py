from __future__ import annotations

import signal
from collections.abc import Callable, Iterator
from contextlib import contextmanager
from threading import Event, Thread


@contextmanager
def drain_reconciliation_on_shutdown(stop: Event) -> Iterator[None]:
    """Stop claiming reconciliation work, then let Hatchet handle its own drain.

    Install after constructing the SDK worker: its existing handlers pause task
    assignment and await running tasks. A second signal keeps the SDK's normal
    forced-shutdown behavior. Never replace that behavior with immediate exit.
    """
    previous = {sig: signal.getsignal(sig) for sig in (signal.SIGTERM, signal.SIGINT)}

    def handle_shutdown(signum: int, frame: object) -> None:
        stop.set()
        handler = previous[signal.Signals(signum)]
        if callable(handler):
            handler(signum, frame)

    try:
        for sig in previous:
            signal.signal(sig, handle_shutdown)
        yield
    finally:
        for sig, handler in previous.items():
            signal.signal(sig, handler)


def run_reconciliation(
    stop: Event,
    reconcile: Callable[[Event], None],
    cleanup: Callable[[], int],
    *,
    monotonic: Callable[[], float],
) -> None:
    cleanup_due_at = 0.0
    while not stop.is_set():
        try:
            reconcile(stop)
            if not stop.is_set() and monotonic() >= cleanup_due_at:
                deleted = cleanup()
                if deleted:
                    print(f"cleaned up {deleted} expired exploratory analysis runs")
                cleanup_due_at = monotonic() + 60
        except Exception as error:  # noqa: BLE001
            print(f"analysis reconciliation failed: {error}")
        stop.wait(1)


def finish_reconciliation(stop: Event, thread: Thread) -> None:
    stop.set()
    # Finish the claimed database operation before process exit. The container's
    # stop grace period is the outer bound if a database/algorithm call hangs.
    thread.join()
