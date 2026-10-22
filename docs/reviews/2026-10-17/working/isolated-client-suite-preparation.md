# Isolated client-subset preparation — UNAPPROVED; no staging or execution

## Decision, scope and ownership

**Preparation completed for independent static review, NOT approved for staging or execution. No release was created or consumed.** No current client/server/full-suite, native, SQL, application or E2E PASS is claimed. Actual collection, provider connection, compilation/sync and client compatibility remain future-only.

Root: `/Users/beowulf/code/demdis/juno`.
Candidate UUID: `682dbb13-3618-45b8-9d2d-d248b72659bf`.
New ignored private directory, abbreviated `D`:
`/Users/beowulf/code/demdis/juno/.dev/client-unit-682dbb13-3618-45b8-9d2d-d248b72659bf/`.

This resumes the unfinished 682 draft in place; no replacement architecture/variant was introduced. Read `AGENTS.md`, `docs/development.md` and the canonical source-staging, media-filter safety, journal safety, Native ESM remediation, Native ESM safety and Native ESM execution reports. The sole canonical write is this report. Root application/source/tests/scripts/configuration and old candidates were not edited. No Root `working/` report or ledger was written.

**Canonical report writer ownership is released with this handoff. No further canonical writes, capture or execution are planned or authorized by this preparation.** Parent must coordinate any remaining writer releases independently.

## Historical authorities remain distinct

- Server candidate `4dc7cf5c-ee94-4cd4-ac57-cb5f3fe80480` remains **STAGED_NOT_EXECUTED** and immutable. Its workspace was not copied or changed. The new candidate must capture a NEW coherent Root Source snapshot only after a separate fresh SOURCE release; it does not reuse that workspace.
- Its manifest metadata was read/hash-checked, not recaptured: `snapshotSHA256` `96c64021dd224bd7a075dda5501054a537dbdbb66d355930944ee2c22b8c024b`, raw `snapshot.json` SHA-256 `20bf03b65ae6e29468d0cc34347c1a74d12d57e6e27e84254e8f36ce0cfe12da`, InputSHA `0940bfa93086da47d3b5a7f63f16ae0be729ee6f6944151150afc77528416989`. These are authoritative historical stage identities, **not current execution proof** or a new SourceManifest.
- Native candidate `88c770fd-8dd3-4d67-b629-37ea74e8e5bf` had ONE actual NativeSmoke PASS in **1.249443500 seconds**, with recorded owned PID 73659 closed. That authorization is **SPENT**. It was a public-ESM `about:blank` smoke, not client-test permission. Its smoke source was rehashed here; no native API or PID probe was repeated.
- The user's maintenance SQL credential-reuse permission remains **PENDING**. Client preparation neither needs nor grants it. There is no maintenance input or credential discovery path in this executor.

## Exact new pins and helper lineage

| Artifact in D | SHA-256 |
| --- | --- |
| **pins.json — 493 unique entries** | **433b8b9d7873b8da8d1204c693b27fd7401cfb92cf73a7ee2bc49eae90f0f578** |
| driver.mjs | c340a3bc9ac40777f16d5c7dc8d3ce83b47b169d520d81651a2877a328f1792e |
| source.mjs | fba7d42b5222e96f0621bd6afd9ae73b42daab5815a2d4a13b1448309bdacda9 |
| client-policy.mjs | ac5a484bc6ebd509bdeae446c8b799f174f0840da33a9a9d1c928f5b36260d0b |
| client-reporter.mjs | c1c7f3382e1483af0fbd81da0bb0a2880179d267b6f1cce6fcba79b51dd7b15b |
| pins.mjs | 22adeb7f14aa0a16566098a048ae5db5815cd3d7e32b36cee93e8e9f0ee6f892 |
| client.guard-test.mjs | 1dae072f4a08676173d3249f57dd419efcfdd149181d2bea91b18083fe51957d |
| fork.guard-test.mjs | 99e8f38bd1249f33dd8a02a772e7af674ba46ac66f4f6baf6c4290ab482c21d6 |
| journal.mjs | fcf1b0f93a38ec3903826bf2f07e9b748e989e73c0b4914230f9835a155165a7 |

