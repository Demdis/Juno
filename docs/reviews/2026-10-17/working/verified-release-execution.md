# Verified settings/iframe release — execution record

## Current disposition (resume addendum below supersedes the first checkpoint)

**DONE: 0.1.20 deployed and operationally verified on staging and production; focused release branch pushed.** The final rollout addendum below supersedes historical blocker/stop dispositions. Earlier checkpoints are preserved as history.

## First checkpoint disposition

**STOPPED before publication and deployment.** Authorized candidate execution was performed, not merely planned. Fresh checks passed and the exact approved candidate was committed. The subsequent version-selection preflight failed; bounded read-only diagnosis established a **`STAGING_SSH_TIMEOUT`** on a staging-only container-status query to `larrisa` (30-second subprocess timeout). No publisher, image build/push, Coolify mutation/restart, production query or production mutation occurred.

Minimum unblock: restore reliable ordinary SSH access to `larrisa` and obtain a fresh staging running-image/revision snapshot through the normal read-only path. Revalidate the snapshot/migration gate and choose an immutable version before resuming the existing default publisher. No source fix, bypass, migration repair, new credential role or production permission is justified by this failure. This record does not claim the original version-preflight exception's exact location: that helper caught and discarded exception details. A separate narrowly scoped staging snapshot diagnosis actually reproduced the SSH timeout; registry checks succeeded separately. Do not misreport the failure as an inconsistent registry history.

Production remains explicitly stopped pending tangible staging acceptance and coordinator go.

## Scope and checkout integrity

- Working/build directory for every release command: `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-release-j87acj6_/candidate`.
- Branch: `release/verified-settings-iframe-j87acj6_`.
- Verified BASE: `15daacbb5e973af9bec81a4814aba90e7c93c474`.
- Verified exact external manifest: 16 files, no extras; candidate index initially unstaged. SHA-256 checked for each file against the supplied current manifest, including both mixed-version loader corrections.
- Canonical manifest fingerprint (SHA-256 over sorted compact JSON): `3cf953a7c6b5700ee0d69f26b6e189fe1e3f8d300ed0b0eb9db2a2b08f56448c`.
- Exactly 16 approved files staged and committed using normal Git identity and hooks, no bypass.
- Candidate commit: `b865449219fe04c546650c62bf36c90fb40041e2`.
- Candidate tree: `61c3fd8f5f3911d14602d0edeff2a1c86ea5c55c`.
- Manifest hashes were rechecked immediately before staging/commit. The checked source is the source in this commit; no source changes were made by execution.
- Clean candidate status confirmed after commit and again at stop, including untracked-file inspection.
- No 0022, migration/schema/repository/report/worker/dependency/lockfile changes, private fixtures, generated Paraglide files or runtime artifacts were staged. Candidate `.dev.vars` was absent.
- Shared Root source/index/HEAD, local runtime/PID5184 service, browser and development authentication were not operated on. This new audit document is the only Root write.
- No branch merge, push, main movement or tag was performed. No leases are retained at stop.

## Documentation and privacy

Read AGENTS, development, deploy, staging-compose, post-deployment-checklist, i18n, translate skill, supplied execution plan, candidate manifest report and independent review including its resolved-P2 addendum. Inspected candidate deploy.py, Dockerfile/startup/ignore rules, Compose, package/test/Vite configuration and relevant settings source.

All CLI stdout/stderr were redirected to owner-only private files before execution. Capture directories were created with umask 077 and mode 700. Only explicitly constructed status/count/boolean/hash/semver/technical-path summaries were read back. No raw CLI captures, identities, credential stores, DSNs, auth JSON, secret files or private helper source were exposed. Configured deployment/package tools loaded their own stores internally. Evidence and caches are outside the candidate at `/tmp/juno-release-execution-j87acj6_`; the original manifest remains in the candidate parent.

## Initial staging-only preflight — PASS

Resolved and validated staging pins before the remote process:

- API: `https://coolify.notabot.me/api/v1`.
- Application UUID: `tk0o00scwokcc44o0sccokcg`.
- URL: `https://staging.juno.demdis.sk`.
- SSH host: `larrisa`.
- Images: `ghcr.io/demdis/juno-web`, `ghcr.io/demdis/juno-analysis-worker`.

