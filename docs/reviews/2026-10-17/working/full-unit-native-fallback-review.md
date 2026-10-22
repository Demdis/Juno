# Independent incremental native-fallback safety review

## Decision and exact scope

**No incremental blocking finding at the exact bytes below. Safety recommendation: the parent may consider ONE fresh, exclusive, isolated `about:blank` native smoke for candidate `c5943d44-6a3e-4321-9f8e-47ac7e3495aa`, only after independently inspecting the exact caller, environment and release binding. This is a safety recommendation, NOT execution permission, a release, or evidence of native success.** No launch was performed or authorized by this review.

Reviewed actual candidate: `.dev/full-unit-native-fallback-c5943d44-6a3e-4321-9f8e-47ac7e3495aa/`. Read both canonical diagnostic review and fallback remediation history, then inspected actual implementation, caller, helper and test bytes rather than accepting the preparation summary.

| Artifact | Independently verified SHA-256 |
| --- | --- |
| `pins.json` — exact review manifest | `1596ff502fc0775fda0567c42814622b2d32f87cdd35b7e223ce416fc18ae561` |
| `native-smoke.mjs` — exact smoke | `a394dbef4dcd283a180309fe3d4846ebff69a335e572ebfae91d2193e332ce8a` |
| `early-child.mjs` | `31425dc790831f7b60f66b9ccd589c32a16dcb04dad195f6be4a00d0e2f5c235` |
| `inventory.json` | `26ea02a91a80c3f5449cac670917ce663d8d6d0b8b45008208663b9d9b755697` |

Any changed implementation or manifest requires renewed review. The recommendation covers neither a full suite nor another candidate, app/root path, SQL, retry, or automatic continuation.

## Combined branch verified: prior B1 addressed without granting PASS

The actual delta in `early-child.mjs` adds a bounded API-close-first attempt to the independent valid-PID/unregistered fallback, before its exact retained group stop. The first API wait is caught; **API rejection or timeout cannot skip the subsequent exact-group stop**. A second bounded wait requires completion of that same `closeAPI()` operation, which includes both public API completion and the retained child's close latch. Group-stop errors are retained as cleanup failures. No guessed group or broad discovery/kill appears.

`requestAPIClose()` captures the retained API object locally and invokes `browser.close()` with its receiver intact. Its shared promise is installed only after an API exists. Rejection is retained once in the cleanup array, and repeated ordinary/late close paths share the request rather than close twice. `closeAPI()` itself is not memoized before availability. An initial no-API failure therefore cannot suppress a later best-effort API request.

Actual orderings inspected and exercised:

- **API before cleanup, registration throws:** API request precedes exact group stop; resolve, rejection and indefinite pending all preserve the stop attempt and overall FAIL.
- **API during cleanup with launch pending:** closing state is set before awaiting actual launch settlement. Late attach requests API close immediately; completion allows fallback to continue. Interruption remains permanent uncertainty.
- **API arrives during group stop or after cleanup failed:** the earlier no-API `closeAPI()` has already rejected, but has not memoized a nonexistent API. Attachment still requests closure once. The original rejected cleanup is not replaced by successful late closure; no retrospective PASS/proof is created.
- **Never API / no PID / pre-spawn failure:** missing API still rejects. A known retained PID still receives its fallback stop when launch settles; no-PID and no-child branches do not invent a target. Registration/journal uncertainty remains independently fatal.

Failed registration still leaves the lifecycle slot unresolved and an observation error retained. Both the original 12-case added cross-product and independent checks assert unresolved `assertStopped`, retained primary/cleanup errors and FAIL. Successful API/group cleanup cannot forgive registration, observation, interrupted startup, transport uncertainty, or an earlier failed close handle.

### Bounds and identity limits

The fallback uses the existing lifecycle `wait` runtime seam, whose production bound remains 5000 ms. The enclosing owned-handle bound can fail before the inner fallback has reached its group stop; timeout does not cancel the continuing fallback. This is **not** a synchronous guarantee of group-stop completion when `closeAll()` first rejects, nor proof that a hung API/SDK eventually settles. If SDK launch never settles, the existing `done` wait remains unresolved and cleanup remains failed. No unbounded success claim follows.

The real caller attaches exactly one facade from its single awaited launch. Exact child object/PID validation remains unchanged; API is retained before that validation so accessor/mismatch failure can still receive cleanup. The shared close promise captures the API identity at request creation, not a later mutable property lookup. This is not a general contract supporting replacement with arbitrary second API objects; the production caller has no such path.

## Independent verification

Used only installed Node **24.22.0** directly, existing tsx loader with `TSX_DISABLE_CACHE=1`, isolated `env -i`, pure/mocked operations and the supplied tiny native loopback HTTP/socket fixtures. No package manager or test-worker subprocess.

