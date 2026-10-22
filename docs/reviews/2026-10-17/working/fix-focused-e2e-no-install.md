# Focused E2E no-install policy

## Disposition

READY_FOR_INDEPENDENT_NO_INSTALL_REVIEW. This is forward engineering acceptance only, not E2E readiness, clean history, resource authorization or closure of the historical process deviation.

The assigned partial report was created before Candidate work. No controller, build, application server, browser, Docker daemon/resource, database/SQL/migration, provider/mail/worker, install, upgrade, commit, deployment or subagent was run. Cumulative controller invocations remain two; actual application E2E cases/resources remain zero.

## Policy and ownership

Candidate `pnpm-workspace.yaml` now contains the supported top-level `verifyDepsBeforeRun: error`; its only modification is that policy plus separating whitespace. Root workspace/config is untouched. The public pinned-manager command `config get verifyDepsBeforeRun`, run in Candidate cwd with private output capture, returned the exact enum `error`, exit zero, before any real run/exec checks.

The workspace policy is read before the outer `pnpm run test:e2e` dispatches its script and applies to normal run/exec tooling/checkers in Candidate cwd. A controller-only guard would be too late. No production runtime/controller/Playwright environment or launcher change was needed. Existing absolute Docker/tool references, explicit COREPACK_HOME, finite Node/pnpm/OS PATH, private HOME/TMPDIR, CI, network-disabled Corepack, ownership/token/Hyperdrive and cleanup guards remain unchanged. No generic environment override, private pnpm API or package-manager state edit was introduced.

Added one memory test in `scripts/lib/e2e-runtime.spec.ts` asserting exactly one top-level fail-closed workspace policy. The disposable CLI test below supplies behavioral evidence beyond this source assertion. The command path uses the already-cached public pnpm CLI with pinned Node 24.22 and pnpm 11.21; no download or manager repair was attempted.

## Disposable public CLI negative probe

Created a private filesystem-only workspace outside both projects with the same error policy, a declared missing dependency and a harmless marker-writing script. Its own supported config read returned `error`. The first probe used `--offline`, which the normal run parser rejected as an unsupported option; this did not exercise dependency rejection and is not counted as a successful negative test. Its captures are retained unchanged.

The corrected probe used the supported generic configuration form `--config.offline=true run probe`. Exit one included `ERR_PNPM_VERIFY_DEPS_BEFORE_RUN`; the script marker, node_modules and lockfile were all absent afterward. This is the expected pre-command policy rejection, not an application failure. The pinned public implementation's error branch throws before calling its install function. No install-enabled contrasting probe was run. Network-disabled Corepack and offline pnpm configuration remained in force. No negative-probe output is represented as real E2E evidence.

## Actual gates and retained failures

- Existing 152 memory cases plus one policy case: **153 passed across five files**, normal `pnpm exec vitest run --project server`, exit zero.
- Scoped ESLint of the changed spec: **pass**, exit zero.
- Initial scoped Prettier check: **failed on formatting**, not dependency disagreement. Preserved the failure; normal scoped Prettier write was applied only to the changed spec, not workspace/dependency state.
- Final scoped Prettier check of workspace YAML and spec: **pass**.
- Normal project types: **pass**; reported summary: 0 errors, 4 warnings.

Final command outcomes: format-spec: exit 0, dependency disagreement false; format-final: exit 0, dependency disagreement false; types: exit 0, dependency disagreement false. No real Candidate check reported dependency disagreement. Memory and lint were not rerun as an until-green application loop; subsequent spec formatting was whitespace-only. The initial report-creation helper had a Python bytes-literal syntax failure before creating the partial; its corrected helper then created the partial before Candidate work. That initial helper error was not privately redirected; no privacy-clean process claim is made.

## Prospective baseline and source binding

Private evidence is in the fresh restricted directory selected by `/tmp/juno-no-install-author-pointer`; its value and machine-specific paths remain private. Helpers/output files were created with umask 077, evidence directories mode 0700. CLI stdout and stderr were redirected privately before tool executions, except the disclosed initial Python helper failure. No auth/env files, saved state, environment/argv dumps or unrelated Root tree were inspected.

Before editing, captured all prior 163 source paths plus the newly approved workspace path, HEAD/branch, complete status, raw index and NUL index entries, with GIT_OPTIONAL_LOCKS=0 in the explicit child environment. All prior 163 file hashes matched the FINAL152 tool-fix snapshot `/tmp/juno-tool-resolution-followup/after.json`. Final scope is **164 paths**; only `pnpm-workspace.yaml`, `scripts/lib/e2e-runtime.spec.ts` changed. All 146 protected feature paths and other prior infrastructure paths remain exact. HEAD, branch, raw index and **998 index entries** are unchanged. Status was captured before/after and changes are expected for the newly approved config modification; no unchanged-status claim is made. A ten-path schema/migration Root superset, including the schema spec, was read-only hashed before/after and remains equal. This does not extend a Root-wide preservation or saved-state claim.

The prospective dependency manifest has **61,298 entries**, including **53,021 regular dependency files** and **1,708 dependency symlinks**, plus bounded manifest/config/tool references. It records lstat metadata, regular-file SHA-256 and symlink targets without following links. Selected pinned Node/public-manager CLI identities were hashed, not repaired. It does not cover arbitrary external symlink targets, the entire shared package store/cache, or the entire executable/shim package closure. No full external-target coverage is claimed. Filesystem reads may affect atime; atime is excluded from equality.

Before-baseline SHA-256: `c726b2504b1b01fc7fe8deea01f95dce4f1cc7a1fd51add1b8a54296989b765e`. Final manifest entries: **61298**. The intended workspace-policy hash change is separated from dependency changes. Observed dependency differences are limited to these expected Vitest/Vite cache locations:

- `node_modules/.vite-temp`
- `node_modules/.vite/vitest/3de4f901fffb30ac720b0e7eb654b4faa2dd03fa/_svelte_metadata.json`
- `node_modules/.vite/vitest/da39a3ee5e6b4b0d3255bfef95601890afd80709/results.json`
- `node_modules/.vite/vitest/da39a3ee5e6b4b0d3255bfef95601890afd80709/_svelte_metadata.json`

These are test result/Svelte metadata cache writes and temporary Vite directory metadata, not silently classified as dependency code mutation. Unclassified non-cache differences: **0**. Covered dependency content/layout outside those cache exceptions remained equal. The first after-check manifest and final after-format/type manifest are both retained, not overwritten. A matching scoped manifest cannot exclude transient writes restored between captures or prove absence of concurrent activity; no quiescence lock or write trace was obtained.

## Historical limits remain OPEN

The original capture proves an automatically attempted install, not merely formatting mismatch. Neither completed repair nor historical dependency non-mutation is established. Later CI success, source equality, 153 current memory passes and this prospective baseline cannot retroactively prove old dependency contents. The older missed original full-start capture is not reconstructed. Historical process/privacy, HTTP-cause and Root-drift limitations remain OPEN. No old no-install claim is retained or certified.
