# Independent isolated-client safety review — BLOCKED on raw JSON permissions

## Decision and scope

Reviewed candidate **682dbb13-3618-45b8-9d2d-d248b72659bf** at:

`/Users/beowulf/code/demdis/juno/.dev/client-unit-682dbb13-3618-45b8-9d2d-d248b72659bf/`

**One concrete, bounded execution-safety blocker remains: the raw Vitest JSON artifacts are not guaranteed mode 0600.** Do not treat these exact bytes as approved for execution. Obtain the narrow correction, replacement reviewed pins and a bounded re-review before promoting this preparation. No unrelated redesign is requested. This report supplies neither SOURCE staging nor execution permission; no release was created or consumed.

Read `AGENTS.md`, `docs/development.md`, the **entire** canonical `isolated-client-suite-preparation.md`, and the canonical Native ESM remediation/safety/execution, server SOURCE staging, journal safety and media-filter safety reports. Inspected actual candidate implementations, installed reporter/provider/runner source and lineage, not only the preparation summary.

Only this canonical review document was written. Candidate bytes, pins, old 4dc sealed workspace and all other candidates were not changed. No Root application/configuration/test code was written. Parent's release of other Root/document writers is supplied coordination context, not independently certified ownership.

## B1 — raw result/collection JSON modes depend on ambient umask

**Locations:** candidate `driver.mjs:88–93`; installed Vitest `dist/chunks/index.UpGiHP7g.js:3621–3627` and `dist/chunks/cli-api.BK8pd4xc.js:14615–14617`.

The driver passes previously absent paths to:

- `vitest list ... --json D/collected-files.private.json`;
- `vitest run ... --outputFile D/vitest-results.private.json`.

It neither exclusively precreates these two files at 0600 nor establishes a restrictive process umask. `cliPlan()` specifies explicit argv/environment/detached ownership, but umask is process state, not an environment key. The direct Node/eleven-key environment gate does not constrain it.

The actual pinned installed JSON reporter writes `await promises.writeFile(reportFile, report, "utf-8")`; the file-list writer uses `writeFileSync(jsonPath, JSON.stringify(formatFilesAsJSON(files), null, 2))`. Neither supplies a mode. Thus, with the ordinary inherited umask 0022, a newly created file is **0666 & ~0022 = 0644**, not 0600. This is a static constructive counterexample; no Vitest process or actual result file was created to demonstrate it.

The raw run JSON intentionally includes test titles/full names and failure messages, which can contain parameterized DSNs or other sensitive values. It is specifically outside the safe observer's sanitization contract. Existing 0700 candidate/workspace ancestors materially limit accessibility; this finding is **not** a claim that a secret was leaked, that actual credentials were used, or that the outer private boundary was bypassed. It is nevertheless a failure of the explicit raw-artifact mode-0600 requirement. The preparation's claim that ordinary raw JSON remains 0600 is not established by these bytes. Logs and the custom observation do request 0600; that does not protect files created independently by Vitest.

**Required bounded correction:** guarantee owner-only creation of both raw JSON files before either CLI can write them, or establish/enforce a reviewed restrictive creation policy before all relevant child dispatch. Reject pre-existing/aliased/nonregular unexpected destinations and verify final owner/mode/identity before accepting execution evidence. Do not fix this by dropping JSON, removing the additive observer, suppressing test diagnostics/assertions, or weakening the observer/JSON join. Preserve retained artifacts on failure. Include pure/mock regressions for an inherited 0022/0000 umask, both output paths, unexpected existing destinations and final permission drift. Review any broader generated-cache permission claims separately if the chosen policy relies on them. Publish the changed exact hashes/pins and obtain bounded re-review; this reviewer made no fix and did not rerun `make-pins.mjs`.

This is an execution-artifact blocker, not a discovered SQL or SOURCE-filter defect. It is sensible to settle it before spending a fresh SOURCE capture on a candidate that will need repinning. No SOURCE release is supplied here.

