# Independent isolated Kit owned-lifetime safety review — bounded STATIC recheck

## Decision

**The last identified B2 owned-lifetime defect is resolved in the exact candidates below. No remaining blocker was found in this narrow recheck. A bounded static recommendation for a separately authorized SOURCE-only step is appropriate. This is NOT SOURCE authorization, staging/run permission, framework compatibility approval, or approval of either candidate for execution. Both remain UNAPPROVED.**

Root: `/Users/beowulf/code/demdis/juno`.

Read completely: [owned-lifetime remediation](./isolated-kit-owned-lifetime-remediation.md) and [prior independent failure-semantics safety review](./isolated-kit-failure-semantics-safety-review.md). This review addresses only the six post-owned-install accepting counterexamples and their lifetime/ownership boundary. It does not reopen the architecture or rerun the inherited suites for a new count. No implementation changes were made.

## Exact identities, independently checked

All hashes are SHA-256; these were compared to the handoff's literal expected values, not inferred from pin counts.

| Binding | Client | Server |
| --- | --- | --- |
| Candidate under `/Users/beowulf/code/demdis/juno/.dev/` | `client-unit-fd11c4c8-2f3d-4ff1-b470-4136f219b641/` | `server-observer-571a29a7-4dd0-480e-9800-f7d4b624f9d2/` |
| Pins | 671 | 726 |
| `pins.json` | `b4701d1fa30f3d912e0bcb8816cc8ee9b5858ee611bb467e1adb659e4b2a4a89` | `20f89da892c926bbe70dcc6ff9760055ef261d2dc8477ee418ee512a0fd64ef4` |
| `driver.mjs` | `56f1af4582f6445fa7ba0f3990107431cdb9d7aede3855a41b7ce651b1ea91f0` | `7f311d6a6c75fb797fafda82c35aa0b602e446b1fa350a5869f0ffd32ad50a08` |
| `isolated-e2e-runtime-guard.cjs` | `cf3db59b10fbe7268eb890be2bae9c4569ae8c7012e2751aecb4ca538349b3ba` | `e2092be7bdd372c457584892fe03d720fa1a2dad3d21743576cdc196deb075cd` |
| `pins.mjs` | `22adeb7f14aa0a16566098a048ae5db5815cd3d7e32b36cee93e8e9f0ee6f892` | `083d06f3a93d373cbd43c927aa7c38118271de64fc4806a90d1ba2422cd3acac` |
| `preparation.json` | `5d36ad6da92e09dbc98e244b5b7bf7e32035737d592b3fd5b373ce4dbddc449a` | `981903496ee069b75b2d5997bf3f8d24ba8f95df6f7a15b2f1a52e586fd16178` |

Shared byte identities verified in both candidates:

- Hook: **`023d502697e0cab28ed4bd4c1c3fe06f958aedbf36061ae079626fa8129d7248`**.
- Context: `27372e73326b2ed3fe9cb38f6086bd0a7ba46679d2c7302eb241361796c20ebf`.
- Activation reader: `64deb3db572e2c8caa03f1d2237edb31d760ba4255ad271710445b345466ff04`.
- Complete-log reader: `1f1a226d16a12e44280500e087166702b9bd0bd6cc1d3415c203e2539e32af64`.
- New lifetime assertions: `3fb7a4f11c7f11ad1a9bd41d85f46201bc6cfb617d17f0bbfe2b526eba01e699`.
- Generator: `4dc2abef56cdb51ba0588869b3810f144fcbf8dcec008ecbb262e663dba50ebb`.
- Preparation verifier: `6aa5d578a317b227ca7e8cb24962d7ef9732d2edf01899cc86ef779839c53e37`.

