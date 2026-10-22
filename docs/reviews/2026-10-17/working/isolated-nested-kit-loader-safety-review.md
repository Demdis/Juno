# Independent nested Kit loader safety review — BLOCKED / UNAPPROVED

## Decision and exact scope

**Two blocking evidence/acceptance defects remain in both exact candidates. No bounded STATIC approval to proceed to fresh SOURCE is given. No staging, execution, retry, SQL, caller-compatibility or PASS permission is supplied.** This is an independent static/pure/mock review, not a real-framework experiment. Review occurred on 2026-10-18 UTC at the requested canonical location.

Root: `/Users/beowulf/code/demdis/juno`.

| Candidate | Exact directory | pins.json entries / SHA-256 | driver.mjs SHA-256 |
| --- | --- | --- | --- |
| Client | `.dev/client-unit-44b6d83d-351f-4f81-b645-f76302d4204f/` | **565 / cbfdb2db688542242ca306e08c4da74c55facb6d06db8d22a6879945ba993587** | **e1245653e20a9359212215df0ade77782692128cde9a0ed5d9c09f5f8d67fa8f** |
| Server | `.dev/server-observer-2247cc27-18f1-49e0-95f8-1a174962f7f0/` | **591 / d4e554b651805412703c2e9dbb976679fa57835cc47fbf7088c33726df7d015a** | **82909c2586768582fb8089cf3cd01f8b0726d19b91cbd798eca447bf844e66ca** |

Read the complete canonical `isolated-nested-kit-loader-remediation.md`, prior client execution, client artifact-mode safety review, server observer safety review, server media-filter safety review and development guide. Inspected actual shared implementation, complete new hook fixture, preparation verifier/inverse vocabulary, both pin verifiers, client driver and server command/acceptance paths, pinned Kit configuration source and relevant CLI statements. Inspected Root inline-option statements without evaluating configuration. Prior accepted boundaries are carried forward only where whole-file lineage is proven, not relabeled as newly exercised runtime behavior.

## B1 — HIGH: sync accepts a module-load marker after Kit silently falls back to defaults

**Applies to both candidates.** Client `driver.mjs:64–68` and server command helper accept zero exit, stopped group and `verifyActivation(dir, child.pid)`. Neither inspects the sync log or obtains positive evidence that authored inline SvelteKit configuration was returned and used.

The actual pinned Kit `src/core/config/index.js` establishes the counterexample statically:

1. `load_config()` tries `load_config_from_vite()` inside a catch boundary (approximately lines 124–140).
2. A later nested Vite resolution error is caught. Kit logs the fixed prefix **`Loading Svelte config from Vite config failed:`** and falls back rather than failing completely.
3. With no legacy `svelte.config.js` or `.ts`, `load_svelte_config()` logs **`No Svelte config file found`** and returns `process_config({})` (approximately lines 150–160).
4. Missing setup-plugin options also return undefined and enter fallback, without requiring the first error prefix.
5. The CLI's sync branch calls `load_config()` and then generates from its returned configuration; its outer error handler cannot reject an error already caught by `load_config()`.

The hook's activation record is produced at target **source load**, before that module's nested resolution/configuration outcome. Therefore a correct durable marker and exit zero can coexist with default configuration. Root authors its adapter, `paths.relative:false`, compiler runes/async and experimental remoteFunctions/tracing options inline. No legacy fallback preserves those options. The one virtual statement rewrite does not alter this catch/fallback behavior.

**Independent mock reproduction:** extracted each actual driver's command helper, replacing only its dynamic activation-reader import with an injected call to the actual reader. Used mocked child events/PID, groups, log descriptors and IO; no real spawn or framework/config evaluation. For each candidate, valid mock activation plus stopped group plus exit zero was accepted both with a synthetic caught-resolution/default-fallback log and with only the missing-config/default-fallback log. The command made **zero log reads**. These four observations prove the acceptance gap, not that a real future sync has fallen back.

**Required before reconsideration:** a fail-closed configuration-outcome gate before sync acceptance. For this pinned no-legacy configuration, rejecting both fixed fallback prefixes using complete private, identity-checked log evidence is a bounded approach; alternatively supply positive evidence of actual authored configuration use. Missing/unreadable/partial evidence must reject. Do not publish raw logs or broaden the target transform. Add regression cases for caught resolution failure and missing setup options returning undefined. A module-load marker alone is insufficient. The earlier 119 passed cases do not resolve this future instrumented-sync gap.

## B2 — HIGH: failed/duplicate activation can leave reader-accepted success-shaped evidence

