# Isolated Kit owned-process lifetime remediation — UNAPPROVED

## Decision and authority

**Bounded PREPARATION is complete for independent re-review of the exact new candidates below. Both remain UNAPPROVED. This report grants no SOURCE, snapshot, staging, execution, retry, full-suite, Native, SQL, credential, release or caller-compatibility permission. The next action is independent re-review only.**

Root: `/Users/beowulf/code/demdis/juno`.

- **Client:** `/Users/beowulf/code/demdis/juno/.dev/client-unit-fd11c4c8-2f3d-4ff1-b470-4136f219b641/`
- **Server:** `/Users/beowulf/code/demdis/juno/.dev/server-observer-571a29a7-4dd0-480e-9800-f7d4b624f9d2/`

The complete canonical [failure-semantics remediation](./isolated-kit-failure-semantics-remediation.md), complete canonical [independent failure-semantics safety review](./isolated-kit-failure-semantics-safety-review.md), development guidance and actual helper/context/generator/verifier/test sources were read before the fix. The review's a277 lifetime finding is the sole implementation defect addressed here: B1's complete-log exclusion and the original eighteen rejection shapes were already verified, but six later-context duplicate-install counterexamples accepted. Neither existing draft was approved. No broader architecture change was necessary.

The immutable immediate parents are:

- `/Users/beowulf/code/demdis/juno/.dev/client-unit-fdf01d63-eae7-44b1-b27c-d21d8cb8a655/`, **613 pins**, manifest SHA-256 **`def8f9ddf11b6187a8097c2cf6727792952d426e588e1568c0af536a07b593ea`**.
- `/Users/beowulf/code/demdis/juno/.dev/server-observer-f424cd64-4a56-43a0-8eec-7f3eee746fe3/`, **653 pins**, manifest SHA-256 **`1670e365e9ce92d27fed3883d4fae7fd633fab85239ddee4b90a00432a858ca1`**.

Only their pinned infrastructure/helper/test/reference sources and explicit safe preparation metadata were copied into fresh UUID directories. No staged/source snapshot, workspace, cache, release, run output, runtime configuration, secret, credential or `.dev.vars` was copied. All prior sources, manifests, reviews, workspaces, caches and receipts remain immutable. Existing mock/future vocabulary in infrastructure is not newly staged runtime configuration. This report is the only nonignored Root file written by this preparation; no Root product file was changed or unrelated work overwritten.

The historical client `0ed14480-486d-4d8c-97bc-b671f6e0452e` remains **OVERALL FAIL**, its one invocation permission **SPENT**, with **36 files / 119 actually passed application cases** only a positive subgate of that failed attempt. Those actual cases were not rerun or reclassified. The historical server remains **STAGED_NOT_EXECUTED**, not PASS. User PostgreSQL credential-reuse approval and the two-UI-fixture approvals remain **unanswered / pending**. No approval is inferred from this work.

## Exact final identities and additive lineage

All hashes in this report are SHA-256.

| Binding | Client | Server |
| --- | --- | --- |
| New UUID | `fd11c4c8-2f3d-4ff1-b470-4136f219b641` | `571a29a7-4dd0-480e-9800-f7d4b624f9d2` |
| `pins.json` entries | **671** | **726** |
| `pins.json` hash | **`b4701d1fa30f3d912e0bcb8816cc8ee9b5858ee611bb467e1adb659e4b2a4a89`** | **`20f89da892c926bbe70dcc6ff9760055ef261d2dc8477ee418ee512a0fd64ef4`** |
| Complete immediate-parent subset | **613** | **653** |
| Additions beyond that subset | **58** = exact parent manifest + 57 own source/metadata/reference files | **73** = exact parent manifest + 72 own source/metadata/reference files |
| New unchanged immediate source-lineage pairs | **34** | **28** |
| Non-native pins actually rehashed | **670** | **725** |
| `driver.mjs` hash | `56f1af4582f6445fa7ba0f3990107431cdb9d7aede3855a41b7ce651b1ea91f0` | `7f311d6a6c75fb797fafda82c35aa0b602e446b1fa350a5869f0ffd32ad50a08` |
| `isolated-e2e-runtime-guard.cjs` hash | `cf3db59b10fbe7268eb890be2bae9c4569ae8c7012e2751aecb4ca538349b3ba` | `e2092be7bdd372c457584892fe03d720fa1a2dad3d21743576cdc196deb075cd` |
| `pins.mjs` hash | `22adeb7f14aa0a16566098a048ae5db5815cd3d7e32b36cee93e8e9f0ee6f892` | `083d06f3a93d373cbd43c927aa7c38118271de64fc4806a90d1ba2422cd3acac` |
| `preparation.json` hash | `5d36ad6da92e09dbc98e244b5b7bf7e32035737d592b3fd5b373ce4dbddc449a` | `981903496ee069b75b2d5997bf3f8d24ba8f95df6f7a15b2f1a52e586fd16178` |

