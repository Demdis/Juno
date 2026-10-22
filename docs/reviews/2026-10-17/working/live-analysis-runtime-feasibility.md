# Live analysis runtime feasibility — read-only Plan checkpoint

## Status and provenance

**UNTESTED / NOT PROVED.** Persisted from the coordinator-supplied **Plan 8d6877cc** output
checkpoint; the read-only planning agent could not write this report. This documentation owner
did not repeat its environment inspection, connect to a database, submit a job, start a worker
or contact a service. Findings below are feasibility observations and code-path distinctions,
not a successful runtime run, proven product bug or proven nondependency block.

No fabricated report results, queue delivery, computation or acceptance evidence. Ticket 21
rolling-versus-frozen publication and whole-data nonvoter questions remain unanswered.

## Bounded observations

- Python environment exists; PostgreSQL listener **5432** exists. Listener existence is not a
  connection, owned database, compatible schema, available fixture or worker execution proof.
- Known Hatchet endpoint configuration is loopback and a token is **PRESENT internally**.
  Values are intentionally omitted. No listener was observed on **8888 / 7077**; configuration
  and token presence do not establish Hatchet service health or delivery.
- Notification URL configuration is missing. No notification success is proved.
- **No jobs or database/service connections were made by the Plan.**

Relevant environment **KEY NAMES ONLY** (no values, URLs, credentials or tokens):

- `ORGANIZATION_DATABASE_URL`
- `HATCHET_CLIENT_TOKEN`
- `HATCHET_CLIENT_HOST_PORT`
- `HATCHET_CLIENT_TLS_STRATEGY`
- `JUNO_ANALYSIS_API_URL`
- `ANALYSIS_WORKER_SECRET`

This list identifies configuration boundaries, not a claim that every listed key is present,
valid or authorized for use.

## Request creation is not Hatchet delivery

Report configuration creates a request. The Python **one-second reconciler CAN call
`process_report_window` DIRECTLY**, without Hatchet delivering a task. Thus a successful future
report calculation could demonstrate actual computation/persistence through that direct path
without demonstrating queued Hatchet dispatch, delivery, execution or isolation.

A future verifier must distinguish at least:

1. Authorized app configuration/request creation.
2. Actual computation and persistence against the owned frozen inputs.
3. Hatchet enqueue/delivery/worker consumption, only when independently observed.
4. Notification delivery and authorized UI projection/refresh.
5. Saved/public report cohort, history and privacy acceptance.

A code path's existence or a pending request must not be relabeled as completed computation.
Reconciler computation must not be relabeled as Hatchet delivery.

## Unsafe shared-runtime shortcut

**Do not start the worker against the shared database.** Its canonical/report/exploratory scans
are broad and workflows have shared names. A worker could process unrelated requests or cross-consume
work; focusing an app page on one conversation is not an isolation mechanism.

Full queue verification needs separately authorized:

- Fresh **owned UUID database** and owned fixtures, with explicit ownership/cleanup evidence.
- **Isolated Hatchet tenant/workflow** and demonstrated non-cross-consumption from shared workers.
- Isolated services and explicit authorization to start/use them.
- Notification configuration scoped to those authorized services.
- Independent evidence distinguishing request, direct computation, queue delivery and UI results.

An owned database alone does not establish Hatchet isolation. Missing listeners/notification
configuration are bounded environment observations, not proof that the feature is a product bug or
that a required dependency can be ignored. This plan grants no execution authorization.

## Gates and unchanged questions

Actual live analysis remains unverified. Authorize the isolated runtime first, then perform only
the agreed bounded path and record its actual outcome without inventing policy answers.
Keep configure → run → inspect → save/public report, two-report management, reproducibility,
cohort consistency and privacy gates open.

No new shared-worker startup, app/test/harness changes, SQL, browser/auth, package-manager operation
or commit was performed for this checkpoint. Full-unit work must serialize away from heavy E2E.
See [current status and owners](implementation-progress.md) and
[verification contract](implementation-verification-plan.md).
