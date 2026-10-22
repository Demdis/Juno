# Isolated E2E execution — definitive single-run outcome

## Outcome: FAILED before tests (exit 1)

Executed exactly once under explicit coordinator authorization, after reading AGENTS.md,
`docs/development.md`, `scripts/verify-isolated-e2e.md` and the complete final safety review,
including its 30-file SHA-256 manifest:

```sh
JUNO_E2E_EXECUTION_APPROVED=independent-safety-review-complete JUNO_E2E_COORDINATOR_AUTHORIZED=fresh-local-e2e-approved pnpm test:e2e
```

No extra arguments, outer timeout, alternate launcher, source edits, fixes, commits or second attempt.
Before execution, a read-only SHA-256 verification matched **all 30/30 entries**, including
`pnpm-lock.yaml`, `package.json`, installed Playwright 1.62.1 `coreBundle.js`, harness, configs,
fixtures and tests. The runner additionally performs its installed Playwright ownership hash gate.
The previously reviewed 31 guard passes are review evidence, not checks rerun in this execution.

## Actual phase and first failure

Run identity: `7d22a576a6217234b4ac94dd`.
Private directory: `.dev/e2e-QtRklE`; source workspace: `.dev/e2e-QtRklE/workspace`.

The private source-copy phase completed far enough to invoke the reviewed Vite build. The first
failure was **Vite config loading**, before compilation/build receipt validation or database CREATE:

```text
failed to load config from .../.dev/e2e-QtRklE/workspace/e2e.vite.config.ts
Error: Transform failed with 1 error:
[TSCONFIG_ERROR] Failed to load tsconfig '.svelte-kit/tsconfig.json': Tsconfig not found
plugin: vite:oxc
```

The runner then threw `Error: Isolated E2E subprocess failed` at
`scripts/verify-isolated-e2e.ts:189`, called from `main` line 217. Node reported v24.22.0;
`pnpm test:e2e` returned **exit 1**. No successful fresh build or build receipt is claimed.
No shared generated tsconfig/build assets were copied in to work around the failure.

## Project and testcase counts

- Configured project: **1**, `chromium`; actually started: **0**.
- Source-defined configured cases: **19** across home (2), auth (4), legacy embed (7),
  conversation placement (6, including its loop expansions). This is static source accounting,
  **not Playwright collection output**: collection was never reached.
- Executed cases: **0**; passed: **0**; failed testcases: **0**. The failure was infrastructure/build,
  not an assertion failure. No Playwright skipped-test count was produced.
- All six new placement cases remain unverified, including exact HTTPS allowed origin, two CSP
  denials, inactive source, and conversation/legacy mounted-frame vote-after-disable/count/reload.
  HTTPS outer-document to HTTP loopback behavior remains unproven; no validator/backend was weakened.
- Only Chromium is configured. Other browser projects and tests disabled or outside configured scope
  are not covered. No queue/Hatchet/Python/live-provider/email/production-Sentry coverage is claimed.

## Database ownership and cleanup

**Exact created database names: none.** CREATE/migrations/markers/fixtures were never reached.
The generated candidate names (not created, migrated, queried or dropped) were:

- `juno_e2e_7d22a576a6217234b4ac94dd_control`
- `juno_e2e_7d22a576a6217234b4ac94dd_organization`

This follows the actual failing phase and reviewed ordering: build must succeed before the CREATE
loop, and only successful CREATEs enter the ownership ledger. No database inspection or broad cleanup
was launched to compensate. No existing/populated database was targeted.

The build subprocess exited and the harness completed its own finally path without an ownership or
closure error. In reviewed code, `command()` awaits that registered group's finish (API/stdio close
and exact owned process-group disappearance), and workspace removal occurs only after
`closeAll()`/`assertStopped()`. A post-exit read-only filesystem check confirmed
`.dev/e2e-QtRklE` **does not exist**. Thus the observed cleanup evidence is successful harness closure
and actual private-directory absence, not an independently logged PID/signal trace. No PID was
printed; no independent OS descendant census is claimed. There was no manual process termination.

## Runtime observations and artifact limits

- Real OS Wrangler/workerd: **not launched**, so descendant/env precedence proof not exercised.
- Both Hyperdrive bindings and `current_database()`/ownership-marker proof: **not reached**.
- Embed host, managed Chromium BrowserServer, Playwright CLI: **not launched**.
- Browser native HTTP/accepted/upgraded socket closure: **not exercised**; no browser/native handle
  existed at the failure point. Guard-test evidence is not represented as runtime closure proof.
- Source-copy manifest was private and removed by authorized cleanup; no retained complete manifest
  audit or post-suite source check is claimed.
- No screenshots, browser traces or test results were generated.
- Redacted failure excerpt and execution summary:
  `.dev/isolated-e2e-7d22a576a6217234b4ac94dd-execution.txt` (not a full terminal transcript).
  No credentials, DB URLs, browser endpoint capabilities or auth state are included.