Read-only Coolify application identity matched. Initial staging running-image pair was coherent at **0.1.19**, with exactly one scoped web container and one scoped worker container. Both OCI revisions matched BASE:

`15daacbb5e973af9bec81a4814aba90e7c93c474`.

Previous immutable recovery references, recorded before any attempted change:

- Web tag: `ghcr.io/demdis/juno-web:0.1.19`.
- Web registry digest: `ghcr.io/demdis/juno-web@sha256:7c68a371ad60fb2d0ea3bb7cf3ffbb4bdbba0ef2be979704ebe8d3209f87733f`.
- Web image ID: `sha256:0f7522fed0598e26ef70336daeb9530551951ae469edb79ec55614953383021a`.
- Worker tag: `ghcr.io/demdis/juno-analysis-worker:0.1.19`.
- Worker registry digest: `ghcr.io/demdis/juno-analysis-worker@sha256:1322665de16b2333e3e9eccc8e33a0924b8158b53ff8f1bf0c05ef46e208833e`.
- Worker image ID: `sha256:b48d936115eea0ab6db63ce118595a09d123cd2404ede8f7cbb456429138e129`.

### Migration compatibility — PASS at initial preflight

Used only the existing staging web container's configured application credentials internally through its normal installed Postgres driver. For each database, executed `BEGIN READ ONLY`, selected only `hash, created_at` from `drizzle.__drizzle_migrations` ordered by timestamp, then rolled back. No application rows, PII, schema mutation, repair, DDL or maintenance was queried/executed.

Compared every ledger hash/timestamp and every current-image public migration artifact against the candidate journal and SQL contents:

| Database | Candidate/image artifacts | Ledger rows | Exact artifact match | Exact full ledger match | Pending |
|---|---:|---:|---|---|---:|
| control | 1 | 1 | yes | yes | 0 |
| organization | 22 (0000–0021) | 22 | yes | yes | 0 |

This full-history check includes historical 0006; no count-only or latest-tag-only inference. No ledger-ahead condition or 0022. Consequently no pending migration requiring an unverified backup was identified. Compatible image rollback references were retained; image rollback is not represented as database restoration.

Canonical migration metadata fingerprints (sorted compact JSON of public artifact metadata plus hash/timestamp ledger):

- Control: `f33f866b600ab7639b751a966fee36aae4e7f5116e573d279a450ba48b8cf02d`.
- Organization: `fe0594a33ddec563277537383b7c60ac129fec8828f980580bf330fa3d8a0ad0`.

These are initial observations, not proof that staging remained unchanged after SSH later became unavailable. Revalidate before resuming deployment.

## Dependencies and fresh candidate gates — PASS

Installed only in candidate with the public exact pin **pnpm 11.21.0**, private Corepack home/private shim directory and private pnpm store outside candidate. Verified the resolved package-manager version before `pnpm install --frozen-lockfile`. No global package-manager configuration, Root dependency pool, package version or lockfile change. No Root node_modules links/copies.

Checks used a restricted environment retaining ordinary tool/runtime paths and home/temp/locale settings, not inherited provider or database credentials. No opt-in SQL/private fault suite was enabled. No isolated E2E, source/native-budget runner, `verify:full`, local dev CLI or local runtime startup was run.

| Gate | Result |
|---|---|
| Exact pin + frozen dependency installation | PASS |
| `pnpm i18n:compile` | PASS |
| `pnpm check` | PASS: 0 errors, 4 warnings |
| `pnpm test` | PASS: 109 files passed, 16 files skipped; 525 tests passed, 75 skipped |
| `uv run --project services/analysis-worker pytest services/analysis-worker/tests` | PASS: 53 passed, 0 skipped |
| `uv run --project services/analysis-worker ruff check services/analysis-worker/src services/analysis-worker/tests` | PASS |
| Prettier check on all 16 approved files | PASS |
| ESLint on changed TS/Svelte files | PASS |
| `git diff --check` | PASS |
| `pnpm build:node` (`JUNO_ADAPTER=node`) | PASS |

