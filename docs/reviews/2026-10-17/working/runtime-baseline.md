# Runtime baseline

Recorded 2026-10-18 (UTC); verification-only work for the 2026-10-17 review.

## Scope and starting point

- Read `AGENTS.md` and `docs/development.md` before verification.
- Branch `main`, starting commit `15daacb`.
- Initial `git status --short`: only untracked `docs/reviews/`.
- Node `v24.22.0`; pnpm `11.21.0`.
- No application edits, server restarts, authentication changes, migrations, seeds, ingest, or database resets performed. Browser session reserved for coordinator; no `./dev-cli browser` commands run.
- Shared worktree changed during verification (Slovak message files, conversation settings page, and new settings browser spec appeared). Results are a baseline observation, not proof of the coordinator's eventual final tree.

## Check and test results

Executed sequentially (no build, Cloudflare suite, full verification, or E2E run):

```sh
mkdir -p .dev/verification-2026-10-17
pnpm check > .dev/verification-2026-10-17/check.log 2>&1
pnpm test > .dev/verification-2026-10-17/test.log 2>&1
```

Both commands exited **0**. Artifacts are Git-ignored (confirmed with `git check-ignore`).

| Command | Result | Counts |
| --- | --- | --- |
| `pnpm check` | PASS | 0 errors, 4 warnings in 3 files |
| `pnpm test` | PASS | 123 test files passed; 564 tests passed; 0 failed; duration 104.42 seconds |

Pre-existing check warnings:

- `src/routes/(account)/account/settings/+page.svelte:11`: initial-only capture of `form` and `data` (two warnings).
- `src/routes/(org)/o/[organizationSlug]/(voting)/c/[conversationSlug]/+page.svelte:63`: `butterflyFlight` assigned without `$state`.
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/+page.svelte:20`: initial-only capture of `form`.

Tests emitted repeated Svelte `derived_inert` client warnings. No test failures were reported.

## Server, database, and browser readiness

Exact inspection commands:

```sh
pnpm dev:status
./dev-cli auth status
./dev-cli sql --db control 'select count(*) as user_count from "user"'
./dev-cli sql --db organization 'select count(*) as conversation_count from conversation'
curl --silent --output /dev/null --write-out 'GET / HTTP %{http_code}\n' http://localhost:5173/
curl --silent --output /dev/null --write-out 'GET /__dev/components HTTP %{http_code}\n' http://localhost:5173/__dev/components
curl --silent --output /dev/null --write-out 'GET /__dev/users HTTP %{http_code}\n' http://localhost:5173/__dev/users
curl --silent --output /dev/null --write-out 'GET /auth/login HTTP %{http_code}\n' http://localhost:5173/auth/login
curl --silent --output /dev/null --write-out 'GET /auth/sign-in HTTP %{http_code}\n' http://localhost:5173/auth/sign-in
pnpm exec playwright install --list
./dev-cli logs --level error --since 15m
./dev-cli logs --level error --since 5m --expand
```

- **Server process running:** existing managed server at `http://localhost:5173`, PID `52578`; left untouched.
- **HTTP readiness partial:** `/` returned 302, `/__dev/components` and `/__dev/users` returned 200. Later `/auth/sign-in` returned **500**. The nonexistent `/auth/login` also returned 500 on two probes. The sign-in page is therefore not ready despite process liveness; root cause not established in this verification pass.
- **Local databases reachable and populated:** read-only aggregate SQL succeeded: control has 15 users; organization has 105 conversations. CLI describes its local connection as read-write, but only the SELECT statements above were executed. Full schema compatibility was not assessed and no migrations were attempted.
- **Saved authentication NOT ready:** `./dev-cli auth status` exited 1 with `TypeError: Cannot read properties of null (reading 'user')`, at `scripts/dev-cli.ts:116`, called by auth status at line 259. Inspection of `verifySession` shows it assumes the JSON get-session response is non-null. The saved session did not verify; identity was not replaced or cleared. Coordinator must handle authentication before authenticated interaction.
- **Browser tooling available:** installed project Playwright Chromium and headless shell revision 1234 were listed. The passing Vitest suite also exercised client/browser tests. The shared authenticated agent-browser session was not opened or modified, so its readiness is unverified.
- **Unified logs:** both recent-error queries above produced no output; absence of records does not explain or negate the observed HTTP 500 responses.

## Follow-up: CLI fix and corrected runtime diagnosis

The original HTTP readiness observations above were against the recorded URL, **not a verified Juno listener**. Follow-up process inspection establishes that they must not be interpreted as Juno application/auth failures:

- `lsof -nP -iTCP:5173 -sTCP:LISTEN` identifies PID `49429` listening on `[::1]:5173`.
- `lsof -a -p 49429 -d cwd,1,2 -Fn` identifies its working directory as `/Users/beowulf/.herdr/worktrees/app/feature-ingestion-tracking`, not this checkout.
- `curl` against `http://127.0.0.1:5173/auth/sign-in` reports HTTP `000` (no IPv4 listener); localhost probes reach the unrelated IPv6 listener. The saved response body from the HTTP 500 probe is only `{"message":"Internal Error"}`.
- PID `52578` does not exist. `ps -ax -o pid=,pgid=,comm=` shows an orphaned `workerd` PID `53390` still in process group `52578`. This explains the false-positive `pnpm dev:status`: `scripts/dev-service.ts` tests `process.kill(-pid, 0)` (group existence), not actual Vite readiness.
- `./dev-cli logs --limit 15 --expand` shows latest Juno logs on **2026-10-14**, with successful sign-in responses then. Recent-error queries are empty because current HTTP requests hit the other worktree.