## Boundaries accepted within static/pure/mock scope

### Client selection, minimal transforms and provider

Both collection and run use the same frozen `--project client --mode test --configLoader runner --maxWorkers 1 --no-file-parallelism` vector. Runtime instance identity is **`client (chromium)`**, not merely `client`. The pure inventory is dynamic; 143 server / 36 client are current filename observations, not execution or hard caps. All 21 historical PG filenames remain server metadata and are not selected for client execution.

`patchVite()` checks the sole cache/provider/project/instance anchors and reverses exactly to actual Root config after removing only the own-cache insertion and connectOptions substitution. It does not change test defaults, assertions, timeouts, retry settings, includes/excludes or instances. Installed browser-playwright 4.1.10 explicitly takes `BrowserType.connect(wsEndpoint, ...)` when connectOptions exists, before its separate launch branches. The capability is validated as the owned loopback UUID/nonce path, passed by explicit CLI environment, not embedded as a literal in private config or argv. The CLI guard rejects native/Playwright browser spawn names before its original spawn. These are source facts, **not proof that the actual provider/caller combination works**.

### Runtime evidence and privacy

Independently read the actual pinned built-in Vitest JSON serialization: it does not emit retry/repeat counts or runtime project identity. Consequently JSON success/exit zero is not zero-retry proof. The standalone JSON checker remains explicitly `JSON_AGGREGATES_ONLY`.

The additive reporter reads actual internal `testCase.task.result` own `retryCount` and `repeatCount`, demands finite nonnegative safe integers and equality with public diagnostics, and does not accept `diagnostic()`'s missing-value `?? 0` normalization as evidence. Actual runner source initializes/increments those fields. This coupling is deliberately pinned and version-specific; actual browser task transport compatibility remains unexercised.

The observer/JSON join checks exact dynamic selected source files across file collection, run specifications, collected modules, module completion, final modules and JSON files; actual module/project/numeric test identities; one completed result per collected case; zero retries/repeats/skips/todos/errors; and per-file as well as aggregate JSON case counts. Missing/truncated/unwritten artifacts, unknown/duplicate/missing events, aborted runs, wrong project and normalized-but-missing raw diagnostics cannot become PASS through the reviewed path. Unknown fields in observation schemas reject. Cases are not fixed to a historical count.

The structured artifact records validated relative client file paths, numeric Vitest IDs, fixed project/state/mode values and counts/booleans. It does not serialize title/fullName, raw errors, environment, argv, DSNs or endpoint. Reporter callbacks observe; they do not mutate tests/options/defaults or existing reporters. Its exclusive 0600 full-buffer write checks byte count, fsyncs and closes. B1 concerns the **separate built-in raw JSON writer**, not this observer.

The old sealed 4dc server JSON-only retry claim is not repaired or approved by this review. Parent must resolve that separate evidence gate before any server execution, without modifying the old sealed workspace here.

### No SQL, environments, package/source boundaries

The client executor's reachable orchestration contains no database ownership manager/client import, admin input, credential discovery, migrations/fixtures/DDL or destructive cleanup. Its only direct CLI keys are Paraglide, SvelteKit sync and Vitest. Source SQL/migrations and inherited SQL-related pins are inert provenance, not authority to execute them.

`fakeCLIEnvironment()` constructs fresh NONREAL usernames/passwords, fake Better Auth secret and UUID-owned database names at **127.0.0.1:1**; both private Hyperdrive local overrides use exactly those URLs. Root environment, `.dev.vars`, saved auth and admin/provider credentials are not inherited. HOME/TMP/XDG locations are private candidate paths. The nine-key Chrome filter excludes both database secrets and the endpoint. The parent uses the explicit eleven-key launcher contract; CLI execArgv remains guard-only, not the parent's transform-types flag. The worker policy preserves the exact frozen-record launch validation and forwards the validated snapshot, with no permissive fallback.

