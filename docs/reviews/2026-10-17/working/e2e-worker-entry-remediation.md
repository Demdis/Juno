# Worker entry remediation — UNAPPROVED candidate, no third execution

## Authority and historical outcome

The second single-run permission is consumed. No third preparation/build/runtime/DB/browser/E2E
attempt is authorized or performed here. The immutable second-attempt section in
`isolated-e2e-execution.md` remains the source of execution evidence: 50/50 approved hashes matched;
private sync/local Paraglide/optimized test-mode build, receipt, fresh Worker read and post-build
source comparison passed; two CREATE/marker/migration sequences completed. Wrangler readiness
failed resolving the relocated Worker's `../output/server/index.js` and
`../cloudflare-tmp/manifest.js`. Expected 19, collected 0, executed 0. Fixtures, HTTP binding proof
and browser were not reached. The run directory was observed absent after harness cleanup. A separate
read-only catalog auditor owns independent verification of actual drops; this remedy performs no SQL
and makes no new catalog/drop claim.

Before editing, archived current approved runner, all three guard files and harness README under
`.dev/worker-entry-remediation-before/`, with `SHA256SUMS`. Runner SHA-256 was exactly
`916a0797e6982d26aa02e47c590647121f7c74576480ad019027813b1dc1de57`.
This archive is available for cleanup testing/review; it is not an execution release.

## Actual bounded code delta

- `scripts/verify-isolated-e2e.ts`: generated Wrangler main and wrapper output now point to
  `<privateRoot>/e2e-worker.js`, outside `<privateRoot>/assets`. The pure generator is imported from
  `scripts/isolated-e2e-worker-entry.ts`; no generator calls main.
- The actual wrapper imports default app from
  `./workspace/.svelte-kit/cloudflare/_worker.js`, the original fresh private compiled location,
  and forwards named exports with `export *` (including any adapter Worker DO classes).
  It neither pastes nor rewrites the compiled module. Adapter-relative imports retain their original
  module base. Fresh assets are copied exactly as before; they are not the runtime module source.
- Binding proof code is otherwise unchanged: both binding connectionStrings, both exact names and
  ownership markers, reset-before-proof, guarded application requests and identical
  `app.fetch(request, env, ctx)` forwarding. No header, privacy, lifecycle or bypass changes.
- Receipt validation, mandatory fresh Worker read, source checks and private configuration precede
  CREATE unchanged. Missing compiled Worker throws; no catch/shared/old-asset fallback was added.
- `scripts/verify-isolated-e2e.guard-test.ts`: config assertion updated to exact new main; token/literal
  ordering now also requires fresh Worker read, unchanged asset copy and private wrapper write before
  CREATE. Negative removal/comment/reorder checks cover those phases in addition to all previous
  phases; CREATE index references were adjusted, not silently redirected to another phase.
  Exact generated-wrapper import/export, SQL/marker/binding and same-env fetch fragments are asserted.
- Existing 41 tests remain; one new native-module-graph fixture imports the actual generated wrapper
  against fake temporary adapter output with both sibling imports, default fetch and a named class.
  It checks named-export identity, default interface, request/env/context identity, both proof calls,
  close calls, rejection on either bad marker/wrong database name, pre-proof rejection and reset after
  failed reproof. Identical compiled text copied into assets or inlined at private root fails native
  module resolution. Only `postgres` at the exact fixture-wrapper parent URL is intercepted in memory;
  no real database module, network, DB or browser is used by this fixture.

The fixture is explicitly **fake evidence, not actual workerd binding proof**. On macOS the temporary
path is canonicalized with realpath so the scoped Node module hook matches Node's actual parent URL.
An initial safe-guard run exposed this /var versus /private/var mismatch (41 pass/1 fail); it was fixed
only in the fixture, then all guards passed. No real runtime retry occurred.

## Verification actually performed — worker-only stage (superseded by journal stage below)

