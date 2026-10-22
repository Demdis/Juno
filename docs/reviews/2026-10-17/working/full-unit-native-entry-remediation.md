# Native entry remediation — NEW private candidate, UNAPPROVED

## Decision and authorization

**UNAPPROVED. Independent review of these exact bytes and ONE fresh, separate, exclusive native authorization are required before any smoke invocation. No release was created, no smoke/main was called, no native launch was attempted, and no authorization was inferred or consumed during preparation. Full-suite authorization remains false.**

New identity: `6d60c4ed-3ae7-48d2-b30f-7f5267cd2a2b`.

New ignored candidate, relative to `/Users/beowulf/code/demdis/juno`:

`.dev/full-unit-native-entry-6d60c4ed-3ae7-48d2-b30f-7f5267cd2a2b/`

The candidate directory is current-real-UID owned, mode **0700**. Its top-level regular sources, manifest, inventory and captured results are current-real-UID owned, mode **0600**. Deliberately unsafe synthetic symlink/mode fixtures exist only inside private test fixture directories; they are not entry evidence or launch artifacts. Git confirms the candidate is ignored. The only canonical report added is this file. No root code, old candidate, historical receipt/release, or Global Ledger was edited.

Read the canonical entry-gate triage, diagnostic execution, fallback review and fallback remediation reports, development guidance, and actual c594 caller, pin verifier, preparation helper, diagnostics, runtime/browser filter and test implementation before preparing the delta.

## Historical interpretation remains unchanged

The second authorized c594 invocation remains **FAIL before consumption**, with its authorization SPENT by policy despite its absent consumed receipt. The retained original release hashes, original-time freshness and statically constructed Node argv were valid. The subsequent import-only reproduction observed **10 expected / 11 actual keys**, solely extra `__CF_USER_TEXT_ENCODING`, all ten expected values matching and pinned Node correct. That is strong, **not conclusive**, attribution of the c594 rejection: no original exception or original environment/argv snapshot survived. The layer introducing the extra marker remains **UNPROVED**. The first original native smoke's initiating cause remains **LOST**. Neither failure is reclassified as PASS.

This change follows the new explicit remediation decision; it does not retroactively change the old ten-key contract or evidence.

## Narrow implementation

### Deterministic eleven-key launcher

`native-smoke.mjs` retains the old ten explicit dictionary entries (candidate-directory paths necessarily use the new UUID) and adds exactly one deterministic, nonsecret entry:

```js
__CF_USER_TEXT_ENCODING: uidMarker()
// uidMarker(): '0x' + process.getuid().toString(16).toUpperCase() + ':0x0:0x0'
```

The helper requires Darwin and an integer real UID in `[0, 0xFFFFFFFE]`. It does not read the inherited marker or any unknown `process.env` value. Zero uses the canonical unpadded `0x0` form. Validation requires the canonical uppercase marker format, exact computed real-UID value, **eleven own keys**, and every own expected value unchanged. Missing keys, changed expected values, wrong marker/UID/case, and any other extra key still reject. No delete/normalize/ignore-extra exception was added.

`launcher-plan.mjs` is a **declarative, side-effect-free future launcher plan**, not an executor. It returns the installed Node path, absolute installed tsx loader, exact entry/release arguments and `env: launcherEnvironment()` directly. A separately authorized future executor must obtain that function result and pass its `env` as the **entire** environment before Node/tsx starts (env-i equivalent), never merge/inherit process.env or copy the OS marker. No runnable native executor or release was prepared or exercised here. A future executor also needs the parent's external one-invocation budget; absence of a consumed receipt never grants a retry.

Actual browser dataflow was checked: the caller's existing environment preparation feeds unchanged `runtime.startBrowser`, which calls unchanged `browserEnvironment` and supplies its result both to the observer and SDK launch. That filter still constructs its own explicit **nine-key** browser map and omits TSX cache and the OS marker. The observer still compares the child map to that exact declared browser map. No Chrome flags, browser dictionary, SDK behavior, launch/cleanup timeout, TMP/profile policy, lifecycle or native-transport policy was changed.

