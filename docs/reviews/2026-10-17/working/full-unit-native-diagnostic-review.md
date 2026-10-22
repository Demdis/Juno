# Independent private native-diagnostic safety review

## Decision

**BLOCKED for a one-smoke safety recommendation at these exact bytes. No launch or release authorized or performed.** One confirmed cleanup failure branch lacks a best-effort public-API close request. This is not evidence that a real native resource leaked: the branch was exercised only with mocks, and its result remains FAIL. It is nevertheless a gap in the proposed failure-path ownership/cleanup guarantee.

Reviewed candidate: `a87d3658-86de-4527-89ef-c372cbee01f2`, under `.dev/full-unit-native-diagnostic-a87d3658-86de-4527-89ef-c372cbee01f2/`.

| Artifact | Independently verified SHA-256 |
| --- | --- |
| `pins.json` (review manifest) | `4ac38eaba467b4b46baa5af4cb3cd46a1dd12fdd6b1ab80865bbdd9748e2d431` |
| `native-smoke.mjs` | `c3d3bdb90695a72926ab21344981b50234ad07d90a16a983dbe8215a27823e93` |
| `runtime.mjs` | `c34874aeaa162f962c47fce941245cf5cbfadd7d3d9bd6a8c3613a74981327c5` |
| `early-child.mjs` | `4f15914ebcc04ff694fa5dae931013ca6ce60bac60b37971c60c26808da05ee0` |
| `inventory.json` | `2587c64ec92f4b755d920233e03a6fd1f17ed77f393c1fc4c56e2f31e431055a` |

## Blocking finding B1 — API arrival after failed early registration is not closed

Location: `early-child.mjs`, constructor's independent child handle, spawn registration catch, and `attach()`.

The observer correctly retains the exact child/PID before registration and swallows/retains registration failure so the SDK still receives its child. If `groups.register(...)` throws before retaining its close callback, however, there is no lifecycle entry callback which will call `closeAPI()`. The independent child handle handles this case by stopping the exact retained process group and awaiting child close. It **does not request closure of a subsequently retained BrowserServer**. `attach()` only issues its own close request if already closing/interrupted. In ordinary arrival-before-cleanup ordering neither is true.

Independent direct-Node pure/mock reproduction, without any native process operation:

1. Mock `groups.register` to throw, as the existing safe tests themselves do.
2. Mock spawn returns an EventEmitter child with PID 424242; policy/profile/hash checks succeed against read-only existing bytes.
3. Attach a matching public API before cleanup; complete and restore the observer.
4. Call `groups.closeAll()` with mocked group stop emitting child close.

Observed aggregate: `retainedBrowser=true`, `retainedChild=true`, **`apiClose=0`**, `exactMockGroupStops=1`, `cleanupFailed=true`, `observationFailures=1`.

Thus process fallback and permanent failure work, but API-close-first/best-effort API cleanup is not universal across the explicitly supported registration-failure branch. Killing the child and separately closing captured transport is not a substitute for attempting the retained API close. No PASS conversion occurred in this reproduction.

Required before recommendation: ensure the independent fallback also attempts the retained API close, preserves its original error separately, and still attempts/verifies exact-child group cleanup if API close throws or stalls. Preserve no-PID/unregistered/startup/transport failure and existing bounds; do not forgive the unresolved slot. Add a combined registration-failure + API-arrival mock asserting API-close request and independent group cleanup, including API-close rejection. The existing registration-failure test never attaches an API and consequently misses this branch. This review makes no source edits or pin regeneration; any changed bytes require a new manifest review.

## Verified safeguards and remaining limits

### Actual installed SDK boundary

Static inspection only; no Playwright import or actual SDK launch was used. Pinned Playwright `index.js` requires Core; Core `index.js` loads bootstrap and `coreBundle.inprocess.playwright`. In pinned `coreBundle.js`:

- `launchProcess`, around 8897–9030, calls `childProcess.spawn` at 8911. `childProcess` is initialized from `__toESM(require('child_process'))`; this bundle's `__copyProps` uses getters into that module. This is the actual boundary, not an invented SDK hook.
- `_prepareToLaunch`, around 39489–39530, uses `fs.promises.mkdtemp(path.join(os.tmpdir(), 'playwright_chromiumdev_profile-'))`. `_launchProcess` passes the prepared executable, explicit environment and pipe stdio. Chromium `amendEnvironment` at 42948 returns that environment unchanged.
- `launchServer`, around 56823–56875, awaits browser launch and native server listen before constructing/returning the facade. Its public `process()` returns the launched child. Therefore early spawn ownership is necessary; public facade return alone is too late.

The observer is installed before SDK import; cached files under the exact Core root are rejected. Builtin ESM exports synchronize on installation/restoration. Restoration waits for actual launch settlement, not merely an interruption or cleanup race. Exact executable canonical path/fresh SHA, single observed private profile, owner/private-mode/canonical profile identity, exact environment keys/values, detached group and pipe stdio are checked before native spawn. Alternate fork/exec/sync launch APIs are blocked within this exclusive capture; arbitrary commands, shell launch, cwd override and second spawn are rejected. This is not a general descendant policy or a sandbox for arbitrary modules. Actual SDK compatibility remains untested.

