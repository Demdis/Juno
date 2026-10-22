# Independent isolated Kit failure-semantics safety review — BLOCKED / UNAPPROVED

## Decision and scope

**One blocking B2 lifetime/duplicate-install defect remains in both exact candidates. No bounded STATIC recommendation to proceed to SOURCE is given. No SOURCE, stage, execution, client retry, full-suite, Native, SQL, credential or caller-compatibility permission is granted.**

Root: `/Users/beowulf/code/demdis/juno`. This independent review read the complete canonical [failure-semantics remediation](./isolated-kit-failure-semantics-remediation.md), the complete [prior two-blocker safety review](./isolated-nested-kit-loader-safety-review.md), and development guidance. It inspected the actual new implementation and exercised only direct existing Node 24.22 pure/mock checks, private reviewer-owned FS fault tests, and static read/hash/metadata checks. It made no fixes.

The original **18 counterexample shapes now reject** through the new composed gate under their original unchanged-context conditions. B1's requested bounded fallback exclusion is implemented. However, independent capture-lifetime tests found **six new accepting counterexamples**: three post-install context-drift shapes per candidate bypass the captured exit on duplicate installation. Passing original regressions is insufficient for approval.

## Exact reviewed identities

| Binding | Client | Server |
| --- | --- | --- |
| Directory under `.dev/` | `client-unit-fdf01d63-eae7-44b1-b27c-d21d8cb8a655` | `server-observer-f424cd64-4a56-43a0-8eec-7f3eee746fe3` |
| `pins.json` entries | **613** | **653** |
| Manifest SHA-256 | **`def8f9ddf11b6187a8097c2cf6727792952d426e588e1568c0af536a07b593ea`** | **`1670e365e9ce92d27fed3883d4fae7fd633fab85239ddee4b90a00432a858ca1`** |
| `driver.mjs` SHA-256 | `56f1af4582f6445fa7ba0f3990107431cdb9d7aede3855a41b7ce651b1ea91f0` | `54c3d58e84e636c4e799984d3d2a55862ed9b9a5fa9b4ec34b679da541b4f1be` |
| Guard SHA-256 | `cf3db59b10fbe7268eb890be2bae9c4569ae8c7012e2751aecb4ca538349b3ba` | `e2092be7bdd372c457584892fe03d720fa1a2dad3d21743576cdc196deb075cd` |
| Immutable immediate parent entries | **565** | **591** |
| Immediate parent manifest SHA-256 | `cbfdb2db688542242ca306e08c4da74c55facb6d06db8d22a6879945ba993587` | `d4e554b651805412703c2e9dbb976679fa57835cc47fbf7088c33726df7d015a` |

Shared actual identities, also checked through the preparation verifier's complete 15-file comparison:

- `kit-config-runner-hook.cjs`: **`303d852205a25cc2aa38ce621715e0742d63a2648ff56f574b27baeeca8fa12e`**.
- `kit-sync-outcome.mjs`: **`1f1a226d16a12e44280500e087166702b9bd0bd6cc1d3415c203e2539e32af64`**.
- `kit-cli-context.cjs`: `27372e73326b2ed3fe9cb38f6086bd0a7ba46679d2c7302eb241361796c20ebf`.
- `kit-activation.mjs`: `64deb3db572e2c8caa03f1d2237edb31d760ba4255ad271710445b345466ff04`.

Both manifests remain UNAPPROVED with all source/suite/native authorizations false. Complete old manifests and every old path/hash entry remain inherited, not rewritten. Reviewer separately rehashed **612 client / 652 server non-native entries**; one historical native binary per manifest was skipped without reading/probing it. Direct CLI/plugin coverage remains **4 client / 5 server** entries and is inherited from the immediate parents. No whole-transitive-graph claim is made.

## B1 disposition — bounded requested correction verified

Client `driver.mjs:64–71` and server `driver.mjs:161–169` now await actual command close and owned-group completion, require exit zero, inspect the exact command capture, and only then read activation for the actual child PID. Client uses its actual `.private.log`; server its actual `.log`. No filename fallback is introduced.

