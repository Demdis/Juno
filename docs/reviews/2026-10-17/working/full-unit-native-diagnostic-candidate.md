# Native diagnostic / early exact-child ownership candidate — NOT RELEASED

## Decision and unchanged failure status

**Private diagnostic candidate only. NO browser-launch permission, NO second native attempt, NO full-suite permission. Independent review is required before a fresh, exclusive one-native-smoke release can even be considered.**

New ignored artifact identity: `a87d3658-86de-4527-89ef-c372cbee01f2`.
Base: `.dev/full-unit-native-diagnostic-a87d3658-86de-4527-89ef-c372cbee01f2/`.
The only nonignored file written by this work is this report.

Read `docs/development.md` and the canonical working reports `full-unit-native-startup-audit.md`, `full-unit-native-smoke.md`, and `full-unit-browser-ownership.md`. Inspected the exact installed SDK statically, not by importing it. No original artifact was edited or re-pinned. All **250 original pinned paths** still match their existing hashes; the original `pins.json` still hashes to `bec21f6846336b5c33baf1f17a5b0dd0a5830fe245246401843cb847176b3e79`.

The one spent `6c28af86-df5c-4dd8-80ab-66e0ac891a93` smoke stays **FAILED**: 0.552658042 seconds, no durably known browser PID, no browser-registered proof, initiating error discarded and then cleanup-masked. No TMP, dependency, factory, permission, or other native defect is diagnosed. Its root API/client/page and native closure were never proved. No SQL was performed. This work neither signals nor resolves its resources. Current OS-scope audit refinements belong to the separate audit; **no browser-absence certificate or retrospective closure is claimed here**.

No changes/contact to the fork983 candidate, root scripts/app/tests/config, source snapshot/staging, SQL, provider, Vitest, E2E, build/sync, browser installation, or sourceRoot9f's sole root-5184 runtime. The supplied runtime ownership is respected, not independently certified. No package manager or subprocess/browser launch was used by these tests. Shell invocations ran only the permitted Node test/preparation/hash work and basic read-only/preparation operations; the tests themselves use pinned existing Node 24.22.0 + existing tsx 4.23.12.

## Exact source/review artifacts (SHA-256)

Paths in this table are relative to the new base.

| File | SHA-256 |
| --- | --- |
| `native-smoke.mjs` | `c3d3bdb90695a72926ab21344981b50234ad07d90a16a983dbe8215a27823e93` |
| `runtime.mjs` | `c34874aeaa162f962c47fce941245cf5cbfadd7d3d9bd6a8c3613a74981327c5` |
| `early-child.mjs` | `4f15914ebcc04ff694fa5dae931013ca6ce60bac60b37971c60c26808da05ee0` |
| `diagnostics.mjs` | `b18d4987b65b108e151a654fc07ecd42d58be6607067ca0a596f6f72c2ee9a4b` |
| `pins.mjs` | `474447df437c63cf92eda1bc3c50e7d9f86085e9ba5fe666297341c8c2fd4f4c` |
| `pins.json` | `4ac38eaba467b4b46baa5af4cb3cd46a1dd12fdd6b1ab80865bbdd9748e2d431` |
| `make-pins.mjs` (preparation only; exclusive create, never runtime-imported) | `7aec3802d6ff033ada8ea6219d5c155f304648874ec5b0afcec1d7fa476f56f1` |
| `safe.guard-test.mjs` | `fed6b213545fe670067521ed5546179b886a9b67a1cb0700300410e84907cc59` |
| `isolated-e2e-lifecycle.ts` (unchanged borrowed bytes) | `ec3a57a7b9dcb72e7b7e98db4a1ba82120b249c02308a36fbb45f7137ecea438` |
| `isolated-e2e-transport.ts` (unchanged borrowed bytes) | `67ed25098de204fab647d90ecf264fd69d006565ac65e3db9aa535238f28a7bf` |
| `safe-tests.txt` (final safe test output) | `ac2adeb4c7c56a9d46c2bb3701eb79bf12386c294c830852a6a8af1071a616ae` |
| `inventory.json` | `2587c64ec92f4b755d920233e03a6fd1f17ed77f393c1fc4c56e2f31e431055a` |

