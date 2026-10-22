# Focused E2E tool resolution

## Final disposition

**READY_FOR_INDEPENDENT_TOOL_RESOLUTION_REVIEW** — current bounded source, memory, static and read-only tool-metadata gates pass. This is not E2E approval or authorization to invoke the controller.

Candidate HEAD remains b865449219fe04c546650c62bf36c90fb40041e2. Historical controller invocations remain two; actual application cases remain zero. This author and follow-up performed no actual controller/resource execution.

Private evidence: `/tmp/juno-tool-resolution-private` retains the first author captures and failures; `/tmp/juno-tool-resolution-followup` retains the fresh follow-up before/after captures, diagnosis, final checks, static argument checks and final metadata/source binding. The prior report is retained privately before this final rewrite. The initial partial report preceded implementation.

## Actual causes and corrections

### Docker executable

The established controller failure was real: narrowing PATH excluded the caller-discovered Docker executable. The source now resolves that existing executable once from explicit absolute input or original caller PATH metadata, canonicalizes symlinks, requires a regular executable file, and rejects unavailable candidates before Docker requests. No guessed installation directories, installation, chmod, shim, link or executable copy is used.

The absolute canonical reference is used for cached-image inspection, create/start/bootstrap inspection, setup ownership checks, Playwright config inspection, exact-ID cleanup and signal/failure cleanup. RuntimeLease, the private creation receipt and bootstrap state carry the reference; cleanup rejects binary disagreement before executing anything. The selected canonical Unix endpoint and all existing receipt, identity, label, exact-ID and cleanup refusal guards remain intact. Cleanup never targets the executable or tool caches, switches daemon/context, or sweeps resources.

### Exact-child pnpm

The captured first pnpm failure is specifically **Corepack's network-disabled download rejection**, not missing Node, ENOENT or demonstrated missing software. The existing pnpm launcher is a normal Node-shebang Corepack CLI shim. Pinned Node already resolved correctly; the narrowed child environment omitted explicit COREPACK_HOME, so private HOME hid the already-cached manager selection. A controlled metadata check changing only the explicit cache input succeeded with pnpm 11.21.0. This proves the cache-input omission rather than guessing dependency absence.

`resolveBuildTooling` now validates the existing explicit caller cache directory and the existing manager executable from caller PATH metadata. It captures canonical external references before build environment narrowing. `buildEnvironment` accepts this typed build-tool input; the controller's build child receives only the finite validated Node/manager directories plus standard OS bins, and the explicit existing cache input. It retains private HOME/TMPDIR, CI, network-disabled Corepack and GIT_OPTIONAL_LOCKS=0. No arbitrary caller PATH/HOME/environment inheritance is introduced.

Only the build-tool child receives these manager/cache inputs. Browser metadata, parent Playwright, application, embed and Docker environments do not acquire COREPACK_HOME. Docker executable/transport fields remain excluded from unnecessary application/build/browser metadata environments. The infrastructure-only Docker executable is also excluded from serialized application identity.

Normal build/runtime launch paths were narrowly checked: the normal build script is Vite, the controller invokes local Vite and runtime Wrangler through process.execPath, and the Playwright webserver commands retain their existing local tsx entry points with the pinned Node directory available for shebangs. There is no newly discovered nested bare-pnpm call in the controller or Vite configuration. Nevertheless, actual harmless nested manager and Node checks under the final generated build environment verify finite PATH resolution rather than relying on outer --version alone. Wrangler's existing launcher uses public process.execPath for its child. No private SDK/Corepack registry API or new project loader is used.

### First final-format failure: corrected classification

The earlier final format command did **not** find formatting differences and was **not** the same network/cache failure. Its captured stdout identifies **ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY**, through pnpm's dependency-status-check path. That private checker had omitted CI, unlike the actual generated build environment, which already supplied CI=1. The pre-command dependency-repair path refused module-directory removal in the noninteractive invocation; no removal/install was completed by that failed check.

The private checker was corrected to match the existing generated CI environment. No production CI setting, dependency guard, modules directory or dependency installation was changed to conceal that checker mistake. Final normal pnpm-driven format verification passes; readiness is not based on bypassing pnpm with a direct formatter invocation.

## Bounded source changes

Seven infrastructure paths differ from the FINAL 139-test endpoint-fix snapshot:
- playwright.config.ts
- scripts/lib/e2e-lease.spec.ts
- scripts/lib/e2e-lease.ts
- scripts/lib/e2e-runtime.spec.ts
- scripts/lib/e2e-runtime.ts
- scripts/lib/e2e-setup.ts
- scripts/test-e2e.ts

The follow-up changed only three of these already-modified paths: e2e-runtime.ts, e2e-runtime.spec.ts and test-e2e.ts. No scope expansion, feature/UI/worker/v1/schema edit or translation change was needed.

## Final measured gates

- Normal focused server-project memory invocation: **152 passed across five files, zero failures**. The original 139 cases and the first author's 146 cases are retained. Seven Docker-reference cases and six build-tool cases augment the original 139; no assertion weakening or test removal.
- Scoped ESLint: **pass**.
- Scoped Prettier write: **pass**; subsequent normal pnpm-driven scoped Prettier check: **pass** for all seven changed paths.
- Normal project types: **zero errors, four existing warnings in three files**.
- Static approved config/normal-argument consistency: **pass**. Strict environment checks, absolute lease Docker reference, focused config argument, existing webserver commands and zero-retry configuration remain. No config import, server, deploy dry run or build was used as an inspector.