The complete `kit-sync-outcome.mjs` reader checks canonical private directory, UID and 0700, constrained basename, `O_NOFOLLOW`, held/named regular-file identity, UID, exact 0600, nlink 1, inode/device/size/time stability, complete Buffer length and lossless UTF-8. It checks directory identity again and rejects close errors. It reads all bytes without a cap and uses Buffer prefix searches, not a permissive regex or partial streaming scan.

Pinned Kit 2.70.2 `src/core/config/index.js:124–160` catches nested Vite resolution failure and logs `Loading Svelte config from Vite config failed:`; its no-legacy branch logs `No Svelte config file found` and returns default configuration. Both complete prefixes are rejected. Independent actual-command extraction with actual readers rejected both at offset 0, 65,530 and 2 MiB + 65,530, while clean complete captures accepted. Outcome rejection prevented activation reading. Private-log owner/mode/link/type/inode/read/size/time/directory/close faults rejected too.

Reviewer-owned real FS tests ran the exact reader body with only its canonical module-directory binding relocated into the review's own private fixture directory. They covered clean acceptance, both prefixes including a large boundary capture, invalid UTF-8, actual no-follow symlink rejection, actual hardlink rejection, and a named-entry replacement after reading the held FD. All **7 per candidate / 14 total** behaved as required; retained originals and replacements were not deleted. These are reader tests, not actual CLI captures.

**Limit:** absence of these known pinned diagnostics excludes those known fallback branches for this Root with no legacy config. It does not prove full configuration equivalence, consumption of every inline option, or successful real sync. No old raw sync log was read or published.

## B2 — HIGH blocker: duplicate-install context revalidation escapes the captured terminal path

**Applies to both byte-identical hooks.** In `kit-config-runner-hook.cjs:140–166`:

1. `install()` calls `context.accepted(...)` at line 142, outside the terminal-protected try.
2. The original bound public exit is retained at line 145.
3. The duplicate `installed` check is inside the try at line 147.
4. Only failures reaching that try invoke `ownedTerminal()` at line 166.

After a valid owned installation and successful activation, framework-visible mutable context can change. A subsequent duplicate install then fails in step 1, before reaching the duplicate check or its terminal catch. Neither a false predicate result nor an exception from the predicate invokes the already captured terminal closure. This is a lifetime gap, not a failure to bind the original exit function.

### Independent composed reproductions

For **each candidate**, the reviewer VM evaluated the actual unmodified hook with the **actual `kit-cli-context.cjs` predicate**, injected private IO and a mock process. Initial install used an accepted direct-CLI context and captured a mock public exit sentinel once, before modeled framework activity. Actual target source load wrote canonical activation bytes. The mock public `process.exit` was then replaced, and `exitCode` assigned zero.

Three independent post-install drifts were tested:

- Delete `RUN_STATEMENT_MODERATION_HISTORY_TESTS` from the mock environment: actual predicate throws.
- Change mock `cwd()` from the candidate workspace to Root: actual predicate returns false, and `install()` throws its ordinary rejection.
- Append a condition to mock `execArgv`: actual predicate throws.

In all **six** observations, duplicate `install()` threw an ordinary catchable error, **original captured exit calls remained zero**, capture count remained one, and the replacement exit was not called either. After catching the ordinary error, the actual standalone reader accepted the earlier marker. The actual extracted command helper, with modeled exit zero, completed its exact clean-capture outcome gate and marker gate and **accepted**.

No real cwd/environment/execArgv was changed; these are VM process fields. No real exit was called. The accepting zero-exit outcome is a bounded counterfactual allowed by the fact that the failed reinstall never invoked any terminal function. This is materially different from pretending a thrown exit sentinel is physically nonreturning.

**Required before reconsideration:** every duplicate/reinstall failure in an already verified owned CLI lifetime must reach the originally captured terminal path, including failures during context revalidation. Preserve initial unowned rejection without acquiring/invoking parent/SDK/SOURCE termination authority. Do not recapture a later framework replacement. Add regressions composing these post-install failures with actual readers and command acceptance. No implementation fix is made by this review.

