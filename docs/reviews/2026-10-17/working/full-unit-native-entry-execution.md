# One authorized native-entry diagnostic — FAIL, authorization SPENT

## Binding and scope

Exactly **one** fresh native CLI invocation was performed for candidate `6d60c4ed-3ae7-48d2-b30f-7f5267cd2a2b` under `.dev/full-unit-native-entry-6d60c4ed-3ae7-48d2-b30f-7f5267cd2a2b/`. No retry occurred, including after the failure. This new authorization is now **SPENT**. Both earlier authorizations remain spent; none is reusable.

- Manifest SHA-256: `73d425c4d257d90d471a85f4186ed58de05d1c87e5a6a419045f983b4f79b0fa`.
- Smoke SHA-256: `3edfb816bda687683f235d170bbf7d876fafceb5c27923ba990852b87f3b18e2`.
- Read the actual smoke, entry gates, declarative launcher, runtime, observer, lifecycle and native transport, plus the independent conditional review and entry remediation/triage reports. Accepted sanitized fixed phase/code-only pre-receipt diagnostics as expressly authorized; did not waive closure criteria.

The external executor is `.dev/native-entry-execution-6d60-once.py` (0600). Its import-only plan extraction called only the side-effect-free declarative launcher; it did not call smoke/main or import runtime/SDK. The actual invocation used installed Node **24.22.0 directly**, with the existing absolute tsx loader and exact CLI arguments. Its complete child environment was the actual `launcherEnvironment()` result, **11 keys**, including the explicit real-UID marker, without parent-environment spread, extra PWD, NODE_OPTIONS, or locale keys. No environment values or raw argv are reproduced here.

Before invocation, release, receipt, live primary/body diagnostics, journal, execution evidence and smoke directories were absent. Created a fresh exclusive mode-0600 release with exactly the six authorized fields, native authorization true and full-suite authorization false, immediately before launch (within the 0–5-minute window). The entry passed through receipt consumption into the body.

## Actual result

| Observation | Result |
| --- | --- |
| Invocation count | **1** |
| Start UTC | 2026-10-18T17:02:30.907028+00:00 |
| End UTC | 2026-10-18T17:02:31.569579+00:00 |
| Duration | **0.662527750 seconds** |
| CLI exit / fixed stdout | **1 / FAIL** |
| stdout / stderr bytes | **5 / 0** |
| Entry primary | **FAIL / body / BODY** |
| Consumed receipt | **Present** |
| Validated owned browser PID | **None recorded** |
| Page completion | **Not reached** |
| Cleanup conjunction | **FAIL / not proved** |

The external Node launcher PID was 66007; it is **not a browser-owned PID** and must not be used to guess a browser process group.

Journal phases, in order:

`reserved → launch-entry → sdk-rejected → primary-fail → cleanup-entry → cleanup-fail → fail`

There is no spawn-retained/spawn-no-pid, API attachment, SDK resolution, native-proven, child-close, page-complete or cleanup-pass record. No exact recorded browser PID exists for permitted follow-up process/group checks; none were performed. No broad process inspection, signal, guessed PID or browser inspection occurred.

## Sanitized failure classification and confidence

Private body diagnostics contain **1 primary**, **2 cleanup**, **0 observation** errors.

- **Primary:** TypeError, undefined receiver while reading the `launchServer` property, in the SDK-launch callback inside transport capture/startBrowser, before any observed native spawn. No errno is retained for this TypeError.
- **Cleanup:** native browser transport closure/ownership unproven; aggregate runtime groups/handles not all proved stopped. These are retained failures, not a successful cleanup recovered from absence of a PID.
- **Observation:** no retained observation error. That zero count does not supply missing startup or closure proof.

**High confidence in the immediate new failure category:** the actual new private diagnostic establishes the undefined `launchServer` receiver. The reviewed caller obtains `chromium` from a dynamic import's named property and then calls `chromium.launchServer`; the pinned Playwright entry is a CommonJS re-export. This supports an import/export-shape explanation, but no additional SDK import, alternate loader, code repair or retry was performed to independently prove the introducing mechanism. No claim of a TMP/path-length, profile, permission, browser-native or dependency-binary failure is justified by this result.

The cleanup **AND** remains unsatisfied: actual page completion, BrowserServer SDK API closure, registered exact PID/group stopped proof, native HTTP close event, all accepted/upgraded socket close latches and startup certainty are not jointly demonstrated. API-only, OS absence or timing would not substitute. This is **FAIL**, not compatibility success or recovered closure.

The original first failure remains unrecovered. The earlier second failure's 10-versus-11 pre-gate reproduction remains strong attribution, not exact original proof. This new result does not retroactively explain or repair either historical failure.

## Integrity and privacy

Before **and after** the invocation:

- Verified **284/284** current pins and all historical **270/270**, **260/260**, **250/250** manifest entries and fixed manifest hashes; historical lists remain exact prefixes.
- Verified **81/81** historical snapshot hashes and recorded modes.
- Verified the current inventory's recorded hashes, sizes, modes and ownership.
- All 284 pinned file metadata records were equal before/after, and selected Root metadata was stable. This is a **bounded selection only**, not a whole-worktree integrity claim. Auth/profile files were metadata-only; their contents were not read.

Evidence remains private under the candidate's mode-0700 `execution-evidence/`: `before.json`, `after.json`, `result.json`, `classification.safe.json`, `stdout.private`, `stderr.private` (all created 0600). The live entry primary, body diagnostic, journal, receipt and release were verified mode 0600/current UID. Raw SDK primary/cleanup strings remain only in `diagnostic.private.json` (0600); they were classified locally through fixed predicates and **never echoed**. No raw diagnostic, stack, capability URL, environment, argv or error message was dumped. Early entry diagnostic remains fixed sanitized phase/code-only, not raw pre-entry exception retention.

Smoke home/tmp/cache/config/data directories exist with owner-only modes and were retained. All failure resources and evidence were retained; no deletion, path shortening, flags/timeouts change, candidate regeneration or code fix occurred.

## Remaining gates and exclusions

Await parent delegation for any further action. **No Core/Global Ledger edit** was made. Any new diagnostic/repair requires a separate decision and, if execution is desired, fresh authorization and review; no auto-retry or permission reuse is allowed.

Main full suite, client/browser suite and E2E remain independent and **unauthorized**. No app contact, Root authentication/profile use, SQL/admin/fixtures, stage/source snapshot, Vitest, full/build/sync/Wrangler, E2E, package manager/install/download, provider work or commit occurred. Root7 normal browser CLOSED, Themis EN, grants 0, C archived exception and no Root owner were supplied dispositions, not independently re-exercised or certified. The separate 157 media-filter and 14cc server reviews were not touched.