Complete immediate-parent subsets independently verified: client **613**, manifest `def8f9ddf11b6187a8097c2cf6727792952d426e588e1568c0af536a07b593ea`, from `client-unit-fdf01d63-eae7-44b1-b27c-d21d8cb8a655`; server **653**, manifest `1670e365e9ce92d27fed3883d4fae7fd633fab85239ddee4b90a00432a858ca1`, from `server-observer-f424cd64-4a56-43a0-8eec-7f3eee746fe3`. Every parent path/hash remains retained, with its exact manifest pinned. Final verifiers rehashed **670/725 non-native entries**, skipping the single provenance-only native binary per candidate without reading or executing it. Direct installed CLI/plugin bindings remain **4/5**, individually checked. This is not whole-transitive-graph verification.

## B2: independently reproduced contrast and corrected rejection

The reviewer adapted the prior independent adversarial fixture, not the author's new lifetime suite. It VM-evaluates the actual hook with the actual unchanged context predicate, injected IO/process/module registration, actual activation and complete-log readers, and the actual command body extracted from each driver. Only dynamic reader imports in that extracted body are replaced with references to those actual readers. No real production install occurs.

For each candidate and each original drift, a fresh valid direct-CLI install captures the initial mock public exit, loads the pinned target bytes, and produces an independently reader-valid marker. The mock public exit is then replaced and exitCode reset to zero. Drifts are:

1. Delete `RUN_STATEMENT_MODERATION_HISTORY_TESTS`.
2. Change cwd from candidate workspace to Root.
3. Append a condition to execArgv.

**Immutable parent contrast: all six original acceptances reproduced.** Reinstall throws an ordinary error rather than the exit sentinel; original-exit calls stay zero, capture count one, replacement calls zero. The actual extracted command accepts a modeled clean exit-zero capture with the earlier valid marker. These are historical infrastructure-source contrasts, not old run receipts.

**Exact new hook: all six reject.** Reinstall invokes the original captured exit sentinel once, with original process receiver and status 1; capture count stays one and replacement calls stay zero. No normal continuation is reached. The old marker still independently reads as valid. Resetting exitCode to zero does not change the recorded captured-terminal status. The composed command rejects exit 1 before either evidence reader. This establishes that rejection comes from the retained terminal boundary, not marker invalidation or an unrelated reader failure.

The entire operational diff is exactly these three lines at the beginning of `install()`, before context require/predicate/metadata work:

```js
 // Ownership is a process-lifetime capability, not a mutable-context lease.
 // Reject every later attempt before require, predicate or metadata revalidation.
 if (ownedTerminal) { ownedTerminal(); fail(); }
```

Removing that unique block reproduces the entire immediate-parent helper. The retained unexported closure is armed only after first positive ownership validation. Later drift therefore cannot downgrade an already-owned process into an inert parent or divert duplicate rejection through revalidation. It is not recaptured from the replacement public exit.

Additional independent controls per candidate verified:

- Clean composed acceptance and exact one-statement Kit source inverse.
- Initial wrong cwd (parent/SOURCE-shaped), non-CLI argv (SDK/SOURCE-shaped), and missing required environment reject with **zero exit capture and zero exit calls**. These are process mocks, not SDK imports or SOURCE execution.
- An initial unowned call may later become legitimately owned; authority is acquired only then and retained on drifted reinstall.
- Registration throw and invalid registration handle already arm the original terminal closure; a sentinel-caught retry with a throwing cwd still calls that closure, without recapture or replacement invocation.
- A deliberately returning exit double still throws fixed rejection on drifted reinstall and cannot yield composed success.
- File and directory close failures each preserve the best-effort second close attempt, then use captured status 1 to reject composition.

**Native-exit distinction:** public native `process.exit(1)` is the documented nonreturning runtime premise. A catchable VM JavaScript sentinel proves selected function, receiver and status, not physical uncatchability. If real native termination completes, later JavaScript cannot reset it through exitCode. This review neither terminates itself nor launches a child to demonstrate that premise. No global exception handler, abort/internal exit, kill API or parent termination capability was introduced.

## Preserved boundaries and evidence accounting

Read and ran only the submitted static/pure preparation verifiers, plus the focused independent VM and identity checks. The verifiers were inspected before invocation. Whole-file comparisons/inverses verified:

- B1 command acceptance ordering and complete-log fallback rejection reader unchanged; activation reader unchanged.
- Entire drivers and guards equal immediate parents modulo operational UUID; no Node flag, worker ownership or fork-policy relaxation.
- Existing tests, context, runtime, ownership, private-output and default/fallback-related implementation preserved through full source comparisons, rather than a fresh execution count.
- Client eight Native helpers byte-identical; server runtime/ownership/private-output/observer/reporter/lifecycle/workspace/accepted-fork boundaries byte-identical.
- Retained historical reference directories unchanged, exact new immediate-parent references, and **16/16 shared files** equal.
- Generator inverse contains only updated exact parent expectations/reference folder; server pin-verifier inverse only appends the 653-pin parent/count. Client pin verifier unchanged. Preparation identity/lineage updates are not runtime changes.

Independent inventory of changed common files agreed with these bounded UUID/helper/preparation changes. Final recursive audits found client **75 files / 4 directories**, server **108 / 6**, current UID, canonical 0700 directories and 0600 single-link regular files, no symlinks. No live workspace/SOURCE/stage/release/cache/runtime configuration, consumption records, run output or production activation records exist in either candidate according to the explicit verifier deny-list and marker scan. No candidate files were written by this reviewer.

Actual bounded checks:

| Check | Result |
| --- | --- |
| Independent narrow adversarial VM suite | **34 completed: 6 historical accepting contrasts, 6 new rejections, 22 controls; exit 0** |
| Client preparation/pin/private/inverse verifier | **126 groups PASS; exit 0** |
| Server preparation/pin/private/inverse verifier | **135 groups PASS; exit 0** |
| Independent literal handoff hash/count comparison and common-file delta inventory | **PASS; exit 0** |

All direct check invocations used existing `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, v24.22.0, under `env -i PATH=/usr/bin:/bin`; VM/verifier invocations used existing `--experimental-transform-types`. No child runner, spawn/fork or `node --test` was used. Reviewer fixtures/receipts: `/private/tmp/juno-owned-lifetime-independent-20261017/`, including `narrow.mjs`, `narrow.private.log`, `identity.mjs`, `identity.private.log`, and client/server verifier private logs. No failed check invocation occurred.

The author's **519 client / 697 server pure checks are author evidence only**, not independently rerun totals or app cases. The prior independent B1 and original eighteen-shape results are retained by exact lineage; they were not all rerun. Two closure controls above are deliberately focused overlapping checks, not a relabeling of the inherited suite. No fresh app case count is claimed.

## Authority and limits

Recommendation is limited to considering a **separately and explicitly authorized SOURCE-only proposal** for these exact identities, subject to fresh authority and writer coordination. This report performs no SOURCE capture and authorizes no SOURCE, stage, execution, retry/full suite, Native/browser/provider/API/app traffic, SQL/admin/maintenance, credential access, release or commit. The stated release of other writers and absence of active capture are handoff conditions, not a coherent Root snapshot established here.

Actual Kit/Vite runner compatibility, consumption of all inline options, worker/provider behavior, physical native exit/durability/closure, future absence of `.vite-temp`, direct-transform caller compatibility and SQL cleanup remain unproven. Activation proves module loading, not full configuration equivalence or final durable writer completion. B1 excludes the two pinned known fallback diagnostics, not all possible divergences.

Historical **36 files / 119 passed application cases** remain inside **OVERALL FAIL / SPENT**, not a successful attempt or retry grant. Old artifacts, workspaces, caches and `.vite-temp` evidence remain immutable. Real Root5184 ordering verification remains separately blocked by **0 active cards**. Permissions for the **two UI fixtures and PostgreSQL maintenance/credential reuse remain unanswered**; no implied approval follows.

No framework/config/SDK evaluation, sync/build/compile/Vitest/browser/app/SQL execution, credentials or Root `.dev.vars` read, `sourceState(ROOT)`/capture/stage, package installation, release or commit occurred. No source fix/redesign or unrelated worktree modification was made. This canonical review is the only Root file written by this reviewer.

**Canonical review writer ownership is released at this handoff. No further writes, source capture, execution or follow-up runs are scheduled.**