Only existing direct Node 24.22.0 CLIs were used, never pnpm/npm/npx/yarn/vp/corepack:

- `node --import ./node_modules/tsx/dist/loader.mjs --test` with the three existing guard files:
  **42 passed, 0 failed, 0 skipped**, exit 0 (all prior 41 plus the new fixture).
- Direct `node node_modules/typescript/bin/tsc --ignoreConfig --noEmit --target esnext --module esnext
  --moduleResolution bundler --types node --esModuleInterop --skipLibCheck` on runner, new generator,
  lifecycle/transport/workspace, all three guards, isolated-env and Playwright config: **PASS**.
- Direct ESLint on that same scope plus ESLint config/CJS preload: **PASS**, exit 0.
- Direct scoped Prettier check on that same scope plus ESLint config/CJS preload: **PASS**, exit 0.
- Actual runner and focused-guard diffs against SHA-verified archived files were inspected (untracked
  runner files are not covered by ordinary git diff). No lifecycle/transport/native/workspace/preload
  changes. The helper's proof body is byte-equivalent to the archived generator after normalizing
  ONLY the changed import path and new named re-export (direct Node assertion PASS).
- Current candidate manifest was rechecked **51/51 PASS**. Whitespace-only diff checks against the
  archived runner/guard emitted no whitespace findings (git no-index returns 1 for changed bytes).

Exact-command allowlist, two direct-Node preparation arrays, private cache/HOME/package-only links,
metadata separation, native accepted/upgraded socket closure, process-group AND cleanup, cryptographic
run identity, atomic CREATE ledger and exact-owned drop guards are unchanged. No app, placement,
protocol, schema or message changes. Another owner's settings page/spec and full-stage work are
outside this remedy. No real sync/compile/build/Wrangler/DB/browser/E2E, install, provider call or commit.

## Handoff / unknowns

The new current-input critical manifest is appended to `e2e-remediation-review-inputs.md` as an
**UNAPPROVED candidate**, including the newly appended execution history and new pure helper.
The historical approved manifests are not edited, and no hash bypass is implemented. Fresh independent
review and explicit authorization for ONE third execution are required later, after both owners release.

## Audit09 addition — retained nonsecret lifecycle evidence, CURRENT candidate

Audit09 found that all five retained second-attempt evidence files lack the exact run identity,
planned DB names/OIDs and owned PID/PGIDs. Removing the workspace removed the only identity record.
That historical observability gap is not repaired retroactively: no exact identities are guessed,
no SQL is executed here, and prior zero-browser/no-native-runtime-proof claims remain unchanged.
The separately authorized read-only catalog auditor may prove absence from a zero count over a
superset grammar; this remedy neither runs that audit nor claims its result.

The coordinator expanded this candidate to include `scripts/isolated-e2e-evidence.ts` and bounded
runner/guard instrumentation. No ownership/lifecycle/native APIs or implementations were redesigned.

- Before allocating the removable run workspace or performing any CREATE, construct an exclusively
  owned `.dev/e2e-evidence-<runId>/lifecycle.jsonl`. This ignored directory is outside the removable
  `.dev/e2e-<random>` workspace. Directory mode 0700, file 0600, exclusive creation, no reuse;
  each complete JSONL append is synchronous and fsynced with its descriptor closed in finally.
  It survives ordinary harness workspace cleanup, including failed readiness. This is not a promise
  of retention after manual removal, disk failure or an OS sandbox.
- The first persisted record contains only runId, exactly two derived planned DB names and explicit
  `oidTracking: not-tracked`. The existing ledger tracks names, not OIDs; no OID is invented and no
  additional pre-CREATE catalog query is added. A successful CREATE is recorded after the unchanged
  ledger push and before marker/migration work.
- Enum-only phase records identify source/prep/build/database/readiness/browser/Playwright/cleanup
  progress. Registered actual child PID and equal detached-leader PGID are logged with an allowlisted
  launch label, never argv/env/URLs. PGID source is explicitly the reviewed registered detached-leader
  contract, not an independent OS process census. Child registrations remain before evidence writes.
