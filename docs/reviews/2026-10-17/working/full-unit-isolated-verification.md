# Full unit/server + Chromium verification in an isolated workspace

## Result: FAIL — complete suite executed, no failures filtered or repaired

Execution occurred on **2026-10-18, 12:29:52–12:31:20 UTC**, under the requested review directory dated 2026-10-17. Vitest itself reported 70.45 seconds. This is a test-executor report only; no application, infrastructure, migration, or test-source changes were made by this executor.

| Scope | Files | Passed tests | Failed tests | Skipped/pending/todo |
| --- | ---: | ---: | ---: | ---: |
| Full package Vitest suite | 172 | 987 | 10 | 0 |
| Server project | 136 | 898 | 1 | 0 |
| Chromium client project | 36 | 89 | 9 | 0 |
| Actual PostgreSQL-backed subset (included in server totals) | 20 | 98 | 1 | 0 |

File-level result: **162 passed, 10 failed**. Independently matched the input manifest against the configured `src`/`scripts` test-file patterns: **172 expected files, 172 reported files, no missing or extra files**. Vitest exit status: **1**. JSON's nested-suite counts are 349 passed / 20 failed / 369 total; those are describe-suite counts, not file counts. No missing-fixture skips were accepted. No focused reruns, retries, flaky exclusions, timeout increases, source fixes, or test fixes were used.

## Exact source snapshot and artifacts

- Git HEAD: `15daacbb5e973af9bec81a4814aba90e7c93c474`.
- Run UUID: `3aa46325-68ac-44e4-8fd6-be8e30be273f`.
- Snapshot contains **1,180 regular files**, copied from `git ls-files -c -o --exclude-standard -z`, deduplicated and sorted. Deleted tracked files were omitted. This includes modified tracked and untracked nonignored files, not just HEAD.
- Snapshot SHA-256: `459e07159586331f37240e8b9acceb4f63033eace9b8362ac0f00270ea88b194`.
- Hash definition: SHA-256 of the concatenation, in sorted path order, of `relativePath + NUL + fileContentSHA256 + LF`. `snapshot.json` records every input path and content hash.
- Ignored run directory: `.dev/full-unit-3aa46325-68ac-44e4-8fd6-be8e30be273f/`.
- Private workspace: the run directory's `workspace/`.
- Run-local driver: `.dev/full-unit-driver.mjs`, SHA-256 `597616f92bd70eed52be43aa5dc16263ca377ab9988bf1fd8831401ef0f46ee0`.
- Artifacts: `snapshot.json`, `run.json`, `migrate-control.log`, `migrate-organization.log`, `sync.log`, `vitest.log`, `vitest-results.json`, and browser failure screenshots under the private workspace's `src/**/__screenshots__/`.

A post-run comparison found concurrent shared-tree edits to **`project.inlang/settings.json`** and **`services/analysis-worker/tests/test_card_output_postgres.py`** relative to the copied snapshot. The result verifies the copied snapshot, **not those later edits or an automatically updated integrated tree**. The executor did not change those files or recopy them. The coordinator subsequently confirmed localization workflow `wf_2acb3226ef18` started after this run's launch. The private source copy was already complete before migrations began at 12:29:52.741 UTC and before Vitest launched at 12:29:56.183 UTC. Treat this as the exact **pre-localization regression baseline**, not verification of the later localization/Python changes. No compile failure is being attributed to an in-flight localization copy; no post-launch source recopy occurred.

### Workspace isolation

The copy excluded `.git`, `.dev` (including auth/browser state), `.svelte-kit`, `node_modules`, `videos`, `.wrangler`, `.env*`, and `.dev.vars*`. Existing `node_modules` was symlinked for installed dependencies only. No shared application server, production build, shared generated types, shared browser session, or saved authentication was used.

Private-only safety configuration adjustments, after recording the source manifest:

1. Added `cacheDir: '.unit-vite-cache'` to copied `vite.config.ts` so both extending projects use a private Vite cache. Used Vite's runner config loader to avoid bundled config output through shared `node_modules`.
2. Rewrote both copied Wrangler Hyperdrive `localConnectionString` values to the owned databases; removed `env` (including staging) and observability configuration; set R2 to a local-only test bucket with `remote: false`. No production binding fallback remained for database resolution.
3. Created a new **0600** private `.dev.vars` containing only the two owned database URLs, random test-only Better Auth secret, and `DEV_ROUTES_ENABLED=true`. The root secret file was never copied. The temporary private secret file and URL-bearing private Wrangler config were removed after the run.

