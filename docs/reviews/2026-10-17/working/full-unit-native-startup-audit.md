# Native startup: retained-evidence and current-OS audit

## Decision / scope

**Smoke remains FAILED. Original startup cause is unrecoverable from the retained diagnostics inspected. Current browser-process residual status is UNKNOWN, not proved absent. No retry or cleanup is authorized or performed.**

This read-only audit concerns the single spent release `6c28af86-df5c-4dd8-80ab-66e0ac891a93`, launcher **82172**, and artifact base `.dev/full-unit-browser-ownership-6c28af86-df5c-4dd8-80ab-66e0ac891a93/`. The only file written is this report. Existing source, runtime, 250 pins, receipts and attempt artifacts remain unchanged. No browser/app launch, signal (including signal-0), deletion, repair, SQL, server contact, download, package-manager command, build, test run or commit occurred. No cookies, auth state, browser capability URLs, process argv or environment were inspected or disclosed. Raw stderr was not printed; only exact fixed diagnostic-string presence was checked internally.

Read the two predecessor reports, `docs/development.md`, exact `native-smoke.mjs`, `runtime.mjs`, pin manifest, borrowed lifecycle/transport helpers, retained safe attempt result/journal/release/receipt and selected metadata comparisons. Inspected exact installed SDK source statically, without importing it. No claim about another agent's new fork-policy artifact or current root app runtime is made.

## Evidence and confidence

- Retained `native-attempt-kle5_ifm/result.json`: start **2026-10-18T15:32:53.695926Z**, exit **1**, duration **0.552658042 s**, launcher **82172**, stdout **0 bytes**, stderr **903 bytes**.
- Complete retained journal: `browser-starting` slot **0**, then `cleanup-starting`. No registered browser PID, API ownership record, endpoint proof, page completion, client close, native close, runtime proof or smoke completion.
- Exclusive release was consumed and has `authorizeOneFullSuite: false`. It is not reusable.
- Independently rehashed every one of the **250 existing pinned paths** during this audit: **0 mismatches**, without importing/running the pinned code or regenerating pins. Manifest identifies Playwright/Core **1.62.1**, provider **4.1.10**, and the existing headless shell **1243**.
- Retained selected before/after metadata JSON values are identical. This is the predecessor's limited selected-metadata observation, not historical/full-tree integrity or certification of concurrent writers.
- Private stderr contains the already-known fixed aggregate cleanup failure. It contains neither the fixed startup-wrapper message, an explicit `[cause]` marker nor the SDK `Browser logs:` marker. These are bounded string checks, not a raw-log disclosure or proof that any particular SDK error occurred.

High confidence: startup ownership/readiness was not durably proved and the original error was not retained by the runtime's error path. **No confidence assignment to a specific native failure cause is warranted.** The journal is not a trace of every SDK/native phase.

## What the exact code establishes

### Failed-phase bounds, not an invented native cause

`native-smoke.mjs` validates/consumes the release, creates its five private directories, sets the environment, imports Playwright, and calls `startBrowser` before the intended client/context/page/about:blank flow. `runtime.mjs` validates the browser environment and reserves slot 0 before recording `browser-starting`.

Therefore execution reached that reservation/record. The next durable success boundary, `browser-registered`, was not reached successfully. The interval includes transport construction/handle reservation, random path creation, `capture(...)` and `chromium.launchServer(...)`, and also the post-return `browser.process().pid` access, `groups.register(...)`, and the journal write itself. **No registration row alone does not prove that launchServer rejected or that no BrowserServer object/process ever existed.** Even a registration followed by a failed journal write is not excluded by this journal. There is no independent retained spawn/return/error-phase evidence to distinguish these branches.

No about:blank success is established. The reviewed smoke has no app/SQL/full-suite path; the supplied no-app/no-SQL/no-E2E/no-full-operation account is consistent with that code. This was one launcher invocation, not evidence of how many internal native steps succeeded.

### Error loss and cleanup masking

Inside `startBrowser`, the catch is literally `catch { throw Error('Managed browser startup uncertain; preserve resources'); }`. For any error inside the capture/launch expression, the original object/message/code/stack/SDK browser logs are discarded: there is no `cause`, diagnostic callback or safe startup-failure journal entry. The catch's having executed is itself not proved by the retained evidence.

The smoke's `finally` always awaits `beforeDestructiveCleanup`. That records `cleanup-starting`, then `closeAll` aggregates failures into the fixed cleanup exception. A throw there replaces an outstanding primary exception in JavaScript. The retained terminal diagnostic is that cleanup exception; it cannot identify the initiating error, including errors outside the startup catch. This audit cannot reconstruct the lost original exception from that stack or infer a crash/spawn failure/permission error/socket failure.