The actual ChildProcess and PID are assigned before listener installation, registration or journal work. With the concrete Diagnostics implementation, post-spawn journal failure cannot throw through the observer and deprive the SDK of its child. Error/close latches and no-PID retention are installed before readiness. `attach()` retains the API before validating exact child object identity and valid matching PID. API accessor/mismatch and listen/SDK rejection cannot pass readiness. Apart from B1, normal registered cleanup retains API-close, independent group cleanup and child close requirements.

### Proof conjunction and interruptions

Both borrowed helpers are byte-identical to the original candidate; `assertStopped` is unchanged. All process entries and independent handles must stop. Native HTTP close **and every accepted/upgraded socket's close event** remain required, independently of `listening=false`, group absence or API close. There is no unregister path or no-PID/pre-spawn forgiveness. Late completion cannot clear interrupted startup; cleanup while capture is active permanently fails endpoint certainty and includes late native handles. Late API attachment while closing/interrupted receives a close request. Pending observers remain installed until launch actually settles. These are bounded cleanup proofs, not guarantees that a hung SDK eventually settles.

### Gate, privacy and scope

Missing release rejects before writes. Static ordering also puts parse/pin/release-schema/hash/freshness and exact launcher-environment checks before the exclusive receipt and all attempt writes. The release must authorize exactly one native smoke, explicitly disallow a full suite, name this UUID and match the smoke and manifest hashes. Exclusive `wx` receipt prevents reuse/concurrent consumption. There is no automatic retry, full-run, SQL or app path. The supplied suite dynamically checks missing release, not a matrix of malformed releases; invalid-release ordering was reviewed statically, without creating a release file.

Primary, cleanup and observation arrays are independent. `runWithCleanup` captures the body error before cleanup; cleanup errors cannot finally-mask it. The entry catches failures and prints fixed PASS/FAIL only, not Error/cause/AggregateError output. Structured journal fields are limited to enumerated phase/code, validated PID and nonnegative integral count; generic messages, argv, environment, credentials and capability URLs are rejected. Detailed Error stacks are confined to exclusive mode-0600 private capture. This is acceptable only under the documented isolated about:blank env-i policy: no DB/provider/admin/auth inheritance, no raw stderr or private Error output copied into reports/commits. The candidate directory was observed owner-owned mode 0700. No capability, invitation or raw diagnostic was printed by this review.

## Independent verification performed

- Installed Node 24.22.0 directly, existing tsx loader, `TSX_DISABLE_CACHE=1`, isolated environment; no package manager or test worker subprocess: **20 tests PASS**, zero failures/cancellations/skips/todos, reported duration **43.2445 ms**. All process operations in these tests are mocks; only tiny loopback HTTP/socket fixtures are native.
- `verifyPins()` independently passed **260/260**. Rehashed the original **250/250** and confirmed they remain the same subset. Original manifest remains `bec21f6846336b5c33baf1f17a5b0dd0a5830fe245246401843cb847176b3e79`. Both old helper byte comparisons passed.
- All **23** inventory entries matched exact recorded size/hash; the inventory itself matched the hash above. The reviewer test run added only `safe-fixtures-0F5G1y/` with three synthetic fixture files. The original inventory was not regenerated and therefore does not claim coverage of that new directory.
- Existing tests exercise pre-spawn denial, no-PID forwarding, post-spawn registration/journal failures, modeled SDK/listen rejection, API accessor failure, early exit, late completion/interruption, primary/cleanup retention, private-file mode, structured redaction, builtin synchronization/cache rejection, and real tiny HTTP/idle/upgraded socket closure. Their listen labels are models, not actual SDK listen evidence. The additional B1 reproduction exposes a missing cross-product assertion despite all 20 passing.

No actual ChildProcess spawn/fork, BrowserServer, Chrome, native smoke attempt, release/receipt creation, source snapshot, Vitest, SQL/admin/migration, app/root authentication, provider, build, package-manager/install, commit, source edit, process signal or OS scan was performed. Only synthetic fixtures from the allowed safe tests and this canonical report were written.

## Unchanged external disposition

The spent original `6c28af86-df5c-4dd8-80ab-66e0ac891a93` smoke remains **FAILED**, with historical API/PID/native-close events unproved. The later OS follow-up establishes only bounded observation-time candidate absence under the documented installation-tree/new-child assumptions; it does not reconstruct those events or create PASS. Neither elapsed time nor private TMP length establishes a cause; no dependency/TMP repair is proposed.

SourceRoot9f remains the supplied sole root-5184 browser owner; this review neither inspects nor changes it. Separate fork-policy work (including the new 975 candidate) is outside scope and untouched. E2E 53's bounded create-intent review and 54 guards do not release the third/native gate. No full-suite or destructive continuation follows from safe-test success. After addressing B1, the parent must inspect the exact caller, environment and newly reviewed bytes before considering any fresh exclusive single-attempt authorization. This document grants none.