- Cleanup logs the existing AND result only after `closeAll()` and `assertStopped()` succeed, or false
  on their failure. Native state starts `not-launched`, becomes `allocated-unproven` only at browser
  transport allocation, and becomes `closed` only after the unchanged `transport.close()` resolves.
  API/group success alone cannot set native closed. A readiness failure therefore does not falsely
  claim browser/native proof. Journal failures at cleanup entry still allow best-effort existing
  runtime closure, but withhold DB drops/workspace removal; evidence never substitutes for ownership.
- Only names from the existing successful-CREATE ledger are dropped after the same cleanup AND.
  Each drop gets started/succeeded/failed records with no exception text. After a successful drop,
  an exact-name parameterized read-only catalog count is recorded; nonzero/failed catalog proof
  retains remaining resources. Zero is recorded as absent, not assumed from a command's exit.
  Workspace removal gets a separate record. The final `finished` phase denotes cleanup completion,
  not an assertion that the test suite passed.
- There is no public generic context/error logger, inherited object spread, DSN, password, token,
  browser endpoint, nonce/capability, request, environment or arbitrary argv serialization. Public
  methods validate finite enums/integers and reconstruct record fields; invalid inputs produce only
  fixed errors. All catalog queries described here are future code, not queries executed by this task.

Current safe verification: **44 passed, 0 failed, 0 skipped** (all prior 41 + fake module graph + two
journal guards). Token/literal guards require durable plan construction before CREATE, creation
record after ownership, unchanged runtime AND before drops, exact catalog checks, truthful native
state transitions and cleanup-removal order. Negative removals fail. A temporary FAKE lifecycle
fixture checks exact plan, exclusive permissions/creation, fixed-error rejection of secret-looking
values, no appended secret records, sequenced PID/PGID-only output, false-AND/no-drop failure records,
not-launched native state and journal retention after disposable workspace removal. No real process,
DB, application HTTP or browser is created by that journal fixture.

Direct existing Node scoped TypeScript, ESLint and Prettier including both new helpers PASS. The
52-entry current unapproved manifest supersedes the earlier 51-entry worker-only candidate; original
approved histories stay intact. All actual runtime observations, journal behavior with real processes,
catalog/drop observations and independent review remain pending. No third execution is authorized.

Actual Wrangler bundling from the original module graph, workerd env-file precedence, both live
Hyperdrive name/marker proofs, fixture/19-case browser behavior, HTTPS-to-loopback behavior and actual
BrowserServer/native shutdown remain unproven by this remedy. A fixture module graph is not Cloudflare
runtime verification or an OS/dependency filesystem/network sandbox. The prior bounded observed
build success does not prove the new runtime path. No additional execution is implied by green checks.

## Ownership/OID/session closure — CURRENT candidate (supersedes 52-entry stage above)

The coordinator authorized only this narrow code/guard/journal-document extension, not real SQL or
execution. Before editing, archived the released runner, guard, both helpers and both journal docs
under `.dev/db-ownership-remediation-before/`, with `SHA256SUMS` and the prior 52-entry manifest.
Earlier stages and approved execution history are retained, not rewritten. In particular the earlier
`not-tracked` OID statement describes that previous candidate, NOT the current implementation.

Current changes:

- `scripts/verify-isolated-e2e.ts` keeps the atomic CREATE followed by successful-CREATE name-ledger
  push. It durably records creation and immediately reads exact-name `pg_database` via the existing
  maintenance connection, before opening the target for marker initialization/migrations. It captures
  database OID and owner role OID (`datdba`), retains an immutable original identity, and records both
  as allowlisted positive uint32 numbers. Ledger update precedes this read, so a failed/missing OID
  capture never loses the known created name. Missing any original identity preserves ALL ledger
  databases and the workspace after best-effort unchanged runtime closure.
