# Verified-candidate staging execution plan — 2026-10-17

## Disposition and handoff

Source-only preparation; **nothing executed except public source inspection and this document write**. No commit, checks, build, package manager, auth query, remote query, runtime, browser, service, database or deployment operation. Root5184/PID62915 and its closed browser remain untouched. Assembly belongs to agent `4f1707df`; do not duplicate it. Await coordinator acceptance of its exact clean separate-worktree candidate, based on `15daacbb5e973af9bec81a4814aba90e7c93c474`, scoped to settings15 + approved iframe fixes/dev-module mitigation. The earlier eight-file manifest describes settings-only, not the final combined candidate.

**Real path:** candidate commit → fresh approved checks → immutable two-image publish → Coolify **staging only** → deployed acceptance. Do not move shared `main`, push the dirty root, promote, run production commands, apply root 0022, or reuse spent private/native/client/E2E permissions.

Read: AGENTS; development/deploy/staging-compose/post-deployment docs; readiness and manifest; complete deploy.py and existing `scripts/verify-isolated-e2e.ts` (read only, never imported/executed); Dockerfiles/start/migrate scripts and `.dockerignore`; Compose; public package/test/Vite/CLI/status/worker source and installed public CLI bin mappings. Public git diff confirms deployment scripts, containers and worker.py equal BASE; package.json differs only in `test:e2e` (BASE uses `pnpm db:migrate:local && playwright test`; root uses isolated runner). BASE has no tracked GitHub Actions workflow. Recheck against delivered candidate before executing.

## Answers that unblock packaging

- **No enforced main branch or Git tag:** `Publisher.require_clean_checkout()` runs `git status --porcelain` and `git rev-parse HEAD` only. It accepts a clean release-worktree branch or detached commit. Documentation says main, but code does not enforce it. Coordinator must accept the separate-branch workflow explicitly; no need to move shared main. No signed tag, Git push or remote commit is required by publisher. An optional signed tag is provenance, not a gate or deployment trigger. Image OCI revision binds the candidate commit.
- Publisher requires **all files clean**, including untracked files. Keep logs/evidence outside the candidate. Build context is that worktree, not root. Review candidate Docker ignore rules and absence of credential/runtime artifacts before Docker `COPY . .`.
- `release-version` always checks/builds/pushes **web and analysis-worker**, then deploys staging. Compose gives both images the same `JUNO_IMAGE_TAG`; deploy verification expects both tags. There is **no existing web-only mixed-tag deploy path**. `--skip-worker` only omits publication; it does not preserve the running worker tag at deployment. Do not invent retagging, compose overrides, or bypass image checks. Unchanged worker source can still be rebuilt under the new immutable version through the normal path.
- Restart is not passive. Worker starts Hatchet workflows for conversation/report/exploratory analysis, starts a one-second reconciliation thread, and periodically cleans expired exploratory runs. It can process pending DB work immediately. This is queue consumption, not a release-created cron definition. Web boot applies both DB migrations. Coolify restarts the Compose application; cannot promise DB/Hatchet services stay unrestarted. Shared physical host means production resource pressure is possible even though production application is not targeted.

## Exact default commands and current hard blockers

`Publisher.checks()` invokes, in order:

```text
pnpm i18n:compile
pnpm check
pnpm test
uv run --project services/analysis-worker pytest services/analysis-worker/tests
uv run --project services/analysis-worker ruff check services/analysis-worker/src services/analysis-worker/tests
```

The first three are **forbidden host invocations**. `pnpm check` expands to SvelteKit sync + svelte-check; `pnpm test` is Vitest server **and Chromium client**, not server-only. Existing package-manager wrappers can auto-install pnpm11. Do not call `./dev-cli` either: its first operation is `exec pnpm exec tsx scripts/dev-cli.ts`.

Direct already-installed CLI targets can perform preliminary equivalent substeps after separately approved candidate execution and dependency-resolution checks, without installs/links/copies:

```sh
node24=/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node
# Run each separately with the private redirects below, stopping on nonzero exit.
"$node24" "$candidate_dir/node_modules/@inlang/paraglide-js/bin/run.js" compile --project ./project.inlang --outdir ./src/lib/paraglide --emit-ts-declarations --strategy cookie preferredLanguage baseLocale
"$node24" "$candidate_dir/node_modules/@sveltejs/kit/svelte-kit.js" sync
"$node24" "$candidate_dir/node_modules/svelte-check/bin/svelte-check" --tsconfig ./tsconfig.json
"$node24" "$candidate_dir/node_modules/vitest/vitest.mjs" run
JUNO_ADAPTER=node "$node24" "$candidate_dir/node_modules/vite/bin/vite.js" build
```

These use inspected existing CLI bin mappings, **not verified candidate dependency paths**. The existing Node24.22 path documented by prior verification is `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`; availability and package compatibility must be checked, not inferred. A clean new worktree may have no usable dependencies. No whole-root node_modules links/copies or new install are authorized. A root-installed CLI resolving root config/dependencies is not candidate verification. Full Vitest launches Chromium and workers: spent native/client permission does not renew itself merely because this is a standard check. No new private harness, SDK launcher or `verify:full`.

**These direct commands do not satisfy the unmodified publisher automatically.** It has no check-runner option and no receipt mechanism. `--skip-checks` is prohibited here even after separate checks. Non-bypass solutions require an explicit additional decision: (a) allow the exact three host pnpm calls plus fresh standard client/native execution and candidate dependencies, or (b) approve a reviewed publisher change that invokes installed CLI entries while retaining every default gate, plus approved dependency/runtime access, or (c) authorize an already-existing remote CI execution with equivalent gates on the exact candidate. No tracked CI exists in BASE; remote CI must first be discovered read-only, not assumed or invented. Do not disguise pnpm behind a shim or monkey-patch Publisher.checks.

Container package execution also needs explicit scope confirmation before building/deploying:

- Web build: `corepack enable`; `pnpm install --frozen-lockfile` (prepare lifecycle includes SvelteKit sync); `SENTRY_RELEASE=… pnpm build`. Runtime image also executes `corepack enable` during construction.
- Web startup: `pnpm exec drizzle-kit migrate --config drizzle.control.config.ts`, then organization config, retrying failures up to 30 times before serving. `/migrate.sh` repeats these exact package calls. Thus even deploying a prebuilt image executes container pnpm; do not assume host-only prohibition implicitly permits it.
- Worker build: `uv sync --frozen --no-dev`; startup: `uv run --no-sync python -m analysis_worker`.
- Docker pulls base images and dependencies; uv checks may resolve/download dependencies. Sentry source-map upload occurs if its configured token is present; package compilation may retrieve translation project/plugin dependencies. GHCR publish and Coolify are intentional external network operations. Do not inherit provider settings into tests without reviewing the exact suite/environment.

Publisher checks do **not** run lint, Cloudflare tests, E2E or auth fixtures. Project complete verification normally includes broader checks; no silent gate removal. Coordinator must specify the allowed complete-check path for this focused candidate. Old 1,041 PASS is historical only. Settings/iframe regression and production Node-build results must name the exact delivered commit/tree. Translation finalization is required, not proof supplied by package compilation alone.

## Private capture and later read-only authorization preflight

Every potentially sensitive command, including git remote/gh/docker/SSH/Coolify operations and error output, must start inside this shell discipline (example; run only after coordinator approval):

```sh
umask 077
capture_dir="$(mktemp -d /tmp/juno-staging-release.XXXXXXXX)" || exit 1
chmod 700 "$capture_dir" || exit 1
# Set candidate_dir only from coordinator's accepted absolute path.
cd "$candidate_dir" || exit 1
# Shell creates capture files owner-only BEFORE commands execute:
# <authorized-command> >"$capture_dir/step.stdout" 2>"$capture_dir/step.stderr"
```