### Independent early primary diagnostic, strict gates intact

New `entry-gate.mjs` contains pure validation and the entry diagnostic wrapper. The actual CLI dispatch opens `entry-primary.private.json` **before dispatch/release checks**, but never before validating the candidate directory as canonical, nonsymlink, current-real-UID owned and exactly 0700. It uses exclusive `O_CREAT | O_EXCL | O_WRONLY | O_NOFOLLOW`, mode 0600, and verifies the opened file is regular, current-UID owned, exactly 0600, with one link. An existing file or symlink cannot be overwritten. Opening failure prevents even release reading or pin validation. No runtime, SDK, page or SQL import occurs on a gate failure.

The diagnostic has only `status`, `phase`, `code`. All are fixed allowlisted enums; it carries no raw exception, env, argv, capability, URL, release bytes or arbitrary fields. Phase allowlist:

`diagnostic`, `dispatch`, `release-path`, `release-read`, `pins`, `release-schema`, `release-binding`, `release-time`, `environment`, `receipt`, `body`, `complete`.

Code allowlist:

`DIAGNOSTIC`, `DISPATCH`, `RELEASE_PATH`, `RELEASE_READ`, `PINS`, `RELEASE_SCHEMA`, `RELEASE_BINDING`, `RELEASE_TIME`, `ENVIRONMENT`, `RECEIPT`, `BODY`, `UNKNOWN`, `OK`.

Write/fsync/close failures force false/FAIL; no retry, fallback overwrite, raw rendering or success forgiveness exists. Partial writes are completed only by advancing the same write operation, never by opening another file. A missing/unusable sink cannot become PASS. An I/O failure or hard termination may leave an empty/partial diagnostic; this is not proof of an empty error set or success. The diagnostic is not an authorization artifact. Its exclusive name also prevents routine re-entry after a retained pre-gate failure. If no diagnostic could be opened at all, invocation spending remains the external executor's responsibility, not permission to rerun.

Entry order after that sink is: exact dispatch -> release path/read/JSON -> existing `verifyPins()` -> strict six-field release schema/bindings/freshness -> exact eleven-key environment -> exclusive `wx` receipt -> original body. Missing/invalid arguments, unreadable/invalid release, pin failure, wrong UUID/hash/authorization, stale/future/invalid timestamp, environment mismatch and already-used receipt all fail closed before body. The existing 300000 ms inclusive freshness bound remains. A single `now` sample replaces repeated `Date.now` reads for deterministic freshness evaluation; no grace or future-time allowance is added.

The **same six release keys** remain the entire contract: `id`, `authorizeOneNativeSmoke`, `authorizeOneFullSuite`, `smokeSHA256`, `pinsSHA256`, `issuedAt`. Native permission must be exactly true, full-suite permission exactly false; UUID and exact entry/manifest SHA bindings must match. The future receipt is the new candidate's `native-smoke-consumed.json`, `wx`, 0600, containing this new UUID and `consumed: true`. **No release, receipt or live primary diagnostic was created.**

Post-receipt primary/cleanup/observation arrays, bounded cleanup and detailed private 0600 error capture are unchanged. Entry records do not serialize raw exceptions. Detailed body errors remain exclusively in the existing ignored mode-0600 `diagnostic.private.json`, never stdout/stderr or this report. Body/cleanup failures retain their separate existing arrays and cannot be replaced by an entry or diagnostic-persistence failure. CLI stdout remains fixed `PASS\n`/`FAIL\n`, with failure exit 1 and no raw exception rendering. Exported smoke is not a new execution API for bypassing dispatch: any future authorized invocation must use the reviewed CLI path and launcher plan.

## Exact paths, hashes and pins

Every filename below is under the new candidate directory above.