**Applies to the shared hook and reader in both candidates.** In `kit-config-runner-hook.cjs:108–126`, the writer emits the entire canonical success payload before file fsync/close and directory open/identity/fsync/close finish. `kit-activation.mjs:11–24` validates the resulting bytes/privacy/identity but has no evidence that all writer completion steps succeeded. The record-error handler at hook lines 94–95 throws a fixed error and assigns `process.exitCode=1`; it does not make the retained success-shaped file distinguishable from successful completion or create a parent-observable sticky failure.

**Independent injected-IO reproductions, repeated against both actual modules:** full payload remained accepted by the actual reader after each of six writer failures: file fsync; file close; directory open; directory fsync; directory close; directory identity validation. The actual writer threw in every case. Nevertheless, the actual reader returned true and the extracted actual command helper accepted a subsequent mocked exit zero with that same evidence. These are twelve bounded counterexamples; no production file was created.

A separate duplicate case first established valid mock evidence, then attempted another activation through the actual load hook. Exclusive creation rejected, the hook threw its safe error and set exitCode to 1. After modeling a later explicit zero-exit override by resetting that mocked outcome, both actual parent command gates still accepted the original marker. No file deletion/retry was needed. These two further cases show why an earlier successful record plus an ordinary mutable exitCode is not sufficient to enforce the requested duplicate/failure veto.

This does **not** claim ordinary unhandled writer exceptions silently succeed: the synchronous failure path does throw. The blocker is the stronger required property that evidence/duplicate/durability failure cannot be overridden by a later zero exit. The current parent evidence cannot distinguish these outcomes. In particular, inspecting current readable bytes cannot prove a previous directory fsync succeeded.

**Required before reconsideration:** define a parent-verifiable completion/failure protocol that does not adopt a partially completed success record and cannot hide a later duplicate failure behind earlier evidence plus zero exit. Preserve exclusive private creation, full-byte checks, file/directory durability, retained failure evidence and no delete/retry behavior. Add end-to-end mock acceptance tests that pass failed-writer remnants to the actual reader and command gate, not merely tests asserting the writer throws. No code fix is made or prescribed as already implemented by this review.

## Independently verified preserved boundaries

Actual preparation verification and a separate reviewer-authored read/hash/metadata audit both passed:

- Client **564 non-native entries rehashed / 565 pins**, server **590 / 591**. One native binary in each manifest was skipped as provenance; no binary read/probe.
- Complete immediate **519 / 531** parent path/hash subsets retained, including exact parent manifest bindings `f184f3240e7592888e2d864179d05cde6ca29d89fb628e30208780ad505602e6` and `7f8d8aac5178e602683e779618710aa1c6c57354d5090ce64320df31979da81f`.
- Removing exactly the four-line own-context/helper-install block and normalizing the UUID reconstructs each entire immediate-parent guard. Removing exactly the one sync verification line and normalizing UUID reconstructs each entire parent driver. Original child-process protections and frozen fork records are not widened.
- Eleven shared files compare byte-for-byte across candidates. Exact shared identities:
  - `kit-config-runner-hook.cjs`: **7ad219336c242df2f9e55ba1a23ae167474f4d3c72bdc934cacdad144ad19a6b**.
  - `kit-cli-context.cjs`: **27372e73326b2ed3fe9cb38f6086bd0a7ba46679d2c7302eb241361796c20ebf**.
  - `kit-activation.mjs`: **64deb3db572e2c8caa03f1d2237edb31d760ba4255ad271710445b345466ff04**.
- Target original physical hash **3febf1061357be7719281aa3872496c49d45ac461ed49083178630560607d610** and virtual patched hash **03c4074dfe9248a7a6fa538e725e9f99a9245b10d681865515999e8aa5365688** checked by actual pure source/inverse fixtures. No installed file edited or imported as framework execution.
- Added direct entries are **4 client / 5 server**, individually hash-checked and absent from immediate parent manifests. This corrects new coverage only; no historical whole-graph integrity claim.
- Recursive candidate audit: client **62 regular files / 2 directories**, server **128 / 6**; canonical current-UID single-link files at 0600, directories 0700, no symlinks. Both candidates Git-ignored. No workspace/stage/release/run/production activation/cache artifact appeared.
- Actual preparation checks confirm unchanged inherited helper lineage, including eight client Native helpers, server runtime/ownership/private-output/observer boundaries, retained reference assertion sources and strict 76-package container policy. No `.vite-temp` exemption or deletion/repair was introduced.