Memory cases cover invalid/missing/non-file/non-executable Docker inputs; canonical symlink resolution; stable absolute Docker use despite changed ambient PATH/context; all existing lifecycle, failure and cleanup phases; binary-mismatch cleanup refusal; pre-request missing-tool rejection; missing cache/manager candidates; finite manager PATH construction; and absence of manager cache/transport/credentials from inappropriate environments. Existing lifecycle assertions now also check that only the build command receives its resolved tool-cache inputs.

Final actual read-only tool checks under generated environments:
- Pinned Node 24.22 version in Docker/build/Playwright/application/embed/browser-metadata environments: **true** for all six.
- Docker client --version in generated dockerEnvironment: **true**.
- pnpm 11.21 --version through its supported public CLI entry and pinned Node in final buildEnvironment: **true**.
- pnpm exec pnpm --version in that exact final buildEnvironment: **true**, version 11.21.0.
- pnpm exec node --version in that exact final buildEnvironment: **true**, version 24.22.0.
- Local Vite --version in final buildEnvironment: **true**.
- Local Wrangler --version in generated application childEnvironment: **true**, with existing telemetry suppression.

Final metadata was repeated after source finalization, with private captures and a post-metadata binding proving all 163 source hashes plus HEAD/index/entries/status remained unchanged. These were version processes only, not application execution.

## Failure and process history retained

The first author ran 145 memory cases, then 146; its first lint failed on one control-character-regex rule and was corrected to character-code validation. Follow-up runs measured 151 cases, then 152 after added manager coverage; the final 152-case invocation also followed stronger controller-environment assertions. Each final scoped gate is bound to the final source. No failing memory assertion was relaxed or removed. Precise edit uniqueness failures were corrected without pretending those edits applied.

The original failed metadata helper initially used an absolute package-loader reference, then was corrected to public --import tsx resolution. That prohibited initial helper approach remains a historical process deviation, not an accepted implementation. Raw private source/doc/tool material was read during the initial author interval. No privacy-clean claim follows. The current follow-up uses supported public tooling only. Original failure captures and prior incomplete-report history remain retained; the earlier generic format-bootstrap label is superseded by the precise classification above, not silently erased.

## Source protection and evidence limits

The fresh follow-up before capture and final after capture each cover the complete **163-path scope**, HEAD, full status, raw binary index and NUL index serialization. They match the FINAL endpoint-fix reference for HEAD/index/entries/status and retain the same path set. **998 index entries** remain unchanged; this is an entry count, not a staged-change count.

All **146 protected baseline file hashes** are exact. All **nine frozen schema/migration reference hashes** are exact in both Candidate and Root. Only the seven declared infrastructure hashes differ from FINAL endpoint source. No 0022 regeneration, split or migration application occurred.

Important historical limitation: the original author startup captured metadata/raw index/entries but missed a fresh complete 163-file hash manifest before its first source edit. That historical gap is **not repaired or reconstructed**. The copied FINAL endpoint manifest is a reference, not a fabricated original-author-start capture. This follow-up has its own genuinely measured complete before/after interval.

Root writes were limited to this assigned report. No Root runtime/auth/state/database operation or repair was performed. Root historical source/HEAD/index drift remains unknown; no shared-worktree stability, attribution or saved-state byte-equality claim is made.

Final changed-path SHA-256 bindings:
- playwright.config.ts: 0f8d80def55c812d2d4177637f752d48de0a7e6855eef19c330e13669e6df365
- scripts/lib/e2e-lease.spec.ts: 800b606bca6c98c8fddf7a8224009ff463635c77be8cc32fd60c9c2e344f25fc
- scripts/lib/e2e-lease.ts: 4b8cc77df7e703b649d7b1e3b3196834457c468b7c0bf34291cdfea0b21c2532
- scripts/lib/e2e-runtime.spec.ts: 5c1ec9c1bed2f8b51742061ddde14603dd6fcc89ec27d999f52a12eda733532b
- scripts/lib/e2e-runtime.ts: 5000141f75a10b0aace425b302af39dab9a002824649d75218f33acb917a58b6
- scripts/lib/e2e-setup.ts: e4afa8d28a66bd485f16985fd193457584688172fd6bec201c2e1a0c2fbac046
- scripts/test-e2e.ts: 5846d9b0e6977881acff3d31ffdb15287bf9083d5e48a01f82b4837f750847cc

## Remaining authorization and acceptance

No current bounded tool-resolution verification gate remains red. Independent source/tool-resolution review is next; a separate explicit authorization remains necessary before any actual controller/resource/E2E attempt.

No Docker resource creation/start/removal, PostgreSQL connection, SQL/fixture/migration, application build/server, browser launch, provider/mail/analysis/worker job, install completion, commit, deployment or subagent was performed in this work. Read-only client/tool metadata checks do not prove migrations, application binding, auth behavior or real teardown.

Historical privacy/process, HTTP-cause and Root-drift limits remain **OPEN**. No E2E approval, release readiness, ticket completion or privacy-clean claim follows.


## Parent qualification after independent dependency-evidence review

Independent source review and one independent 152-test memory run passed. Overall execution approval did not pass: the original private formatter evidence confirms an automatically attempted pnpm install subprocess before its non-interactive abort. Completed installation/repair and historical node_modules non-mutation are both unproven. Earlier unqualified no-install assertions are withdrawn; later successful checks and source hashes cannot repair that historical proof gap.

This is an OPEN process deviation, not retroactive permission to install or repair dependencies. No reset, reinstall, relinking or restoration is authorized. Before further pnpm-backed gates or controller execution, establish a supported forward no-automatic-install policy and a clearly prospective installed-dependency baseline. Network-disabled Corepack alone does not establish that pnpm cannot modify dependencies. Historical non-mutation remains unproven regardless of any new baseline. Source-only approval is retained separately; no E2E or release approval is implied.
