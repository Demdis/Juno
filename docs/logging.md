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
complete structured event.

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