- Other owners' resources, shared auth, ports 5173/5183/5184, root build and application service
  were not used or stopped. No manual DB/reset/drop or source changes were performed.

The missing private generated tsconfig requires a separately reviewed remedy and renewed execution
permission. The authorization for this single attempt is consumed; **no automatic retry** was made.

## Bounded remediation authorization — NOT a retest

Following the failure above, the coordinator authorized only runner/focused-guard/document changes
and safe verification. No second preparation/build/E2E, database, application-server or browser
startup was authorized or performed. The failure history remains **exit 1, 0/19 executed, no DBs
created, private directory removed**.

Released changes awaiting renewed independent review:

- After current regular-file source copy and private config writes, sequentially await
  `pnpm exec svelte-kit sync`, then `pnpm i18n:compile`, then the unchanged test-mode Vite command.
  This creates the missing generated tsconfig before OXC loads the Vite config, and generates locale
  modules privately. Actual generator/build success remains untested.
- All three commands use the existing owned process-group `command()`/`launch()` path and private
  workspace cwd. pnpm is resolved through the filtered PATH; no shell launcher is added. Each command
  must exit successfully and finish its registered process group before proceeding.
- Preparation/build use the same filtered child environment with fake preparation-only credentials
  on validated fresh run-specific loopback DB names. Private Wrangler Hyperdrive config uses those
  same fake URLs in case sync loads the adapter. Runtime config/URLs are unchanged and not substituted
  with a populated/original-URL fallback.
- Existing build receipt, source-manifest rechecks, CREATE/marker ordering and cleanup conjunction
  are unchanged. Generated private output is not source-manifest input; shared `.svelte-kit` and
  Paraglide are not written. Lifecycle/native/copy helper implementations and CJS preload are untouched.

Safe checks actually executed for this remediation:

1. `pnpm exec tsx --test scripts/verify-isolated-e2e.guard-test.ts scripts/isolated-e2e-lifecycle.guard-test.ts scripts/isolated-e2e-native.guard-test.ts`
   — **33 passed, 0 failed, 0 skipped**, exit 0 (31 existing + 2 new order/ownership/env/bindings guards).
   Native sockets here are tiny loopback HTTP unit fixtures, not an app or browser.
2. Focused standalone `tsc --ignoreConfig --noEmit --target esnext --module esnext --moduleResolution bundler --types node --esModuleInterop --skipLibCheck`
   on runner, lifecycle, transport, workspace, all three guard files, isolated-env and Playwright config
   — exit 0.
3. `pnpm exec eslint scripts/verify-isolated-e2e.ts scripts/verify-isolated-e2e.guard-test.ts`
   — exit 0. CJS's three previously disclosed no-require-imports findings were not changed or relinted.
4. Actual runner and focused-guard unified diffs were checked against reconstructed baselines whose
   SHA-256 values exactly match the independent review's original manifest. This matters because
   these files remain untracked in the shared worktree; ordinary `git diff` alone would omit them.

Changed release hashes and final whitespace-check evidence are recorded in
`.dev/isolated-e2e-preparation-remediation-evidence.md`. The original 30-file review manifest is
**not updated or bypassed**. Its changed entries must receive renewed independent approval before
any explicit second single-run authorization. No consent-test or conversation-placement edits,
shared runtime access, generated-root writes, provider calls, DB operations or commits were made.

## SECOND ATTEMPT — FAILED during owned Wrangler readiness (exit 1)

This section is appended after the run concluded; all original history above is unchanged.
The coordinator explicitly authorized one second local attempt after renewed independent review
`cac49d4b` and notification of runtime owner `5762dae5`. The replacement executor independently read
AGENTS, development, the complete renewed safety review and execution history, and inspected the
actual runner, workspace/dependency helper, lifecycle/transport, Vite/Playwright and local Inlang
configuration. Read-only SHA-256 comparison against the **approved renewed manifest**, not the
candidate manifest, matched **50/50** before side effects and again immediately before invocation.

Exactly one invocation ran from the root, with no extra arguments or outer timeout:

```sh
JUNO_E2E_EXECUTION_APPROVED=independent-safety-review-complete JUNO_E2E_COORDINATOR_AUTHORIZED=fresh-local-e2e-approved /Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node --import /Users/beowulf/code/demdis/juno/node_modules/tsx/dist/loader.mjs scripts/verify-isolated-e2e.ts
```

No package manager, installation, source edit, fallback assets, timeout increase, restart or retry
was used. This attempt consumed the second authorization. No third execution is authorized.

### Observed preparation/build and failure

- Private workspace: `.dev/e2e-jqc8Ju/workspace`; private HOME/run directory: `.dev/e2e-jqc8Ju`.
- Owned direct SvelteKit sync completed successfully (inferred from sequential successful progress).
  Direct Paraglide reported `Successfully compiled inlang project`. Configuration uses the installed
  local message-format plugin, not a CDN module.