The shared 5184 dev service and the user's `fed7` browser session were not addressed, stopped, reused, or authenticated by any command in this run. Chromium was launched by Vitest's Playwright provider with independent ephemeral browser state.

## Pre-execution database and environment audit

Read `AGENTS.md`, `docs/development.md`, `package.json`, `scripts/db.ts`, both Drizzle configs, `vite.config.ts`, `wrangler.jsonc`, the database clients/environment resolver, PostgreSQL pool helper, auth-email and Sentry initialization, SQL fixture statements, and the existing isolated-harness safety/workspace functions. The existing E2E harness was **not invoked**; neither its main entry/gates, Playwright global setup, nor E2E server ran.

Searched the complete server/client test tree and script tests for database construction, PostgreSQL URLs, environment reads, `.dev.vars`, and platform proxy use. All 20 actual database test files use:

- `process.env.ORGANIZATION_DATABASE_URL ?? connectionStringFromDevVars()` (19 files), or
- `process.env.CONTROL_DATABASE_URL ?? connectionStringFromDevVars()` (`participant-context.spec.ts`).

Their fallback readers read the cwd-relative `.dev.vars` and extract only the corresponding database URL. Both primary environment values and the fallback file therefore point to the same owned databases. Their client constructors pass the resolved string through `getPostgresClient(connectionString)` without substituting a default target. The shared resolver prioritizes Hyperdrive over URL values, so both private Hyperdrive bindings were rewritten as well. The literal normal-local URL in `scripts/dev-cli-sql.spec.ts` is an assertion about a pure URL-resolution function, not a database connection. Drizzle configs' normal-local fallbacks were shadowed by explicit owned environment values.

Child-process environment was an **allowlist**: inherited only `PATH`, `SystemRoot` if present, and `TMPDIR`, then supplied private `HOME`, `CI=1`, `NODE_ENV=test`, the two owned URLs, random test secret, dev flag, disabled Wrangler metrics, and the existing Playwright binary-cache path. No root `.env*` files, external email, Sentry, Hatchet, AI/provider, Cloudflare account credentials, PG overrides, NODE_OPTIONS, or other service credentials were inherited. Application Sentry's `MODE !== 'test'` gate disables SDK reporting in this test mode. Email tests inject mocks; no real email credentials were supplied. The Hatchet/analysis worker was not started.

## Owned databases, migrations, fixtures, and cleanup

Exactly two fresh local databases were created:

- `juno_unit_3aa4632568ac44e48fd6be8e30be273f_control`
- `juno_unit_3aa4632568ac44e48fd6be8e30be273f_organization`

The maintenance connection was loaded internally from the existing local environment, validated to use explicit `127.0.0.1` PostgreSQL without URL options/hash, and changed to `/postgres`. No connection URL, password, or auth secret is included in this report.

Each name was checked absent in `pg_database`, then claimed with **CREATE DATABASE without IF NOT EXISTS**, using `TEMPLATE template0`; cleanup ownership was recorded only after successful creation. Each database connection explicitly verified `current_database()` before migration and again before fixture writes. The only fixture SQL loaded was:

- `fixtures/control/development-conversation.sql`
- `fixtures/organization/development-conversation.sql`

Both fixtures loaded successfully, on the corresponding owned database. Normal pinned Drizzle migration chains succeeded on the two empty databases, including the current organization migration chain through 0022. PostgreSQL identifier-truncation notices were recorded in migration logs. No normal-local migration package script was invoked. **The primary local database, its unknown historical 0006 checksum, and its blocked 0022 application were not changed, seeded, reset, or repaired by this run.** No other local/control/staging/production database was written.

The driver used `finally` cleanup, terminated/verified only its detached subprocess groups, dropped only the two successfully created names with `DROP DATABASE ... WITH (FORCE)`, then queried `pg_database` for those exact names. `run.json` records both drops and **`noOwnedDatabasesRemain: true`**. No shared process termination or global browser cleanup occurred.