| Artifact | SHA-256 |
| --- | --- |
| `pins.json` | `73d425c4d257d90d471a85f4186ed58de05d1c87e5a6a419045f983b4f79b0fa` |
| `native-smoke.mjs` | `3edfb816bda687683f235d170bbf7d876fafceb5c27923ba990852b87f3b18e2` |
| `entry-gate.mjs` | `d2a753b0f8f274ba076286393b4da719a1ae4f9f9507c2cc61f4473309064e2f` |
| `launcher-plan.mjs` | `868bcb6e53a255fa8f335738a1f2b13778a14c33dcbc4bb7dd0b971b279f3f42` |
| `pins.mjs` | `ae744e38cb8b61d5c51e726d7996f8c9fec860f45c4e1e0ace66bbb4949ad5e0` |
| `make-pins.mjs` | `d0c4e5932721f7479e97efab934b91e4506f57c54fdbd0378fc464e052f6c767` |
| `entry.guard-test.mjs` | `9f97c38b381d1777dbcf826811aa18987f2b40f380ec02dced28f425f7eb09aa` |
| `safe.guard-test.mjs` | `074afef2cd096c947a0f0e31c5e4a88cdb8a8bd74cb9249bca68d26ddddf2354` |
| `early-child.mjs` | `31425dc790831f7b60f66b9ccd589c32a16dcb04dad195f6be4a00d0e2f5c235` |
| `runtime.mjs` | `c34874aeaa162f962c47fce941245cf5cbfadd7d3d9bd6a8c3613a74981327c5` |
| `diagnostics.mjs` | `b18d4987b65b108e151a654fc07ecd42d58be6607067ca0a596f6f72c2ee9a4b` |
| `isolated-e2e-lifecycle.ts` | `ec3a57a7b9dcb72e7b7e98db4a1ba82120b249c02308a36fbb45f7137ecea438` |
| `isolated-e2e-transport.ts` | `67ed25098de204fab647d90ecf264fd69d006565ac65e3db9aa535238f28a7bf` |
| `history-integrity.json` | `b120db67c78c002abfe59181d83ba5b1b74f6389ce51634e6649a0182a013d56` |
| `safe.guard-test.mjs.txt` | `9903a4345a704586ca88581fdd08b5177636c125b2c2c67c8607f43deacc0439` |
| `entry.guard-test.mjs.txt` | `4c232c1f211d2e0757965fecb860b3696c13b8838deb99c19ba04aaf39a52a48` |
| `import-preflight.safe.json` | `48b3e2094f496b95146fab42bbb2a38a08bbfad78c962e383db0a172959decf8` |
| `inventory.json` | `00f4b4b3304b303d3d22ac993e5b010bf269178a25cfaa63d8434839d76ec889` |

New manifest: **284** paths = complete historical **270** + immutable c594 manifest + **13** new source/history files. Existing 260/250 subset entries are inherited byte-for-byte. c594 manifest remains `1596ff502fc0775fda0567c42814622b2d32f87cdd35b7e223ce416fc18ae561`; a87 remains `4ac38eaba467b4b46baa5af4cb3cd46a1dd12fdd6b1ab80865bbdd9748e2d431`; original 6c remains `bec21f6846336b5c33baf1f17a5b0dd0a5830fe245246401843cb847176b3e79`.

