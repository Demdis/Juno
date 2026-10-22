# Native public-ESM entry remediation — private candidate UNAPPROVED

## Decision, scope and ownership

**UNAPPROVED. This is preparation and pure-check evidence, not native authorization or a successful smoke. Independent review of these exact bytes and a fresh, separate, explicit one-invocation authorization are required before any future native smoke. No release was created or consumed, and no smoke/main or real native SDK API was invoked during this work. Full-suite authorization remains false.**

Repository root: `/Users/beowulf/code/demdis/juno`.

New UUID: `88c770fd-8dd3-4d67-b629-37ea74e8e5bf`.

New ignored candidate:

`/Users/beowulf/code/demdis/juno/.dev/full-unit-native-esm-88c770fd-8dd3-4d67-b629-37ea74e8e5bf/`

The candidate directory is mode 0700; pinned candidate files are regular, canonical-realpath, current-real-UID-owned mode 0600. Git confirms the candidate is ignored. Sources were cloned from the 6d60 candidate into this new directory; its consumed receipt, release, live primary/body diagnostics, journal, browser directories and execution evidence were not copied. Old candidates/artifacts were not edited. Only this new canonical report and the separately requested byte-preserving report relocation affect canonical documentation. No Root/Global Ledger edits occurred.

**Canonical document ownership is released on completion of this report and handoff. No further canonical writes are planned by this task.** This task does not certify or release another agent's ownership, including the separately owned 0d13 core-document work or 28bc media review. Parent source staging remains the parent's responsibility after its other owners release; no source staging was performed here.

## Historical interpretation

The third authorized 6d60 smoke remains **FAIL**: its receipt was consumed, the ownership journal reserved a slot, and execution reached launch-entry then sdk-rejected before an observed child spawn. The supplied actual duration was 0.662528 seconds; it was not remeasured or rerun here.

The known callback imported the CommonJS `playwright/index.js` by file URL, destructured the namespace's named `chromium`, and returned it. Runtime requires that callback to return a BrowserType object and then reads `chromium.launchServer`. The actual import-only measurement below found the old named export undefined. Together with that known callback, this explains the third 6d60 undefined-receiver failure before launchServer could be called. It does **not** establish the original first smoke's lost initiating cause. That first cause remains LOST; the separate historical environment-gate explanation retains its existing caveats. Historical failures/spent authorizations are not reclassified or reused.

## Narrow implementation delta

### Public ESM branch and lazy BrowserType callback

The installed, already-hashed `playwright/package.json` declares public `exports['.'].import` as `./index.mjs`, whereas its public CommonJS entry exports `require('playwright-core')`. The installed public Playwright ESM entry re-exports `playwright-core`; Core's own public ESM entry explicitly exports `chromium` from its default object. Both packages are the existing installed version **1.62.1**.

The new `chromium-loader.mjs` exports a lazy callback factory. Constructing/importing the helper does not import the SDK. Only invocation of its returned callback dynamically imports the pinned public ESM entry. In production wiring, that invocation remains inside unchanged `runtime.startBrowser`, after `owner.install(...)`, inside existing `transport.capture(...)`.

The callback validates named `sdk.chromium` is a non-null object and both `launchServer` and `connect` are callable before either can be used. Missing/malformed named exports, malformed methods and property-access failures produce the fixed diagnostic:

`Pinned public ESM chromium contract invalid`

It assigns the actual BrowserType to the outer `chromium` used for the existing connect operation and returns that same object to runtime. It does not return the module namespace or destructure a CommonJS namespace. There is no `.default` fallback, package-private entry guess, eager top-level SDK import, observer cache bypass, retry, alternate import branch or SDK behavior change.

`native-smoke.mjs` changes only its new UUID, its helper import and the callback wiring. The body, event handling, environment construction, browser flags, profile paths, startup/cleanup operations and failure conjunction are otherwise preserved.

### Manifest-derived ESM pin binding