Every immediate-parent path/hash entry is retained without changing its path or hash, and its exact manifest is separately pinned. All older complete subsets/manifests remain inherited. The single inherited native binary per candidate is provenance only: it was not read, probed or executed. The retained 76-package boundary and direct entry pins were checked without framework evaluation; this is not a claim of complete transitive graph verification.

Both new manifests retain `status: UNAPPROVED` and set `authorizeSourceSnapshot`, `authorizeOneClientSuite`, `authorizeOneServerSuite`, `authorizeOneFullSuite` and `nativeBrowserAllowed` to **false**. Immediate lineage is additive, and the parent's complete lineage is retained as `inheritedLineage`.

Direct installed CLI/plugin entries remain individually pinned and rehashed: Vitest, Paraglide, Kit and the local message-format plugin in both candidates, plus Drizzle in server (**4 client / 5 server**, not merely owning package metadata). Parent metadata supplies their exact installed paths and hashes; new preparation metadata and manifests preserve all these bindings.

### Complete shared-file identity

All **16** following files are byte-identical between the final client and server candidates:

| Shared file | Hash |
| --- | --- |
| `kit-config-runner-hook.cjs` | **`023d502697e0cab28ed4bd4c1c3fe06f958aedbf36061ae079626fa8129d7248`** |
| `kit-cli-context.cjs` | `27372e73326b2ed3fe9cb38f6086bd0a7ba46679d2c7302eb241361796c20ebf` |
| `kit-activation.mjs` | `64deb3db572e2c8caa03f1d2237edb31d760ba4255ad271710445b345466ff04` |
| `kit-sync-outcome.mjs` | `1f1a226d16a12e44280500e087166702b9bd0bd6cc1d3415c203e2539e32af64` |
| `kit-hook.guard-test.mjs` | `8487884c0bd7d8c53473b644c958854764125394238872b0d5195992b716287f` |
| `failure-semantics.guard-test.mjs` | `7db8043157c62520aaa0fd88a4c2e1e15f7ac00433bbe7b572ff5c5e65c69c19` |
| `cleanup-after-gate.guard-test.mjs` | `535618c713b68dcf8ce0a5a65612ce6e3da768ce7fc1f17408a72e515da0c237` |
| `owned-lifetime.guard-test.mjs` | **`3fb7a4f11c7f11ad1a9bd41d85f46201bc6cfb617d17f0bbfe2b526eba01e699`** |
| `fixture-contract.mjs` | `60d00185941fde5c36776a3bba999822ba379cb6bb37a47695086b01f4755010` |
| `remediation-deltas.mjs` | `dca79520216a22a24b3a62fcc75eadd4e137001afaf5d3ed0e211fce20afe21f` |
| `kit-mock-config.mjs` | `c834f30295a11f457a427fda1c46f894d978e75ae5bb16c511d84eeb8e03aa52` |
| `kit-mock-other.mjs` | `c834f30295a11f457a427fda1c46f894d978e75ae5bb16c511d84eeb8e03aa52` |
| `kit-mock-unregistered.mjs` | `c834f30295a11f457a427fda1c46f894d978e75ae5bb16c511d84eeb8e03aa52` |
| `hook-bindings.json` | `b8e28df0f8064bb263d948588a471deddba06d4aaedb6d2719d99fce807741d6` |
| `make-pins.mjs` | `4dc2abef56cdb51ba0588869b3810f144fcbf8dcec008ecbb262e663dba50ebb` |
| `verify-preparation.mjs` | `6aa5d578a317b227ca7e8cb24962d7ef9732d2edf01899cc86ef779839c53e37` |