Do not print, tool-read, tail or paste raw captures. A reviewed parser may emit only status enums, counts, booleans, validated semvers/hashes and technical paths; never identities, email, raw JSON, error text/stack, argv, credentials, capability URLs or unrelated service data. Errors produce a fixed FAIL/UNKNOWN enum. No parent environment/argv inspection or manual secret-file reads. The configured deployment/GitHub/Docker tools may load their own stores internally.

Later prerequisite checks: `gh auth status --hostname github.com` privately (needs repo/write:packages per docs), Docker availability, SSH staging inspection, and Coolify token availability/owner-only mode via its own loader. `Publisher.authenticate()` additionally calls `gh api user` and `gh auth token` internally, and `docker login ghcr.io --password-stdin`; it prints identity, so **never display raw publisher output**. `./deploy.py` uses uv script metadata to resolve click; confirm allowed interpreter/cache/network execution before invoking.

Read-only methods available for a reviewed operator driver importing candidate `deploy.py` using an already-installed Python+click interpreter:

```python
p = deploy.Publisher('linux/amd64')
d = deploy.CoolifyDeployer('staging')
# Validate resolved public staging application/URL/SSH/image repositories against
# the constants below before any query. Fail closed; never print overrides.
running = d.deployed_images()  # SSH docker ps, captures output internally
# p.package_request(image.repository) -> inspect visibility internally
# p.package_request(image.repository, '/versions?per_page=100&page=N')
# p.tag_exists(image, version) -> paginated existence bool, both images
```

`deployed_images()` is ordinary container-status inspection, no SQL/maintenance. It enumerates host image/names internally then filters staging UUID; emit only staging booleans/validated tags, not host output. `package_request`/`gh_api` capture responses but can raise raw-detail exceptions: outer driver must catch and emit a fixed failure enum only. Do not use `authenticate()` merely to query versions: it performs Docker login. Coolify `api_request('GET', 'applications/<staging UUID>')` is read-only but its payload may contain credentials/config; keep private, allowlist minimal fields. No env-list dump is necessary.

Choose **the smallest subsequent patch above the current staging stable version that is absent from BOTH image repositories**, checking every version page; if tags/versions are inconsistent or staging is not an ordinary stable semver, obtain explicit version selection instead of guessing. Optionally include validated Git tags to avoid provenance-name collisions. Validate with `Publisher.validate_version`; recheck immediately before publish under a single publisher lease. Existing `preflight` and push each recheck immutability. The docs' 0.1.1 is not availability evidence. No remote/auth queries were run for this plan.

## Required deployed-schema and recovery gate

Candidate should contain BASE migration journals through organization **0021**, matching SQL/snapshots, and no 0022. Root's untracked `0022_tired_rocket_raccoon.sql` and modified journal must not enter build context or be applied. Privately establish BOTH staging databases' actual migration ledger hashes/timestamps, including the previously disputed historical 0006, versus the candidate's full history. Count/latest tag alone is insufficient. Confirm existing staging schema/constraints and old web/worker contracts remain compatible if any newer migration exists. A ledger ahead of 0021 is not permission to delete ledger entries, downgrade, regenerate baselines or run migration repair. Older code can be incompatible even when Drizzle has nothing pending. Require schema-owner acceptance before restart.

**No existing app/remote status function exposes the migration ledger.** Public `getRuntimeStatus` is static (even reports Cloudflare on Node); it is not DB health or migration evidence. `dev-cli auth status` verifies a saved development session, not staging deployment/schema, and reads private auth state: do not use it. Existing staging SQL helper is read-only but still direct SQL and excluded by this task. Therefore obtain a staging operator's existing privately verified ledger/compatibility attestation, or explicit narrowly scoped read-only ledger inspection permission. Container image presence and successful migration process exit cannot replace this gate.

