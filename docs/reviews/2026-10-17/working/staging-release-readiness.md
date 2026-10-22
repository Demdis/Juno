# Staging release readiness — 2026-10-17

## Recommendation

**Prepare one coherent staging release candidate next; do not deploy this shared checkout now. Production: no-go pending explicit approval and gates below.** A real staging target and release mechanism already exist. The obstacle is candidate integration and current verification, not missing deployment infrastructure. This is source-only feasibility research; no checks, deployment, provider calls, or runtime inspection were performed. Acceptance facts below are coordinator-supplied, not independently re-tested.

## Actual deployment path

`docs/deploy.md`, `docs/staging-compose.md`, `deploy.py`, and `compose.staging.yaml` agree:

- Staging: **https://staging.juno.demdis.sk**, Coolify application **Juno**.
- Production: **https://juno.demdis.sk**, separate **Juno Production** application.
- Both use the Node adapter and immutable GHCR `juno-web` and `juno-analysis-worker` images, plus Postgres 18, Hatchet Lite, and its token helper. Coolify pulls images; it does not build them.
- Stacks have separate databases, volumes, application secrets, and R2 buckets (`juno-staging` / `juno-production`). They share the host; documentation also records some shared external-provider keys. Avoid heavy staging workloads.
- Release is an operator command, not an ordinary push-to-main deployment. The script sets Coolify's reserved manual-deploy watch sentinel. No tracked GitHub Actions workflow was found; remote CI configuration was not queried.

Exact existing commands, **for an authorized release owner later, not executed here**:

```sh
./deploy.py publish-version <unused-semver>
./deploy.py deploy-version <unused-semver> --env staging
# Combined publish + staging deployment:
./deploy.py release-version <unused-semver>
# Only after staging acceptance and separate production authorization:
./deploy.py promote <same-semver>
```

Choose an actually unused tag; the docs' `0.1.1` example is not proof it remains available. `verify-version` checks registry publication, not feature acceptance. Production `deploy-version --env production` bypasses staging and is documented for rollback, not routine promotion.

**Do not use `pnpm deploy:staging` for this release.** It deploys a separate Cloudflare compatibility target. Hyperdrive, Worker static assets, and the conversation-live Durable Object prototype are not prerequisites for the live Coolify stack. Live updates require exactly one Node web replica and a streaming-friendly TLS reverse proxy.

## What can realistically ship

Use an owner-integrated, reviewed candidate including its required routes, repositories, authorization, schemas/migrations, UI messages, dependency lockfile, web assets, and Python contracts. Eight accepted tickets (01, 03, 04, 05, 13, 14, 15, 19) are **not eight independently deployable patches**. The application and worker share organization Postgres and analysis contracts; boot migrations affect the whole application. No selective feature-flag rollout was established.

Tracked-only status counted 144 changed paths across source (89), services (4), scripts (1), migration metadata (1), docs (2), and root/config categories (47). Untracked work was deliberately not inventoried. Publishing rejects any dirty checkout. Preserve shared work; have owners assemble a clean candidate without reset, cleanup, or blind cherry-picking.

Current evidence does not justify promising all functionality: 02 has local invitation/mail transport evidence, not external deliverability; 06–12 analysis/report flows remain unverified. 16–20 retain hosted HTTPS, legacy/embed, provenance, or separate-first-touch gaps despite local partial successes. 21 proves only source-overview prerequisites, not report entry, preview, or publication; rolling versus frozen reporting remains a product decision. 22 runtime acceptance is ongoing; 23 mount verification is pending. These are verification gaps or unresolved scope, not automatically missing features.

## Must-pass gates

1. **Candidate and ownership:** release owner obtains a clean reviewed main candidate and coordinates concurrent migration/schema ownership. Confirm all referenced scripts, dependencies, lockfiles, and assets are included. Complete the project's translation finalization before user-facing handoff.
2. **Fresh verification:** the old 1,041-test result predates fixes. Existing commands are `pnpm verify` and, when separately authorized, `pnpm verify:full`. The latter includes the isolated E2E path; this report does not authorize another runner or runtime. The publisher itself runs `pnpm i18n:compile`, `pnpm check`, `pnpm test`, Python pytest and Ruff, then builds Node images. That is not equivalent to full application acceptance. Obtain current results tied to the exact candidate.
3. **Migrations and recovery:** web boot applies control then organization Drizzle migrations before serving. Local 0022 application is supplied evidence only; deployed migration status is unknown. Tracked inventory ends at organization 0021, so the candidate must reconcile later migration work and journals with its owner. Older baseline-regeneration guidance conflicts with the accumulated migration history: do not regenerate baselines. Review upgrade/backfill/locking risk and backup/restore readiness. Reverting image tags does not reverse database changes.
4. **Configuration and security:** authorized owner confirms runtime database connections, Hatchet token/worker callback secret, environment-specific R2 S3 credentials, public origin/auth URL, disabled development routes, secure cookies, tenant isolation, scoped authorization, and verified email sender/delivery. No secret values were inspected. Authentication, invitations, participant voting, lifecycle history, and relevant report/embed flows need the deployed checklist, not just a homepage smoke.
5. **Access and decisions:** publisher needs Docker, GHCR publishing rights, and supported Node/Python tooling; deployer needs Coolify write/deploy authority and SSH container inspection access. Confirm availability privately. Production docs explicitly warn scheduled database backups are absent; establish their current status before relying on production data.

## Next concrete action

Ask the release owner to assemble and name the clean coherent candidate, reconcile migrations with their owner, and request a bounded staging release plus verification window after the current runtime owner finishes. Then publish/deploy one immutable tag and complete `docs/post-deployment-checklist.md`, recording exact candidate and environment. Script smoke checks cover homepage/development-route responses and image presence, not migrations, worker readiness, or business acceptance.

**Staging: conditional go after these gates and explicit deployment approval. Production: no-go today; promote that exact accepted staging tag only after recovery readiness, remaining scope decisions, and explicit authorization.** No read/doc leases were acquired by this research; no runtime ownership was changed.
