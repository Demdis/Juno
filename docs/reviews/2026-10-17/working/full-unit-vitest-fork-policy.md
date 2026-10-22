# Private full-unit Vitest fork policy — UNAPPROVED / NOT EXECUTED

## Scope and authorization

New ignored candidate: `.dev/full-unit-vitest-fork-847c6d51-2e94-4abc-9fd1-56f1783c9ee2/`.
Run/caller UUID: `847c6d51-2e94-4abc-9fd1-56f1783c9ee2`.

**This is infrastructure preparation and static/mock evidence only. It grants no source snapshot,
release, worker, browser, native smoke, database or full-run permission.** The parent must independently
review this candidate before any coherent current full run. The separately owned a425/original-6c
native smoke cannot authorize this candidate. No smoke was started, retried, or consumed here.

Read `docs/development.md`, `full-unit-browser-ownership.md`, the original private driver/runtime/guard,
and installed Vitest 4.1.10 launcher/options code. Only named regular infrastructure sources were
copied: `driver.mjs`, `runtime.mjs`, `isolated-e2e-lifecycle.ts`, `isolated-e2e-transport.ts`,
`isolated-e2e-workspace.ts`, `isolated-e2e-runtime-guard.cjs`, `pins.mjs`. No workspace, logs,
releases, credentials, capability files, smoke entrypoint or evidence history was copied.
New preparation, policy, test and pin-generator sources were authored privately.

The original 6c directory and its original `pins.json` were not edited. All **250 original pinned
files** were verified against their existing hashes, including the approved guard and Node. Reports
and historical inventories remain in place. Root scripts, application, tests and configuration were
not edited. No source snapshot, release file, workspace, stage record or execution receipt exists in
the new candidate. No current test inventory was captured or collected.

## Actual delta

`driver.diff` and `guard.diff` in the candidate contain the exact comparisons against original 6c.

- New caller UUID; otherwise the native runtime/lifecycle/transport/workspace helpers remain
  **byte-identical**, including the filtered browser environment and API/group/native/all-socket close
  conjunction. `runtime.mjs` remains `bd6371fd64e79ee38a81cef16e0afbb1838449f026547ee768d94529372024fd`.
- The copied guard captures the native `child_process.fork` before denying other APIs, removes only
  `fork` from that denial loop, installs the private policy wrapper, then calls
  `syncBuiltinESMExports()`. Inverse transformation exactly reconstructs the original approved guard.
  The original approved guard remains `70aab74425619a223f83cdffebb0cea740abb18282baf2b748d10ee335961f75`.
  Existing `spawn`, `exec`, `execFile` and synchronous API policies are unchanged; no blanket fork
  allowance, default-pool/config/include/assertion/timeout change or guard removal was made.
- Controlled CLI environment gains exactly `RUN_STATEMENT_MODERATION_HISTORY_TESTS=1` and
  `JUNO_UNIT_RUN_ID=847c6d51-2e94-4abc-9fd1-56f1783c9ee2`. Existing URL derivation and ownership comments
  remain unchanged: both exact `juno_unit_847c6d512e944abc9fd156f1783c9ee2_{control,organization}`
  database names, and `juno-unit-owner:847c6d51-2e94-4abc-9fd1-56f1783c9ee2` comments. No databases or
  URLs were provisioned or connected to during this work.
- Future staging retains every one of the historical 20 PG paths and appends
  `src/lib/server/repositories/statement-moderation-history.spec.ts`. It requires 21 unique paths,
  all present in the eventual selected source inventory. Runtime reconciliation requires all 21;
  there is no silent 20-file cap or skip. The historical `analysis.json` and `expected-files.json`
  are pinned in place, not copied or rewritten.
- Actual current inventory remains dynamic until an authorized post-writer-release snapshot.
  There is **no frozen 177-file inventory**. The new UI-list SSR source must be retained by normal
  current discovery then. Scheduling remains exactly `--maxWorkers 1 --no-file-parallelism`.
- Full execution additionally requires `authorizeReviewedVitestForkPolicy: true` and
  `reviewedVitestForkPolicySHA256` matching the reviewed policy, alongside all existing fresh UUID,
  source/no-writers/d10/parent/snapshot/full-suite/exclusive-consumption gates. No such release was
  created. Import and missing-release calls remain fail-closed without writes.

## Exact private fork exception

Canonical installed Vitest directory, abbreviated **V** below:

```text
/Users/beowulf/code/demdis/juno/node_modules/.pnpm/vitest@4.1.10_@opentelemetry+api@1.9.1_@types+node@24.13.3_@vitest+browser-playwright@4_3c741ccf36e97727ffe370290c1c8d11/node_modules/vitest
```

Only `V/dist/workers/forks.js` is accepted, as an exact string and canonical realpath, regular file,
SHA-256 `b461149b7a4488ff72f90af16d900ad9c8c410e1b8ddb2c443d49f6cd1aa7206`.
Only the explicit empty argument array is accepted. Paths/aliases/other workers and all nonempty or
omitted argument arrays fail before the native fork call.