## Exact commands

Launcher from shared root (driver performs all tooling in the private workspace):

```sh
node .dev/full-unit-driver.mjs
```

Within the private workspace, using the installed dependency binaries at the shared root's `node_modules/.bin` and the sanitized environment described above:

```sh
drizzle-kit migrate --config drizzle.control.config.ts
drizzle-kit migrate --config drizzle.organization.config.ts
# The driver then verifies current_database() and loads each SQL fixture directly
# via postgres(value).file(privateWorkspaceFixturePath).
svelte-kit sync
vitest run --mode test --configLoader runner --maxWorkers 2 \
  --reporter default --reporter json \
  --outputFile /Users/beowulf/code/demdis/juno/.dev/full-unit-3aa46325-68ac-44e4-8fd6-be8e30be273f/vitest-results.json
```

This runs the same complete server and Chromium projects as package `pnpm test` (`vitest run`), with a two-worker limit and additional reporting/safety options, **without file or test-name selectors**. No E2E, Cloudflare workerd suite, Python worker tests, build, or application/queue end-to-end verification is implied.

## Preserved failures

All nine Chromium failures reported **`Test timed out in 15000ms`**; they were retained as failures, not classified as harmless flakes. Paths below are relative to the source root.

| File | Failed test |
| --- | --- |
| `src/lib/components/report-configuration/publication-guidance.svelte.spec.ts:55` | explains exposure before public save and requires explicit card selection |
| `src/lib/components/public-report/report-ai-summary.svelte.spec.ts:11` | reads raw streamed text and renders it as Markdown |
| `src/lib/components/public-report/report-statements-table.svelte.spec.ts:34` | flips one statement, overall and groups, between percentages and vote counts |
| `src/lib/components/voting/cluster-statement-card.svelte.spec.ts:26` | presents a skip-defined statement with skip percentages |
| `src/lib/components/voting/statement-voting-card.svelte.spec.ts:101` | switches only the displayed statement text and wording |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/overview-action-hierarchy.svelte.spec.ts:61` | puts canonical voting and public report first, with adjacent canonical copy and compact counts |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/ambassador/own-channel-links.svelte.spec.ts:34` | copies two arbitrary channels with the same fixed own source, not new source records |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/settings-repeat-save.svelte.spec.ts:89` | preserves native and bound values across saves while refreshing canonical data |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/_components/analysis-run-cohort.svelte.spec.ts:89` | unmounts filtered run card outputs on canonical selection and restores them on return |

The PostgreSQL-backed server failure:

- `src/lib/server/repositories/participant-conversation-provenance.spec.ts:235`
- Test: **snapshots flow-card provenance and preserves it on an idempotent replay**.
- Expected dispositions: `['accepted', 'replayed']`.
- Received dispositions: `['accepted', 'recovered']`.
- Its other two tests passed. No root-cause claim or repair was made.

Additional retained diagnostics: a Vitest forks-worker termination timeout for `organization-events.spec.ts` (its 28 assertions passed), Vite SSR evaluation errors about undefined `wrapDynamicImport`, and Svelte `derived_inert` warnings in sidebar-language tests. These are in the full log; the run is not a clean pass despite the passing assertion majority.

## PostgreSQL tests actually executed

These are the 20 files identified by the audited connection helpers; all **99** test cases executed, with no DB-disabled skips. Paths abbreviated under `src/lib/server/`:

