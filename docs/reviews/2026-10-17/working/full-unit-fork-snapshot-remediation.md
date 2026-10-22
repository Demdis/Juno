# Private fork snapshot remediation — UNAPPROVED / NOT EXECUTED

## Scope and decision

New ignored candidate/archive:
`.dev/full-unit-vitest-fork-0d28c1fb-1f13-478e-8816-f31743241c75/`.
Caller/run UUID: `0d28c1fb-1f13-478e-8816-f31743241c75`.

Infrastructure repair and direct installed-Node pure/mock/static checks only. **No actual fork,
Vitest, native smoke, BrowserServer, Chrome, SQL, admin connection, source snapshot, stage,
prepare, sync, build, provider, package manager, install or commit was executed.** No run or retry
permission is created. Parent-owned independent renewed 493 review remains required.

Read the canonical `full-unit-vitest-fork-policy.md`, `full-unit-vitest-fork-review.md`,
`full-unit-browser-ownership.md`, development documentation, actual policy/tests/driver/pinning
sources and installed Node/Vitest source. Historical preparation wording is not new native evidence.
Only named private infrastructure files were copied, not source/workspace, credentials, releases,
receipts, logs or smoke entrypoints. Root application, tests, scripts and configuration were untouched.
The separate private 54d diagnostic/early-spawn-ownership artifact was not touched.

## Actual repair delta

`vitest-fork-policy.cjs` now constructs **one trusted, stable launch snapshot** before semantic launch
validation. The only native boundary call is:

```js
return originalFork(launch.modulePath, launch.args, launch.options);
```

There is no post-validation spread, reread, coercion or iterator invocation on original caller input.
`modulePath` is a primitive string; args/execArgv are dense own string arrays with exactly indexed
properties plus length. Options and child environment must have ordinary or null prototypes, only
own enumerable data properties and no symbols. Unknown options and nonprimitive option values are
rejected. Accepted stdio is only the primitive string `pipe`; array stdio remains rejected, not
forwarded. Accessors, custom prototypes, inherited required fields, sparse/extended arrays and
proxies fail closed. `util.types.isProxy` is checked before prototype/keys/descriptors, so rejected
proxy traps and getters do not execute.

The snapshot has frozen options, arrays and a frozen **null-prototype string-only environment**.
Installed Vite's exact boolean `DEV:true` and `PROD:false` are converted to Node's string forms while
snapshotting; their original boolean types are required. All other env values must already be strings.
Null bytes are rejected. The child key set is compared by exact own membership and value, not a
count plus inherited lookup. Initial and current parent environments are separately captured by
own descriptors; only the trusted `process.env` capture permits Node's special native environment
prototype. Caller-provided env does not receive that exception. No inherited NODE_OPTIONS can satisfy
the guard requirement.

Controlled defaults (pinned Node/private cwd/detached:false/shell:false) are materialized in that same
record before validation. Supplied wrong values fail rather than being hidden by a final override.
Every subsequent options/env/args check uses this snapshot, and native fork receives those exact
validated object/array identities. Mutating the originals during the pin checks cannot change it.

Preserved constraints:

- Exact canonical installed Vitest `dist/workers/forks.js`, regular file and SHA
  `b461149b7a4488ff72f90af16d900ad9c8c410e1b8ddb2c443d49f6cd1aa7206`; empty explicit args only.