The helpers explain why cleanup failure need not mean a surviving process:

- An unregistered lifecycle slot fails `finish` even if the browser was never spawned or has already exited; ownership uncertainty is intentionally not forgiven.
- Transport `close` requires a sealed, inactive, endpoint-**matched** capture as well as successful native shutdown outcomes. If startup fails before `proveEndpoint`, it rejects even when it captured no servers or all actual resources have already gone away.
- `closeAll` discards individual rejection reasons in favor of its aggregate message. No `native-closed` row means the close callback did not durably report success; it does **not** say which native handles existed or whether any close events actually fired.

Thus the aggregate exception proves failure of the required proof conjunction, not the original cause and not positive residual liveness.

### Exact SDK ordering and limitations

Pinned `node_modules/.pnpm/playwright-core@1.62.1/node_modules/playwright-core/lib/coreBundle.js`, SHA-256 `9393fa79e1c67c74edc26b610d65a4f7ed73d345a762465cc88340a33a2454ac`:

- Around **56823–56875**, `BrowserServerLauncherImpl.launchServer` validates options and awaits browser launch **before** constructing `PlaywrightServer`, awaiting `server.listen`, constructing the BrowserServer facade and returning it. A native process can therefore exist before the caller can obtain `browser.process()`; listen-stage rejection is also before caller registration. This is the concrete early-ownership gap.
- Around **39487–39625**, `_prepareToLaunch` creates artifacts/profile directories using `os.tmpdir()`, derives arguments and the executable; `_launchProcess` calls the launcher, waits for readiness/transport and has internal close/kill-on-error paths. `_innerLaunch` also closes on later connection/setup failure. Static existence of those paths is not evidence that any particular path ran or completed in this attempt.
- Around **8897–9030**, `launchProcess` calls `child_process.spawn`, uses `detached: true` on this platform, can see the child PID before public launch completion, and routes stdout/stderr into its SDK log collector. It has no-PID spawn-error and process-close cleanup paths and an exit handler. SDK exit cleanup/temporary-directory removal could explain empty directories, but is not proved here.
- The facade's `close()` closes the browser process; process `onclose` requests `server.close()` and emits the facade close event. That does not establish the separate captured HTTP/all-socket native close latches required by this runtime.

Possible branches include pre-spawn setup/validation failure, spawn failure, early browser exit, transport/protocol setup failure, HTTP listen failure, and caller-side registration/recording failure. These are static possibilities, **not diagnosed causes**. The short elapsed time does not select one.

**Long private TMP/profile paths remain a hypothesis only.** This SDK uses the private TMPDIR for generated paths, but no retained native error, path-limit indication, socket bind failure or profile evidence establishes a path-length cause. Do not shorten paths and call that a repair, or alter launch flags/timeouts/installations on this evidence.

## Current OS residual observations (separate from original proof)

Read-only snapshot **2026-10-18T15:43:48.543570Z** used Darwin `libproc` PID enumeration and `proc_pidpath` internally; no command lines/environments were requested. Enumeration capacity **1906**, returned **863** entries (not buffer-truncated). Resolved executable paths were compared by canonical path to this installation-tree superset:

`/Users/beowulf/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/`

The comparison covers **any executable under that tree**, not merely the main shell binary, and does not assume a PID/group from the launcher or infer ownership from a browser name.

- **0 resolved executable paths matched that superset.**
- **10 still-present process entries had inaccessible/unavailable executable paths**; per-entry `ps` existence rechecks distinguished these from disappearance. Their identities/command lines/PIDs are not disclosed and they are not attributed to this smoke.
- Because those entries cannot be excluded from the superset, the requested all-process absence proof is **UNKNOWN**. Zero resolved matches is not zero possible candidates. No PID/group was guessed and no candidate was signaled.
- Launcher **82172** was absent from the enumeration, independently confirmed with exact-PID `ps` at **15:44:23.599869Z** (exit 1, no row). That is current launcher absence only, not descendant absence.

Had every live executable path been classifiable with zero tree members, that would establish only observation-time absence of processes executing within this installation tree, assuming any surviving smoke browser/helper remains within that tree. It would not reconstruct its original PID, API closure, accepted/upgraded socket close events or startup success, nor exclude processes outside that superset. Here the inaccessible entries prevent even that bounded absence conclusion. This was a point-in-time scan, not continuous observation.

### Exact owned directories

All ten exact private runtime directories were present and **empty at observation**:

- `smoke-{home,tmp,cache,config,data}/`
- `native-attempt-kle5_ifm/{home,tmp,cache,config,data}/`