| File | Passed | Failed |
| --- | ---: | ---: |
| `conversation-analysis-request.spec.ts` | 2 | 0 |
| `statement-moderation-store.spec.ts` | 3 | 0 |
| `repositories/ambassadors-overview.spec.ts` | 1 | 0 |
| `repositories/ambassadors.spec.ts` | 5 | 0 |
| `repositories/conversation-embeds.spec.ts` | 22 | 0 |
| `repositories/conversation-exploratory-analyses.spec.ts` | 6 | 0 |
| `repositories/conversation-flow-answer-summary.spec.ts` | 3 | 0 |
| `repositories/conversation-reports.spec.ts` | 12 | 0 |
| `repositories/conversation-source-summary.spec.ts` | 2 | 0 |
| `repositories/organization-sources.spec.ts` | 6 | 0 |
| `repositories/participant-account-link-attribution.spec.ts` | 2 | 0 |
| `repositories/participant-account-link-merge.spec.ts` | 3 | 0 |
| `repositories/participant-context.spec.ts` (control DB) | 1 | 0 |
| `repositories/participant-conversation-attribution.spec.ts` | 6 | 0 |
| `repositories/participant-conversation-provenance.spec.ts` | 2 | 1 |
| `db/organization/ambassadors.schema.spec.ts` | 5 | 0 |
| `db/organization/attribution.schema.spec.ts` | 4 | 0 |
| `db/organization/conversation-numbering.schema.spec.ts` | 6 | 0 |
| `db/organization/events.schema.spec.ts` | 4 | 0 |
| `db/organization/sources.schema.spec.ts` | 3 | 0 |

Other repository/schema tests may use mocks; they are not inflated into this PostgreSQL-backed count. Prior `pnpm check` / focused-test results supplied by the coordinator were not rerun or substituted for this full-suite result. No commits were created.

## Follow-up: test-only Chromium timeout triage (2026-10-18)

### Scope and integrity

Used **the same preserved workspace**, original snapshot SHA-256 `459e07159586331f37240e8b9acceb4f63033eace9b8362ac0f00270ea88b194`. No current-root source/messages were recopied. Verified every manifest-listed application/test/message input before every run and again after the last run: **zero mismatches**, excluding the already documented private safety-config exceptions. Did not touch the separately assigned provenance test or run server tests again. No application/test assertions, timeouts, or skip settings were edited.

No DB was needed or created. Both process-environment URLs, private fallback `.dev.vars` URLs, and private Wrangler Hyperdrive bindings were set to **unreachable loopback port 1** with test-only dummy credentials and test-only names; no dropped original URLs or normal local DB defaults were reused. Inspected all nine fixtures: they render components with local props and mocked forms/navigation/remotes/fetch, rather than DB fixtures. Child environment remained allowlisted and test-mode-only, as in the original run. Temporary private `.dev.vars` and Wrangler config were removed again at completion. Only owned detached process groups were stopped, and every phase receipt records successful termination. No shared browser/auth/server, E2E, worker, build, or commit operation occurred.

### Results, without replacing the original failure

All valid reruns used **one client worker and disabled file parallelism**, with the original **15,000 ms test timeout unchanged** and no automatic retries. Trace capture was enabled for observability.

| Phase | UTC interval | Scope | Passed | Failed | Skipped/pending | Vitest duration | Process wall/user/system seconds |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- |
| `warm2-focused` | 12:39:49–12:40:17 | original nine failing files | 35 | 0 | 0 | 20.38 s | 27.77 / 45.82 / 6.68 |
| `warm-full` | 12:40:27–12:41:46 | all 36 Chromium files | 98 | 0 | 0 | 68.80 s | 79.18 / 185.03 / 67.21 |
| `cold-focused` | 12:42:01–12:42:30 | same nine files; fresh private Vite cache | 35 | 0 | 0 | 21.81 s | 29.24 / 50.16 / 7.44 |
| `cold-generated-full` | 12:43:31–12:44:48 | all 36 files; fresh private Vite cache AND absent generated Paraglide output | 98 | 0 | 0 | 69.75 s | 77.19 / 190.64 / 54.68 |

The full project passes are **client-only**, not a new integrated 997-test pass. The original **987 passed / 10 failed** result and its DB semantic failure remain recorded above. Current-root localization/Python edits remain outside this baseline's coverage.

#### Preserved instrumentation failure

The first serial attempt, `warm-focused` (12:38:31–12:38:57 UTC), used default trace paths. Vitest's attachment copier hit **`ENAMETOOLONG`**, flattening a long source-directory + test-name trace path into a filename exceeding the filesystem component limit. It reported **5 failed files / 4 passed files**, 18 passed tests of 35 planned, no failed test assertions, and an internally inconsistent/incomplete pending summary (JSON `numPendingTests: 1` plus a warning that tests were still running). This attempt is **not valid passing coverage**. Its log, JSON, screenshots and traces were retained.