- Candidate suite independently rerun: **32/32 PASS**, zero failures/cancellations/skips/todos; duration **72.74925 ms**. All 20 prior tests/assertions are byte-preserved: removal of the one inserted B1 test block reconstructs the old file exactly. The 12 additions cover resolve/reject/hang across before-cleanup, pending-launch cleanup, group-stop and after-cleanup arrival.
- **10 additional independent pure edge cases PASS**, using in-memory retained-child models rather than the author's fixture. Nine combine resolve/reject/hang with before/pending/after arrival, actual timer-based 10 ms review-only bounded waits, retained API receiver identity, repeated attachment, exact PID stop and repeat cleanup remaining FAIL. The pending branch also interrupts before late API arrival. The tenth explicitly rejects `closeAPI()` with no API, verifies no memoized API request exists, attaches late, and verifies subsequent repeated close calls request closure only once. No production timeout was changed; no real process operation occurred.
- `verifyPins()` independently passed **270/270**. Old **260/260** and original **250/250** were independently rehashed and verified unchanged subsets. Old manifest remains `4ac38eaba467b4b46baa5af4cb3cd46a1dd12fdd6b1ab80865bbdd9748e2d431`; original manifest remains `bec21f6846336b5c33baf1f17a5b0dd0a5830fe245246401843cb847176b3e79`.
- Lifecycle and native HTTP/all-sockets helpers match the original candidate byte-for-byte. Runtime and diagnostics match the diagnostic candidate byte-for-byte. Smoke and pin-verifier changes are UUID-only. Thus ownership/startup AND, native HTTP close and **every accepted/upgraded socket close** requirements remain unchanged; `listening=false`, API closure or OS absence are not substitutes.
- All **20** recorded inventory entries matched size/hash and mode 0600; candidate directory mode is 0700. This review's suite run added `safe-fixtures-v5ASeR/` with synthetic fixture files, outside the existing inventory. No inventory or pin regeneration was performed. No consumed receipt exists.

## Static installed-boundary, privacy and release checks

Rechecked the pinned installed SDK boundary without importing Playwright: `coreBundle.js` launches through `childProcess.spawn` at line 8911, with detached group, exact pipe stdio and prepared executable/environment; private profile creation uses `mkdtemp` under SDK `os.tmpdir()`. Chromium returns the supplied environment unchanged. `launchServer` awaits browser launch and native HTTP listen before returning its facade; `process()` exposes the actual child, and public `close()` delegates to browser-process close. Hence early child retention and independent native HTTP/socket closure are still necessary.

Pins include the existing Node binary, SDK infrastructure and existing headless-shell binary; `verifyPins()` rehashes them and enforces exact Node path/version. The observer is installed before SDK import, rejects cached Core, and is restored only after actual launch settlement. Before native spawn it checks exact canonical executable/fresh SHA, one observed owner-private canonical SDK profile and exact profile argument, minimal explicit environment, detached group and pipe stdio. Alternate child APIs, shell/cwd overrides and second spawn are denied. This remains a narrowly scoped exclusive observer, not a sandbox/general descendant policy or native compatibility proof.

Primary, cleanup and observation capture remain separate; cleanup cannot mask/replace the primary exception. Structured journal fields are restricted to enumerated phase/code, validated PID and integral count. No raw argv, environment, capability URL, SDK stderr or generic error text is emitted there. Entry stdout is fixed PASS/FAIL; no `Error.cause` rendering or raw error printing was added. Detailed Error stacks are saved only to exclusive mode-0600 private capture. Raw messages can contain SDK details there; that is acceptable only under the isolated no-secret smoke environment and must not be copied into reports/commits. This review printed no raw private diagnostic.

Missing release rejects before candidate writes. Static caller ordering retains parse/pin/release-schema/hash/freshness/exact launcher-environment checks before the exclusive `wx` consumed receipt and attempt writes. Release must name this UUID, authorize exactly one native smoke, explicitly deny a full suite, and bind the exact manifest/smoke hashes above. No release file was created or invalid-release runtime matrix attempted. The only navigation is `about:blank`; no app, SQL or full-run path and no automatic retry exists. Fresh caller/environment inspection and separate exclusive authorization remain the parent's responsibility.

## Unchanged external disposition and activity exclusions

The original spent smoke remains **FAIL**, with root cause unrecovered and historical API/PID/native-close events unproved. Later bounded OS absence is only observation-time absence under its stated assumptions, never reconstructed lifecycle-event proof or PASS. This fallback review does not repair the original run or infer a TMP/dependency cause.

Separate df3 server-only driver preparation and repaired fork0d's supplied static acceptance (71+42 cases / 287 pins) remain separate, not runtime evidence for this candidate. Supplied root app/source-release/global 0/errors 4 baseline and Root6 DONE/closed/Themis EN/restored-grants disposition are unchanged and were not re-exercised.

No actual spawn/fork, BrowserServer, Chrome, native attempt, release/receipt creation, process signal/OS scan, SQL, app access, stage, source capture, build/sync, package manager/install/provider call, commit, candidate edit or unrelated worktree edit occurred. Only permitted synthetic safe-test fixture writes and this canonical review report were made.