Vitest ran the unmodified standard server and headless Chromium projects, not a server-only substitution. Default suite skips were preserved; no skip option or bypass was added. Source hashes and tree above bind these fresh results to the eventual candidate commit. The existing default publisher gates were **not** skipped or monkey-patched; the publisher was never started because the later preflight failed. They must run again normally inside `publish-version` on resume.

## Translation finalization

Loaded and followed the translate skill for this candidate-only UI scope. Supported locales came from candidate `project.inlang/settings.json`: en/cs/sk/pl/hu/uk. Existing `conversation/admin-settings` domain retained; four new keys per locale, all existing values preserved, full domain key/placeholder parity checked. No new domain registration or generated source edit.

Audited settings feedback/live-region/error/saving presentation against the supplied reviewed delta and actual settings implementation; new copy uses Paraglide and the existing success message/Toaster. Loader protocol/developer errors, fixtures and docs are intentional non-UI exceptions. No organization-authored content was translated. This is not native-speaker certification.

Compiler, typing, standard tests, formatting/lint and Node production build passed fresh in candidate. Prior Root EN/SK and mixed-loader real-browser evidence remains prior Root evidence only; no fresh candidate deployed authenticated/non-English interaction is claimed.

## Immutable version gate — FAILED, stopped

After commit, attempted read-only version preflight incorporating a fresh staging snapshot and paginated registry availability. It returned failure before a release version was persisted. No version is assigned to this candidate and there are no new candidate image digests.

Bounded read-only diagnosis:

- GitHub configured authentication status: exit 0.
- Both GHCR packages exist and are private.
- Paginated stable-tag history sets agree exactly: 21 stable tags in each; no web-only or worker-only stable versions.
- Previous staging version 0.1.19 exists in both histories; maximum stable version is 0.1.19 in both.
- Registry history is therefore **not** the established blocker. 0.1.20 is the numerical next patch from that observation, not a selected/published release version.
- Separate staging-only `docker ps` snapshot over ordinary SSH to `larrisa` timed out after 30 seconds. Fixed category: **STAGING_SSH_TIMEOUT**. No raw exception, command output or credential material is included here.

Per the stop-on-failure requirement, no blind version-preflight rerun, source modification, alternate deployment route, bypass or remote repair was attempted. Read-only diagnosis did not mutate staging. The timeout prevents refreshing the current-image snapshot and means staging acceptance cannot be asserted.

## Not executed / remaining gates

1. Reliable read-only staging access and refreshed exact target/current-image/migration compatibility proof.
2. Deterministic unused version selection absent from both fully paginated registries, immediately revalidated under the single publisher lease.
3. Existing `./deploy.py publish-version VERSION --platform linux/amd64` with **all default gates**, both web and unchanged worker builds/publication, private visibility, digests and OCI revision verification.
4. Existing staging-only `./deploy.py deploy-version VERSION --env staging`, explicit validated pins, normal Compose lifecycle including worker restart/reconciliation.
5. Built-in smoke plus actual application/migration readiness, worker readiness, environment-filtered error inspection, dev-route denial, secure-cookie and signed-out guard checks.
6. Authenticated settings/iframe production-shaped smoke using a designated normal existing staging account. No such account was supplied or invented in this execution. No fixture/bootstrap/login backdoor, local saved auth, signup/reset email, invite, vote, role grant, AI job or manual worker job was used.
7. Record precise acceptance gaps rather than treating image presence as acceptance. Ghost/votes/report-return and broad feature acceptance remain unclaimed.
8. **STOP before production.** Only tangible staging acceptance followed by coordinator go can authorize promotion; no production operation occurred here.

All candidate-file/check/commit leases released at this stop. The committed clean release branch and private external evidence are available for the coordinator's next executor.

## Resume execution addendum — publication completed, staging verification blocked

Coordinator authorized bounded recovery and continuation of the normal existing pipeline. This addendum supersedes the earlier no-publication/no-staging-mutation state, not its recorded initial observations.

### Recovery and version selection