- The exact reviewed optimized test-mode Vite build completed; output reported `built in 7.18s`
  and `built in 23.58s`. The runner then passed its post-build complete selected-source comparison,
  run-specific test-mode/production-NODE_ENV receipt validation, and fresh Worker read before CREATE.
  These are production-shaped test-mode results, not ordinary production telemetry verification.
- Both fresh database migration commands reported success. The embed host reported listening.
  Wrangler 4.123.0 started but failed bundling its private runtime entry:

```text
Could not resolve "./../output/server/index.js"
  assets/_worker.js:2:23
Could not resolve "./../cloudflare-tmp/manifest.js"
  assets/_worker.js:3:49
Error: Owned runtime readiness timed out
  at async main (.../scripts/verify-isolated-e2e.ts:497:3)
```

The observed failure is the copied runtime Worker's unresolved relative imports, followed by the
unchanged readiness deadline. No ad hoc fix was attempted. This does not establish the cause of
previous unrelated runtime SSR 500s or any production failure.

### Counts and runtime/database proof limits

- Expected source-defined cases: **19**, one Chromium project (home 2, auth 4, legacy embed 7,
  placement 6). Actually collected: **0**; actually executed: **0**; passed: **0**; failed test
  assertions: **0**. Playwright collection/CLI and BrowserServer launch were never reached.
  There is no Playwright skipped count or suite-pass claim.
- Both CREATE/marker/migration sequences were reached and completed by reviewed sequential ordering.
  Only successful CREATEs enter the exact-owned ledger; no existing application database was targeted.
  The run identity, exact database names, OIDs and marker values were not printed or retained outside
  the removed workspace. They cannot now be independently enumerated from the retained raw log.
  No additional database query was launched to compensate, and no OID/session census is claimed.
- Both actual Hyperdrive binding name/marker proofs **were not achieved**: Wrangler could not become
  ready. Global setup, direct pre-fixture proofs, fixtures and browser mutations were not reached.
- Owned Wrangler and embed-host processes existed. Actual BrowserServer/API/native HTTP and accepted
  or upgraded browser socket closure were **not exercised**; no browser transport had been allocated.
  Guard-test evidence is not substituted for actual browser closure.

### Cleanup and retained evidence

The harness concluded with the original readiness exception, not an ownership/closure/drop error.
Its reviewed finally path requires every registered exact-owned process group/API closure and all
allocated native handles before dropping successful-CREATE ledger databases and removing the private
run directory. A post-exit filesystem check confirmed `.dev/e2e-jqc8Ju` **absent**. Consequently the
observed evidence is successful harness cleanup and directory absence, with both ledger drops implied
by that code path; it is not a separately logged database-drop, PID/signal, descendant or session audit.
No manual termination or broad/name-prefix/port-based cleanup occurred. Other owners' CLI/auth/browser
state and ports 5173/5183/5184 were not contacted or stopped.

Full stdout/stderr is retained privately, not reproduced in this document:

- `.dev/isolated-second-evidence-Kr8M9p/raw.log` (128232 bytes, mode 0600; directory mode 0700).
  SHA-256: `d0ec175f103a0da015ed30d49cbc041945da833bcdf900c46f9aca9988c861be`.
- Same directory: `exit-code.txt`, `root-before.json`, `root-after.json`,
  `redacted-diagnostics.json`. Treat the raw log as private; never publish credentials/capabilities.
- No browser screenshots, trace or test results were generated because browser startup was not reached.
- Complete private source manifest/receipt/cache/generated output were removed by harness cleanup.
  Their full hashes cannot be reported from retained evidence. The post-build source recheck passed;
  the post-suite recheck was not reached. Vite configuration selected the private `.e2e-vite-cache`;
  no whole-dependency-cache immutability claim is made.
- Current snapshots of **23 selected root package/lock/metadata/CLI files** had identical SHA-256,
  size and nanosecond mtime before/after this attempt. The approved 50/50 manifest also still matched
  after conclusion, before this append. This is a current bounded observation, not a historical
  root-untouched claim or repair of the previous CF metadata incident. This append intentionally
  changes the execution document only after the critical preflight and completed run.

The inspected child allowlist/private HOME/fake preparation DB credentials, production NODE_ENV,
explicit private env-file configuration and absent inherited provider credentials remain unchanged.
Build proof passed with no Sentry upload token; test mode disables the application Sentry SDK.
Actual workerd env precedence and Hyperdrive isolation remain unproven because readiness failed.
No live email/provider/Hatchet/Python execution was authorized or intentionally invoked. This is not
an OS-level filesystem/network sandbox or full dependency integrity audit. No commits, PRs or pushes
were made; no whole-review/23-item completion claim is made.