The new manifest preserves every path/hash pair from both parent manifests: server 340 pins, manifest `3c826c07065ace1fd9895609cffe0aec079176056dc02d3212e09fa3d15037b7`; Native ESM 302 pins, manifest `7ae16a9cc0549ef3512d19ca8f2f8ca1277bde05cfe8daf241f00b8de601748a`. Common identical entries are deduplicated; conflicting hashes reject. Parent manifests, current helpers/tests, installed reporter/provider/runner source, and all **76** declared dependency manifests/targets are bound. No dependency install or package linking occurred here.

Eleven explicit full-file lineage pairs verify:

1. Eight files are **byte-identical to the passed 88 Native candidate**: native runtime (renamed locally to `native-runtime.mjs` only), `early-child.mjs`, lifecycle, transport, lazy Chromium loader, public-entry validator, diagnostics and entry-gate.
2. The dependency-link helper is byte-identical to 4dc.
3. The frozen-record worker fork policy reconstructs 4dc byte-for-byte by replacing only the new operational UUID.
4. The entire 71-case fork fixture likewise reconstructs 4dc by UUID normalization only. Its assertion bodies and helpers are unchanged.

All original server/native assertion sources remain pinned references, including the historical Native 32-, 46- and 11-case suites. They were not rewritten or rerun as native/socket fixtures. In particular, no historical test/assertion was weakened to fit this executor. The operational CLI spawn guard reverses exactly to 4dc after removing the one explicit pre-original `BROWSER_SPAWN_FALLBACK_DENIED` check. The Source `allowed()` predicate is byte-identical to reviewed 4dc.

`verifyPins()` enforces pinned Node, unique files, canonical regular-file identities/hashes, owner-private current sources/manifest, both parent subsets, all eleven lineage pairs and unchanged manifest-derived public ESM bindings. During preparation/staging, the historical Chrome pin is **provenance-only and not read/probed**. Only a future authorized client execution calls native verification, including the binary hash, before launch. Public Playwright/Core remain **1.62.1**, declared public `./index.mjs` imports only; unchanged Core boundary SHA `9393fa79e1c67c74edc26b610d65a4f7ed73d345a762465cc88340a33a2454ac` and native binary SHA `a0bfe7b4da4787b66058477d696cd1d09065d25f06a548947722b9af77ee8282`.

## Source selection, projects and minimal private transforms

No `sourceState(ROOT)` or Root source-content manifest was captured. A Git **filename-only** inventory was retained as private `git-filenames.bin`. Pure selection yields **143 server / 36 client filenames**, matching the 4dc inventory; all historical selected paths and all **21 PG filenames** remain represented, with PG/server paths **NOT SELECTED for client execution**. These counts are regression observations, not hard caps: a synthetic inventory with ten additional client filenames selects all 46. Future staging recomputes inventory from the new current tracked/nonignored-untracked regular-source capture, preserves old files, and checks all 21 historical PG paths are still present as server inventory.

The inherited filter denies review `media`/`evidence` directory segments, hidden/secret/generated/cache/recording/database/log paths and existing exclusions, while allowing product images, regular review text, source, migrations and fixtures as inert Source. Review text remains inside coherent capture; InputSHA excludes `docs/reviews/` only for the execution-input comparison. Full capture still requires all retained source/document writers released. Inert SQL Source does not grant any SQL operation.

Both future Vitest commands use exactly the same client scheduling vector:

`--project client --mode test --configLoader runner --maxWorkers 1 --no-file-parallelism`

Root's unchanged base project is `client`, with its single Chromium/headless browser instance. Installed Vitest expands its runtime identity to **`client (chromium)`**. The source confirms the base positive project filter retains its instances; collection and runtime observer must report that actual instance identity. The candidate does not relabel projects, select server, suppress tests or alter defaults/assertions/timeouts/retries/includes/excludes/pools/headless settings.