Pinned Node: `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, version `v24.22.0`,
SHA-256 `b468fb9c67427c9d3aec07ee1105e63020923a631a9a2a00beb71a7ba3768bfd`.
Current cwd must be the exact real candidate `workspace/`; supplied cwd/execPath may only match those
controlled values. The wrapper explicitly sets pinned execPath/cwd, `detached:false`, `shell:false`.
Unknown options, different stdio/serialization, shell or detachment are rejected.

Static installed `ForksPoolWorker.start()` uses exactly:
`fork(this.entrypoint, [], {env:this.env, execArgv:this.execArgv, stdio:'pipe', serialization:'advanced'})`.
It omits cwd/execPath/detached/shell. The candidate preserves that call shape and normal same-group IPC.
Installed CLI source SHA: `a2d629ec07fbaf58055bca9858076c6c13763042d97196272c45ccfdb727f498`.

The complete accepted worker execArgv vector is:

```text
--experimental-import-meta-resolve
--require V/suppress-warnings.cjs
--conditions module
--conditions node
--conditions development
--conditions svelte
```

`V/suppress-warnings.cjs` is regular/realpath/SHA checked:
`a5012da3d2027007781baecda154d343d8c7ad2327b79bec65b1b60a41f42dd1`.
Its source only wraps warning emission. Static derivation: installed Vitest `resolveOptions`,
`resolveConditions`, Vite server defaults and Svelte's condition addition. Only the direct owned
CLI with `process.execArgv=['--require', exactPrivateGuard]` may schedule this fork; worker recursion
is rejected. The policy permits no profiling, eval, import, loader, extra require, arbitrary
conditions or replacement preloads. Guard and policy file hashes are rechecked against their
startup identity on every accepted fork.

Every initially inherited environment value, including private paths, targets, run identity and
`NODE_OPTIONS`, must remain exact in both parent and supplied child env. The child env must equal the
current parent env plus only the statically inspected Vitest/Vite overlay: `TEST`, `VITEST`,
`NODE_ENV`, `VITEST_MODE`, `FORCE_TTY`, `BASE_URL`, `MODE`, `DEV`, `PROD`, with exact pinned values/types.
Unknown parent additions or supplied child keys, target/secret/path changes and guard removal fail
before forking. The child retains the exact private NODE_OPTIONS guard preload; its guard reinstalls
all original containment policies before entrypoint execution.

**The vector/overlay is a static candidate, not an observed runtime collection.** If later resolved
plugins/settings produce any different flags/env/options, the candidate fails closed. Do not widen
it, change pools/config, or silently retry on that evidence; return to independent review instead.

## Candidate hashes and pins

| Candidate file | SHA-256 |
| --- | --- |
| `driver.mjs` | `e1c80ca752c586b07fd1e05bcd6d0456ac82f47cef12b627d908caa0e8118c26` |
| `vitest-fork-policy.cjs` | `33489c0002177626a9961b6c932b46d3ecb59059d46c34c8b4bf650848d6cb7c` |
| `isolated-e2e-runtime-guard.cjs` | `808bcc0868245267cf7bf0f64394eeaece8fee2925a961329d033439a76a5a30` |
| `pins.mjs` | `075aed012b3d674ca50244c25d83f9610027aab3cf86901c8f9d639b7a0be37c` |
| `pins.json` | `4ecdca068264c9277af03b3273637611fc3fe846215c1b9e4bf7ff8d06e89c10` |
| `policy.guard-test.mjs` | `62520b4567c72e81f52757f5929cba766146ad3181f0702cc07f1512f4e6a605` |
| `static.guard-test.mjs` | `b22f7f3f12c0346d3f2beece3835e4fb7195a96578b0803ad9a2d5c7b56c5c49` |
| `prepare.mjs` | `d7df16f3e7761d90e383303824ef3fd56723de8bad2edcdb28e41c4e941b1d8e` |
| `make-pins.mjs` | `6e6cac180b2dcf1a4e044d83bdef0159759ee8006b4df224194bebf45205fe67` |

274 pins verified: the unchanged original 250 plus 24 candidate/installed/static-reference files.
Original `pins.json` remains `bec21f6846336b5c33baf1f17a5b0dd0a5830fe245246401843cb847176b3e79`.
Pin generation only wrote this candidate's pin file. It did not capture application source or create
a release. Regeneration is not acceptance of drift or authorization.

## Verification actually performed

Direct installed pinned Node only, with `env -i PATH=/usr/bin:/bin`; no package manager or loader.

- `policy.guard-test.mjs`: **34 PASS / 0 FAIL**. Exact success uses mocked fork only. Rejection cases
  cover wrong canonical path/realpath/hash, argument list, flags/preloads/conditions, cwd, inherited
  and child env identity/targets, execPath, detachment/shell, unknown options, stdio/serialization.
  Failure cases assert zero calls to mock fork. Descendant preload removal/recursive scheduling is
  rejected; accepted options force the parent's group and retain preload.
- The same test patches launcher originals to mocks, loads the actual copied guard and verifies that
  a real ESM `node:child_process` named fork binding observes the wrapper. It also verifies unchanged
  spawn restrictions and blocked exec APIs; no real spawn/fork is invoked.
- `static.guard-test.mjs`: **6 PASS / 0 FAIL**. Byte identity/inverse delta, all original 250 pins,
  installed launcher source, 21-PG and controlled-env/scheduling code, and import/missing-release
  no-write gates. No workspace/snapshot/release receipt exists.
- Final `verifyPins()`: **274/274 match**. Outputs: `mock-results.txt`, `static-results.txt`.

No actual fork worker, Vitest import/list/collection/run, browser, native smoke, SQL/admin/DB/DDL,
sync, build, provider, install, package manager or commit operation was performed.

## Remaining parent-owned steps (not permission)

Independent candidate review, source-writer release, explicit snapshot authorization, actual fresh
source inventory including the new PG and UI SSR files, exact collection/runtime reconciliation,
and a separately authorized single coherent full run remain outstanding. The native smoke result
alone does not discharge any of those gates. **UNAPPROVED / NOT EXECUTED.**