## Minimal owned-lifetime implementation change

The entire operational change is these **three added lines**, immediately inside `install()` and before its first `require('./kit-cli-context.cjs')`:

```js
 // Ownership is a process-lifetime capability, not a mutable-context lease.
 // Reject every later attempt before require, predicate or metadata revalidation.
 if (ownedTerminal) { ownedTerminal(); fail(); }
```

The unexported `ownedTerminal` closure already captured the original public `process.exit` bound to its original process receiver after the first positive ownership predicate. It is now consulted first on every subsequent install attempt. No later predicate, require, cwd, argv, environment, metadata or marker check is allowed to intercept duplicate rejection before that boundary. Current context is deliberately not revalidated for a duplicate: the same originally owned CLI/worker process does not become an unowned parent just because it changes cwd or arguments.

First install still requires the unchanged actual context predicate to return true before reading/capturing `process.exit`. Import/require remains inert. Initial parent/SDK/SOURCE, false or throwing ownership predicates, malformed first contexts and invalid first Node/environment/argument identities capture and call **no exit capability**. A first rejected unowned attempt may later verify actual ownership; it is not permanently poisoned or given premature termination authority.

After ownership is verified and capture succeeds, the existing closure is armed before Node/module registration, directory/pin/package validation and activation. A registration throw or invalid registration handle terminates through that closure, and even a sentinel-caught subsequent retry enters it before revalidation. The closure is never recaptured from a framework replacement. It retains the original receiver and status **1**, independent of mutable `process.exitCode = 0`. The explicit `fail()` after a returning impossible exit double remains, so even such a double cannot yield a successful install return. Target-load returning-double rejection remains unchanged too.

This is not a global exception handler or a general parent termination API. No abort, internal `reallyExit`, broad kill, exception interception or additional exported capability was added. Parent activation/outcome readers remain hook-free and cannot capture exit authority. The unchanged guard still validates its strict CLI/accepted-worker context **before importing the helper**. No guard-only context was widened and no worker record exception or new Node flag was added.

**Native-exit premise:** the real public native `process.exit(1)` is relied upon as documented nonreturning runtime behavior. Tests use catchable throwing JavaScript sentinels and deliberately returning doubles only. A thrown sentinel establishes wiring, receiver and selected status, not physical uncatchability. After the captured nonreturning operation actually terminates a real CLI, subsequent JavaScript cannot execute and override that termination; no test physically exits the harness or spawns a child to demonstrate that premise.

## Whole-file inverses and unchanged safety boundaries

The preparation verifier removes exactly the unique three-line addition and compares the **entire** hook to the immediate parent's bytes. It checks the entire driver and guard against their immediate parents, with only operational UUID normalization. The client driver and both guards actually retain their parent hashes; the server driver hash changes only for operational UUID. No driver acceptance, cleanup, launch, scheduling, timeout, argument, logging or collection/run body was rewritten.

Other preparation-only changes are explicitly bounded:

1. `make-pins.mjs` changes its exact expected immediate parents to 613/653 and includes the new `lifetime-parent-assertions` reference directory. Its unique whole-file inverse restores the entire parent generator.
2. Server `pins.mjs` appends only the exact 653-entry parent expectation and increases the required parent count from four to five. Its entire inverse matches the parent. Client pin-verifier bytes are unchanged.
3. `preparation.json` records fresh identity, sibling, exact immediate parent/count/hash, current copied-source inventory and `immediateParentPreparation`. Its existing `previousPreparation` historical fixture coordinates are deliberately preserved, so old inverse assertions still point at their original historical baseline rather than accidentally retargeting that baseline to the new immediate parent.
4. `verify-preparation.mjs` now verifies whole-file equality to the new immediate parent for original suites and driver/guard, the exact lifetime-hook/generator/server-verifier inverses, unchanged historical reference directories, new exact parent references, full parent subsets, runtime helper identity, privacy and all 16 shared files. Original verifier source is retained verbatim under `lifetime-parent-assertions/verify-preparation.mjs`; the new verifier is preparation evidence, not permission to run.
5. `owned-lifetime.guard-test.mjs` is new. Existing executed assertion suites remain whole-file identical to their immediate parents modulo operational UUID; no assertion body in those suites was weakened.