`public-entry.mjs` derives the public import entries from the already-hashed installed manifests. Both generator and verifier use it. It requires:

- Fixed existing installed package roots; unchanged trusted Core root.
- Package names `playwright` and `playwright-core`, both version 1.62.1.
- Exact public `exports['.'].import === './index.mjs'` declarations.
- Exact pinned hashes, regular files and canonical realpaths for both manifests and both public ESM entries.
- Playwright's dependency declaration `playwright-core: 1.62.1`.
- Resolution of Core's public package manifest from Playwright to the same pinned installed Core package. This is resolution only, not an SDK import.

The manifest now binds `playwrightEntry` to the public ESM entry and explicitly records `playwrightManifest`, `coreEntry`, and `coreManifest`. Existing Core bytes, Node, tsx, native executable and historical pins remain unchanged. The new manifest has **302 pins = all historical 284 + the immutable 6d60 pins.json + 17 new source/history/proof-script files**. Public ESM files/manifests were already among the inherited pins, not newly installed infrastructure. Preparation/check results and the read-only final checker are separate private evidence, not additions to the 302-pin source manifest.

No dependency installation/version change, Node upgrade, native flags, environment keys/filter, launch timeout, path shortening, profile policy, lifecycle/cleanup closure, entry gate, six-field release schema or authorization policy changed. The launcher retains the explicit eleven-key environment, real-UID-derived OS marker and existing tsx cache setting; the existing nine-key browser environment filter is untouched.

## Exact identity and hashes

All candidate-relative filenames below belong to the new ignored directory above.

| Artifact | SHA-256 |
| --- | --- |
| **pins.json** | **7ae16a9cc0549ef3512d19ca8f2f8ca1277bde05cfe8daf241f00b8de601748a** |
| **native-smoke.mjs** | **5c757e39932706f518fa3373c9ab56957d21b9cf51eba045ce17355df2acbdf0** |
| pins.mjs | 09ec99c44e8c5747e4f604f6013f0d3708b6f70c66b76ae8477ce3767b8ee5bc |
| make-pins.mjs | 40ea58233a5524f7c4217ab45b7895257f33ea376d13514389e923c00f7cb2a0 |
| chromium-loader.mjs | 6ae0f545b07346b23cc420c3d18e4d5dd906412c35bcb8f189d70778c07fb3bb |
| public-entry.mjs | 45af283a76a4cdbd1ca4495208db4d2749fc788542a78d3df454d6a63de8082d |
| esm.guard-test.mjs | c8b45aed08290adb8f3f1d2b84a4972dca63348d0488d32c8f249a6ac0f06651 |
| sdk-shape.mjs | 0e81e57969ae46a8fad43ccb5353e1b991530fe8fb4f047a68743a460e4e2627 |
| history-before.json | 0ff80518eca11c09d656722c7e853a0f128e5a59ed699edd9596d930bd4c07ba |
| final-checks.safe.json | 0179e52f2d4103525f161650ee615d1add0c595ef143dd0a71fe841ad4710832 |

Exact installed public targets:

| Installed artifact | SHA-256 |
| --- | --- |
| `node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs` | a0f5715ea22354f922791a9c53dc012d5d5c067ff9cc4cd35ffb7cd272071a9f |
| `node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/package.json` | ca170ec143a88ed3043ac953eb3b2377b2b97304104f4e1e23316684ce2c35af |
| `node_modules/.pnpm/playwright-core@1.62.1/node_modules/playwright-core/index.mjs` | 3d36e2132d3c8b62397d23f0bb4177336aaee503203ae2a2c90fbeb5bf3317dd |
| `node_modules/.pnpm/playwright-core@1.62.1/node_modules/playwright-core/package.json` | 07c47543631fef9508760365dee9fbe958c562093ec8d122543949ed231f233f |