An absent admin key alone would not establish a sandbox. Here the affirmative fake target construction/no-admin path is the relevant bounded evidence. This is not an OS/database/network sandbox assertion or permission to reuse any user PG credential. Maintenance credential reuse remains **PENDING**, which does not block pure review or the distinct proposed fake-DSN client mode.

Source capture remains future-only: tracked current bytes plus nonignored untracked regular sources, retained review text, media/evidence exclusions, product-image allowance, secret/generated exclusions, component symlink rejection and final `O_NOFOLLOW`. No current Root SourceManifest was created by this review. Source helper/filter lineage remains exact. The declared-package linker uses real private package/scope containers and only the 76 declared package targets, not whole-store/hidden metadata links. Actual new captured inventories/layout must still be independently inspected after a separately authorized stage.

### Ownership, failure and cleanup

All eight explicitly borrowed Native files are byte-identical to passed 88; the remaining lineage comparisons preserve the package linker and complete frozen fork policy/71-case fixture modulo UUID. The guard's browser-spawn denial is additional, not an excuse to weaken the inherited worker policy.

The driver retains child/close state and an independent handle before CLI registration/journal operations can fail. Reviewer-owned mock execution of the actual extracted `command()` body covered registration failure, post-registration journal uncertainty, interruption, initial journal failure and missing PID. No real child API was called. The registration-failure fallback attempted the retained exact PID group and child close; uncertainty remained failure. A separate mocked late Native API attachment issued exactly one close request, while interrupted startup remained unprovable.

Operational journal writes are one full UTF-8 buffer plus newline, byte-count checked before fsync/close. `stopAll()` independently attempts initial logging, all group/API/handle shutdown and stopped assertions: journal faults cannot suppress shutdown or grant success. The inherited Native contract remains **early retained PID AND actual API identity AND exact group AND creation-time native HTTP close AND every accepted/upgraded socket close AND owned handles/startup certainty**. Empty arrays, process absence or outer CLI exit are not substitutes. Uncertain signal/startup is not forgiven. No URL-bearing config/capability/private workspace or cache removal exists in the client cleanup path.

## Independent verification actually performed

All executable checks used direct installed Node **v24.22.0**, with `env -i PATH=/usr/bin:/bin`; TS-importing checks used `--experimental-transform-types`. No `node --test` subprocess runner was invoked.

| Check | Independent outcome |
| --- | --- |
| Submitted pure/mock/static client fixture | **162 PASS**, zero failed; no SDK import/real fork/spawn/SQL/source snapshot |
| Submitted frozen fork fixture | **71 PASS**, zero failed; mocked originals only |
| Direct syntax checking | **22/22 PASS** for all candidate `.mjs`/`.cjs`/`.ts` files |
| Actual `verify-preparation.mjs` / `verifyPins()` | **493 unique pins**, 11 full-file lineage pairs, both parent subsets, 76 declared dependency records, current private identities/modes and historical stage identities verified |
| Reviewer-owned extracted driver/late-API/static-mode checks | **7 scenarios PASS**, including five CLI failure paths, late interrupted API and constructive raw-JSON mode counterexample |
| Reviewer-owned observer/write/release attacks | **15 cases PASS**: inherited/missing/invalid raw counts, malformed boolean/task ID/todo, all four observation write faults, extra/conflicting/future/missing release fields |
| Current candidate artifact inspection | **29** top-level regular owner-0600 files; candidate 0700; no live workspace/stage/snapshot/release/receipt/run/journal/observation/native diagnostics |

The additional reviewer checks ran from inline direct Node scripts with injected/mock APIs; they created no fixture tree or output files. The mode finding used the installed writer source and mode arithmetic, not a CLI invocation. Existing private logs were not dumped. The binary pin was provenance-only: no native executable bytes or old PID were probed. No pin generator was rerun.

## Exact reviewed identities