Only immediate directory metadata/listing was needed; no profile contents were read. No own generated profile directory or SingletonLock remained to inspect, so no PID recovery/attribution was attempted. Empty directories cannot distinguish no creation from SDK removal and do not prove no surviving process.

Separate `lsof -nP -F p +D <exact-owned-directory>` observations for each of those ten directories returned **exit 1, zero holder records, empty stderr**. Raw results were suppressed. This records no reported open-file holders under those directories, subject to lsof visibility/races. It is not a global listener check, does not overcome unavailable executable paths, and is not native-close-event proof.

**Residual disposition:** preserve the spent receipt, all captures/directories and unresolved slot-0 ownership. Current launcher absent; no resolved installation-tree member or reported owned-directory holder; global browser residual absence **UNKNOWN**. Original API close, separate browser-group completion and native HTTP/all-socket latches remain **unproved**. The failed smoke never becomes PASS through a later OS observation.

## Narrow remedy plan — proposal only, requires new review/permission

Do not edit/re-pin this artifact or reuse its release. Prepare a new private diagnostic/early-ownership variant with a new identity, hashes and review, independently of the other agent's fork-policy work. Keep the existing safety gates and no-SQL-before-startup ordering.

1. **Retain both errors without leaking them.** Capture the primary exception before cleanup; retain the startup catch's cause internally instead of discarding it. Record primary and cleanup failure separately using allowlisted stage/category and validated errno/exit/signal fields, not arbitrary messages/stacks/argv/env or SDK browser-log strings. Default uncaught `Error.cause`/AggregateError rendering must not become a raw secret-bearing stderr dump. A cleanup failure still blocks continuation but must not replace the sole startup diagnostic. Keep detailed causes private only under an explicitly reviewed capture/redaction policy.
2. **Add a few durable phase boundaries.** Distinguish launch entry, actual child spawn observed, SDK launch resolved/rejected, API attached, native listen/endpoint proof and cleanup outcomes. Journal only schema-restricted facts; a logging failure must not erase already-acquired cleanup ownership. Avoid a broad instrumentation redesign or arbitrary debug logging.
3. **Acquire exact child ownership at spawn, not launchServer return.** Review a narrowly scoped observer at the pinned SDK's actual `child_process.spawn` boundary (or a separately reviewed pinned SDK hook), installed before launch. Match only this pinned executable and exact own profile/start window internally; reserve the slot before invoking spawn, immediately retain the actual ChildProcess/PID plus close/error latches, and keep process ownership separate from later BrowserServer API attachment/readiness. Preserve cleanup ownership if later SDK launch/listen/registration/journaling fails. Do not derive a browser PID from 82172, broad browser names or an unvalidated lock. Do not broaden arbitrary spawn/fork policy.
4. **Keep independent proof dimensions.** Early child close/group observation, API attachment/close, startup readiness and native HTTP/all-socket close events should have separate outcome records. An unsuccessful launch must remain unsuccessful even if partial resources close cleanly. Do not weaken `assertStopped` or forgive an unregistered slot based only on OS absence; retain destructive-continuation gating on the full required proof.
5. **Review without launching first.** Mock pre-spawn error, PID-bearing early exit, SDK rejection after spawn, listen rejection after browser startup, API attachment/registration/journal failure, interruption/late completion, simultaneous primary+cleanup failure and redaction. Verify no unowned process window, no credential/capability logging and no failure-to-success conversion. This audit did not run those tests. Any subsequent native attempt needs an independently reviewed new artifact and fresh explicit one-shot authorization; no retry is implicit here.

No present evidence justifies dependency repair, downloads, global cleanup, forced killing, TMP relocation or a full harness redesign. The bounded next change is diagnostic preservation plus early exact-child ownership, not a speculative native fix. Parent can use the OS result above when deciding next root-runtime work, but must not treat it as a browser-absence certificate or release of the original proof obligations.

## Authorized read-only follow-up: bounded candidate classification

**New checkpoint: bounded observation-time absence of failed-attempt browser candidates is established under the installation-tree/new-child assumptions below.** This does not revise the earlier **15:43:48 UNKNOWN** checkpoint, recover historical events, or change the smoke's **FAILED** result. The opening UNKNOWN statement describes the initial audit checkpoint; this appended checkpoint supersedes it only for the explicitly bounded current candidate question.

### Method and installation privilege check

Re-enumerated current Darwin processes with `proc_listallpids`; checked canonical executable paths with `proc_pidpath`. For unavailable paths, queried `PROC_PIDTBSDINFO` (flavor 3, 136-byte BSD structure, checking returned size and matching PID) for effective/real/saved UID, process state and microsecond birth time. Where BSD info was unavailable, used exact-PID `ps -o uid=,state=,lstart=` only. No argv/environment, unrelated identity list, profile contents, signal, server contact or process modification was used.