The only Vite transform inserts candidate-private `.unit-vite-cache` and changes the exact sole `provider: playwright(),` anchor to `playwright({ connectOptions: { wsEndpoint: process.env.JUNO_CLIENT_682DBB13_WS_CAP! } })`. Pure checks against actual Root config reconstruct the complete original byte-for-byte by removing exactly these two replacements; repeated patching, changed provider/project/instance anchors reject. During future execution the copied-original/patched hashes are retained, and complete expected private Vite and Wrangler bytes are checked again after the run. Root config is never evaluated or edited during preparation.

Installed `@vitest/browser-playwright` **4.1.10**, `dist/index.d.ts:21–23` and `dist/index.js:910–925`, explicitly support `connectOptions.wsEndpoint` and choose `BrowserType.connect`; the spawn fallback is a separate branch at line 941. These files are pinned and were read statically, not imported. The candidate selects connect only; every CLI Chrome/native fallback is denied before original spawn.

## Additive observer and the JSON-reporting gap

### Exact installed JSON implementation

The canonical installed file is:

`/Users/beowulf/code/demdis/juno/node_modules/.pnpm/vitest@4.1.10_@opentelemetry+api@1.9.1_@types+node@24.13.3_@vitest+browser-playwright@4_3c741ccf36e97727ffe370290c1c8d11/node_modules/vitest/dist/chunks/index.UpGiHP7g.js`

- **Lines 3543–3552:** aggregate suite/test counts and `success`.
- **Lines 3559–3584:** assertion serialization emits ancestor titles/full name/status/title/duration/failure messages/location/meta/tags. It **does not emit retryCount, repeatCount, retryReasons or runtime project identity**.
- **Lines 3588–3595:** per-file serialization emits assertion results, times, status, message and filename, **not runtime project identity**.
- **Lines 3597–3612:** aggregate report object; the missing per-case/runtime fields are not supplied there either.

Consequently, **JSON retry-field absence is not runtime zero-retry proof**. A zero CLI exit and `success:true` are insufficient. Defaults of retry zero or absence of Root retry configuration cannot repair this evidentiary omission.

**Coordinator gate for server work:** 4dc's sealed JSON-only `retryReasons?.length ?? 0` zero-retry claim may need a separate additive observer before its actual 143-file/all-21-PG run. This preparation does not validate that claim or approve a server run. Do not edit 4dc's sealed Source, server policy or workspace to repair it here. Parent must resolve/review that separate execution-evidence gate before server execution, in addition to pending SQL permission.

### Source-bound observer contracts

The same installed Vitest directory's pinned `cli-api.BK8pd4xc.js` supplies task/project identities and callback dispatch. Its `ReportedTaskImplementation` at **11528–11559** retains the actual internal `task`, `project` and `task.id`. `TestCase` exposes its module, options, result and diagnostic; declarations are pinned at `reporters.d.DtoKVV2s.d.ts:148–197`, module identity/state at `295–335`, and callbacks at `1077–1087`. Run/module/case callbacks are dispatched around `12552–12669` and subsequent child-event replay. Constructor options normalization is also inspected/pinned: custom reporter construction at `11357–11380`, normalization in `coverage.DM_a_rWm.js:418–430`.

**Important additional normalization caveat:** `cli-api.BK8pd4xc.js:11672–11684` implements public `diagnostic()` with `result.retryCount ?? 0` / `repeatCount ?? 0`. The new observer therefore **also requires actual own finite safe-integer counts from `testCase.task.result`**, and requires them to equal public diagnostic counts. It does not accept missing underlying counts normalized to zero. This is a deliberate dependency on the exact pinned internal field, not a stable cross-version API promise. Pinned runner source:

`node_modules/.pnpm/@vitest+runner@4.1.10/node_modules/@vitest/runner/dist/chunk-artifact.js`

initializes actual `retryCount: 0` at **2921–2924**, assigns actual `repeatCount` at **2946**, and increments retry count at **3028**. Its `generateHash`/`calculateSuiteHash` at **1043–1060** establish numeric module IDs and numeric underscore descendant task IDs. No Vitest module was imported to infer these facts.