The hook remains inert on require and registers load only in an accepted owned CLI/worker preload context after validation. Its exact source/inverse/hash/UTF-8 and alias constraints, unrelated result identity/argument forwarding, version/API checks and mock-only registration/deregistration tests passed. Parent activation reading does not import the hook. No Parent/SDK/SOURCE hook activation is inferred from reading evidence. These positives do not cure B1/B2.

Whole-file lineage preserves prior observer raw retry/repeat/project/module/case/JSON joins, restrictive umask/precreated held-FD checks, CLI browser-fallback denial, Root environment/credential exclusion, Source media/product-asset/hidden/link predicates, Native physical-closure conjunction and server pending-before-CREATE/global-ambiguity cleanup veto. They were not re-exercised as real runtime/SQL behavior here.

## Checks actually performed

Direct existing Node **v24.22.0** at `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, under `env -i PATH=/usr/bin:/bin`; submitted checks used `--experimental-transform-types`. No `node --test` child runner. The permitted actual registerHooks cases load only the three self-contained private mocks and deregister in finally; production install uses injected IO/context/API only.

| Independent check | Result |
| --- | --- |
| Client submitted `kit-hook.guard-test.mjs` | **98 PASS**, exit 0 |
| Server submitted `kit-hook.guard-test.mjs` | **98 PASS**, exit 0 |
| Client actual preparation/pin verifier | **82 groups PASS**, exact 565 manifest |
| Server actual preparation/pin verifier | **65 groups PASS**, exact 591 manifest |
| Separate reviewer pin/parent/delta/shared/additive-entry/private-mode/ignoredness audit | **PASS** |
| Reviewer adversarial checks | **26 completed:** **18 acceptance counterexamples** above, **8 rejecting/forwarding controls** |

The eight controls cover missing/corrupt marker rejection, invalid UTF-8 rejection and unrelated nextLoad exception identity, repeated for both candidates. The eighteen counterexamples are observations exposing the blockers, **not eighteen passing safety guarantees**. The submitted 98-case suites test writer exceptions in isolation but do not reject these writer remnants through parent acceptance and do not check post-load configuration fallback.

The author's full **381 / 561** fixture totals and **35 / 46** syntax totals are author evidence, not fresh reviewer totals. Byte-exact inherited boundaries did not justify exhaustive reruns of old accepted reviews. No separate syntax sweep was needed for this read-only review.

Reviewer-only sources and safe captures are retained outside Root at `/private/tmp/juno-kit-safety-FVBK3TpK/`, directory 0700, final regular files 0600. No raw runtime capture/error/URL was published. One initial separate audit assumed the client manifest's `binary` field also existed on server; it stopped on the server field lookup. The reviewer-only audit was corrected to use server `nativeBinaryProvenanceOnly.path` and passed. No native binary was read by either attempt; no candidate was fixed or repinned.

## Limits, disposition and ownership release

The earlier one client invocation remains **overall FAIL**, permission **SPENT**, despite its **36 files / 119 passed executed cases** and zero raw retry/repeat/skip/todo. Original workspace/caches and `.vite-temp` remain retained. The old server remains staged, not executed. No new invocation or SOURCE evidence was fabricated.

Real Kit/Vite runner compatibility, actual sync using inline options, absence of new `.vite-temp`, worker/provider integration, real CLI file/directory durability, direct-transform caller compatibility and future Native closure remain unproven. Mock acceptance counterexamples are sufficient to block the current evidence design without exercising those real systems.

**Both drafts remain UNAPPROVED. Do not stage Root/source manifests or propose execution from this review.** Any later remediation needs its own exact identities and independent review. Only after blockers are resolved may parent consider a fresh SOURCE-only authorization, subject to explicit parent release and all relevant source/document writers being finished. Parent reports other writers released; this is coordination context, not a source-coherence capture. Execution would still require independent inspection of a new coherent stage and a distinct fresh one-invocation release. SQL credential reuse remains **PENDING**, key absent; no credential authority is inferred.

No candidate/product/helper/config/test/pin code was changed. This canonical document is the only Root file written by this reviewer. No actual candidate child fork/spawn, CLI/framework/config/SDK import or evaluation, compile/sync/build/Paraglide/Vitest collection or run, browser/native/provider/app operation, SQL/credential/secret read, `.dev.vars`, `sourceState(ROOT)`, source copy/capture/stage, package manager, release generation/consumption or commit occurred. Only permitted direct Node pure/mock checks and read/hash/metadata audits ran. Existing private evidence/caches were not deleted, chmodded or repaired.

**Canonical review writer ownership is released at this handoff. No further writes, fixes, staging, releases or runs are scheduled.**