- First bounded ordinary read-only SSH attempt succeeded: BatchMode, ConnectTimeout 12 seconds, ConnectionAttempts 1, normal configured credentials/host trust. No infrastructure, trust, network/Tailscale, global SSH setting or credential changes.
- Observed five staging-scoped containers and the same previous web/worker references. A subsequent predeploy check also confirmed the recorded previous container image IDs unchanged. Initial exact full migration-ledger/image-artifact comparison and zero-pending result were retained; no migration-compatibility change was observed. No new SQL was executed during this resume.
- Exact candidate commit `b865449219fe04c546650c62bf36c90fb40041e2`, tree `61c3fd8f5f3911d14602d0edeff2a1c86ea5c55c`, clean checkout and all 16 manifest hashes revalidated before publication.
- Rechecked both private GHCR package histories with pagination (one page each). Histories coherent, current staging 0.1.19, next patch **0.1.20 absent from both**. Selected 0.1.20; no tag reuse/overwrite.

### Existing default publisher — PASS

Executed from candidate:

`./deploy.py publish-version 0.1.20 --platform linux/amd64`

Publisher exited 0. No skip flag, patched gate, retagged old worker, new harness or source change. All default publisher gates ran again: i18n compile, check, standard Chromium/server Vitest, Python pytest and Ruff. Parsed fresh publisher output confirms 525 JS tests passed with 75 default skips and 53 Python tests passed. Both web and unchanged worker were normally built and published as new immutable images.

Verified registry visibility private for both packages, tag presence, registry digest, local pushed RepoDigest agreement, and **remote OCI image config** revision/version labels matching the candidate commit and 0.1.20:

| Image | Immutable digest | OCI revision |
|---|---|---|
| `ghcr.io/demdis/juno-web:0.1.20` | `sha256:b252cb10973ee80ddaf67a2594625972a64440c591d25868d67c15fc5f96394b` | `b865449219fe04c546650c62bf36c90fb40041e2` |
| `ghcr.io/demdis/juno-analysis-worker:0.1.20` | `sha256:4a7638b955bfc4aa1b3f9fb227289917ea944afe8b8230537d3ccf591b4fcb76` | `b865449219fe04c546650c62bf36c90fb40041e2` |

Both packages remain private. Raw publisher output, including configured identity, remained private and was not displayed.

### Existing staging deploy — restart queued, monitor failed

Explicit staging pins were set and resolved target fields validated again before the process: application `tk0o00scwokcc44o0sccokcg`, URL `https://staging.juno.demdis.sk`, SSH `larrisa`, API `https://coolify.notabot.me/api/v1`, approved web/worker repositories.

Executed existing command with image verification enabled:

`./deploy.py deploy-version 0.1.20 --env staging`

**Actual side effects:** Coolify accepted the ordinary watch-path/version update and staging restart request. The command emitted its `Coolify redeployment queued` marker, so it is incorrect to say staging was untouched in this resume. It subsequently exited 1 on a subprocess timeout before its requested-images-ready marker. Built-in smoke and successful-deploy markers were not reached. No restart retry, rollback, direct Compose invocation, service repair or manually launched worker/analysis job followed.

One bounded post-failure staging status observation used per-command `ControlMaster=no`, `ControlPath=none`, BatchMode, ConnectTimeout 12 seconds and ConnectionAttempts 1. This did not delete sockets or modify user SSH settings. The SSH remote status/log observation failed to complete inside its 65-second outer deadline. No third recovery attempt or retry/sleep loop was used. The recovery phase used at most two bounded recovery connections (the first successful ordinary recovery and this no-multiplexing observation); normal publisher/deployer status operations remain normal pipeline calls.

**Current fixed blocker:** `STAGING_SSH_TIMEOUT` / deployed-status command did not complete within the bounded deadline. This does **not** establish a network outage, failed authentication or host death: host/network versus remote-command/runtime unavailability is not localized by the available safe evidence. Container/image presence, actual web/worker readiness and postboot migration completion remain unverified.

### Public staging observation and acceptance limits

No authenticated staging account was supplied or found through a designated normal account mechanism. No private password/auth file was read and no local development authentication was reused.

Bounded public HTTP observations after the queued restart:

- `GET /` returned **303**, with one Set-Cookie header whose Secure attribute was verified. Cookie contents and redirect target were not printed or retained in the audit.
- Subsequent observations of `/__dev`, `/__dev/users`, `/__dev/components`, `/__dev/sentry`, `POST /__dev/auth/login`, `/account`, `/account/settings`, `/admin` and `/embed/v2.js` returned no usable result through the bounded observer. They are **UNAVAILABLE**, not passed/404/denied. No inference is made about their exact transport failure category.
- Therefore deployed v2 bytes/hash/headers, signed-out guards, full secure-auth behavior, dev-route denial, environment error categories, actual migration readiness and worker readiness cannot be claimed.
- Initial migration proof remains valid as a historical predeployment zero-pending observation; it is not substituted for actual postboot readiness.
- Authenticated settings repeat-save and production-shaped iframe hydration/resize/resume acceptance remain additionally blocked on a designated normal staging account, even after infrastructure/status access recovers. No fake acceptance, fixture/bootstrap/signup/reset/invite/vote/role/AI job was used.

### Required coordinator action and stop boundary

First restore/confirm reliable ordinary staging operational status access to `larrisa` and usable staging HTTP responses. Inspect the already-queued deployment through the normal platform path; do not blindly republish immutable 0.1.20 or queue another restart. The previous 0.1.19 image/digest recovery references above are retained, but no rollback has been executed or authorized by this record.

Then verify actual requested image/digest/revision, web and worker readiness, postboot migration success and the bounded public security/v2 checks; supply a designated existing staging account for relevant interactive acceptance. **Do not promote based solely on queued restart or published images.** Production remains untouched and requires actual staging acceptance followed by coordinator go.

All captures remained private outside candidate. No source/dependency/lockfile change, Root runtime/auth operation, production query/mutation or extra fixture/workload occurred. Candidate/file/check/commit leases are released at this stop.

## Observation-only follow-up — operational reachability remains blocked

Coordinator requested observation of the **already queued** deployment, explicitly prohibiting republish/tag/restart/deploy operations. This follow-up performed only bounded read-only observations. No package installation, checks/build, source or lockfile change, SQL, service/network/credential/trust configuration change, application mutation, worker job or production query/mutation occurred. Root local runtime/auth remain untouched; only this audit was updated.

### Independent Coolify observation paths

Used existing candidate `CoolifyDeployer('staging').api_request` and its own configured credential loader, with explicit validated staging API/application/URL/SSH/image pins. No token file or secret store was manually read.

1. `GET /api/v1/applications/tk0o00scwokcc44o0sccokcg`, 15-second request timeout: **API_TIMEOUT**.
2. `GET /api/v1/deployments/applications/tk0o00scwokcc44o0sccokcg`, bounded take=5, 15-second request timeout: **API_TIMEOUT**.

The second read-only route was verified against Coolify's public actual route source: `https://raw.githubusercontent.com/coollabsio/coolify/v4.x/routes/api.php` declares `GET /deployments/applications/{uuid}` and `GET /deployments/{uuid}` under the v1 prefix. The existing deployer had not retained the restart API response/queued identifier in its CLI output, so no private queue ID was guessed or disclosed. The application-scoped queue route was used rather than a broad all-deployments enumeration.

**Authoritative queued deployment status: UNKNOWN.** Neither API returned usable state, so finished/failed/running/rollback status cannot be established. Desired configuration is not substituted for actual running service state. No deployment logs were obtained or displayed.

### Bounded public HTTP checks

Each request had a 15-second network timeout, with at most four concurrent requests and no retries/polling/sleeps. Redirect following was disabled; cookies, response bodies and redirect values would have remained private, with only flags/hashes/statuses eligible for summaries.

| Request | Actual outcome |
|---|---|
| `GET https://staging.juno.demdis.sk/` | HTTP_TIMEOUT |
| `GET /embed/v2.js` | HTTP_TIMEOUT |
| `GET /__dev` | HTTP_TIMEOUT |
| `GET /__dev/users` | HTTP_TIMEOUT |
| `POST /__dev/auth/login` (empty body, denial observation only) | HTTP_TIMEOUT |
| `GET /auth/sign-in` | HTTP_TIMEOUT |
| `GET /account/settings` | HTTP_TIMEOUT |
| `GET /admin` | HTTP_TIMEOUT |

No current HTTP pass, 404, denial, cookie-security result or asset match is inferred. The earlier 303/Secure-cookie observation remains historical and was **not** reproduced in this follow-up.