### Observer wiring and fail-closed reconciliation

Future run argv adds `--reporter D/client-reporter.mjs` alongside unchanged default and JSON reporters. The observer never mutates tests, configuration or options. It observes run-start specifications, per-module collected case IDs, per-case results, per-module completion and final run completion. The complete artifact is exclusive mode 0600, one full-buffer byte-count-checked write followed by fsync and close. Missing, partial, unwritten, failed or duplicate completion evidence cannot pass; no rerun follows.

Structured observation contains only validated relative selected client file paths, actual runtime project/module/test IDs, state, counts, mode and boolean diagnostics. **No test title/full name, parameterized case name, raw error, argv, environment, DSN or capability URL is recorded.** Numeric task IDs are validated, not substituted with test names. The fixture's deliberately URL-shaped mock title never appears in observation. Ordinary raw JSON/CLI diagnostics remain private 0600 and are not suitable for publication or tool stdout.

Reconciliation requires:

1. Exactly one start and end envelope; only known observed event kinds, expected schemas and ordering.
2. Exact dynamic selected client file set in collection, start specifications, collected modules, completed modules, final modules and JSON filenames; no duplicate/unknown project/module/file/case.
3. Actual runtime project exactly `client (chromium)` and consistent module/test identity across collected cases, result events, module-end and final-end views.
4. One result for every collected case and exactly one completion per selected module; case counts are dynamic, never fixed at 36 files or a historical assertion total.
5. Every observed case passed, finite actual retryCount **zero**, repeatCount zero, no flaky/error/skip/todo result; missing or malformed diagnostics fail, rather than defaulting to zero.
6. JSON all-passed/zero-failed/pending/todo aggregates and positive assertion count, total equality, plus per-file and overall case-count agreement with observation. Equal aggregate counts with swapped per-file counts reject.

Only the joined result is **CLIENT_SUBSET_PASS**, with server `NOT_RUN`, PG `NOT_SELECTED`, full suite `NOT_RUN`. The standalone JSON reconciler labels itself `JSON_AGGREGATES_ONLY` and cannot establish the client PASS by itself.

## No-SQL environment, ownership and shutdown boundaries

The executor has **no admin URL input, postgres client import, database-ownership manager import/call, migration/fixture command, CREATE/DROP/ownership operation, destructive DB cleanup, secret-file fallback or package-manager branch**. Its only direct CLIs are pinned Vitest, Paraglide and SvelteKit. Historical SQL/manager files may remain inert inherited pin provenance; they are not imported by the client runtime path.

Fresh CLI environment construction creates explicit control/organization URLs with UUID-owned `juno_unit_<UUID-without-hyphens>_<role>` names, **127.0.0.1:1**, fresh `fake_` usernames/random NONREAL passwords and `FakeBetterAuthSecret-…`. Both private Hyperdrive overrides use these fake URLs; inherited unrelated Wrangler bindings are stripped exactly as 4dc. URL-bearing private configuration is retained even on success, never published or removed by cleanup. Fake targets confer no real DB authority; this is not database/role isolation or permission to reuse user credentials.

Parent and CLIs never inherit Root environment, `.dev.vars`, saved auth, providers or admin credentials. HOME/XDG/TMP/cache are candidate-private. CLI env explicitly sets `PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS=1` before installed provider initialization. The strict frozen-record fork policy remains exact except UUID, including its run marker requirements and same-group worker fork/Node flags. The inherited PG-enable marker is retained solely for that frozen-record context; `--project client` and inventory checks do not select/authorize any PG test.

The future parent BrowserServer starts **before any test/compile/sync CLI**. It uses the exact passed Native runtime/observer/lifecycle/transport and lazy public-ESM loader. SDK load remains after observer installation, inside native HTTP capture, with uncached Core enforcement and declared public SDK/version/manifest binding. The CLI provider connects only to that parent's freshly proven loopback port and exact UUID/nonce path. The capability remains owner memory → explicit guarded CLI environment only, not journal/report/argv/config literal; Chrome receives the unchanged **exact nine-key filter**, excluding the capability and all database/CLI secrets.