Stat-only inspection of every file in the exact pinned `chrome-headless-shell-mac-arm64` installation tree found **18 regular files, 5 executable files, 0 setuid files, 0 setgid files** (symlink file targets, if present, were statted; directory traversal did not follow directory symlinks). This includes the pinned main executable and executable helper files in that tree. The already-inspected pinned SDK spawn options pass no `uid` or `gid` override. These facts support the inherited-UID invariant for ordinary launches within this tree; they do not prove that arbitrary native code could never contact another service or execute elsewhere. **No current entry needed a different-UID exclusion:** every unavailable executable-path entry at the final checkpoint was excluded on birth time. The historical invoking UID therefore need not be inferred from the auditor's UID.

### Final aggregate checkpoint

Observation interval: **2026-10-18T15:54:21.831993Z–15:54:21.861027Z**. Attempt lower bound: **2026-10-18T15:32:53.695926Z**.

| Observation / classification | Count |
| --- | ---: |
| PID enumeration entries / capacity | 943 / 1986 |
| Resolved executable paths within pinned installation-tree superset | **0** |
| Unavailable executable paths | **10** |
| Excluded: BSD birth time strictly before attempt | **9** |
| Excluded: `ps` birth time strictly before attempt | **1** |
| Remaining unavailable-path candidates / unclassified entries | **0** |
| Different-UID exclusions used | **0** |
| Disappearance exclusions needed at final checkpoint | **0** |

The nine BSD-classified entries had BSD state **2 (sleeping)**. The fallback entry had `ps` state **Z (zombie)** and a pre-attempt birth time. It was excluded by its birth time, **not** merely by being a zombie or inaccessible. For `ps` second-resolution timestamps, exclusion required the entire displayed second to end before the attempt lower bound; an overlapping second would not qualify. No same-UID/protected/unknown entry was blanket-excluded. Launcher **82172** was again absent from the enumeration.

An earlier follow-up scan at **15:53:30Z** observed 11 unavailable paths: nine excluded by BSD pre-attempt birth, one disappeared by exact-PID recheck, and one initially unresolved BSD-info entry. A follow-up safe `ps` check showed an unavailable-BSD entry with pre-attempt birth and zombie state; the final full enumeration above directly reapplied the complete classifier to all current entries. Transient disappearance is only absence at recheck, not proof of historical ownership or native closure. No earlier process IDs were retained for cross-scan identity matching, so this is **not** a claim to have reidentified exactly the original ten entries one-for-one. Instead, the final scan classified the entire current unavailable-path set; any surviving original entry present there would be subject to the same classifier.

### Why these exclusions answer the bounded question

An ordinary `exec` preserves PID and process birth time: a pre-existing process could execute this browser binary later. Nevertheless, the reviewed SDK launch uses **spawn to create a new child**, rather than replacing an already-existing process. Its directly spawned browser, and newly created native descendants of that launch, cannot have birth times before the attempt began. Pre-existing OS services are not newly spawned/directly owned browser processes. Thus pre-attempt birth is a valid exclusion from this failed launch's new-process candidate set, not a general claim that those entries can never execute browser code.

At this new checkpoint there were zero resolved installation-tree members and every unavailable executable-path entry was demonstrably born before the attempt. Therefore **no process candidate for this failed launch was present within the reviewed installation-tree/new-child scope at observation time**. No new resolved tree process required attribution to the separately authorized root browser; no root-browser process or profile was inspected or touched. This statement is specific to this checkpoint, not a prediction about subsequent root browser launches.

### Remaining assumptions and proof limits

This is a non-atomic point-in-time enumeration/classification, not continuous process monitoring. The bounded absence result assumes a surviving owned browser/native helper continues to execute an image in the pinned installation tree, or would appear as an unclassifiable new-process candidate. The SDK statically spawns the pinned executable, but **does not prove that its native code cannot execute an image outside that installation tree**. A same-UID post-attempt process with a resolved executable outside the tree was not globally attributed/excluded by ancestry; arbitrary native exec outside the tree remains outside this bounded absence proof. Nor does the result cover transfer of work to a pre-existing external service. No claim of global OS absence or exhaustive native descendant closure is made.

Most importantly, the observation does not reconstruct the missing original BrowserServer/API ownership, browser PID/group, API close, native HTTP close or all accepted/upgraded socket close events. Those historical obligations remain unproved, the startup cause remains unrecoverable from retained diagnostics, and the spent release remains spent. **No retry, cleanup or destructive continuation is authorized by this classification.** Only this report was appended; original source/runtime/pins/artifacts remain immutable.
