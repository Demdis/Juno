# One authorized public-ESM native diagnostic — PASS, authorization SPENT

## Scope and exact authorization binding

Exactly **ONE** fresh native CLI invocation was performed for candidate **88c770fd-8dd3-4d67-b629-37ea74e8e5bf** at:

`/Users/beowulf/code/demdis/juno/.dev/full-unit-native-esm-88c770fd-8dd3-4d67-b629-37ea74e8e5bf/`

**This is NativeSmoke ONLY. It is not a full-suite, client-test-suite, application, SQL, or E2E PASS or authorization. The fourth fresh native invocation authorization is now SPENT. All three previous native permissions remain SPENT. No retry occurred.**

| Bound artifact | SHA-256 |
| --- | --- |
| pins.json | `7ae16a9cc0549ef3512d19ca8f2f8ca1277bde05cfe8daf241f00b8de601748a` |
| native-smoke.mjs | `5c757e39932706f518fa3373c9ab56957d21b9cf51eba045ce17355df2acbdf0` |

Read both full canonical ESM remediation and independent safety-review reports, plus the actual smoke, loader, declarative launcher, gates, diagnostics, runtime, early-child observer, lifecycle, transport, pins and final checker. The independent review's 32 + 46 + 11 suite results, additional loader edges and 30 manifest rejection cases were existing review evidence, not rerun test executions in this task. The accepted pre-body diagnostic remains fixed phase/code only; raw SDK/body diagnostics remain private.

The new external executor is ignored `.dev/native-esm-execution-88c770-once.mjs`, mode 0600. Its helper imports do not invoke smoke/main or import the SDK. Actual SDK import remained inside the existing installed early-child observer and native HTTP capture. Public SDK bindings remain the strictly pinned Playwright/Core **1.62.1** public ESM entries; no alternate branch or eager import was used.

## Preflight and dispatch

Before dispatch, verified the exact manifest/smoke hashes, all current and historical pins, snapshot modes, candidate ownership/modes and absence of live release, consumed receipt, primary diagnostic, body diagnostic, lifecycle journal, execution-evidence directory and smoke directories. The existing read-only final checker also passed in a separate direct helper process. It did not execute smoke/main or SDK APIs. No test runner was used.

Created an exclusive mode-0600 release at `native-smoke-release.execution.json`, with **exactly six fields**: `id`, `authorizeOneNativeSmoke: true`, `authorizeOneFullSuite: false`, `smokeSHA256`, `pinsSHA256`, and `issuedAt`. Freshness was checked within the required 0–5-minute window immediately before dispatch. An exclusive private external accounting record marked the authorization SPENT before the single dispatch, independently of whether the entry would consume its receipt.

The actual CLI used installed `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node` directly and the existing absolute tsx loader. Its complete environment was the actual `launcherEnvironment()` dictionary: **exactly 11 keys**, no inherited environment, PWD, NODE_OPTIONS, LC keys or credentials, and the deterministic marker derived from the real UID. Environment values and raw argv are not reproduced here. The existing nine-key browser environment filter, flags, paths, private profile policy, native timeout and cleanup code were not changed.

## Actual result

| Observation | Result |
| --- | --- |
| Native CLI invocation count | **1** |
| Start UTC | **2026-10-18T17:27:34.470Z** |
| End UTC | **2026-10-18T17:27:35.720Z** |
| Measured duration | **1.249443500 seconds** |
| CLI exit / fixed stdout | **0 / PASS** |
| stdout / stderr bytes | **5 / 0** |
| Entry primary | **PASS / complete / OK** |
| Consumed receipt | **Present** |
| Validated owned native browser PID | **73659** |
| Page completion | **Reached; about:blank** |
| Primary / cleanup / observation retained errors | **0 / 0 / 0** |
| Cleanup conjunction | **PASS** |

The external launcher PID was 73657, not a browser-owned PID. It was not substituted for browser ownership.

Actual lifecycle journal, in order:

`reserved → launch-entry → spawn-retained(pid 73659) → api-attached(pid 73659) → sdk-resolved → native-proven → page-complete → cleanup-entry → child-close(count 1) → cleanup-pass`

The entry completed with `OK`; this journal need not contain a separate `pass` phase. There was no sdk-rejected, primary-fail, cleanup-fail or observation-fail record.

## Actual SDK, ownership, page and closure reconciliation

This PASS is based on the actual SDK/API/observer/native proof conjunction, not process-list absence:

1. The lazy public ESM callback supplied the actual named Chromium BrowserType with callable launchServer/connect under the installed observer and native transport capture. Actual SDK launch resolved.
2. Exactly one permitted native child was observed. The unchanged observer validated the pinned binary, exact private profile identity, filtered browser environment and detached spawn contract before spawn. It retained PID **73659** and registered the lifecycle slot. Registration failures would have retained observation errors; none exist.
3. The returned BrowserServer API's actual child object/PID matched the retained child and PID, producing **api-attached(73659)**. No guessed PID or other browser was inspected or owned.
4. **native-proven** means the existing native HTTP capture matched exactly one loopback server and its port to the SDK endpoint, while the smoke separately validated its run-specific path. No capability URL is reproduced.
5. The existing body created exactly one WebSocket client, one context and one page, navigated only to `about:blank`, verified that URL, and closed context/client before **page-complete**. There was no application, backend or saved-profile contact.
6. **cleanup-pass**, successful final entry and zero retained errors reconcile the unchanged cleanup conjunction: API close and child-close; exact registered process-group stop/verification; parent-native HTTP creation-time close latch; **all accepted/upgraded socket close latches**; all owned handles stopped; and startup/observer certainty. Native HTTP close alone, SDK close alone, an idle socket observation or group absence would not have sufficed.
7. A separate read-only post-check used only the validated recorded PID **73659**. Signal-0 probes found both that exact PID and its exact negative process group absent (`ESRCH`). This corroborates, but does not replace, the stronger API/group/native/all-socket/startup conjunction above. No signals other than those read-only probes were issued externally, and no broad process search or kill occurred.

## Integrity, private evidence and bounded Root stability

Before **and after** the invocation:

- Actual `verifyPins()` verified **302/302** current pins and strict manifest-derived public ESM bindings.
- The inherited **284** entries remain the identical prefix; historical **284/270/260/250** manifests and their entries remain hashed and preserved.
- All **294** preparation-snapshot hashes and modes and **81** separate historical hashes and modes remain unchanged.
- All 302 pinned file metadata records were identical before/after. Current candidate pinned sources remained canonical regular current-UID-owned mode-0600 files; the candidate directory remained 0700.
- Selected Root metadata was identical before/after. The bounded selection was `.dev/auth.json`, `.dev/agent-browser-state.json`, `.dev.vars`, `package.json`, `playwright.config.ts`, `project.inlang/settings.json`, and the canonical current-unit/source-staging reports. Auth/profile/config secrets were not read; only selected metadata was compared. **This is not a whole-worktree stability claim.**

Private ignored evidence remains in candidate `execution-evidence/` (0700): `before.json`, `after.json`, `result.json`, `authorization-spent.json`, `classification.safe.json`, `closure.safe.json`, preflight captures and private stdout/stderr captures. Evidence files were created exclusively at 0600. Live release, receipt, entry primary, body diagnostic and lifecycle journal were verified current-UID-owned mode 0600. Body diagnostics contain empty primary/cleanup/observation arrays; no raw SDK diagnostic, stack, capability URL, environment or argv was echoed into the report or tool output. Only the validated fixed stdout result and safe structured lifecycle fields were exposed.

Smoke home/tmp/cache/config/data directories remain preserved, current-UID-owned mode 0700. Candidate, executor and evidence are Git-ignored. No resources or historical artifacts were deleted, no code/pins/flags/path/tempdir/timeout repairs occurred, and no release or attempt was reused.

## Historical interpretation, remaining gates and handoff

This successful exact ESM native attempt does **not** turn any prior attempt into PASS. The first initiating cause remains **LOST**. The second historical gate 10-versus-11 reproduction retains its attribution caveat. The third public-CJS-versus-ESM undefined receiver is independently established by the prior import-only measurements and known callback; no extra SDK import measurement was performed here.

No full-suite/client-test/app/E2E readiness claim follows. Any subsequent execution needs its own appropriate review and explicit authorization. Parent SOURCE-only staged server work and reviewed inventory were not executed, changed or released by this task. Database/test execution and maintenance credential reuse remain pending the user's separate approval. No SQL/admin/fixtures, source snapshot/stage, Vitest, build/sync/Paraglide/Wrangler, E2E, package manager/install/download, provider call or commit occurred.

Root7 saved Themis EN, normal browser CLOSED, grants 0 and C archived exception remain supplied dispositions, not independently re-exercised or certified. No Root owner was assumed, no Root/Core/Global Ledger edits occurred, and no unrelated work was overwritten.

**Authorization SPENT; NativeSmoke PASS only. Canonical execution-report ownership is released after this report and handoff. No further writes or execution are planned by this task.**