Correct expected public v2 body was derived without an SDK/import/evaluation from the candidate's `EMBED_LOADER_SOURCE = String.raw` literal, checking that its body has no nested backtick or interpolation before UTF-8 hashing. The endpoint returns this string body, **not the entire loader.ts file**. Expected response-body SHA-256:

`99171897d6ce1f8a1936691ef774f40a001a891d03aaed76407f73cc5a90d398`.

The deployed body/MIME/immutable/nosniff headers could not be observed because the request timed out; no deployed hash match is claimed.

### One SSH observation and optional host-connectivity scope

Exactly one SSH status command in this phase, scoped to staging containers only, used BatchMode, ConnectTimeout 12, ConnectionAttempts 1, per-command ControlMaster=no/ControlPath=none and existing host trust/credentials. It did not complete within its 30-second process deadline: **SSH_PROCESS_TIMEOUT**. No SSH retry followed. Raw host/container data was not displayed.

Optional read-only Tailscale inspection was considered through the ordinary installed CLI; **TAILSCALE_CLI_AVAILABLE=False**. No alternate daemon, installation, network setting or restart was attempted. No tailnet/identity data was read or printed.

### Current actual blocker and next decision

This is **not merely an SSH-only monitor problem**: independent application API, deployment-queue API and public staging HTTP observations also timed out. Exact fixed categories are **API_TIMEOUT + HTTP_TIMEOUT + SSH_PROCESS_TIMEOUT**. The evidence establishes operational observation/reachability failure from this executor, not its root cause; it does not prove host death, local-network failure, Tailscale outage, failed deployment or rollback.

Actual web image/readiness: **UNKNOWN**. Actual worker image/readiness: **UNKNOWN**. Queued deployment result: **UNKNOWN**. Both immutable 0.1.20 registry images and their previously verified OCI/digest proofs remain recorded above; no new image was published or mutated.

Required external action: obtain reliable access/authoritative status for the already-queued staging deployment through the operator/platform or restore the observation path, then verify actual services and public endpoints. Do not blindly republish, restart, roll back or promote on this evidence. A designated existing staging account is only a **supplementary manual settings/iframe interactive acceptance requirement** after operational/public readiness is established; its absence is not the reason these operational observations failed. No full auth lifecycle or new fixture is requested here.

**Production remains untouched, pending tangible staging proof and coordinator go.** All observation/candidate leases are released at stop. All command output/error captures were created privately before execution, outside the clean candidate, and only allowlisted summaries were displayed.

## Final rollout addendum — staging and production DONE

The user/coordinator explicitly authorized normal staging-then-production execution, scoped read-only production migration preflight, normal worker/stack lifecycle, and a new focused branch push. This final addendum supersedes the earlier unknown/stopped states. No new version, build, publication, test bypass, source change, or duplicate staging restart occurred.

### Staging — actual finished and verified

- Authoritative application-scoped Coolify deployment queue returned `finished`.
- Read-only SSH runtime inspection proved exactly one web and one worker running at **0.1.20**, with candidate OCI revision `b865449219fe04c546650c62bf36c90fb40041e2`; actual image RepoDigests matched the published immutable digests below. Container health inspection passed (healthy when configured; running otherwise).
- Web migration-success output and worker-startup output were observed. Worker unexpected-error-pattern count: zero.
- The sole broad web log-pattern match was **Node MaxListenersExceededWarning for unhandledRejection listener registration**, not an unhandled promise rejection or failed deployment. It is a nonfatal listener-count warning; no `error:`, traceback, fatal, or migration-failed token was present. No warning was hidden or repaired.
- HTTPS entry: 303. `/embed/v2.js`: 200, JavaScript MIME, nosniff, exact response-body SHA-256 `99171897d6ce1f8a1936691ef774f40a001a891d03aaed76407f73cc5a90d398`.
- GET `/__dev`, `/__dev/users`, `/__dev/components`, `/__dev/sentry`: 404. Same-origin POST `/__dev/auth/login`: 404. An initial origin-less POST returned CSRF denial 403; the normal same-origin request established route disablement.
- Signed-out `/account/settings` and `/admin`: 303. All observed Set-Cookie headers had Secure; no cookie values were displayed.