Actual documented recovery is **image retry/rollback**: verify an immutable version, then `deploy-version <previous-compatible-version> --env staging`; missing-image publication options are partial-push recovery, not a database restore. Record previous staging web/worker refs/digests privately before change. Documentation supplies no verified staging backup/restore procedure or current backup evidence; production explicitly lacks scheduled backups. Before any potentially pending migration, require operator-confirmed staging backup/restore readiness and compatibility of rollback images. Do not invent dump/restore commands, copy production data or assume tag rollback undoes SQL. If there are zero pending changes, document that evidence and retain compatible-image recovery; unknown ledger remains a blocker.

## Commands after candidate/check/auth/schema approval ONLY

Pin public target settings for every deployment-process invocation; do not inspect inherited secret values:

```sh
export COOLIFY_API_URL=https://coolify.notabot.me/api/v1
export JUNO_STAGING_COOLIFY_APPLICATION_UUID=tk0o00scwokcc44o0sccokcg
export JUNO_STAGING_URL=https://staging.juno.demdis.sk
export JUNO_STAGING_SSH_HOST=larrisa
export JUNO_WEB_IMAGE=ghcr.io/demdis/juno-web
export JUNO_ANALYSIS_WORKER_IMAGE=ghcr.io/demdis/juno-analysis-worker
# candidate_dir and version are coordinator-approved; all output stays private.
# Run only once package-manager/runtime blockers above are explicitly resolved:
./deploy.py publish-version "$version" --platform linux/amd64 >"$capture_dir/publish.stdout" 2>"$capture_dir/publish.stderr" || exit 1
# STOP unless publisher exit=0, both private images and matching digests verified.
./deploy.py deploy-version "$version" --env staging >"$capture_dir/deploy.stdout" 2>"$capture_dir/deploy.stderr" || exit 1
```

Separate publish/deploy is preferable to `release-version` here: it gives a final staging-only go/no-go boundary after immutable publication. Combined release has the same checks and both-image build, but calls deploy with internal image re-verification disabled because publish just verified; do not add any skip option. Neither path requires a git push or tag.

Deployment PATCHes only staging watch_paths to `.coolify-manual-deploy`, PATCHes staging `JUNO_IMAGE_TAG`, then POSTs staging restart with latest=true. Record previous image refs; validate existing resource targets the intended candidate-compatible Compose definition. Publisher ships images, **not** a new Coolify Git/Compose revision; do not assume its release branch is pulled as configuration. One Node web replica remains required.

Built-in wait proves running image-tag presence, not healthy worker/DB. Built-in smoke checks homepage (200/302/303) and three GET dev routes (404). Add checklist GET `/__dev` and POST `/__dev/auth/login` (404), real startup/migration readiness, environment-filtered unexpected-error check, secure-cookie/signed-out authorization, tenant isolation and focused settings/iframe production behavior. Migration/log inspection must use separately authorized sanitized platform interfaces; no broad SSH env/config/log dumps.

Auth acceptance requires designated non-bootstrap fixture(s): verification-required new user, known verified user sign-in/out, invalid credentials, reset parity/one-use, ordinary-user platform denial. New verification/reset tests **send real Resend email** in staging; docs record shared external provider keys. Invitation/vote/lifecycle/moderation/analysis exercises can mutate staging data and trigger email/AI/queue/network work. Existing production-shaped moderation may use a real provider; local dev mocks do not apply. No deployed auth fixture script is called by publisher. Obtain designated accounts/addresses and bounded side-effect permission before these checks; no bootstrap/reset/seed/backdoor grant or saved-local-auth reuse. Run only relevant implemented checklist cases, explicitly recording remaining blockers rather than declaring the release verified on HTTP smoke alone.

**Immediate coordinator decisions:** accept assembly candidate and separate branch; approve executable/dependency plus standard-client scope and a non-bypass publisher solution; explicitly resolve container package execution; obtain staging schema/recovery attestation and worker-restart/queue impact acceptance. Then execute the existing two-image staging path, not another root audit. Production remains untouched throughout.