This finding does not claim pinned Kit currently performs these mutations or reinstalls the hook. It demonstrates that the requested unconditional duplicate-failure contract is not implemented. That contract explicitly requires failure to remain terminal despite later framework changes; its coverage cannot end at a revalidation boundary outside the terminal path.

### B2 improvements that do pass, and their limits

For the original six durability/closure faults plus duplicate activation, per candidate, the new production-wired VM hook called the **original captured** exit sentinel with status 1 despite replacement of mock `process.exit` and assignment of `exitCode = 0`. Canonical reader-valid remnants still existed for those cases, intentionally. The actual command gate rejected their recorded exit-1 outcome **before either evidence reader**. Failed-close paths made both the initial and best-effort second close attempts. Target alias, nextLoad, format and source failures likewise used the original captured terminal function. Unrelated nextLoad errors retained identity.

Public native `process.exit(1)` is relied on as a documented nonreturning runtime operation; subsequent JavaScript cannot override its completed termination merely by assigning exitCode. The VM sentinel is a catchable JavaScript throw and proves wiring only, not physical termination. A deliberately returning exit double caused a fixed rejection rather than successful transformed-source return. No actual exit/subprocess experiment was performed.

Initially unowned installation captured/called no exit. Parent readers neither import the hook nor capture any termination primitive. Guard installation still precedes framework loading in the accepted preload path; exact worker flags/frozen fork policy remain inherited. No abort, internal reallyExit, broad kill or parent termination API was added. These positives do not resolve the post-install duplicate bypass.

## Transform, lineage and preserved boundaries

Actual pure inverse checks verified the sole virtual statement change in installed Kit **2.70.2**, with Vite **8.2.1**:

- Physical Kit source SHA-256: **`3febf1061357be7719281aa3872496c49d45ac461ed49083178630560607d610`**.
- Virtual patched SHA-256: **`03c4074dfe9248a7a6fa538e725e9f99a9245b10d681865515999e8aa5365688`**.
- Only the first resolveConfig argument changes from `{}` to `{configLoader:'runner'}`; all other bytes, imports/exports, arguments and mode expression inverse exactly.
- Physical Vite loader chunk remains pinned at `2b4bf92e357f655bbcc69e08c4a6dd187ef1068412afd65bae9180f687b36912`.
- Explicit read-only Root `vite.config.ts` SHA-256 remained **`658129d5addc351bd2bb2c947925a73c3e65c3fa3e418e82e88422d992551a60`** across the checks. Its two `extends: './vite.config.ts'` entries remain; no legacy `svelte.config.js`/`.ts` exists. Inline adapter/paths/compiler/experimental options were not edited or evaluated.

Independent whole-file driver inverse restored the old one-line activation gate and normalized only operational UUID, reproducing each entire immediate-parent driver. Entire guards also matched their parents modulo UUID. Preparation verification independently passed strict Native eight-helper byte identity, server runtime/ownership/private-output/observer boundaries, inherited references, reviewed assertion inverses and 15 shared complete-file comparisons. Direct-entry pins were separately checked rather than inferred from package metadata alone.

These inherited-byte proofs preserve, rather than newly execute, the prior strict 76-package layout, no `.vite-temp` exemption/deletion, Node flags and frozen fork policy, raw retry/repeat/project/module/case/JSON joins, private held-output/umask constraints, Native closure conjunction, full durable CREATE intent, global ambiguity/pending veto, SQL ownership/session/OID policy and cleanup-AND rules. Retained references remain retained assertions, not new app results.

Candidate recursive audits matched **75 files / 3 directories client; 121 / 6 server**, canonical current-UID 0700 directories and 0600 single-link regular files, no symlinks. No candidate file was changed or added by this reviewer. Historical candidates, workspaces, caches and failed evidence were not repaired, deleted, repinned or chmodded.

## Actual checks and evidence accounting