Remedied only the run-local diagnostic configuration: added private `.triage.vite.config.ts`, importing the unchanged private base config and setting the client trace output directory to short private `.ut`. No application, test, timeout, or assertion code changed. All four subsequent phases completed normally. The report does not hide the failed instrumentation attempt.

### Screenshots and fixture/action inspection

Inspected all nine **original failure screenshots** before classification. They show rendered English UI, not missing-module/loading-error screens:

| Original failing file | Screenshot state at timeout |
| --- | --- |
| `publication-guidance.svelte.spec.ts` | Save Analysis as Report trigger visible; dialog not yet open. |
| `report-ai-summary.svelte.spec.ts` | Generate AI summary trigger visible; summary not yet displayed. Fetch is a test-injected closed ReadableStream, not an external provider request. |
| `report-statements-table.svelte.spec.ts` | First statement has switched to counts; second remains percentages. The test had progressed into its toggle/assertion sequence. |
| `cluster-statement-card.svelte.spec.ts` | Skip-defined content and “50% of Group A skipped this statement” are rendered. |
| `statement-voting-card.svelte.spec.ts` | Language menu open, original-language choice visible; displayed text still Czech. |
| `overview-action-hierarchy.svelte.spec.ts` | Canonical links and count summary rendered; copy trigger visible. |
| `own-channel-links.svelte.spec.ts` | First channel populated and copy control shows Copied; the corresponding feedback is rendered. |
| `settings-repeat-save.svelte.spec.ts` | Title changed, description still initial. The test had started its input sequence. |
| `analysis-run-cohort.svelte.spec.ts` | Selected card results and cohort tabs rendered in the run view. |

These are isolated component-test renders without the application layout/global styling, not production-shaped application screenshots. Narrow tester iframe/layout appearances alone do not prove a production layout defect.

The warm serial traces exercise the actual UI actions successfully: dialog open/selection/save, mocked streaming summary, per-statement toggle and reverse toggle, cluster-card flip, language-menu selection, clipboard copy feedback, native/bound setting updates with canonical refresh, and cohort switching/unmount/remount. No test-body manual delays or timeout increases were added.

| Previously failing test | Original reported test duration ms | Warm serial focused ms | Fresh cache + regenerated i18n full-project ms |
| --- | ---: | ---: | ---: |
| publication guidance / explicit selection | 17,903 | 857 | 216 |
| streamed Markdown summary | 18,009 | 273 | 107 |
| statement percentage/count flip | 20,148 | 263 | 280 |
| skip-defined cluster statement | 17,720 | 92 | 84 |
| displayed language/wording switch | 18,200 | 234 | 130 |
| overview canonical actions/copy | 17,838 | 86 | 100 |
| ambassador own-channel copy | 20,488 | 169 | 201 |
| settings repeated save | 17,856 | 184 | 240 |
| analysis cohort unmount/remount | 17,896 | 112 | 145 |

Original reported durations include timeout handling overhead beyond the configured 15 seconds. In the warm focused traces, the longest individual recorded browser action/assertion group for these tests was **280.01 ms**; no click/fill command failed. A few internal `Frame.expect` “Expect failed” entries are the short positive probes used by successful **negative existence assertions** (`not.toBeInTheDocument`), not final failed test assertions or disconnected transport. Assertions ultimately passed as recorded in the JSON result.

### Readiness, console, transport, and cold generation