- Pinned Node `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, v24.22.0,
  SHA `b468fb9c67427c9d3aec07ee1105e63020923a631a9a2a00beb71a7ba3768bfd`.
- Canonical private workspace cwd, direct owned CLI `process.execArgv` guard context, exact inherited
  NODE_OPTIONS preload, guard/policy startup identities, required flags and warning-preload SHA.
  No extra require/import/loader/eval/conditions or worker recursion allowance.
- Existing guard file is byte-identical to 847; original spawn/exec/synchronous policies are unchanged.
  Native runtime, lifecycle, transport and workspace helpers are byte-identical to both predecessors.
- Driver changes relative to 847 are UUID and a credential-contract comment only. The 21 PG paths
  remain the historical 20 plus `src/lib/server/repositories/statement-moderation-history.spec.ts`.
  Controlled `RUN_STATEMENT_MODERATION_HISTORY_TESTS=1` and `JUNO_UNIT_RUN_ID` remain explicit.
  Pools, includes, assertions, timeouts and `--maxWorkers 1 --no-file-parallelism` are unchanged.
  Source inventory is still dynamic; no frozen 177-file assertion or source inventory was produced.
- Pins/prepare sources use the new UUID. The unexecuted hash-generator source now retains all 274 old
  pins plus the old manifest and 12 new infrastructure paths. No prepare/stage module was invoked.

Exact predecessor comparisons are archived as `snapshot-policy.diff` and `snapshot-driver.diff`.
The unchanged 847 candidate and original 6c candidate were not edited.

## Installed Node/Vitest compatibility inspection

Installed Vitest 4.1.10 source still calls
`fork(this.entrypoint, [], {env:this.env, execArgv:this.execArgv, stdio:'pipe', serialization:'advanced'})`.
No Vitest module was imported. The static expected flags/env remain assumptions, not collected runtime
options; any mismatch must fail closed, with no widening/retry or pool/config substitution.

Read the actual pinned Node embedded `child_process` source via `process.binding('natives')` only.
`fork` clones options to a new null-prototype object before assigning execPath/stdio, reads rather
than mutates the supplied execArgv for this explicit-vector branch, and builds a fresh argument array.
`normalizeSpawnArguments` slices args and copies options again. Its environment iteration reads the
null-prototype env. Its NODE_V8_COVERAGE propagation writes only when absent as an own child key;
this policy requires every current parent key to be present, so the accepted path already owns it.
The controlled NODE_OPTIONS/execArgv do not enable the Node permission model. Thus static inspection
found no mutation of the frozen inputs on this accepted path. This is **not a native fork execution
or event/API proof**, and does not establish complete Vitest/plugin runtime compatibility.

## Checks actually performed

Only direct pinned Node with `env -i PATH=/usr/bin:/bin`; no loaders/package manager.

- `policy.guard-test.mjs`: **71 PASS / 0 FAIL** = all original 34 mock checks plus 37 regressions.
  Includes F1 inherited preload plus compensating NODE_PATH, F2 flipping option/env getters (zero
  getter calls), proxy rejection before traps, inherited/missing/nonenumerable/symbol options/env,
  dense array/accessor/primitive rules, unusual prototypes, unreviewed stdio/signal, null bytes,
  exact frozen forwarded identities/content, mutation during pin validation, and null-prototype
  positive inputs. Every rejection asserts zero mock-child calls. The existing actual guard/ESM live
  binding check still mocks launcher originals. Final counters: realForks=0, vitestImports=0,
  browserLaunches=0. Output: `mock-results.txt`.
- `static.guard-test.mjs`: **6 PASS / 0 FAIL**, preserving the six categories: unchanged helpers,
  immutable predecessor pins, PG/env/scheduling controls, inverse guard delta, installed launcher
  inspection, missing-release/absent-workspace checks. **The old sixth dynamic stage()/execute()
  rejection probe was replaced by source-only gate inspection**, because even missing-release stage
  calls are forbidden here. It does not import the driver, and is not a claim of rerunning that
  dynamic probe. Existing 847 test/source/evidence remains immutable. Output: `static-results.txt`.
- Read-only hashing confirmed original **250/250** and previous **274/274** pins. New manifest was
  written by bounded direct-Node filesystem/hash operations only, then `verifyPins()` confirmed
  **287/287** match. It retains all old 274 paths/hashes, adds their manifest plus 12 new files.
  Original manifest remains `bec21f6846336b5c33baf1f17a5b0dd0a5830fe245246401843cb847176b3e79`;
  847 manifest remains `4ecdca068264c9277af03b3273637611fc3fe846215c1b9e4bf7ff8d06e89c10`.
- No workspace, snapshot, stage, release-consumed or native-smoke-consumed receipt exists in this
  candidate. Git ignores its directory. No source capture or source SQL test was performed.

An initial mock iteration rejected Node's special `process.env` prototype when loading the real guard
with process APIs mocked. The trusted-native-parent descriptor capture above resolved that local
compatibility error; child shape restrictions were not relaxed. Final results above are after repair.

## Candidate identities

| File | SHA-256 |
| --- | --- |
| driver.mjs | `9f91485853fcc062e7445de031864f0b0fd584721f79fa9c02c9e9b566c001c0` |
| vitest-fork-policy.cjs | `be3bf93a14a0dffa28a53d2e4a42f2ceda13568e7c5935d99a6e6743f9836e66` |
| isolated-e2e-runtime-guard.cjs | `808bcc0868245267cf7bf0f64394eeaece8fee2925a961329d033439a76a5a30` |
| runtime.mjs | `bd6371fd64e79ee38a81cef16e0afbb1838449f026547ee768d94529372024fd` |
| pins.mjs | `2585c007424a36ccf42464429ffb868337083104587050d102a2f1bfd521b8ba` |
| pins.json | `454b7e789774920c65246d53d248978f7814532ade503d77536aae429b8cc626` |
| policy.guard-test.mjs | `0985736b21254300d01e12f284e5a4489b39d694e3a1c566207cecc2da02e163` |
| static.guard-test.mjs | `a4f3209382847f46230852d7e6eab8aa559dedf55bd140b955328134899b01cf` |
| make-pins.mjs | `63220ed4ecc0478d47a4e7ce1cae025c6488ff8cf58d906d9fa5ab5286169f04` |
| prepare.mjs | `2d46c006942aaad172626e8c4d54f06daaf2897631ab55f1a8b828c05cc3e243` |

## Credential limitation and residual blocks

The owned CONTROL_DATABASE_URL and ORGANIZATION_DATABASE_URL still reuse the explicitly supplied
maintenance URL's username/password and role authority: only pathname changes. **Only the
JUNO_UNIT_LOCAL_ADMIN_URL key is absent from the CLI/worker env; admin credential-material exclusion,
role isolation and least privilege are NOT established.** No role creation, grant/revoke, privilege
change or new DDL authorization is introduced. No credentials were inspected or printed. Chrome's
byte-identical explicit environment allowlist still excludes DB/admin/auth/provider data; it is a
separate boundary and cannot establish the CLI credential claim.

The moderation-history source remains **18 opt-in real-SQL cases plus 10 pure validation cases** per
canonical review, not execution evidence. None of its SQL or pure cases was imported/executed here.
The 21-PG-file contract and opt-in flag are preserved, not certified as passing.

Known private native smoke **FAILED during startup in about 0.55s**, before PID registration, with its
original cause lost. Bounded OS-absence follow-up established absence only at observation time, not
API/event closure proof. This repair neither retries nor reclassifies that failure and does not
modify the borrowed native/lifecycle code or consume the separate 54d diagnostic artifact.

Filesystem identity/hash checks remain non-atomic against concurrent writers. No-writers release,
independent fork review, separate native evidence and explicit snapshot/current-inventory/full-run
release gates remain outstanding. Mock/static success grants **no full-run/native/E2E permission**.
**UNAPPROVED / NOT EXECUTED.**
