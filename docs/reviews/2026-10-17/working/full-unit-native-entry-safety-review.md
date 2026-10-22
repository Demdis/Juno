# Independent bounded native-entry safety review

## Decision and binding

**No blocking incremental safety defect found in the reviewed implementation. Conditional safety recommendation only: the parent may consider ONE fresh, EXCLUSIVE, isolated `about:blank` native smoke for this candidate, after separately approving the exact external launcher and issuing fresh authorization. This report is NOT execution permission, a release, native compatibility evidence, or full/E2E approval.** No smoke/main/CLI dispatch or native launch was invoked by this review.

Candidate, relative to `/Users/beowulf/code/demdis/juno`:

`.dev/full-unit-native-entry-6d60c4ed-3ae7-48d2-b30f-7f5267cd2a2b/`

| Artifact | Independently verified SHA-256 |
| --- | --- |
| `pins.json` — exact manifest | `73d425c4d257d90d471a85f4186ed58de05d1c87e5a6a419045f983b4f79b0fa` |
| `native-smoke.mjs` — exact smoke | `3edfb816bda687683f235d170bbf7d876fafceb5c27923ba990852b87f3b18e2` |
| `entry-gate.mjs` | `d2a753b0f8f274ba076286393b4da719a1ae4f9f9507c2cc61f4473309064e2f` |

Changed bytes or manifest require renewed review. This recommendation depends on accepting the **sanitized-only pre-receipt diagnostic** described below; it must not be described as retention of the original raw pre-entry exception.

Read canonical `full-unit-native-entry-remediation.md`, `full-unit-native-entry-gate-triage.md` and `full-unit-native-fallback-review.md`, then inspected actual sources, diffs, tests and pin/history bytes. This was an incremental review, not a repeat of the entire historical ownership review.

## Actual delta and lineage

The actual smoke delta is new identity, deterministic marker, extraction of release/environment/receipt gates, phase marking, and the early private entry wrapper. Its native body and cleanup are unchanged. `pins.mjs` differs from c594 only in identity. The declarative launcher plan supplies the existing pinned Node and absolute tsx loader, exact entry/release arguments and the complete explicit environment; it does not execute anything.

Independently rehashed **284/284** pinned files and **81/81** historical snapshot files, including their recorded modes. The historical 270 manifest entries remain an exact prefix of the new manifest. The c594/a87260/6c250 lineage is preserved; these historical manifest hashes remain:

- c594: `1596ff502fc0775fda0567c42814622b2d32f87cdd35b7e223ce416fc18ae561`
- a87: `4ac38eaba467b4b46baa5af4cb3cd46a1dd12fdd6b1ab80865bbdd9748e2d431`
- 6c: `bec21f6846336b5c33baf1f17a5b0dd0a5830fe245246401843cb847176b3e79`

`early-child.mjs`, `runtime.mjs`, `diagnostics.mjs`, lifecycle and transport are byte-identical to c594. Replacing only the new test import/adapter block reconstructs the old 32-test file exactly: historical test bodies and helpers are byte-preserved. The adapter exercises the missing-release predicate without calling live smoke.