`inventory.json` records exact relative names, sizes and hashes of all **23** files present before inventory creation, including the retained **synthetic-only** binary/journal/private-diagnostic fixture files under `safe-fixtures-{aWhzNc,QWsnwc,RIk1zU,tKWLuI}/`. Inventory excludes itself and this report. There are therefore 24 current private files, not just the table's executable sources. Fixture error contents were not copied to this report. No native-attempt release, consumed receipt, native lifecycle journal, `diagnostic.private.json`, or `smoke-*` directory was created.

The new immutable review manifest has **260 paths**: the unchanged original 250 entries, the original manifest itself, and the nine new/private source/helper files. It does not pin changing test outputs or fixture evidence. After final source edits and the final passing test run, all **260/260** were independently rehashed successfully through `verifyPins()` with pinned Node. Re-generation would invalidate review, not repair dependency drift.

Relevant existing executable/dependency pins (not copied or downloaded):

- `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`: `b468fb9c67427c9d3aec07ee1105e63020923a631a9a2a00beb71a7ba3768bfd`.
- `node_modules/.pnpm/tsx@4.23.12/node_modules/tsx/dist/loader.mjs`: `49fb46730ddeb226ac4fa9fb990d3573ac8f18fa4de02f1bf723c61d715710c2`.
- `node_modules/.pnpm/playwright-core@1.62.1/node_modules/playwright-core/lib/coreBundle.js`: `9393fa79e1c67c74edc26b610d65a4f7ed73d345a762465cc88340a33a2454ac`.
- `/Users/beowulf/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell`: `a0bfe7b4da4787b66058477d696cd1d09065d25f06a548947722b9af77ee8282`.

## Bounded implementation and ordering

### Earliest native ownership

The exact Core source calls `child_process.spawn` at line 8911 (launchProcess begins around 8897); `launchServer` around 56823 awaits browser launch and native server listen **before** returning its public facade. This candidate closes that specific unknown interval rather than assuming `launchServer` return is the spawn boundary.

1. Reserve the unchanged lifecycle slot and independent child/startup handles before any SDK operation. Failed/no-PID/pre-spawn slots are never forgiven.
2. Install the `child_process.spawn` observer **before SDK import**. Reject an already cached Core tree because a prior CommonJS/interop snapshot cannot safely be assumed observable. Synchronize builtin ESM exports on install and restore. Restore the original builtin functions and `fs.promises.mkdtemp` after actual launch settlement, including late completion; not merely after a race timeout/interruption.
3. Observe the SDK's actual `mkdtemp` result for the one exact private `TMPDIR/playwright_chromiumdev_profile-` prefix. Match the resulting canonical, owned, mode-private directory exactly in the single `--user-data-dir=` argument. Do not supply a replacement profile or change launch flags/defaults.
4. Before native spawn, enforce the one-use window, exact existing executable path and fresh SHA-256, exact minimal Chrome environment (keys and values), detached group, pinned pipe stdio, no shell or cwd override, and exact captured profile. Deny other child-process convenience/sync/fork launchers within this isolated capture. This is **not** the full-suite descendant/fork policy.
5. On the actual `spawn` return, **retain the exact ChildProcess and actual PID first**. Install close/error latches and register the PID immediately, before any journal or SDK readiness. After native spawn, observer registration/journal errors are retained, not thrown back before SDK receives its child. A failed registration still has an independent exact-child group/close fallback. A no-PID child is retained with its close/error events but never becomes a guessed PG target.
6. Retain the public BrowserServer later, before any `process()` validation can throw. Require **object identity with the retained child AND matching valid PID**. A bad accessor/mismatch fails, but the received API remains available for best-effort close. API/process readiness is not inferred from child creation or exit.

The profile observer changes no SDK factory behavior other than observing its exact returned directory and failing closed on unexpected identity. Chromium's pinned `amendEnvironment` returns the supplied environment unchanged (Core around 42948), so exact environment matching is appropriate to this reviewed version. Arbitrary SDK/native output is never part of spawn-policy matching.