### Production read-only compatibility and recovery preflight — PASS

Before promotion, privately recorded actual previous web/worker **0.1.19** container references and registry digests. Existing normal application connections were loaded internally by the installed Postgres driver. Only `BEGIN READ ONLY`, migration-ledger `SELECT hash, created_at ... ORDER BY created_at`, and rollback were executed for each database. No application/PII tables or DDL/maintenance were accessed.

- Control: **1** ledger row; complete candidate/current-image artifact and ledger hash/timestamp histories exactly equal; **zero pending**.
- Organization: **22** ledger rows (0000–0021); complete candidate/current-image artifact and ledger hash/timestamp histories exactly equal; **zero pending**. No 0022.
- Compatible immutable previous image recovery references remain privately recorded; no rollback was required or executed.

### Production normal promotion — PASS

Executed existing candidate `./deploy.py promote 0.1.20 --timeout 180` with explicit public staging/production application UUID, URL, host, API and image pins. Production application: `xc88sks088gww0k0wg0wggkg`; URL: `https://juno.demdis.sk`. Exit **0**. All built-in staging verification, registry verification, normal production update/restart, image wait and public smoke checks ran without skip flags. The resulting production application-scoped queue response, including deployment identifier, is retained privately; authoritative latest deployment status: **finished**.

Actual production runtime proofs:

| Image | Actual version | Actual immutable RepoDigest | Actual OCI revision |
| --- | --- | --- | --- |
| web | 0.1.20 | `sha256:b252cb10973ee80ddaf67a2594625972a64440c591d25868d67c15fc5f96394b` | `b865449219fe04c546650c62bf36c90fb40041e2` |
| analysis worker | 0.1.20 | `sha256:4a7638b955bfc4aa1b3f9fb227289917ea944afe8b8230537d3ccf591b4fcb76` | `b865449219fe04c546650c62bf36c90fb40041e2` |

Exactly one web and one worker were running; configured health checks passed. Web migration-success and worker-startup evidence passed. Recent, scoped web/worker logs (up to 160 lines per container) contained **zero unexpected error-pattern lines**; the known nonfatal listener-registration warning is explicitly distinguished from a rejection. This is bounded inspection, not a promise of zero future errors.

Fresh production HTTPS checks all passed:

- `/`: 303.
- `/embed/v2.js`: 200; JavaScript MIME, nosniff and exact candidate response-body hash above.
- GET `/__dev`, `/__dev/users`, `/__dev/components`, `/__dev/sentry`: 404.
- Same-origin POST `/__dev/auth/login`: 404.
- Signed-out `/account/settings` and `/admin`: 303.
- Every observed Set-Cookie had Secure. No cookie/header values or redirect targets were displayed.

### Durable source, privacy and limits

After successful rollout, checked remote focused branch absent, then pushed **only** `release/verified-settings-iframe-j87acj6_`, without force, merge, main/default-branch movement or tag. Fresh remote-head verification exactly matched `b865449219fe04c546650c62bf36c90fb40041e2`. Candidate remained clean before and after push; source commit/tree unchanged.

Private evidence directory: `/tmp/juno-rollout-resume-1710` (created owner-only with umask 077). CLI/API/SSH/Git stdout and stderr were captured privately before execution; API/runtime payloads were parsed internally and only fixed categories, counts, booleans, hashes, versions and technical paths exposed. Existing tool credential stores were used internally, never manually printed/read for disclosure. An initial SSH inspection command failed without mutation; the scoped normal `xargs docker inspect` command subsequently succeeded. No network-cause claim is inferred from transient failures.

Authenticated interactive settings/iframe staging or production smoke **was not executed**: no designated existing account was supplied. No signup/reset/email, fixture, vote, role change, manual analysis/provider job, or dev-auth reuse occurred. This operational rollout does not certify every product ticket or full authenticated lifecycle.

Shared Root source/index/HEAD, local port-5184 runtime, browser and development authentication remain untouched; this audit is the only Root write. No leases are retained. **Final result: staging https://staging.juno.demdis.sk and production https://juno.demdis.sk both operationally verified at 0.1.20; focused source branch durably pushed.**