Existing `refs/`, `parent-assertions/` and `reviewed-assertions/` retain their full original bytes and are individually pinned/compared. New `lifetime-parent-assertions/` holds exact immediate-parent top-level guard-test suites plus its helper, generator and verifier. These are retained sources, not copied run evidence or newly executed receipts. Historical fixture-contract vocabulary is unchanged. The new lifetime suite uses the existing 47-case suite as its base with the **actual** context predicate and fully shaped mock process, original-receiver assertions and added adversarial tests; the original independent 47-case suite is also executed unchanged. The new suite's three historical accepting contrast controls are explicitly labeled, not silently changed into expected rejection assertions.

All eight client Native helpers remain byte-identical to the immediate parent: `native-runtime.mjs`, `early-child.mjs`, `isolated-e2e-lifecycle.ts`, `isolated-e2e-transport.ts`, `chromium-loader.mjs`, `public-entry.mjs`, `diagnostics.mjs`, `entry-gate.mjs`. Server `runtime.mjs`, `ownership.mjs`, `private-output.mjs`, `observer-policy.mjs`, `server-reporter.mjs`, lifecycle/workspace and accepted fork-policy bytes likewise match. This preserves Native/API/exact-group/socket/startup closure conjunctions, server full durable CREATE-intent ordering, global ambiguous/pending-create cleanup veto, ownership/OID/session rules, plain DROP and cleanup-AND semantics, raw retry/repeat/project/module/case/JSON joins, private-output held-FD/umask behavior and browser-fallback denial. These are preservation and mock-wiring findings, not fresh physical runtime or SQL proofs.

The one-statement Kit virtual patch remains exact and inverse-exact:

- Kit **2.70.2**, Vite **8.2.1**, pinned Node **24.22.0**.
- Physical Kit config source: `3febf1061357be7719281aa3872496c49d45ac461ed49083178630560607d610`.
- Patched virtual source: `03c4074dfe9248a7a6fa538e725e9f99a9245b10d681865515999e8aa5365688`.
- Only the first `resolveConfig` argument changes from `{}` to `{configLoader:'runner'}`; all other source bytes, arguments, imports/exports and mode expression reconstruct exactly.
- Vite loader chunk: `2b4bf92e357f655bbcc69e08c4a6dd187ef1068412afd65bae9180f687b36912`.
- Explicit read-only Root `vite.config.ts` binding: `658129d5addc351bd2bb2c947925a73c3e65c3fa3e418e82e88422d992551a60`. Both authored `extends: './vite.config.ts'` entries and inline options remain unchanged. No legacy Svelte config was added or evaluated.

Strict dependency containers, Source/media filter and direct CLI bindings are unchanged. No physical package patch, resolver hook, cache allowance/deletion, `.vite-temp` exemption or additional permitted worker/Node argument exists.

## Composed regression evidence

Every failure/exit experiment used a VM/injected process object, IO and module-registration primitive. None installed the production hook with the harness's real process. The new suite uses the actual unchanged `kit-cli-context.cjs`, actual activation and complete-log readers, and the actual command-helper body extracted from each candidate driver. Only dynamic reader import expressions are replaced by injected references to those same actual readers. The command mock ties the opened capture filename to the exact filename read, observes CLI close/group completion/capture closure, and preserves the actual acceptance sequence:

**CLI exit zero → complete private no-fallback capture → actual-PID activation.**

### All six review counterexamples

For each candidate, three independent fixtures first install in a valid owned direct-CLI context and activate the actual pinned target source, producing reader-valid marker bytes. They replace the mock public exit and set exitCode to zero, then independently:

1. Delete `RUN_STATEMENT_MODERATION_HISTORY_TESTS`.
2. Change mock cwd from candidate workspace to Root.
3. Append a mock condition to mock execArgv.

**Historical contrast:** evaluating the immutable immediate-parent helper with these same actual predicate/process/reader/command fixtures reproduces all **six accepting counterexamples**: ordinary catchable error, zero original-exit calls, exactly one capture, no replacement-exit call, reader-valid earlier marker and clean composed exit-zero acceptance. This reads historical infrastructure source only; no old runtime log, workspace or marker is used.