- New `scripts/isolated-e2e-database-ownership.ts` is a pure injected-operation helper, not another
  connection/credential/user-policy boundary. No postgres, process or browser is loaded by this helper.
  It checks exact catalog name + ORIGINAL database OID + ORIGINAL owner OID before even opening the
  fresh-database cleanup probe. Missing/changed identity aborts, without falling back to names alone.
- The cleanup probe reuses existing `assertOwnedDatabase(...)`: exact `current_database()` and
  run-specific marker, with `database.end()` awaited in finally. Missing marker (including interrupted
  initialization) fails closed; no marker/UUID/owner proof is invented for a partial run.
- Only after the existing runtime/API/native cleanup AND and closure of that probe does maintenance
  query ALL `pg_stat_activity` sessions for the exact DB name. Counts must be valid integers and zero.
  Read-only settling has a two-second elapsed deadline checked before/after reads and at most twenty
  100ms pauses; nonzero/invalid/error/late result prevents DROP. This is a settling bound, not a new
  global database-driver watchdog or independent OS/session census.
- Original OID/owner/name are checked again immediately before **plain DROP DATABASE**, never FORCE,
  cancellation or termination. A connection racing the zero-session check causes ordinary DROP to
  fail rather than being terminated. Separate catalog checks do not claim a cross-query atomic lock
  against a privileged concurrent database replacement. Any failed proof/drop preserves remaining
  resources. Exact-name post-DROP catalog absence remains mandatory and journaled.
- Journal now declares `oidTracking: required-before-cleanup`, records captured/cleanup-verified
  numeric OID + ownerOid and exact-name session counts. Its whitelist still excludes generic ctx,
  errors, env, argv, URLs and capabilities. Process/native APIs and implementations are unchanged;
  wrapper, receipt, source, phase order, package/cache/metadata and no-PM boundaries remain intact.

Actual safe verification, using direct existing Node CLIs only:

- **49 passed / 0 failed / 0 skipped**: all prior 44 plus five pure/mock cases for exact capture and
  OID types; missing OID/changed OID/changed owner/bad marker/nonzero sessions/final identity change
  refusing DROP (early identity failure also prevents target probes); ordered marker-close/session
  settling/final-catalog/drop success; successful-CREATE ledger retention after capture failure; and
  journal OID/owner/session allowlisting. No real connection or SQL was executed by these cases.
- Scoped TypeScript, ESLint and Prettier including the new helper: **PASS**, exit 0. Initial TypeScript
  checking found a missing explicit postgres catalog-row generic; corrected without a runtime cast,
  then all checks passed. Actual catalog-row validation remains in the helper.
- Existing 44 assertions remain, with FORCE expectation strengthened to plain DROP and planned OID
  policy strengthened to required tracking. Token/literal guards add capture-before-target order,
  missing-identity preservation, exact maintenance catalog/session statements, marker probe closure
  and prohibition of FORCE/backend cancellation/termination.

Current critical manifest has **53 entries**, explicitly UNAPPROVED. Parent must read the actual
bounded delta and obtain fresh independent review before any separate ONE-third-run authorization.
No SQL/catalog query, CREATE/migrate/drop, prep/build, Wrangler, app/browser/E2E, installation, package
manager, provider call or commit ran here. Root application/data/code and other owners' work were not
changed. Historical09's separate superset-count proof cannot replace these future exact records.
Real PostgreSQL OID/session/drop behavior, journal/runtime interaction and all previously listed
workerd/browser/closure observations remain unverified. Critical source is released for review only.

## CREATE acknowledgement uncertainty — CURRENT UNAPPROVED candidate

