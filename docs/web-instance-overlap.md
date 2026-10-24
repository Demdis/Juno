# Web instance overlap

The Node adapter supports two web instances sharing the same PostgreSQL databases during a
blue-green deployment. Enable `JUNO_LIVE_UPDATES=postgres` on **every** overlapping instance.
Leaving it unset (or `local`) retains the original process-local live bus for development and the
Cloudflare Worker runtime. Do not overlap an older release that lacks this transport with a new
release and assume cross-instance updates work; introduce the first transport-capable release in a
maintenance deployment.

## Live updates

Each web process keeps its existing authorized subscriptions and loads canonical state through the
existing repositories. Local mutations invalidate matching topics immediately and send a coalesced
PostgreSQL notification on `juno_live_refresh_v1`. Notifications contain only the fixed `refresh`
marker; they contain no topic names, organization identifiers, participant data or content. A received
marker refreshes the topics already held by each local subscriber without rebroadcasting it.
Readiness probes also send random, short-lived `probe:` markers on that channel.

The listener uses the direct `ORGANIZATION_DATABASE_URL`, not Hyperdrive or a transaction-pooled
connection. PostgreSQL `LISTEN` needs session affinity. PostgreSQL reconnects are handled by
postgres.js and trigger a full local resync. Initial listener failures are retried. Because `NOTIFY`
is an ephemeral hint, a 30-second local resync bounds staleness after missed notifications or failed
publishes. Refresh queries retain normal authorization; broadcasting a marker grants no access.
There is at most one outstanding mutation notification per instance during an outage.

This deliberately favors a small, payload-free transport over per-topic routing. At higher traffic,
measure the cost of refreshing all active subscriptions before introducing a more selective protocol.
The worker's existing authenticated publication callback can hit either web instance; its invalidation
is then shared with both.

## Readiness

`GET /readyz` is an anonymous infrastructure endpoint with `Cache-Control: no-store`:

- `200 ready` only after both application databases answer a bounded `SELECT 1` probe and, when
  PostgreSQL live updates are enabled, a notification makes a round trip through this instance's
  publisher and listener.
- `503 unavailable` on missing configuration, failed dependencies or an uninitialized listener.

It skips authentication/session lookup and anonymous participant cookies and exposes no database
addresses, errors, credentials or user data. Use it for candidate checks before switching traffic.
It is not a migration compatibility check: deployment must run migrations separately and verify the
release's declared compatibility. It does not probe third-party APIs or Hatchet, which could otherwise
remove a healthy website during an unrelated external outage.

The Node adapter's `sveltekit:shutdown` event disposes the shared transport; HMR disposes it during
local development. Existing streams still need a bounded proxy/adapter drain window during retirement.
Old immutable frontend assets must remain available separately across a deployment switch.

## Verification

Run focused unit tests:

```sh
pnpm exec vitest run --project server src/lib/server/live-updates.spec.ts \
  src/lib/server/postgres-live-updates.spec.ts src/lib/server/readiness.spec.ts
```

The opt-in PostgreSQL integration test requires an **isolated, disposable** PostgreSQL database. It
terminates its listener sessions to test reconnect/resync, so never point it at a shared or production
database. Supply `JUNO_TEST_POSTGRES_URL` privately in the environment, then run:

```sh
pnpm exec vitest run --project server src/lib/server/postgres-live-updates.integration.spec.ts
```

It verifies communication from a separate Node process, independent transport clients, end-to-end readiness, and delivery
after terminating and re-establishing listener sessions. No schema changes are needed by this bus.

## Browser connections and release compatibility

Both participant live queries use the shared `maintainLiveQuery` lifecycle helper. SvelteKit already
retries an established connection on network interruptions, but clean stream completion and initial
failures are terminal by default. The helper reconnects these read-only queries after clean EOF,
network errors, and transient HTTP failures (408, 425, 429 and 5xx), with bounded exponential backoff.
Authorization/validation/not-found failures remain terminal. Disposal cancels scheduled recovery, and
recovery never clears current values, resubmits a mutation, replaces a form, or reloads the page.

SvelteKit remote function identifiers in the pinned version hash the **module path**, followed by the
export name. Keeping a path and export stable preserves its address across builds; it does not make
its input/output schema compatible. A normal overlap release must retain old remote paths, exports
and contracts, just as it must retain database compatibility. Renaming/removing remotes or breaking
their contracts requires a maintenance release; asset retention alone cannot fix that incompatibility.

Standard SvelteKit version polling runs every 30 seconds. `JUNO_RELEASE_VERSION`, when supplied at
build time, gives the build a deterministic version; otherwise SvelteKit uses its build-time default.
The root layout loads new code on the next explicit cross-page link or browser history navigation
after the existing navigation guards have accepted it. Polling and live-query recovery never force a
reload while someone is filling in a form. Hash links, shallow navigation, form submission and
programmatic state changes do not trigger this version reload.