The pin verifier differs from c594 only in UUID. Installed Node remains `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, exactly `v24.22.0`; Core remains SHA `9393fa79e1c67c74edc26b610d65a4f7ed73d345a762465cc88340a33a2454ac`; native binary remains SHA `a0bfe7b4da4787b66058477d696cd1d09065d25f06a548947722b9af77ee8282`. No dependency or binary replacement occurred.

`history-integrity.json` snapshots **81 historical files** across c594, a87 and 6c, including retained failures, releases, receipts/evidence where present and original test artifacts. All 81 hashes and modes matched after preparation. All 284 pinned hashes matched after checks. The top-level inventory covers sources/manifest/results/history snapshot, excludes itself and test fixture trees, and is not the recursive pin manifest.

Five files—early child, runtime, diagnostics, lifecycle and transport—are byte-identical to c594. The old **32 test bodies and all existing helpers** are byte-preserved: replacing only the new import/adapter block reconstructs the original c594 test file exactly. That adapter uses `entryGates({releasePath})` for the existing missing-release test, instead of calling live `smoke()`. It still rejects before reads/writes; the live smoke/main is never called by preparation tests. Other historical tests continue using the original mocked runtime/lifecycle/HTTP helpers.

## Actual permitted verification

Used installed Node **24.22.0** directly, no `node --test` worker/subprocess runner or package manager. Test commands used env-i-equivalent complete Python subprocess environments with only `PATH=/usr/bin:/bin` and `TSX_DISABLE_CACHE=1`, and the absolute existing installed tsx loader via `--import`. Each suite is a direct Node script; no native process operations occur inside its mocks. Existing tiny loopback HTTP/idle/upgraded socket fixtures are the only network runtime work.

- Historical mock suite: **32/32 PASS**, zero failed/cancelled/skipped/todo; **64.693792 ms**. Exact private capture: `safe.guard-test.mjs.txt`.
- New entry suite: **46/46 PASS**, zero failed/cancelled/skipped/todo; **81.137209 ms**. Exact private capture: `entry.guard-test.mjs.txt`.
- Coverage includes strict eleven keys, UID generation/format/range/platform, arbitrary extra/changed/missing keys, wrong marker and no credential/marker inheritance; missing/read/parse/schema/binding/time/pin/environment/receipt errors; private retained pre-gate records; exact invalid dispatch; missing release never reads pins; diagnostic open/write/finish/close failures; no overwrite/rerun; unsafe directory/symlink rejection; structured redaction; one-use mock receipt; body failure distinct from entry record and the preserved separate body/cleanup tests. All release, receipt and body-success cases in this matrix are **in-memory mocks**, not actual authorization or native work.
- All **10** candidate `.mjs` files passed direct Node `--check`.
- Final static checks confirmed **284/284** pins, all **81** historical files/modes unchanged, exact five-file preservation and reconstruction of old 32-test bodies/helpers.

### Import-only eleven-key preflight

Exactly one additional env-i **import-only preflight** used the installed Node and absolute installed tsx loader:

`/Users/beowulf/code/demdis/juno/node_modules/.pnpm/tsx@4.23.12/node_modules/tsx/dist/loader.mjs`.

The external preflight's new explicit eleven-key dictionary computes the marker from real UID rather than inherited environment. Inside Node it imported only the new side-effect-free caller and pin verifier, called `launcherEnvironment()`, `verifyPins()` and exported pure `validateEnvironment()`, and compared the complete actual environment. It did not import runtime/SDK or call smoke/main/dispatch. Results, retained in `import-preflight.safe.json`:

| Predicate | Actual result |
| --- | --- |
| Expected keys | **11** |
| Observed keys | **11** |
| Exact dictionary including computed UID marker | **true** |
| Pin verification | **true, 284/284** |
| Node path/version | **true** |
| Main-entry dispatch condition false | **true** |
| Exit / stderr | **0 / empty** |

Only bounded counts and booleans were printed; no env values, raw argv, capability or private exception was printed. Pin hashing reads installed infrastructure bytes; it is not runtime/SDK import or compatibility evidence. Successful environment preflight is not a successful smoke.

## Disposition and exclusions

There is no new actual release, consumed receipt, live entry primary diagnostic, lifecycle journal, detailed body diagnostic or smoke-home/tmp directory. Synthetic diagnostics live only inside isolated test fixtures. No actual smoke/main, BrowserServer/Chrome, child spawn/fork from test code, SDK launch/import, page, provider, SQL, stage/app, build/sync, install/package-manager, process signal/scan, commit or root-code/old-artifact edit occurred. Direct Node test and the separately permitted import-only preflight processes are the only execution described above.

The supplied unrelated server `1f` review `304` candidate remains active and untouched; no source-app writers were introduced. Supplied Root7 closed / Themis EN archived / C explicit exception disposition is respected, not independently certified. No Global Ledger edits (owned by 17).

**UNAPPROVED: needs independent review and a fresh separate ONE-invocation authorization. No actual smoke requested or attempted. Historical failures, missing proof and spent releases remain historical failures, missing proof and spent releases.**