Independent reviewer cb670 reproduced BLOCK-1 for both first and second CREATE. The actual report
is `working/e2e-third-safety-review.md` at repository root, not the requested dated-doc path.
Before editing, verified its blocked 53-entry snapshot (canonical manifest SHA-256
`99c1da3635f322719ae59d926c6258a4ab558597e0c7ce0f95f135fe2aefbaa7`) and exclusively archived
six actual pre-edit runner/helper/guard/docs files plus `SHA256SUMS` and `PRIOR-53-MANIFEST.txt`
under `.dev/create-intent-remediation-before/`. Previous evidence and archives remain untouched.

Bounded implementation delta:

- Runner establishes a pending creation entry synchronously, then fsyncs an allowlisted exact-role/
  derived-name `create-intent` before awaiting CREATE. Failed intent journaling sends no CREATE and
  still retains the latch conservatively. An in-flight/interrupted intent stays pending.
- Every CREATE rejection is conservatively unknown, including duplicate-name rejection: set unknown
  BEFORE writing `create-unknown`. No error classification, error serialization, catalog/name-based
  recovery, adoption or unknown-target DROP is introduced. Failed unknown journaling cannot clear
  the latch; the earlier durable intent remains recovery evidence.
- On acknowledged CREATE, the successful ledger push still precedes journal and OID capture. Only
  after the `created` journal append succeeds is pending removed. Failed success journaling therefore
  also preserves all resources. Failed subsequent OID capture still triggers the original global
  missing-identity veto. No acknowledgement/identity/marker is fabricated.
- After the unchanged runtime/API/native closure conjunction and successful cleanup evidence,
  a nonempty pending/unknown map emits `create-unresolved-retained` and throws BEFORE ANY cleanup
  catalog/probe/DROP or workspace removal, including for previously proven known targets. It cannot
  append `finished` or `workspace-removed`. The `runtimeAndClosed` record remains only runtime
  closure evidence, not resource cleanup authorization. Journal failure also aborts before resources.
- Evidence changes only add finite outcomes/phases; no generic errors/env/argv/DSNs/WS capabilities.
  Ownership helper, every original-OID/owner/marker/session/plain-DROP/absence guard, native/process/
  API implementations, wrapper/module-base, preparation/provider/source-copy/no-PM code are unchanged.

Five added guard cases execute extracted actual runner CREATE and cleanup statements with injected
operations, real temporary safe journals and NO real resources: first/second fake server CREATE
followed by acknowledgement rejection; in-flight intent cleanup/interruption; intent/unknown/created
journal failures; and executable token-order/removal guards. Cleanup mocks reject any attempted
probe/DROP/admin operation/workspace rm, so known-target partial cleanup is tested too. The original
49 cases/assertions remain; the new five bring the available inventory to 54, NOT a claimed 54-run.

Actual direct installed Node 24.22.0 checks only:

- Focused runner plus lifecycle pure/mock/static guards: **44 passed, 0 failed, 0 skipped** (39 old
  plus five new). Focused runner alone also passed 34/34. The unchanged native guard file (10 cases)
  was NOT executed, to avoid socket/process fixtures under this pure/mock/static-only authorization.
- Scoped standalone TypeScript, ESLint and Prettier covering runner, six helpers, three guard files,
  isolated-env and Playwright config (plus ESLint/preload where applicable): **PASS**, exit 0.
- Actual archived/current runner and evidence diffs inspected: only the latch, CREATE envelope,
  global cleanup veto and evidence enums changed. All prior guard source is byte-preserved outside
  the new section; manifest confirms the other 50 critical inputs are unchanged.

No SQL/admin/database connection, CREATE/migration/drop, build/sync/preparation, Wrangler, browser,
E2E, provider, install/package manager or commit. No native startup fix attempted. The private native
smoke's unknown PID is a separate unresolved audit, not evidence repaired by this task. Coordinator
reports UI list source released with 30 SSR PASS and PG history authored 18 PG + 10 pure cases,
NOT EXECUTED; neither owner's source was changed or reverified here. No third authorization exists.
Fresh independent review and separate explicit execution authority are still required. Residual
cross-query TOCTOU and whole-driver hang limitations from the review remain unchanged.
