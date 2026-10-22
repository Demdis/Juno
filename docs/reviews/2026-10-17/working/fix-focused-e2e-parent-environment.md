# Minimal Playwright parent environment fix

## Disposition
IMPLEMENTED_CHECKS_BLOCKED_BY_CURRENT_DEPENDENCY_DISAGREEMENT. NOT READY_FOR_INDEPENDENT_PARENT_ENV_FIX_REVIEW. No install/repair/relink/manager-state edit was attempted. Historical dependency incident remains parent-accepted OPEN for engineering continuation; this NEW current fail-closed dependency disagreement is a separate concrete verification blocker.

## Minimal source changes
Only scripts/lib/e2e-runtime.ts and scripts/lib/e2e-runtime.spec.ts changed. playwrightEnvironment now explicitly generates BROWSERSLIST_IGNORE_OLD_DATA with the exact canonical constant statically verified in the installed public Playwright transformer, before launch. The parent environment has13 keys. The existing exact-key/exact-value validator is unchanged, so config and global setup share the same canonical contract. No launcher/config/global-setup/app/embed/build environment or safety guard changed. This addresses a sufficient static cause, not an exhaustive captured actual-environment diagnosis.

The existing preflight expected-keyset assertion separates the new parent-only tool setting from its metadata-only environment and asserts its canonical value. Existing153 cases otherwise retained. Six additional cases cover canonical acceptance and exclusion from build/app children, missing setting, three noncanonical settings, and unknown metadata rejection. Intended total159 across five specs; NONE of these cases executed in this change interval.

## Actual verification outcomes
Public config get returned effective error before run/exec checks, using pinned Node24.22/pnpm11.21, explicit private HOME/TMPDIR, COREPACK_HOME, network-disabled Corepack and GIT_OPTIONAL_LOCKS=0. The normal five-spec memory command was rejected by ERR_PNPM_VERIFY_DEPS_BEFORE_RUN with workspace-structure disagreement BEFORE test execution. Scoped lint, format-check and normal types commands were likewise rejected by the same pre-command policy. Their exit1 outcomes are retained and are NOT tool/test failures or successful gates. The batch proceeded through these four independently planned commands rather than short-circuiting after the first refusal; none dispatched its underlying tool. No repeat of any command, weakened policy, formatting write, dependency repair or application run followed. No current lint/format/type success is claimed.

## Preservation and prospective coverage
Before capture matches the latest approved final164 reference exactly. After captures preserve HEAD, branch, complete status, raw binary index and NUL998 entries. All164 path hashes captured; exactly the two authorized files differ. The146 protected feature files and nine frozen Candidate schema/migration references remain exact. No Root source/index/HEAD/runtime/auth/shared database inspection or mutation occurred; only this assigned Root report was written.

Prospective Candidate dependency lstat/content/symlink-target manifests:61296 entries before and after, zero cache differences and zero non-cache differences. Includes package/workspace/lockfile sentinels. Does not follow arbitrary external symlink targets, measure external store closure or rule out restored transient writes/concurrency; atime excluded. No historical dependency non-mutation claim.

## Runtime acceptance limits
Controller invocations remain3; application cases/retries0. No controller, SQL, migrations, fixtures, resource creation, build, server, browser, provider/mail/worker or agent was invoked. Earlier actual fresh owned preparation and test-mode build and exact cleanup remain historical phase evidence, not repeated here. Migration-ledger rows were not independently inventoried; populated0021 upgrade, actual Hyperdrive proof and auth remain unproven. Historical process/privacy, HTTP cause and Root drift remain OPEN.

Next prerequisite: parent resolves the current dependency-status disagreement under separate explicit authority; this task does not authorize installation or repair. Then separately authorize verification of these two unchanged minimal hunks. Private capture and full before/after bindings retained outside the projects. No E2E readiness/PASS, report09 readiness, release/privacy-clean claim.


## Subsequent authorized workspace-boundary completion

The prior failed checks and draft159 NOT RUN status above remain historical evidence. Under separately approved explicit root-only packages configuration, effective verifyDepsBeforeRun:error was confirmed and one harmless protected public probe passed. Then one normal five-spec memory invocation passed159 cases; scoped lint and final format passed; normal types reported0 errors/4 warnings. Initial formatting-only refusal and scoped formatting correction are retained. No memory retry or install/manager repair occurred.

READY_FOR_INDEPENDENT_WORKSPACE_AND_PARENT_ENV_REVIEW. Parent-only canonical tool setting and strict guard unchanged. Final164 binding differs from final no-install author source only at workspace YAML/runtime/spec;146 protected/nine frozen references, HEAD/branch/status/raw index/998 entries exact. Prospective61296-entry dependency comparison shows four expected caches and intended workspace input only. Full current evidence and qualifications are in fix-focused-e2e-workspace-boundary.md. No exhaustive previous generated-package causation claim. Controller invocations3, app cases/retries0; no new resources. Historical dependency/process/privacy/HTTP-cause/Root-drift limits OPEN; Hyperdrive/auth and E2E acceptance remain unproven.