Every parent-launched CLI reserves an owned startup slot, is a directly guarded detached group and retains child/close state before registration/journal operations can fail. An independent retained handle handles registration failure with the exact PID/group only; uncertainty remains FAIL. No native Chrome executable is allowed inside a CLI. Child execArgv is **only `--require <guard>`**, never the parent's transform-types flags. Workers retain the accepted exact frozen launch record; no permissive fork fallback was added.

Cleanup attempts initial journal, all group/API/handle closures and stopped assertion independently. Initial journal failure **cannot suppress shutdown** and still vetoes success. The new operational journal checks a single full UTF-8 Buffer write including newline, exact safe-integer byte count, fsync and close; zero/short/invalid/throwing results fail without retry. Native helpers are unchanged: retained early PID, returned API identity, exact group, native HTTP creation/close latches, **all accepted/upgraded sockets**, all stopped startup slots/handles and startup/observer certainty remain an **AND**. No dead-group/CLI-exit/HTTP-close-only substitute is accepted. Signal/failed-start uncertainty is retained, never repaired by automatic retry. Workspace/configuration/caches/logs are retained; no destructive DB cleanup exists at all.

## Node caller difference — explicitly unproven compatibility

Pinned Node is `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, **v24.22.0**. The future client parent requires exactly `--experimental-transform-types`, avoiding an unregistered parent tsx/esbuild transpiler helper. Pure fixtures demonstrate that the borrowed TypeScript lifecycle imports and mock paths work under this direct caller.

**This differs from the passed 88 smoke's absolute tsx-loader caller.** Its Native helper semantics and explicit eleven-key launcher contract are preserved, including the real-UID OS marker, but a new direct-transform caller plus Vitest provider/API integration has **not** been exercised natively. This report does not pretend the exact client caller/provider contract was proven by the prior smoke. Future actual compatibility can only be established by the separately reviewed and authorized attempt; any failure spends that permission, preserves uncertainty/resources and does not trigger retry.

## Completed preparation checks and reproducible commands

Direct Node only; no `node --test` subprocess runner, Vitest import/config evaluation or SDK runtime import. Each command ran with `env -i PATH=/usr/bin:/bin`, private redirected 0600 captures and no inherited credentials.

| Check | Actual result |
| --- | --- |
| `client.guard-test.mjs` | **162 PASS**, zero failed; pure/mock/static only |
| `fork.guard-test.mjs` | **71 PASS**, zero failed; assertion bodies unchanged except UUID context, mocked originals only |
| Syntax | **22/22** `.mjs`/`.cjs`/`.ts` files passed direct `--check` |
| `make-pins.mjs` | New exclusive manifest, **493** unique pins / 76 declared packages; no native binary read |
| `verify-preparation.mjs` / actual `verifyPins()` | PASS, eleven lineage pairs, both parent subsets/public ESM binding, historical stage identities and permissions |
| Private permissions/artifact absence | Candidate 0700; **29** top-level regular files then present all owner 0600/non-symlink/nlink 1; no workspace, stage, snapshot, live release/receipt/run/journal/observer/native diagnostic |
| Git ignoredness | `git check-ignore D` PASS |

The 162 cases cover event lifecycle/missing/duplicate/unknown-project/schema/identity failures; raw versus normalized diagnostic counts; dynamic cases and per-file/JSON count crosschecks; all-skips rejection; title redaction; actual static installed APIs; cache/connect inverse; filename/project/PG inventory; fake environments and nine-key filtering; cap validation/redaction; parent/CLI flag separation; both Hyperdrive overrides; separate release modes; strict full-byte journal and fsync faults; cleanup failure matrix and owned-group/startup mocks; lazy mocked public loader and receiver identity; no-SQL code boundary; and pre-original CLI browser fallback denial.

Representative actual commands, with `NODE=/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node` and `D` expanded to the absolute directory above:

```text
env -i PATH=/usr/bin:/bin NODE --experimental-transform-types D/client.guard-test.mjs
env -i PATH=/usr/bin:/bin NODE --experimental-transform-types D/fork.guard-test.mjs
env -i PATH=/usr/bin:/bin NODE D/make-pins.mjs
env -i PATH=/usr/bin:/bin NODE --experimental-transform-types --check D/<each-source-file>
env -i PATH=/usr/bin:/bin NODE --experimental-transform-types D/verify-preparation.mjs
```

These are command transcriptions using abbreviations, not runnable permission grants. Private captures: `client-check.private.log`, `fork-check.private.log`, `pin-generation.private.log`, `syntax.private.log`, `pin-verification.private.log`. The original draft's 141-case pure check passed; the final extended suite is 162. Static review added explicit raw TaskResult count validation and empty constructor-options handling before final pins; no runtime repair, alternate native attempt or release occurred.

## Bounded next gates — no permission supplied here

1. **Independent review of these exact 682 bytes/pins**, especially observer raw internal TaskResult coupling, minimal transforms, no-SQL path, worker/CLI ownership and unchanged Native cleanup conjunction. Pure checks are intent/logic evidence, not runtime proof.
2. Parent releases all relevant Root/source/document writers and separately issues a fresh exact-candidate/exact-pin SOURCE release. Required fields include `authorizeSourceSnapshot:true`, `authorizeOneClientSuite:false`, `authorizeOneServerSuite:false`, `authorizeOneFullSuite:false`, `nativeBrowserAllowed:false`. All parent/source-final/no-source-writers/independent-review flags must be true, fresh UUID nonce/current issuedAt and reviewed pin SHA exact. Future source argv: `NODE --experimental-transform-types D/driver.mjs --stage --release-file <fresh-private-source-release>`, under an explicit empty environment. **Not invoked here.**
3. Independently inspect the NEW coherent Root-before/after/private Source manifests/InputSHA, dynamic tracked/untracked regular-file inventories, all historical paths/all 21 PG metadata paths, 76 package-only links and real scope containers, pinned direct CLIs/plugin, permissions and selected metadata stability. No old staged workspace reuse; do not interpret old 0940 InputSHA as the new client snapshot.
4. Only then consider **ONE separate fresh client execution release**, with a distinct nonce and exact new snapshotSHA/InputSHA/pin SHA: `authorizeSourceSnapshot:false`, `authorizeOneClientSuite:true`, `authorizeOneServerSuite:false`, `authorizeOneFullSuite:false`, `nativeBrowserAllowed:true`. The future exact parent argv is `NODE --experimental-transform-types D/driver.mjs --execute-client --release-file <fresh-private-client-release>`, with the **complete unmerged eleven-key `launcherEnvironment(D)`** dictionary, not the preparation PATH-only environment. Parent must independently account for spending the invocation even on pre-receipt failure. No release/example release file was created here.
5. There is no automatic continuation/retry, server run, credential reuse or full-suite promotion. Actual success, if ever obtained, is only **CLIENT_SUBSET_PASS** after collection + JSON + observer + source/dependency/config/metadata stability + complete ownership/cleanup conjunction. Server/PG remain unrun and need their own evidence/permissions, including the separate JSON observer gate flagged above.

No actual fork/spawn from candidate/test APIs, SDK runtime/native/browser/page, provider/app contact, SQL/credential read, source snapshot/copy/stage, private prep CLI/Paraglide/sync/build, package manager/install/download, release generation or commit occurred. Shell-launched direct Node processes were only the permitted pure/static preparation commands; mock originals did not launch real children. Native binary and prior PID were not probed. Root whole-worktree stability is not certified: no unauthorized Root sourceState/manifest was taken. Supplied Root browser closure/Themis EN dispositions remain parent context, not re-exercised evidence.

**UNAPPROVED. Canonical document writer ownership released. Next action is bounded independent review, not execution.**