All test invocations used the existing `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, v24.22.0, directly under `env -i PATH=/usr/bin:/bin`, with `--experimental-transform-types`. No `node --test` runner or candidate child launch was used.

| Independent invocation/check | Actual result |
| --- | --- |
| Client submitted hook suite | **98 PASS**, exit 0 |
| Server submitted hook suite | **98 PASS**, exit 0 |
| Client actual-command/outer-finally cleanup suite | **9 PASS**, exit 0 |
| Server actual-command/outer-finally cleanup suite | **9 PASS**, exit 0 |
| Client preparation/pin verifier | **96 groups PASS**, 613 pins |
| Server preparation/pin verifier | **106 groups PASS**, 653 pins |
| Reviewer independent composed adversarial suite | **82 completed: 18 old shapes rejected, 58 controls, 6 new acceptance counterexamples**, exit 0 |
| Reviewer separate manifest/lineage/private metadata/whole-file inverse audit | **PASS**, 612/652 non-native entries rehashed |
| Reviewer own real private FS reader faults | **14 expected outcomes**, included in separate audit |

The submitted hook suites registered actual Node hooks only around the three self-contained private mock ESM modules per candidate, with deregistration in finally. Production installation was VM-injected only. The cleanup suites extracted actual command and outer finally bodies and used actual lifecycle groups with injected stop/wait primitives. Outcome/activation/CLI-exit errors, with ordinary/journal/API-close secondary conditions, retained attempts to stop the exact CLI group, close capture, close every mock browser-API/native-HTTP/socket/startup handle, remove signals, close candidate output/artifacts and write final evidence; server also attempted its mock admin close. No SQL/admin connection or actual runtime cleanup was exercised.

The author's **439 / 617 pure fixture totals**, **47-case failure suites**, and **45 / 57 syntax counts** remain author evidence, not claimed as fresh reviewer totals or app cases. This review did not rerun the author's candidate-writing failure suite; it supplied separate reviewer-owned adversarial and FS checks. Pure checks are not the earlier 119 actually executed application cases.

Reviewer sources and safe captures are retained at `/private/tmp/juno-kit-failure-review-ygDgLN/`. Final adversarial receipt is `adversarial-sealed.private.log`; separate audit is `audit.private.log`; six submitted-suite receipts are named `<client|server>-<suite>.private.log`. Two initial reviewer harness attempts failed because its injected fs omitted `constants`; only reviewer test code was corrected to supply the real constants, then complete and expanded runs passed. Initial receipts were retained. No candidate fix was made. Actual FS fault fixtures intentionally retain symlink/hardlink/replacement evidence within the private reviewer directory.

## Authority, limitations and handoff

The old client invocation remains **OVERALL FAIL**, its permission **SPENT**, despite **36 files / 119 passed actual app cases** with zero retry/repeat/skip/todo. Rejected `.vite-temp` and old workspace/cache evidence remain untouched. The old server remains staged, not executed. PostgreSQL credential reuse is **PENDING**, not implied approval.

Actual framework runner compatibility, actual consumption of inline options, workers/providers, physical native-exit/durability/closure behavior, absence of a future `.vite-temp`, direct-transform caller compatibility and future SQL cleanup remain unproven. Activation proves source-module loading only. Even the corrected original failure shapes do not establish full configuration equivalence; composition must also exclude the new duplicate-install failures before reconsideration.

No framework/config/SDK evaluation, actual child fork/spawn, CLI/sync/build/compile/Vitest collection or app run, browser/native/provider/app HTTP, SQL/admin/credential/secret read, Root `.dev.vars` read, SourceState(ROOT), coherent SOURCE capture, source copy/stage, package-manager operation, release generation/consumption or commit occurred. No raw historical runtime log was read/published. No other agent was contacted and no browser/Root UI verification progress was inspected. The Root config read/hash is an explicit bounded binding, not a whole-Root source-coherence claim while other writers work.

**Both candidates remain BLOCKED / UNAPPROVED. No SOURCE-only recommendation is issued.** Any later reconsideration requires a corrected exact candidate and independent review; any eventual SOURCE proposal remains subject to fresh explicit parent authority and release of all relevant source/document writers. No retry/full/SQL permission follows from this document under any interpretation.

This canonical report is the only Root file written by the reviewer. **Canonical review writer ownership is released at this handoff. No further writes, fixes, staging, execution or follow-up runs are scheduled.**