Thus exact API/group/native-HTTP/**all accepted and upgraded socket** closure, startup-certainty conjunction, early retained PID, API-before-exact-group fallback, separate error arrays, bounds and permanent failure on uncertainty remain the previously reviewed policy. No API closure, `listening=false`, timeout or later OS absence substitutes for those proofs. Existing fallback timing/identity limitations remain; this change does not establish actual SDK compatibility.

## Entry and privacy findings

### Exact eleven-key contract

Marker generation uses **real** `process.getuid()`, Darwin-only, safe integral UID in `[0, 0xFFFFFFFE]`, canonical uppercase hexadecimal without padding, and explicit zero script/language: `0x<UID>:0x0:0x0`. It does not inherit the marker. The old ten entries remain explicit and unchanged except new candidate paths. Validation requires eleven own enumerable keys, every own expected value, and the exact computed marker. Other extra, missing or changed keys still fail; no generic extra-key forgiveness or normalization was introduced. The actual source receives `process.env`, not an arbitrary prototype-bearing object.

The nine-key Chrome filter and its actual observer/launch dataflow are unchanged; marker and tsx cache control do not pass through that filter. No inherited credentials are merged into the launch dictionary. A future external launcher must use the plan's dictionary as the **entire environment before Node/tsx starts**, not merge it into inherited environment.

### Private early persistence

The CLI wrapper opens the primary sink before dispatch/release checks, but only after checking canonical realpath, directory type, current real UID and mode 0700. `lstat` plus canonical-path comparison rejects symlink directories. File creation uses `O_WRONLY | O_CREAT | O_EXCL | O_NOFOLLOW`, mode 0600. Opened descriptor checks require a regular, current-UID, mode-0600, single-link file. Existing files/symlinks cannot be overwritten. Current candidate directory and top-level regular-file ownership/modes were independently checked.

The **new** writer uses Buffer `writeSync(fd, buffer, offset, remaining)` with implicit current file position, advances the Buffer offset on short writes, rejects zero/nonintegral/nonpositive progress, then fsyncs. It does not silently accept a short line or reopen/retry another file. Independent mocked three-byte writes reconstructed exactly one complete JSON line. Open, write, fsync and close errors return false; open failure prevents even release reading. Same-UID hostile mutation of the private directory/ancestors is outside the pinned-host boundary, not defeated by these pathname checks.

**Important accuracy limit:** `entryAttempt` uses `catch { ... }`. Before receipt/body diagnostics exist, it retains only fixed `status`, `phase`, `code`, **not the raw Error, errno, stack or cause**. This is adequate for a bounded gate-category diagnostic, not preservation/recovery of an original exception. Raw body errors remain in the unchanged exclusive private `diagnostic.private.json`; they never enter structured stdout or this report. If raw pre-receipt exception retention is a mandatory additional acceptance criterion, it remains unmet and this conditional recommendation must not be used until separately remediated/reviewed.

Persistence failure cannot turn failure into success, cannot retry or mask the existing body/cleanup arrays, and cannot trigger native entry on an invalid gate. A hard stop or I/O failure can leave an empty/partial file. A final fsync/close failure can leave a serialized `PASS` record while the function returns false and CLI emits FAIL. Consequently the private record alone is **not authoritative proof of overall success**, nor an authorization receipt. This behavior was independently exercised; no retrospective PASS follows.

CLI output remains fixed `PASS\n` / `FAIL\n` with failure exit 1. No raw error/stack/cause/env/argv/WebSocket capability is rendered by the wrapper. The structured primary has only allowlisted enums. Existing detailed body diagnostics/journal code is byte-preserved; this review does not upgrade those old writers into a new general crash-durable or adversarial-filesystem guarantee.

### Gates and one-use boundary

Actual order: private sink → exact dispatch → release path/read/JSON → pins → six-key schema/bindings/time → exact environment → exclusive consumed receipt → body/runtime/SDK. Invalid argv, release, pins, date or environment cannot import runtime/SDK or launch through this CLI path. Static smoke inspection and the pure/mock matrix establish this ordering; no live invalid-release smoke was run.

Release keys remain exactly `id`, `authorizeOneNativeSmoke`, `authorizeOneFullSuite`, `smokeSHA256`, `pinsSHA256`, `issuedAt`. UUID and both hashes must match; native authorization is exactly true and full authorization exactly false. Freshness uses one sampled time, rejects future/invalid dates and ages over 300000 ms, retaining the inclusive bound. Consumption remains one `wx`, mode-0600 receipt before native body; no retry/full-suite path was added. A retained primary diagnostic also prevents ordinary CLI re-entry.

Exported `smoke()` is not permission to bypass this wrapper. A separately approved future executor must use the reviewed CLI path and retain an external one-invocation budget. Failure before consumption, missing diagnostic or absent receipt does **not** authorize retry. No release, consumed receipt, live primary/body diagnostic, lifecycle journal or smoke home/tmp exists in the candidate at review verification.

## Independent permitted checks

Used installed `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, exactly **v24.22.0**, directly; no package manager or `node --test` subprocess runner.

- Author entry suite rerun: **46/46 PASS**, zero failed/cancelled/skipped/todo; 91.027459 ms.
- Preserved historical mock suite rerun: **32/32 PASS**, zero failed/cancelled/skipped/todo; 42.967917 ms. Runtime imports were restricted to this already-reviewed mock suite; its tiny loopback HTTP/socket fixtures were the only network fixtures.
- **Nine additional independent pure mock checks PASS:** short-write completion, zero-progress rejection, thrown write, fsync failure, close failure, and opened-file wrong UID/mode/type/link-count rejection with descriptor close. No real diagnostic/release/receipt was created by these checks.
- Independent static hashing and reconstruction checks: 284 pins, 81 historical hashes/modes, five unchanged implementation files, preserved historical tests/helpers, candidate ownership/modes and absent live launch artifacts.
- One env-i **import-only** preflight with the explicit eleven entries and real-UID marker, pinned Node and existing absolute tsx loader: **11 expected / 11 observed, exact values true, environment validation true, verifyPins 284/284, pinned Node path/version true, main dispatch false, exit 0, stderr empty**. Imported only side-effect-free smoke/pin dependencies; did not call smoke/main/dispatch or import runtime/SDK. Output contained counts/booleans only.

Suite reruns added only synthetic private fixture directories in the new candidate; historical files and original test captures were not rewritten. No new pins/inventory were generated.

## Conditions and exclusions

Actual native/SDK compatibility remains **UNPROVEN**. Any future smoke requires a fresh separate authorization bound to the exact hashes above, exclusive ownership of the observer window, independently inspected env-i launcher, no inherited credentials, one-invocation accounting even on pre-receipt failure, and explicit full-suite false. The recommendation is only for isolated `about:blank`, never app/SQL/stage/full/E2E work or automatic continuation.

The second c594 invocation remains **FAIL before consumption and SPENT by policy**. The reproduced 10-vs-11 predicate is strong, not conclusive original-cause attribution; the introducing layer is unproved and the original first initiating cause remains lost. Neither historical run becomes PASS.

The separate existing 110 server-journal fix remains its own candidate. Supplied Root browser released / Themis EN and original card C archived explicit-exception disposition were respected, not re-exercised or independently certified.

No actual spawn/fork from test code, BrowserServer/Chrome/SDK launch, SDK runtime import, smoke/main/CLI invocation, release creation, native process signal/scan, SQL, app/provider/stage/source capture, build/sync/install/package-manager operation, commit, code fix or old-candidate edit was performed. Only permitted pure/mock/static/import-only checks, synthetic new-candidate fixture writes and this report occurred. **No execution permission and no full/E2E approval are conveyed.**