Installed Node remains `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, exactly `v24.22.0`. Existing absolute tsx loader remains `/Users/beowulf/code/demdis/juno/node_modules/.pnpm/tsx@4.23.12/node_modules/tsx/dist/loader.mjs`. Core boundary SHA remains `9393fa79e1c67c74edc26b610d65a4f7ed73d345a762465cc88340a33a2454ac`; native binary SHA remains `a0bfe7b4da4787b66058477d696cd1d09065d25f06a548947722b9af77ee8282`.

## Actual SDK export-shape measurement — import only

One separate process in the initial preparation phase used installed Node 24.22.0, the existing absolute tsx loader and `/usr/bin/env -i` with the complete eleven explicit launcher keys. Its `sdk-shape.mjs` imported only the old public CJS entry and the new pinned public ESM entry plus Node builtins. It did not import smoke/main/runtime or call any SDK API. It emitted only booleans/types/identities; no raw SDK errors, stack or capability URLs were printed. Exit 0, stderr empty. This measurement was retained, not rerun during final pure checks.

| Measured field | Actual value |
| --- | --- |
| importSucceeded | true |
| oldNamedType | undefined |
| oldDefaultChromiumType | object |
| oldNamedDefaultIdentity | false |
| newNamedType | object |
| newLaunchServerType | function |
| newConnectType | function |
| newNamedDefaultIdentity | true |
| crossDefaultIdentity | true |

Private safe capture: `sdk-shape.safe.json`, SHA-256 `31c40ec0d89ebac8f4ea7332fabbb9096a5d0bd1eb39f1798d7964a4229691f6`. These observations establish the actual installed export shape and object identity. They do not establish native spawn, readiness, BrowserServer, connection/page functionality or cleanup compatibility. An SDK import-only process is not a native API attempt or smoke invocation.

## Completed pure checks

All three suites ran directly as Node scripts with the existing absolute tsx loader, not through `node --test` subprocess isolation, Vitest, package manager or app runtime. Each process received the same explicit eleven-key env-i dictionary using candidate-private HOME/TMPDIR/XDG, download-disable and `TSX_DISABLE_CACHE=1`. Final verification compared the actual complete dictionary to `launcherEnvironment()`: exactly eleven keys and values, including the marker computed from real UID. No inherited credentials were merged.

| Check | Actual result | Reported duration |
| --- | --- | --- |
| Historical mock suite, safe.guard-test.mjs | 32/32 PASS; exit 0 | 48.815708 ms |
| Existing entry suite, entry.guard-test.mjs | 46/46 PASS; exit 0 | 87.037458 ms |
| New ESM mock regressions, esm.guard-test.mjs | 11/11 PASS; exit 0 | 12.371125 ms |
| Direct Node syntax checks | 17/17 candidate .mjs/.ts source/check files PASS; exit 0 | not separately measured |
| Final pin/history/environment/lineage checker | PASS; exit 0 | not separately measured |

All suites had zero failed, cancelled, skipped or todo tests; all captured stderr files were empty. **No iteration fix was needed; all suites passed on their first run.**

The 11 new tests cover eight invalid shapes (missing named export despite valid default, null, function instead of object, missing/malformed launchServer, missing/malformed connect, throwing named-property getter); each rejects with the fixed diagnostic before any mock launch, with zero assignment and no owned child, retaining primary failure plus failed cleanup/startup certainty. A valid ESM mock confirms lazy import only after the native observer is installed and transport capture is active, exact BrowserType assignment/return identity, method receiver identity and preserved failure on a synthetic mock SDK stop. An additional identity test rejects namespace/default substitution. Cache and byte-lineage checks show the test/import path leaves the actual SDK uncached and the preserved files unchanged. The real production importer is not invoked by these mocked cases.

The existing historical suite retains mocked child process operations and tiny native loopback HTTP/idle/upgraded-socket fixtures. Those socket fixtures are not a browser, BrowserServer or SDK launch. There were no physical child spawn/fork operations from the tests, no real launchServer/connect calls, no page creation and no smoke/main invocation. Pure helpers in the entry suite use synthetic/in-memory authorization, receipt and body-success cases; they are not live releases or live smoke executions.

Private result captures and hashes:

| Capture | SHA-256 |
| --- | --- |
| safe.guard-test.results.txt | 92fd22e520a7a253e711c5045014cfa9e99652f1c2201ae0a0244ec477866bb8 |
| entry.guard-test.results.txt | f3302604b97671f45391cd78fb1bbf7408fa7fcb9110f0fda276922a0ab891e3 |
| esm.guard-test.results.txt | d0eaa85408e42cd3dc6133bb7ffcd49a8b2b3768cdee81ab84110bdb4f43e124 |

`syntax.safe.json` records 17 checked files and allPassed true. `verify-final.mjs` is a separate read-only evidence checker, not a runtime helper or part of the 302-pin manifest; its import path calls only pin verification and pure environment helpers, not smoke/main/runtime/SDK.

## Post-check preservation and lineage

The final checker established:

- **302/302** pins verified by the actual new `verifyPins()`, including manifest-derived public ESM bindings.
- All inherited **284** entries preserved as an identical manifest prefix; complete **270, 260 and 250** historical manifests/subsets remain present with unchanged hashes.
- **294** preparation-snapshot file hashes and modes unchanged, covering inherited pins and the old 6d60 top-level regular artifacts.
- All **81** files in the old `history-integrity.json` separately rechecked for exact hashes and modes, including historical retained artifacts.
- Nine files byte-identical to 6d60: both old test files, runtime, early-child, entry-gate, lifecycle, transport, launcher-plan and diagnostics.
- Runtime, early-child, diagnostics, lifecycle and transport also byte-identical to c594. Replacing only the already-existing 6d60 safe-test import/pure-gate adapter reconstructs the entire c594 test source exactly, preserving all **32 assertion bodies and helpers**. The entire **46-test entry file** remains unchanged.
- Pinned private candidate sources remain current-real-UID-owned regular files with mode 0600; candidate directory mode 0700. Synthetic unsafe fixtures remain confined to private test trees.
- No new live consumed receipt, release execution artifact, entry primary, body diagnostic or lifecycle journal exists in this candidate. Test fixtures are not live execution evidence.

The checks hash/read historical and installed files; they do not mutate old candidates, regenerate old pins or reinterpret old releases. No source snapshots or stage operations occurred.

## Requested historical report relocation

The misplaced `working/full-unit-native-entry-execution.md` existed, and its canonical destination was absent. It was copied byte-for-byte to:

`/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/working/full-unit-native-entry-execution.md`

SHA-256 verified before removal and again in final verification:

`70f09b82c9dcd66cdb1ee5aa26b95e7dfcf8fbfa8b4aa4459fa911315e08b3e6`

Only the wrong-location copy was removed; no contents of the old report were edited. The canonical file still has that exact hash and the wrong-location file is absent. This relocation does not alter historical candidate/artifact bytes or report conclusions.

## Handoff and exclusions

**88c770 remains UNAPPROVED.** No runnable executor or release was created, no native invocation budget was inferred, and no smoke was attempted. A successful mock suite and import-only shape measurement are not native runtime readiness or cleanup proof. The original first lost cause remains unresolved. A future authorized attempt must bind the exact new UUID and manifest/smoke hashes above, retain the existing six-key schema, independent invocation budget and all existing gates, and undergo separate review/authorization first.

No SQL, app/browser interaction, physical browser/BrowserServer/page, source snapshot, stage, build/sync, Vitest, package manager/install/download, provider call, commit, Root ledger edit or unrelated source/config write occurred. Supplied Root browser closed/Themis EN disposition and pending parent PG credential approval were respected, not independently exercised or certified. Separate media/core-document work was not touched.

**This task's canonical document ownership is now released; parent may proceed once its other independent owners have released. No further writes are planned.**