### Cleanup conjunction and interruption

- Lifecycle and transport helper bytes, including **`assertStopped`**, are unchanged. Normal registered cleanup remains API-close request first, independent known-PG stop/verification next, then required successful API/child close. The fallback signals only the exact retained valid PID's group, only when registration failed. No broad kill/process-name search is present.
- Child close/error, public API attachment/close, startup certainty, and native transport proof remain separate. Native HTTP **close event AND every accepted/upgraded socket close event** remain required by the unchanged helper; `listening=false`, empty directories, API close alone or PG absence cannot replace them.
- NoAPI, noPID, launch rejection, listen-stage rejection, API mismatch, journal failure, and interrupted/late startup remain FAIL even if some/all actual resources later disappear. Cleanup is attempted despite journal failure; failed proof is not converted to success.
- Interruption is latched before owner creation as well as after early registration. It rejects a not-yet-issued spawn. Cleanup while launch is pending retains the owner; late API arrival receives a close request even if an earlier bounded cleanup already failed. The unchanged bounded lifecycle helper and launch timeout are not shortened or forgiven. Late completion cannot clear interruption or restore startup certainty.
- `OwnedRuntimeGroups.closeAll()` still aggregates final proof failure, but individual API/native/client/PG callback errors are retained privately before aggregation can mask them. This is diagnostic preservation, not relaxed cleanup.

### Diagnostics and exposure policy

`Diagnostics` retains separate **primary**, **cleanup**, and **observation** arrays. Runtime body failure is captured before cleanup; cleanup failure does not replace it. Raw SDK Error stack/message is written only to the exclusive ignored owner-only `diagnostic.private.json` **if a separately authorized smoke eventually runs**. It is for later LOCAL redacted classification, never tool stdout, a raw report, a commit or copied source. The tests exercise this with synthetic values only and verify mode **0600**.

The fsynced structured journal permits only enumerated phase/code and nonnegative integral count / validated actual PID fields. No generic error, argv, environment, arbitrary errno/string, stack or WS capability is accepted. Phase rows cover reservation, launch entry, retained spawn/no-PID, child events, SDK resolution/rejection, API attachment, native endpoint proof, page completion, interruption, primary/cleanup failure and cleanup outcome. Journal write errors are observation failures, not cleanup-skipping throws. A journal is not a complete SDK trace: detailed listen/setup classification still requires local redaction of private diagnostics.

The executable entry catches errors without uncaught `cause`/AggregateError rendering, emits **only fixed PASS/FAIL**, and uses unsuccessful exit status for any startup/readiness/cleanup/observation/persistence uncertainty. Missing/invalid release cannot create attempt files. There is no automatic retry, fallback browser, failure-to-success path, full-run entry or app/SQL operation.

## Safe verification actually performed

Final command shape: `/usr/bin/env -i` with private HOME/TMPDIR and `TSX_DISABLE_CACHE=1`, exact Node **24.22.0**, existing tsx loader, direct execution of `safe.guard-test.mjs` (not `node --test` worker isolation, no package manager). All child spawns/forks are mocks; only tiny native loopback HTTP/net fixtures open sockets. Four preparation/iteration runs left their synthetic fixture directories. Final result: **20 tests PASS; 0 fail, cancelled, skipped or todo; exit 0; reported test duration 75.996167 ms**.

Final tests cover:

1. Missing release, directory inventory unchanged / no writes.
2. Before-spawn policy failure, no invented group target, unresolved slot stays failed.
3. Exact exe hash/profile/env/window, blocked alternative child APIs.
4. No-PID spawn error returned to SDK; error/close retained; no PG guess.
5. Post-spawn registration + journal failure cannot throw away the child.
6–9. SDK rejection after spawn, modeled listen-stage rejection, API accessor failure, and PID-bearing early exit; retained child and FAIL.
10. Journal failure after successful early registration/API arrival cannot pass.
11. Interruption starts cleanup while completion is pending; late API closes and failure remains permanent.
12. Dead child/API/group cannot forgive unsuccessful readiness.
13. Positive **mock-only** conjunction requires API/child/group/startup proof.
14. Primary and cleanup errors both retained; journal failure does not skip cleanup.
15. Structured redaction rejection and separate synthetic raw file mode 0600.
16. Builtin named-export synchronization/restoration, snapshot capture ordering and cached-Core rejection.
17. Real tiny HTTP fixture: native close plus idle and upgraded socket closure after `listening=false`.
18. Synchronous pre-child spawn exception retained as primary, unresolved ownership.
19. Raw API cleanup Error retained separately despite lifecycle aggregation and simultaneous primary failure.
20. Endpoint mismatch stays FAIL even after real native close.

The after-spawn/listen tests model ordering/rejection; **they do not run the actual SDK or certify a real listen-stage behavior**. Mock PID 424242 is never signaled by a real process API. No actual BrowserServer, Chrome, client page, root app, fork, Vitest, SQL, provider, build, sync, download or install ran. This is bounded infrastructure safety evidence, not native-browser success.

## Future gate — NOT consumed, NOT permission

The import-safe smoke entry has a separate gate requiring exactly this new UUID, recent `issuedAt` (five-minute maximum, not future), `authorizeOneNativeSmoke: true`, `authorizeOneFullSuite: false`, reviewed `smokeSHA256`, and reviewed **`pinsSHA256`**. It verifies all pins and the exact empty-inherited-environment launcher policy before writing an exclusive `native-smoke-consumed.json` receipt. Existing receipt prevents reuse. No such release or receipt exists now. Release preparation is deliberately not automated here.

Future launcher environment is fully enumerated by `launcherEnvironment()`: Node directory + `/usr/bin:/bin` PATH, this exact ignored candidate directory for launcher HOME/TMPDIR/XDG, CI, `TSX_DISABLE_CACHE=1`, existing Playwright browser cache and download-disable. No DB/admin/auth/provider credentials, DEBUG, PWDEBUG or NODE_OPTIONS are permitted. The gated body creates its own `smoke-{home,tmp,cache,config,data}` directories, updates SDK parent temp/home before importing the SDK, and passes the narrower Chrome allowlist. This isolated environment policy is for **about:blank only**, not an app launch.

Launch settings remain the original `127.0.0.1`, ephemeral port, run-bound random WS path, existing explicit executable, headless, **30000 ms**, and disabled SDK signal handlers. TMP has not been shortened as a purported fix; it remains under the new UUID with equivalent private smoke nesting and native SDK profile generation. No flags, dependency version, browser install or timeout repair was attempted. The intended post-readiness flow is only client/context/page/about:blank with explicit close; that path has not been exercised natively.

## Remaining unknowns / independent-review checklist

- Original initiating error remains unrecoverable; original browser PID/API/page/native closure remain unproved. Current OS visibility limitations are not resolved here. Original smoke remains FAILED.
- Whether a fresh native attempt will reach spawn, SDK ready/listen, API attachment, client/context/page or all cleanup latches is unknown. No native compatibility claim is made for this observer; exact private-profile capture and installed SDK interception need independent code review.
- Review the Core ordering/cache/interop assumptions and exact-environment/profile policy against pinned bytes; a cached/mutated SDK or changed binary must fail before spawn, not be repaired silently.
- Review the interrupted/late-owner and no-PID paths, individual diagnostic preservation, raw-file exposure boundaries and conjunction. No generic raw error may be printed when reviewing a future failure.
- Pin verification certifies the listed current bytes, not historical/full-tree root integrity or concurrent writers. The separate fork-policy candidate and full-suite compatibility are neither changed nor certified. A native result would not authorize source snapshot, full-suite or E2E work.
- Independent reviewer must approve exact sources + manifest and separately issue a **new exclusive ONE-native-smoke** release before any second native attempt. This report grants none. Preserve failed diagnostics/resources; do not infer closure or invent a TMP/dependency/factory root cause from timing or a journal gap.