**New helper:** all **six reject**. Each invokes the original captured exit sentinel once with code 1 and original receiver; capture stays one, replacement stays zero, and context-call count stays one from initial verification. The earlier marker remains independently readable. The composed gate rejects the recorded exit-1 outcome **before either reader**, despite later exitCode reset to zero. A continuation flag after the terminating install is never reached. This is modeled exit-1 composition under the documented nonreturning premise, not a claim that a JavaScript sentinel cannot be caught.

### Original eighteen shapes and expanded controls

The original eighteen shapes remain rejections: per candidate, both exact fallback prefixes with exit zero/valid marker, and file fsync, file close, directory open, directory fsync, directory close, directory identity and duplicate-activation faults. Reader-valid remnants intentionally remain accepted by the standalone reader where appropriate; captured CLI exit 1 vetoes the joint gate. File/directory close failures retain best-effort second close attempts. The unchanged 47-case suite and new actual-context lifetime suite both exercise these shapes. Repeated regressions are not counted as newly discovered app cases.

Additional lifetime coverage per candidate includes plain duplicate install; argv, run ID, NODE_OPTIONS, Node version/path, cwd throw, throwing environment getter, throwing predicate and marker/metadata faults after successful install; invalid first contexts; false and throwing initial predicates; initial unowned call followed by valid ownership; throwing registration and invalid registration handle followed by a context-invalid retry; original function receiver; exit override; returning-double duplicate rejection and no successful continuation after a captured termination signal. The early boundary prevents revalidation altogether, rather than trying to recover authority from drifted state.

Preserved controls include clean successful installation/activation/composed acceptance, unrelated nextLoad argument/result/error identity, target alias/format/source/nextLoad rejection, full log scans at offset 0, **65,530 bytes** and **2 MiB + 65,530 bytes**, both known fallback prefixes, and existing private capture identity/owner/mode/link/read/UTF-8/size/time/directory/close fault checks. B1's whole-log sync gate and writer/reader durability logic are byte-unchanged.

The actual public Node synchronous hook suite registers hooks only around the same **three self-contained private mock ESM modules**, deregistering in finally. It imports no Kit/Vite/Root config/SDK through a hook. All production installation/terminal tests are VM-only. Cleanup tests extract the actual command and actual outer-finally body, use actual lifecycle classes with injected group stop/wait, and retain attempts for group/capture/API/native/socket/startup/signal/output/evidence closure under gate, journal and API-close errors. Server admin close is mocked; no admin/SQL connection is made.

## Actual completed checks and retained receipts

