import signal
from threading import Event, Thread

import pytest
from analysis_worker.lifecycle import (
    drain_reconciliation_on_shutdown,
    finish_reconciliation,
    run_reconciliation,
)


@pytest.mark.parametrize("signum", [signal.SIGTERM, signal.SIGINT])
def test_shutdown_stops_reconciliation_before_forwarding_sdk_handler(signum):
    stop = Event()
    calls = []
    previous = signal.getsignal(signum)

    def sdk_handler(received, frame):
        calls.append((received, stop.is_set()))

    signal.signal(signum, sdk_handler)
    try:
        with drain_reconciliation_on_shutdown(stop):
            signal.raise_signal(signum)
            signal.raise_signal(signum)
        assert calls == [(signum, True), (signum, True)]
        assert signal.getsignal(signum) is sdk_handler
    finally:
        signal.signal(signum, previous)


def test_drain_waits_for_claimed_work_and_skips_cleanup_and_next_poll():
    stop = Event()
    started = Event()
    finish_task = Event()
    drain_finished = Event()
    calls = []

    def reconcile(shutdown):
        calls.append("claim")
        started.set()
        assert finish_task.wait(2)
        calls.append("commit")

    thread = Thread(
        target=run_reconciliation,
        args=(stop, reconcile, lambda: calls.append("cleanup")),
        kwargs={"monotonic": lambda: 1},
    )
    thread.start()
    assert started.wait(2)

    def drain():
        finish_reconciliation(stop, thread)
        drain_finished.set()

    draining = Thread(target=drain)
    draining.start()
    try:
        assert stop.wait(2)
        assert not drain_finished.is_set()
    finally:
        finish_task.set()
        draining.join(2)
        thread.join(2)
    assert drain_finished.is_set()
    assert calls == ["claim", "commit"]


def test_reconciliation_failure_does_not_run_cleanup_when_stopping():
    stop = Event()
    calls = []

    def reconcile(shutdown):
        calls.append("attempt")
        stop.set()
        raise RuntimeError("database unavailable")

    run_reconciliation(
        stop, reconcile, lambda: calls.append("cleanup"), monotonic=lambda: 1
    )
    assert calls == ["attempt"]


def test_stopped_reconciliation_does_not_claim_work():
    stop = Event()
    stop.set()
    calls = []
    run_reconciliation(
        stop,
        lambda shutdown: calls.append("claim"),
        lambda: calls.append("cleanup"),
        monotonic=lambda: 1,
    )
    assert calls == []