- Both cold runs visibly logged Vite dependency bundling. Nine focused tests still passed cold; the complete 36-file project also passed with a fresh cache. Therefore **a warm Vite cache is not necessary for these tests to meet 15 seconds under serial settings**.
- For `cold-generated-full`, moved only private ignored generated `src/lib/paraglide` output aside, together with the private Vite cache, without pre-running `i18n:compile`. The ordinary Paraglide Vite plugin regenerated it and **98/98 tests passed**. All **25 generated files** exactly matched the saved pre-run generated content afterward. The manifest-listed source/messages were unchanged. This does not support “missing explicit pre-test i18n compilation” as the cause of the original timeouts.
- Analyzed Playwright trace actions, console records, frame snapshots, HTTP statuses, and WebSocket handshakes. Trace requests observed in these reruns targeted only the private **`localhost:63315`** test server; successful browser/tester WebSocket handshakes were recorded. No transport-disconnected or page-crash error was observed in either the original text log or these rerun console/action records. Original failure traces did not exist, so a transient original transport stall cannot be categorically excluded.
- Private test-server console logs still contain SvelteKit SSR `wrapDynamicImport` errors. Trace console/network records identify fixture image loads such as **`/existing-cover.png`** and **`/saved-cover.png`**, which do not exist as served test assets; their fallback SSR path returns 500 and can log that telemetry error. These occur in the settings fixture's upload/failure scenarios even on passing complete runs. No production fix was attempted. Their presence is **not sufficient to explain the original nine timeouts**, and the diagnostic noise remains unresolved.
- The original full run combined server work, browser file parallelism, module import/dependency work, and Chromium actions. Serial client-only execution changes more than one scheduling/load variable. Faster completion and successful intermediate/final states support a **load/concurrency-sensitive execution failure**, but there was no original CPU profile or trace. **CPU starvation versus browser scheduling/readiness/RPC latency is not causally isolated.** It would be inaccurate to label the nine failures proven flakes, or claim a persistent async UI bug/transport disconnect has been proved or disproved under original concurrency.

### Commands and artifacts

Run-local launcher (no source recopy):

```sh
node .dev/chromium-triage-driver.mjs warm-focused       # retained trace-path failure
node .dev/chromium-triage-driver.mjs warm2-focused      # 35/35
node .dev/chromium-triage-driver.mjs warm-full          # 98/98
node .dev/chromium-triage-driver.mjs cold-focused       # 35/35
node .dev/chromium-triage-driver.mjs cold-generated-full # 98/98
python3 .dev/analyze-unit-traces.py
python3 .dev/extract-triage-screenshots.py
```

Successful phase command, executed from the preserved private workspace with the scrubbed environment and installed dependency binary:

```sh
/usr/bin/time -l /Users/beowulf/code/demdis/juno/node_modules/.bin/vitest run \
  --mode test --config .triage.vite.config.ts --configLoader runner \
  --project client --maxWorkers 1 --no-file-parallelism \
  --reporter default --reporter json \
  --outputFile <original-run-directory>/chromium-triage/<phase>.json \
  [the nine exact original failing file paths for focused phases only]
```

Private wrapper changes **only trace output configuration**, preserving default timeout and original project inclusion. `cold-*` moves aside `.unit-vite-cache`; `cold-generated-full` additionally moves aside private ignored generated Paraglide output. No shared cache or generated output is removed.

All evidence is ignored under `.dev/full-unit-3aa46325-68ac-44e4-8fd6-be8e30be273f/chromium-triage/`:

- `<phase>.log`, `<phase>.json`, `<phase>-run.json` (exact argv, UTC times, source-integrity result, process cleanup).
- `original-screenshots/` (original nine screenshots preserved before reruns).
- `<phase>-traces/` (Playwright zip traces) and `<phase>-artifacts/`.
- `trace-analysis.json` (per-phase action, console and request analysis).
- `cold-generated-full-final-screenshots/` and `index.json` (nine final successful-test frames extracted from traces).
- Saved private caches and `paraglide-before-cold-generated-full/` for the generation comparison.

Playwright appends trace chunks when the same output filename already exists. The analysis explicitly selects each phase by its UTC receipt and trace context metadata, rather than counting stale chunks as new tests. Original screenshots are not replaced by the later success frames.

### Remaining gates

1. Original full-suite result remains **FAIL**: this triage does not erase nine observed timeouts or repair the separately owned DB semantic failure.
2. Serial Chromium coverage for this pre-localization snapshot is now demonstrated both warm and cold, including plugin-driven i18n generation. It does not certify the localization-in-flight/current root.
3. A causal reproduction/profile under original combined concurrency is still needed to distinguish CPU contention from browser/test-server scheduling or transport latency. No “flake” exemption is justified by this report alone.
4. Missing-fixture image/SSR telemetry noise and the first trace-path tooling error remain recorded, not fixed in production/test code.
5. No full app, actual external providers, worker queues, Cloudflare runtime, or E2E behavior is proven by these component tests.
