# Logging

Juno uses [evlog](https://www.evlog.dev/) for structured, request-wide events. A request should
produce one useful event with context accumulated as work progresses, rather than many disconnected
`console.log` lines.

## Server logging

The evlog SvelteKit hook wraps authentication in `src/hooks.server.ts`. Every request automatically
includes method, path, request ID, status, and duration. Juno adds route, authenticated user ID, and
organization slug when available.

Add safe, domain-specific context through the current request logger:

```ts
export const POST = async ({ locals, params }) => {
	locals.log.set({
		conversation: { id: params.conversationId },
		outcome: { operation: 'publish' }
	});
	// ...
};
```

In services without `locals`, use the same request-scoped logger:

```ts
import { useLogger } from 'evlog/sveltekit';

const log = useLogger();
log.set({ analysis: { statementCount } });
```

Group fields by domain (`user`, `organization`, `conversation`, `outcome`) and use descriptive
names. Do not emit a second event for each intermediate step.

For actionable failures, use evlog structured errors:

```ts
import { createError } from 'evlog';

throw createError({
	message: 'Conversation could not be published',
	status: 409,
	why: 'The conversation has no statements',
	fix: 'Add at least one statement before publishing'
});
```

SvelteKit's evlog `handleError` records unexpected errors in the request-wide event.

## Error monitoring

Unexpected client and server errors are also sent to Sentry. evlog remains the request-wide log;
Sentry is for issue grouping, stack traces, and traces. The SDK is initialized for the Cloudflare
SvelteKit adapter in `src/hooks.server.ts` and `src/hooks.client.ts`.

Deployed server events use the runtime `SENTRY_ENVIRONMENT` (`staging` or `production`); browser events
derive it from the host (`staging.*` is staging, anything else is production) because the same image
is promoted between environments. Both report to one Sentry project; filter by environment.
Authenticated events include the Better Auth user id only. Session Replay, Sentry logs, and HTTP
bodies are off so participant conversation content is not recorded. Local Vite (`pnpm dev`) does not
initialize Sentry; use evlog and `./dev-cli logs` for development failures.

Source-map upload runs during `vite build` only when `SENTRY_AUTH_TOKEN` is set. Store that token
outside the repo, for example in `.env.sentry-build-plugin` or the deploy environment. The DSN is
public client configuration and is not a secret.

## Browser logging

The Vite integration initializes `evlog/client` and transports selected browser events to
`/api/_evlog/ingest`. Juno records page views and SvelteKit client errors by default. For a meaningful
interaction that exists only in the browser:

```ts
import { log } from 'evlog/client';

log.info({ action: 'results_filter_changed', filter: 'consensus' });
```

Do not log routine render details or duplicate a server-observed operation. Client ingestion is
same-origin, size-limited, rate-limited, and recursively redacts credential-like fields.

## Sensitive data

Never log passwords, secrets, API keys, authorization headers, cookies, session or refresh tokens,
raw request bodies, or sensitive participant data. Select safe fields explicitly. evlog redaction
and ingest sanitization are defense in depth, not permission to log unsafe objects.

## Reading local logs

`pnpm dev` captures server, browser, and runtime output in an ignored worktree-local NDJSON file.
Use the application CLI rather than reading that file directly:

```sh
./dev-cli logs
./dev-cli logs --source client --level warn --since 15m
./dev-cli logs --request <request-id> --expand
./dev-cli logs --organization <id-or-slug> --route /admin
./dev-cli logs --json
```

Run `./dev-cli logs --help` for all filters. `--level` is a minimum severity. `--expand` prints the
complete redacted structured event; `--json` emits one event per line. Existing source, service,
request, user, organization, route, time, and limit filters also apply to discovery and following.

### Reproduction windows and following

```sh
./dev-cli logs mark
# Reproduce the behavior, then inspect just that window:
./dev-cli logs --since mark --expand
./dev-cli logs mark --show
./dev-cli logs --since 15m --until 5m --json
./dev-cli logs --request <request-id> --follow
```

The marker is a worktree-local timestamp, not a snapshot or a server action. Both time boundaries
are inclusive and accept ISO timestamps, relative durations (`ms`, `s`, `m`, `h`, `d`), or `mark`.
Relative boundaries are resolved once when the command starts. `--follow` (`-f`) prints the latest
matching entries, then polls for complete appended NDJSON records until Ctrl-C. It tolerates a
missing file while waiting for development startup and detects file replacement or observed
truncation. It is not a durable log subscription: events written and rotated away between polls can
be missed, as can a truncate-and-regrow on the same inode between polls. Reads and trace inspection
use the current `.dev/logs.ndjson`, not rotated archives.

### Structured filters and discovery

```sh
./dev-cli logs --field status=500 --has error --grep 'timeout|failed'
./dev-cli logs --field outcome.operation=publish --field outcome.ok=true
./dev-cli logs --list fields
./dev-cli logs --list events --source client
./dev-cli logs --list sources
./dev-cli logs --list levels
./dev-cli logs --values organization.slug --since 1h --json
```

Repeat `--field dot.path=value` and `--has dot.path` to combine conditions with AND. Field values
are parsed as JSON when valid (numbers, booleans, null, arrays, and objects); otherwise they are
exact strings. Quote a numeric string as JSON to distinguish it from a number, for example
`--field 'status="500"'`. `--has` checks existence, including null and false. `--grep` is a
case-insensitive regular expression over the redacted event, not raw log bytes. `--event` matches
the first available event name, client event/action, or message exactly.

Discovery supports `fields`, `events`, `sources`, `levels`, and `services`. It counts all matching
events before applying `--limit` to the resulting rows (default 100). Fields include nested paths,
counts, and observed types; `--values` reports counted values for any nested path. Discovery and
following cannot be combined. All output modes, value counts, and filters operate on recursively
redacted data, including credential-like keys, body fields, and known invitation/report capability
paths. This cannot identify arbitrary secrets or participant content embedded in otherwise safe
message strings; the logging prohibition above still applies.

### Request timeline

```sh
./dev-cli trace <request-id>
./dev-cli trace <request-id> --json
```

Trace selects request-correlated events and reports their recorded timestamps, method, path/route,
status, source, level, service, and evlog `durationMs`, when present (also accepting legacy numeric
`duration`). Rounded string durations such as `1.23s` remain labels, never inferred precise timings.
It deliberately omits arbitrary messages and domain payloads.

Development request instrumentation adds `localTrace` to the request-wide event. Its `durationMs`
measures the local request scope; its spans record existing `traced()` scopes with code-owned names,
operations, IDs, optional parent IDs, status, and measured wall-clock offsets/durations. `startMs`
is relative to the local request scope start. Trace prints those measured spans ordered by offset,
retaining `id`/`parentId` nesting and an `eventIndex` identifying their event in the request timeline. It
validates the envelope and span fields, drops invalid spans (including duplicate IDs, missing
parents, and cycles), and reports the rejected count. Extra properties are not included.

This is **partial instrumentation**, not a profiler for every database query. Concurrent or nested
spans can overlap: do not sum their durations. Uninstrumented work is not assumed to be database
time, and the command does not invent child-exclusive or unattributed timings. Juno's local log
is not Praktik's Sentry span sink; development measurements do not require Sentry initialization.
If the event has no local spans field, trace explicitly reports span instrumentation as
`unavailable`; a valid empty spans array means instrumentation is present but captured no completed
scopes. A request-wide event may be the only timeline entry. An absent duration is unknown, not zero.

## Enforcement and review

ESLint rejects `console.*` in application code under `src/`; development tooling may still write
terminal output. Use evlog instead of suppressing the rule.

Evlog does not currently publish an ESLint plugin. Its separate `@evlog/cli` offers `doctor` and
coverage mapping, but coverage mapping does not yet support SvelteKit, so it is not a Juno CI gate.
Revisit it when SvelteKit mapping is officially supported.

References:

- [SvelteKit integration](https://www.evlog.dev/integrate/frameworks/sveltekit)
- [Client logging](https://www.evlog.dev/use-cases/client-logging)
- [Best practices](https://www.evlog.dev/reference/best-practices)
- [Structured errors](https://www.evlog.dev/learn/structured-errors)
- [SvelteKit on Cloudflare](https://docs.sentry.io/platforms/javascript/guides/cloudflare/frameworks/sveltekit/)
