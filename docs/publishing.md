# Publishing Juno releases

Run `./publish` in a clean, committed Juno checkout. Choose `web`, `worker`, or
`both`, then enter a semantic version such as `0.2.0` or `0.2.0-rc.1`. Web and
worker can have independent versions; choose `both` when publishing the same
version for both. Publication builds locally for `linux/amd64`, checks the selected
component, and uploads private packages to GHCR linked to `Demdis/Juno`.

Requirements: `uv`, Node/pnpm, Git, GitHub CLI authenticated with package write
access, and a running Docker daemon with Buildx. Web releases run translation
compilation, type checks and unit tests; worker releases run Python tests and Ruff.
Web tests get a fresh disposable PostgreSQL 18 container with both migration sets
applied and explicit test database URLs. Its random port binds only to loopback;
configured development/production URLs are overridden, and the container and data
are removed after success or failure. The test runner uses at most four workers to
avoid timeouts from oversubscribing the publishing computer.
Web builds upload Sentry source maps when `SENTRY_AUTH_TOKEN` is present; the token
is passed as a BuildKit secret and never written into an image.

For noninteractive use:

```sh
./publish --component web --version 0.2.0
./publish --component worker --version 0.3.0
```

Tags are never intentionally overwritten. The publisher checks GHCR before
building and again before pushing, verifies the pushed digest, and prints the
immutable digest for deployment. GHCR tags are mutable at the registry level;
only run one publisher at a time for a given version, and deploy by digest.
Packages remain private; making the source repository public does not require
publishing runtime credentials or changing package visibility.

## Docker build caching

Web images install dependencies in a separate stage, with a persistent pnpm store
scoped to the target architecture. A changed lockfile downloads only packages not
already in that local store. Keep using the same Docker builder to reuse it;
pruning Docker build caches or switching builders requires a cold install.

The runtime receives production dependencies only. Their image layer is independent
of application source and release versions, so ordinary updates upload the changed
application rather than another copy of development tools. Builds still target
`linux/amd64` on Apple Silicon: dependencies and native packages are installed for
the server architecture, and local macOS `node_modules` never enters the context.

Measured locally with a `linux/amd64` web candidate: the runtime image decreased
from 978 MB to 809 MB (17%). These are **uncompressed local image sizes**, not
registry transfer sizes. The first full dependency install took 169 seconds; a
second-version build with cached dependencies completed in 75 seconds. The large
runtime dependency layer was identical across both versions, so GHCR can reuse it
once uploaded. The first release using this layout still uploads that new layer;
subsequent source-only releases upload their changed application layers. Network
conditions, code changes and validation time affect total publishing time.

## Node runtime checks

The Node build keeps Better Auth external so Node resolves its own nested validator
version. Bundling that package while externalizing the application's older Zod can
break proxy IP validation. Include a real HTTP `/api/auth/ok` check with
`X-Forwarded-For` in candidate tests; readiness alone does not exercise authentication.

## Migration review

Every image includes both databases' migrations, `/migrate.sh`, and
`/app/release.json`. The latter records component, version, source commit, migration
fingerprint and migration compatibility. These values also have
`io.juno.release.<field>` OCI labels. A worker-only release can therefore apply its
required database changes without deploying a new web image. Its small Node migration runtime
pins the same `postgres` and `drizzle-orm` versions as Juno; update
`docker/migrations/package.json` and its npm lock alongside those application dependencies.

`release-policy.json` declares compatibility with the currently active web and
worker. Review it whenever migrations change:

- `none`: no pending migrations expected.
- `compatible`: migrations allow the old web and worker to keep running.
- `breaks-web`: stop web before migration.
- `breaks-worker`: stop the worker before migration.
- `breaks-both`: stop both before migration.

The policy is a reviewed declaration, not an automatically inferred guarantee.
Check lock duration, old readers/writers, constraints and data backfills. Prefer
expand/contract migrations to keep routine deployments available. Two sequential
database migrations cannot be atomic together. If the second fails, inspect the
first database and fix forward; the script does not roll back either database.

The publisher rejects a stale fingerprint. Compute the new value after reviewing
SQL and migration journals:

```sh
uv run --with click python -c 'import importlib.machinery as m; print(m.SourceFileLoader("publish", "publish").load_module().Publisher.migration_fingerprint())'
```

The hash covers sorted SQL files and `_journal.json` files under `drizzle`, each
with its repository-relative path, NUL, file bytes and NUL. Put the hash and review
notes in `release-policy.json`, review the diff, then commit before publishing.

Application startup no longer applies migrations. Deployment runs `/migrate.sh`
explicitly with both database URLs. It holds one PostgreSQL advisory lock on the
control database throughout both migrations, rejects concurrent migrators, and
sets finite statement/lock timeouts. `/migrate.sh --check` outputs pending migration
counts as JSON without applying them. Existing staging can opt into legacy startup
migration using `JUNO_MIGRATE_ON_START=1`; production must leave it disabled.

## Deploying

Use the separate `juno-deployment` repository to select and deploy a published
component. Publishing does not restart production or staging.

## Public repository boundary

The source repository is public; package visibility and deployment credentials are separate. Source
and release metadata may identify the public project, component, version, commit and migration
fingerprint. Keep actual host inventories, customer/account identifiers, tailnet access, runtime
variable values, incident logs, database snapshots, tokens and encryption/recovery keys outside this
repository. Use sanitized variable names and placeholders in examples. Private operational evidence
must not enter build contexts, release notes, issues or pull requests.

Before publication, review the source diff and migration policy; ensure there are no credential or
data files in the staged changes, run the selected checks, and verify the resulting image digest.
The Docker build context excludes local environments, authentication state and review archives;
maintain those exclusions when introducing new local tooling. This is not a substitute for reviewing
new files or for revoking an accidentally exposed credential. Deleting a value in a later commit does
not remove it from Git history.

## Depot builder

Run `./publish --builder depot --component both --version 1.2.3` with an unused
version. Install the Depot CLI, set `DEPOT_PROJECT_ID` and `DEPOT_TOKEN`, and use
a GitHub credential with write access to the private GHCR packages. Docker is
still used by the local release checks. Depot saves every requested image before
the publisher transfers any of them to GHCR and verifies the registry digests.