**Exact attributable runtime cause:** stale Juno process/port metadata plus another worktree occupying the recorded localhost port. The other application's internal 500 cause is outside Juno and was not diagnosed. There is no evidence here for a Juno auth implementation fix. Proposed infrastructure remedy: coordinator-authorized fresh `pnpm dev:start` on an unused port, verifying listener cwd and CLI URL context. Starting the server remains deferred to coordinator; no process stopped/restarted and no auth/browser identity changed. Status-liveness hardening in `dev-service.ts` is a separate task, outside current ownership.

### Owned CLI fix

`scripts/dev-cli.ts` now recognizes a JSON `null` get-session payload and throws the existing CLI unauthenticated error, `Not authenticated.`, before accessing properties. Valid-session output, non-null invalid-response errors, HTTP error messages, and network behavior remain unchanged. No new exports or command APIs added.

New `scripts/dev-cli.spec.ts` exercises the actual `auth status` command through Citty, with filesystem and fetch mocked so tests cannot read/write real auth state. Five regressions cover null session, malformed session object, JSON HTTP error details, non-JSON HTTP status text, and valid-session output.

Checks performed:

```sh
pnpm exec prettier --write scripts/dev-cli.ts scripts/dev-cli.spec.ts
pnpm exec vitest run --project server scripts/dev-cli.spec.ts scripts/dev-cli-components.spec.ts scripts/dev-cli-sql.spec.ts > .dev/verification-2026-10-17/cli-tests.log 2>&1
pnpm exec prettier --check scripts/dev-cli.ts scripts/dev-cli.spec.ts
pnpm exec eslint scripts/dev-cli.ts scripts/dev-cli.spec.ts
pnpm check > .dev/verification-2026-10-17/check-after-cli.log 2>&1
```

- Focused CLI tests: **3 files, 15 tests passed**, exit 0 (includes 5 new tests).
- Owned-file Prettier and ESLint: **pass**, exit 0.
- Shared-tree follow-up `pnpm check`: **fails with 1 error, 4 warnings**. No diagnostics in owned CLI files. New concurrent error: `src/lib/server/account-organization-discovery.spec.ts:99` assigns `null` to `request.locals.user`, whose type accepts user or `undefined`, not null. Left untouched for its owner. This was not present in the original baseline.

## Authorized managed-server recovery

Coordinator authorized starting this checkout's normal managed server without killing other listeners. Recovery completed on **http://localhost:5184**.

- At recovery time, port 5183 was occupied by another process from this Juno checkout (PID 92227), whose HTTP probe timed out. It was left untouched, as was the unrelated 5173 listener.
- Confirmed 5184 had no listener using `lsof -nP -iTCP:5184 -sTCP:LISTEN`.
- Verified recorded PID 52578 was absent using `os.kill(pid, 0)`; archived only `.dev/server.pid` to ignored `.dev/verification-2026-10-17/stale-server.pid`. No process was signaled or killed.
- Ran `PORT=5184 pnpm dev:start`, then `pnpm dev:status`: managed PID **206**, URL **http://localhost:5184**.
- Startup needed time before binding; initial connection probes failed, then the bounded retry succeeded. `lsof -nP -iTCP:5184 -sTCP:LISTEN` now identifies Vite listener PID **487**. `lsof -a -p 487 -d cwd -Fn` confirms cwd **/Users/beowulf/code/demdis/juno**.
- Confirmed `.dev/config.json` contains port 5184 without printing any credentials. The default CLI URL now points at this server.

HTTP verification commands and results:

```sh
curl --retry 12 --retry-delay 2 --retry-connrefused --max-time 90 --silent --output .dev/verification-2026-10-17/juno-users.html --write-out '/__dev/users HTTP %{http_code}\n' http://localhost:5184/__dev/users
curl --max-time 90 --silent --output .dev/verification-2026-10-17/juno-sign-in.html --write-out '/auth/sign-in HTTP %{http_code}\n' http://localhost:5184/auth/sign-in
./dev-cli logs --route /auth/sign-in --since 5m
```

Both routes returned **HTTP 200**. Both response bodies contain Juno branding; sign-in contains an HTML form. Unified logs now show the real Juno `GET /auth/sign-in 200`. Responses were saved under ignored `.dev/` and not printed.

Use the explicit prefix **`JUNO_URL=http://localhost:5184 ./dev-cli`** for browser/auth work to avoid inherited URL overrides or future config changes. The configured default `./dev-cli` also targets 5184 when `JUNO_URL` is unset. Authentication/browser identity was not changed; coordinator/browser owner must verify or establish it themselves.

Message for browser owner **embed-runtime (7662e5ab-ddc5-4e5)**: use `http://localhost:5184` and `JUNO_URL=http://localhost:5184 ./dev-cli browser ...` / `... auth ...`. This subagent's available tool registry has no `steer_subagent` tool (confirmed by tool discovery), so direct steering could not be sent; coordinator must relay this handoff.

## Handoff

Original static checks and unit/browser suite passed with the warnings above; the follow-up shared-tree check has the unrelated concurrent test typing error described above. Local databases and this checkout's recovered application server at **http://localhost:5184** are available. Saved authentication remains unverified. Coordinator/browser owner retains authentication and browser ownership. Re-run checks against the completed shared tree; do not treat this baseline as final feature verification. Build, Cloudflare tests, analysis tests, and E2E were deliberately not run in this scope.