All direct Node invocations used `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, actual **v24.22.0**, under `env -i PATH=/usr/bin:/bin`, with the existing `--experimental-transform-types`. Syntax checks additionally used `--check`. No `node --test` child runner, candidate subprocess, framework CLI or package manager was used. Direct preparation/syntax Node invocations are not application execution permission.

| Candidate / suite | Actual result |
| --- | --- |
| Client `client.guard-test.mjs` | **162 PASS** |
| Client `fork.guard-test.mjs` | **71 PASS** |
| Client `artifact.guard-test.mjs` | **52 PASS** |
| Client `kit-hook.guard-test.mjs` | **98 PASS** |
| Client `failure-semantics.guard-test.mjs` | **47 PASS** |
| Client `cleanup-after-gate.guard-test.mjs` | **9 PASS** |
| Client `owned-lifetime.guard-test.mjs` | **80 PASS** |
| **Client executed fixture total** | **519 PASS**, zero fixture failures |
| Server `refs/policy.guard-test.mjs` | **71 PASS** |
| Server `refs/server.guard-test.mjs` | **73 PASS** |
| Server `refs/journal.guard-test.mjs` | **106 PASS** |
| Server `observer.guard-test.mjs` | **92 PASS** |
| Server `server-observer.guard-test.mjs` | **48 PASS** |
| Server `private-output.guard-test.mjs` | **67 PASS** |
| Server `lineage.guard-test.mjs` | **6 PASS** |
| Server `kit-hook.guard-test.mjs` | **98 PASS** |
| Server `failure-semantics.guard-test.mjs` | **47 PASS** |
| Server `cleanup-after-gate.guard-test.mjs` | **9 PASS** |
| Server `owned-lifetime.guard-test.mjs` | **80 PASS** |
| **Server executed fixture total** | **697 PASS**, zero fixture failures |
| Preparation/pin/private/lineage audit | **126 client / 135 server groups PASS** |
| Full direct syntax, including retained assertions | **55/55 client / 68/68 server PASS** |
| Recursive canonical private metadata | **75 regular files / 4 directories client; 108 / 6 server** |
| Complete shared-byte comparison | **16/16 PASS** |
| Git ignoredness | **Both candidates ignored** |

The 80-case lifetime suite comprises its 47 inherited base cases plus 33 additional tests: three historical counterexample contrasts, one initially unowned-then-owned case, fourteen post-ownership duplicate/drift cases, ten invalid-first-context cases, two initial false/throwing predicate cases, two registration-failure lifetime cases and one returning-double duplicate case. The historical contrast acceptance is an expected diagnostic result, not acceptance of the new helper.

Final own preparation receipts are retained in each new candidate:

- `<suite-path-with-slashes-replaced-by-hyphens>.sealed.private.log` for every suite in the table.
- `pin-generation.private.log` for additive construction counts.
- `pin-verification.sealed.private.log` for full non-native rehash, parent subset/reference/inverse/shared/privacy checks and final key hashes.
- `syntax.sealed.private.log` for all source/reference syntax counts.

An earlier `owned-lifetime.attempt1.private.log` per candidate records **76 PASS** before adding the four explicit historical contrast/unowned-recovery controls. It is retained, not overwritten; the final 80-case sealed receipt binds this handoff. There were no failed fixture invocations in this preparation. Repeated own private mock log fixtures remain retained. No historical receipt was copied into a candidate. A preparation-only construction script exists at `/private/tmp/juno-owned-lifetime-prepare.py`; it is not a runtime entrypoint or release.

All final candidate directories are current-UID canonical **0700**; all final regular files are current-UID **0600**, single-link, no symlinks. New authored lifetime test files initially received default file mode inside their protected directories and were set to 0600 before any suite invocation or sealing. Other new files were created with explicit private modes or under `umask 077`. No historical file mode was changed. Recursive counts include new own mock-only captures/test artifacts and preparation receipts, not just pinned infrastructure. The final audit checked absence of live workspace/source/stage/release/cache/config/data artifacts and production activation records.

## Limits and next action

This is bounded source/inverse/VM/mock/private-filesystem preparation evidence, not approval or a real framework result. Actual Kit/Vite runner compatibility, full inline-option consumption, workers/providers, physical public-exit nonreturning behavior, native runtime shutdown/durability/closure, absence of a future `.vite-temp`, direct-transform caller compatibility and future SQL cleanup remain **unproven**. Activation still proves source-module loading, not writer-completed final fsync/close or full configuration equivalence. B1 remains source-bound exclusion of two known pinned fallback diagnostics, not a universal equivalence proof.

No `SourceState(ROOT)`/`sourceState(ROOT)`, coherent Root SOURCE capture/InputSHA, snapshot/source copy/stage, release creation/consumption, real framework/CLI/sync/build/compile/Vitest/app test, browser/native/provider/app/API traffic, SQL/admin operation, credential discovery/read, `.dev.vars` read, package-manager/install or commit occurred. Original pure/mock suites may inspect filename inventories and the explicitly bound config/source bytes; those are not coherent SOURCE capture. No whole-Root stability claim is made in the shared worktree. Old caches/workspaces and rejected historical `.vite-temp` evidence were not deleted, repaired or permitted.

The historical 119 actually passed client cases remain within their **OVERALL FAIL / SPENT** attempt. PostgreSQL and both UI-fixture approvals are still unanswered. Nothing here releases those gates or grants a new invocation.

**Next action: independent re-review of these exact new paths, source hashes and manifests only. Both candidates remain UNAPPROVED. No SOURCE recommendation or run permission is issued.** Any later SOURCE/staging/run proposal requires its own explicit fresh authority, writer releases, coherent inputs, independent review and separately scoped release.

**Canonical remediation writer ownership is released at this handoff. No further writes, SOURCE/staging, execution, releases, commits or follow-up runs are scheduled.**