| Artifact | Independently verified SHA-256 |
| --- | --- |
| `pins.json` (493 unique entries) | `433b8b9d7873b8da8d1204c693b27fd7401cfb92cf73a7ee2bc49eae90f0f578` |
| `driver.mjs` | `c340a3bc9ac40777f16d5c7dc8d3ce83b47b169d520d81651a2877a328f1792e` |
| `source.mjs` | `fba7d42b5222e96f0621bd6afd9ae73b42daab5815a2d4a13b1448309bdacda9` |
| `client-policy.mjs` | `ac5a484bc6ebd509bdeae446c8b799f174f0840da33a9a9d1c928f5b36260d0b` |
| `client-reporter.mjs` | `c1c7f3382e1483af0fbd81da0bb0a2880179d267b6f1cce6fcba79b51dd7b15b` |
| `pins.mjs` | `22adeb7f14aa0a16566098a048ae5db5815cd3d7e32b36cee93e8e9f0ee6f892` |
| `client.guard-test.mjs` | `1dae072f4a08676173d3249f57dd419efcfdd149181d2bea91b18083fe51957d` |
| `fork.guard-test.mjs` | `99e8f38bd1249f33dd8a02a772e7af674ba46ac66f4f6baf6c4290ab482c21d6` |
| `journal.mjs` | `fcf1b0f93a38ec3903826bf2f07e9b748e989e73c0b4914230f9835a155165a7` |
| 4dc parent manifest (340 entries) | `3c826c07065ace1fd9895609cffe0aec079176056dc02d3212e09fa3d15037b7` |
| 88 parent manifest (302 entries) | `7ae16a9cc0549ef3512d19ca8f2f8ca1277bde05cfe8daf241f00b8de601748a` |

Both parent path/hash sets remain contained, not replaced. Historical 4dc `snapshot.json` raw hash remains `20bf03b65ae6e29468d0cc34347c1a74d12d57e6e27e84254e8f36ce0cfe12da`; stage snapshot identity remains `96c64021dd224bd7a075dda5501054a537dbdbb66d355930944ee2c22b8c024b`, InputSHA `0940bfa93086da47d3b5a7f63f16ae0be729ee6f6944151150afc77528416989`, status `STAGED_NOT_EXECUTED`. These are historical identities only, not the future client's Source snapshot.

## Remaining gates and handoff

1. Resolve B1 with a narrow permission-policy correction and newly reviewed exact pins; no execution approval for the reviewed bytes is issued here.
2. After bounded re-review, parent may consider **fresh SOURCE STAGE ONLY**, subject to all source/retained-document writer releases and a new exact-candidate/pin-bound release: source true; client/server/full execution false; native false. This report is not such a release.
3. Independently inspect the **new** coherent Root-before/after/private Source manifests/InputSHA, dynamic current regular/untracked inventory/all historical paths/all 21 PG metadata paths, package-only layout and private permissions. Never reuse or mutate the old 4dc sealed Source workspace.
4. Only after that inspection consider a distinct fresh exact snapshot/InputSHA/pin release for **ONE** client attempt: source false; client true; server/full false; native true, with reviewed external invocation accounting even for pre-receipt failure. No automatic retry or continuation.
5. Actual direct-Node-transform caller, Native startup/provider connect, compilation/sync and client compatibility remain **UNPROVEN**. The passed 88 native invocation used tsx, not this exact caller; **Native88 PASS is not client PASS**. Root **143 + 36 filename counts are not execution**. Only the complete future joined evidence and cleanup conjunction could establish `CLIENT_SUBSET_PASS`, with server/full `NOT_RUN` and PG `NOT_SELECTED`.

No actual candidate child fork/spawn, Vitest/config/SDK runtime import, BrowserServer/browser/page/app/provider operation, SQL/SQLite/Postgres/credential read, migration/import/DDL, source copy/snapshot/stage, private preparation CLI, build/sync, package manager, release generation, commit or code fix occurred. Shell-dispatched direct Node processes were limited to the permitted pure/mock/static/syntax/read-hash checks. No broad Root stability certification is claimed.

**Canonical review-writer ownership is released with this handoff. No further writes or execution are planned by this reviewer.**
