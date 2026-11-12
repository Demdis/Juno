# Development setup

This guide describes Juno's normal local workflow, development-only user tooling, and `./dev-cli`.
Application architecture and product decisions remain in their dedicated documents; this page owns
the practical development loop.

## Prerequisites and initial setup

Use Node.js 24 LTS or newer and Docker. Install Juno's pinned dependencies, start local Postgres,
initialize the application databases, and install the browsers used by Playwright and the CLI:

```sh
corepack enable
pnpm install
cp .dev.vars.example .dev.vars
pnpm db:setup
pnpm exec playwright install chromium
pnpm exec agent-browser install
```

`pnpm db:setup` starts only Postgres and prepares the selected development dataset:

- The default `JUNO_DEV_DATASET=auto` prefers **internal data** when R2 credentials are configured.
  Public contributors without credentials get synthetic **demo data** instead.
- Set `JUNO_DEV_DATASET=internal` or `demo` to choose explicitly. Partial credentials and failed
  internal downloads are errors, never a reason to silently fall back to demo.
- Successful setup saves the selected mode and database URLs in ignored `.dev.vars` so the app
  uses the same databases. It remembers internal mode even when credentials are later unavailable.
- `pnpm db:setup:internal` forces internal; `pnpm db:setup:local` explicitly selects demo. With
  standard database names, the two modes use separate pairs and switching never overwrites them.
  Custom database names are preserved; configure separate custom pairs when switching modes.

Internal reruns migrate only; demo reruns reapply fixture-owned content without dropping databases
or deleting votes. Use `pnpm db:up --postgres-only` to restart Postgres without migrating or
reseeding, or `pnpm db:seed:local:conversation` to reload fixtures **only on demo databases**.
Hatchet and the Python analysis worker are opt-in so ordinary UI and authentication work starts faster.

### Private internal dataset

`pnpm db:setup:internal` downloads a pinned private export from R2, restores it into local Postgres,
and applies this checkout's migrations. It reads this private S3 object:

- Bucket: `juno-dev-datasets`
- Object: `juno-internal-dataset-v3.tar.gz`
- SHA-256: `e6c064c75ee94995ef01c35d39c14b53150f70f70de47570045851b3aee2dfc6`

Provide these values through Amp project secrets or your ignored `.dev.vars`; process environment
values take precedence:

- `R2_URL`: the account's S3 API endpoint, without a bucket or object path. Use the endpoint for the
  bucket's jurisdiction, for example `https://<ACCOUNT_ID>.eu.r2.cloudflarestorage.com` for EU buckets.
- `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`: S3 credentials with **Object Read** access to this
  bucket. No upload, delete, or bucket-listing permission is needed. Keep the bucket private.

The command caches the verified archive under ignored `.dev/datasets/internal.tar.gz` with
owner-only permissions. Repeat runs reuse a matching cache without network access or credentials.
A missing, outdated, or corrupt cache triggers a download; the old file is replaced atomically only
after the new bytes match the pinned checksum. Failed downloads leave the database and existing
cache untouched. `--dataset <archive-or-directory>` bypasses R2 for an already-downloaded export;
its manifest checksums and migration history are still validated. Never commit archives, extracted
rows, or credentials.

The bucket, object key, and checksum are pinned in `scripts/db.ts`. For a new dataset version, upload
under a new versioned object key and update those values together. Do not silently replace v3 with
different contents. HTTP 403 means access was denied: check credential scope, account, endpoint
jurisdiction, and the bucket/object location before retrying. SDK credential metadata and response
bodies are intentionally omitted from errors.

Internal setup automatically selects these databases when starting from the example's demo URLs,
leaving existing demo data intact, and saves the new URLs in `.dev.vars` after success:

```dotenv
CONTROL_DATABASE_URL="postgres://juno:juno@127.0.0.1:5432/juno_internal_control"
ORGANIZATION_DATABASE_URL="postgres://juno:juno@127.0.0.1:5432/juno_internal_organization"
```

```sh
pnpm db:setup:internal
# Or use a download stored elsewhere:
pnpm db:setup:internal --dataset /path/to/internal.tar.gz
```

The command starts only local Compose Postgres and creates the target databases if missing. The
local database role must be able to create databases and own the imported tables. It refuses remote
URLs, URL query parameters, system databases, and populated targets without a matching import
receipt. It never resets databases or merges a fresh restore into existing data; normal migration
SQL still runs. Restart the web service after changing database URLs. Imported users have no
password credentials; use `/__dev/users` to sign in.

Start the app with `pnpm dev` (or the orb's supervised service). The dev launcher passes the selected
URLs to Wrangler's local Hyperdrive bindings, which otherwise take precedence over the URLs in
`.dev.vars` and still point at demo databases. Explicit
`CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_<BINDING>` environment overrides remain authoritative.

**Migration order matters:** the export contains JSONL data and migration hashes, not a SQL dump.
The importer verifies file checksums and checks that each exported migration history is an exact
prefix of the checked-in history. It rebuilds that historical schema using repository migrations,
loads the data, revalidates foreign keys and logical cross-database references, then runs all
remaining migrations through Drizzle. Exported schema metadata and extraction scripts are never
executed. An export newer than the checkout, or a rewritten historical migration, is rejected.

After pulling new code, rerun `pnpm db:setup:internal`: matching import receipts mean **migrate only**,
so local edits and sessions survive. `pnpm db:migrate:local` also applies pending migrations without
reading the archive. Keep historical migrations immutable and append new migrations normally;
there is no need to refresh the dataset for every schema change or migrate a shared remote copy.
For a different dataset, choose a new empty database pair. If an initial restore fails after schema
creation, use another empty pair rather than merging into the partial restore. The two databases
are not one atomic transaction; a failed later migration can be fixed and retried normally.

The export omits credentials, analysis outputs, and queued work. The importer allows only the
selected non-authentication tables and does not seed public demo data or dispatch analysis. Sparse
vote/input versions, participant versions, and display-number high-water marks are retained rather
than treated as row counts. Existing votes remain usable; analysis must be explicitly recomputed
locally when needed. Private conversation data and real identities remain private.

The migration regression tests use synthetic data and disposable databases. Run them against local
Postgres with:

```sh
JUNO_INTERNAL_TEST_POSTGRES_URL=postgres://juno:juno@127.0.0.1:5432/postgres \
  pnpm test --project server scripts/db-internal.spec.ts
```

`agent-browser` is a pinned development dependency and should be run through `./dev-cli`, not a
separately installed global version. `.dev.vars` contains local Worker configuration and secrets and
must not be committed. Its example enables `DEV_ROUTES_ENABLED` for local development; never enable
that variable in a deployed environment.

`pnpm db:up` starts the Compose Postgres 18 instance and Hatchet Lite against the sibling
`juno_hatchet` database on that same instance. It also writes `HATCHET_CLIENT_TOKEN` into `.dev.vars`
when the value is empty. The Hatchet UI is at `http://localhost:8888` (`admin@example.com` /
`Admin123!!`). Run the app and the Python analysis worker before exercising vote-triggered
clustering:

```sh
pnpm db:up
pnpm dev
pnpm analysis:worker
pnpm db:seed:local:conversation
pnpm db:seed:local:analysis
```

To replace the demo fixtures with the historical Themis dump (participants, votes, source
provenance, and the latest clustering snapshot per conversation), restore it into the sibling
`themis_old` database and ingest:

```sh
# Supply your own private dump; never commit it. This command replaces the local legacy DB.
THEMIS_DUMP=/path/to/private-export.dump pnpm db:ingest:themis restore
pnpm db:ingest:themis ingest
```

This wipes local organization data. Conversations then live under `/o/demdis/c/{slug}`.

`pnpm analysis:worker` starts the Hatchet Python worker (`uv` runs `services/analysis-worker`).
Juno only schedules a window with the conversation id and vote-version cutoff. Python loads that
frozen snapshot from organization Postgres, runs Themis, and writes query projections plus raw
documents (`analysis_artifact.content`) back to Postgres. Inspect the pipeline in
[analysis-clustering.md](./analysis-clustering.md). The voting page uses a SvelteKit live query while
it is mounted. Accepted votes and published analysis results invalidate configurable topics on the
application-wide live-update bus; subscribers then reload their authorized state from Postgres. Copy
`JUNO_ANALYSIS_API_URL` and `ANALYSIS_WORKER_SECRET` from `.dev.vars.example` so the Python worker can
notify the web process after a result is published.

## Starting the application

For an ordinary local checkout, start Vite in the foreground with:

```sh
pnpm dev
```

Alternatively, manage it as a background process from package scripts:

```sh
pnpm dev:start
pnpm dev:status
pnpm dev:logs
pnpm dev:stop
```

A separate VPS-oriented stack (`compose.staging.yaml`) runs the Node adapter, Postgres, Hatchet, and
the analysis worker without Cloudflare. See [staging-compose.md](./staging-compose.md).

`dev:start` prints the server URL and starts at port `5173`, selecting the next available port when
necessary; choose a different starting port with, for example, `PORT=5174 pnpm dev:start`.
`dev:logs` follows the running background server output and repeats its URL; press Ctrl-C to stop
following without stopping the server. Local process state and output are kept under the ignored
`.dev/` directory.

The experimental conversation live-state Durable Object remains available as a separately deployed
prototype, but the participant flow now uses the organization Postgres read model. Run its local Wrangler
server only when developing the prototype:

```sh
pnpm dev:conversation-live
```

It is intentionally not bound to the web application. Its workerd tests run through
`pnpm test:cloudflare:conversation-live`.

In an Amp orb, use the supervised service instead:

```sh
amp orb services ensure
```

Fresh orbs run `.agents/setup` automatically. It runs timed steps: Node and pnpm, `psql`,
dependencies, translation modules, `.dev.vars` from the example with a random auth secret if
missing, Playwright Chromium and agent-browser Chrome, and finally `pnpm db:setup`. Browsers are
installed before data setup, so browser-mode tests and `./dev-cli` work even if data setup fails.
If the selected dataset fails, for example because R2 credentials are missing or unauthorized
(HTTP 403), setup seeds demo data with `pnpm db:setup:local` and repeats the warning at the end of
the log. Retry private data with `pnpm db:setup:internal`. `pnpm db:setup` itself never falls back.
With valid credentials, the Amp setup uses internal conversations, organizations, users, and votes;
public checkouts without credentials use demo fixtures. Internal project snapshots can contain the
private archive and restored databases: restrict access to trusted project members, and never
publish or share those snapshots as public demo environments.
It also compiles generated translation modules so checks work before starting Vite.
`.agents/resume` ensures Postgres is running after activation or wake without reinstalling,
migrating, reseeding, or waiting for Hatchet. To repair an orb whose initial setup failed, run
`.agents/setup` again, then
`amp orb services ensure`. These hooks require a working Docker daemon with Compose, as provided by
the Juno orb environment.

In demo mode, these seeded public discussions work without an account:

- `/o/demo/c/media-and-democracy`
- `/o/demo/c/multilingual-public-life`
- `/o/demo/c/complete-voting-showcase`

Demo setup seeds two verified users: `admin@juno.test` (platform admin and demo organization
owner) and `participant@juno.test` (demo organization participant). Open `/__dev/users` and click
**Sign in as user** on either account; no password or email delivery is needed. To sign in with one
link, open `/__dev/log-me-in/<email>?returnTo=/path`; the orb's "Juno as admin" and "Juno as
participant" portals use it. It only creates a session for a top-level navigation that you typed,
that came from the same origin, or that came through the Amp portal as an authenticated
collaborator. A link on another site gets 403, which prevents login CSRF. `returnTo` must be a local
path. For agent-driven
testing, use `./dev-cli auth login --email admin@juno.test`. Reseeding does not reset their roles or
sessions. These accounts have no password credentials and must never be seeded into deployed data.

Demo vote history and computed analysis are not seeded by default. Internal mode retains exported
votes but does not restore computed analysis. Clustering additionally requires
`pnpm db:up` and `pnpm analysis:worker`; load sample votes with `pnpm db:seed:local:analysis` only
after starting that worker and the web server.

The orb command prints two portals: the app and `/__dev/users` for switching accounts. It waits
for the anonymous `/readyz` probe. `.agents/start-dev` records the assigned local port in
`.dev/config.json`, enables local development routes, and starts Vite. The CLI reads that port
automatically. Outside this setup, it defaults to `http://localhost:5173`; set `JUNO_URL` to override
the target explicitly.

Paraglide uses `locale-modules` during Vite development (`command === 'serve'`) to reduce
browser module requests, including concurrent iframe hydration. Production builds explicitly retain
`message-modules` (the compiler default) for message-level tree-shaking. The official Vite plugin
regenerates the ignored output automatically; message imports and locale strategy stay unchanged.

## Development users

Open `/__dev/users` to inspect local users. Each user entry shows its platform role, permanent or
anonymous identity, verification and ban state, organization memberships, linked organization
participant, and active sessions. The **Sign in as user** action creates a genuine Better Auth
session without requiring or changing that user's password, then opens `/account`. The sign-in page
includes a **Development users (no password)** shortcut when development routes are enabled; it
preserves the requested local destination through user selection. The shared account menu includes
**Sign out**, which revokes the current session and returns to sign-in.

Development-created sessions are tagged in session state and write a `development.session.created`
control audit event. Cookies, session tokens, password hashes, and account credentials are not shown
on the page. The `/__dev` boundary and login endpoint return `404` unless the explicit development
flag is enabled. Their deployed behavior is checked through the
[post-deployment checklist](./post-deployment-checklist.md).

## Sentry

Open `/__dev/sentry` to throw a paired client and server error for the staging Sentry project. The
page is development-only. Unexpected application errors are reported automatically; see
[logging.md](./logging.md).

## Development CLI

Run `./dev-cli` from the repository root. See the [Dev CLI workflow guide](./dev-cli.md) for the
complete command surface, authentication, task-owned browser sessions, recordings, component batch
captures, diagnostics, logs/traces, and SQL exports.

```sh
./dev-cli doctor
./dev-cli auth login --email admin@juno.test
./dev-cli browser open /__dev/users
./dev-cli browser snapshot -i
```

The CLI saves one authentication bootstrap identity, but browser work can use the default
worktree-scoped session or explicit named sessions. Saved auth is imported only when opening a fresh
browser, not on every navigation: active tabs, history, viewport, theme, and in-progress recording
state are preserved. Auth login/clear resets the default browser; named sessions are separately owned
and must be closed by their caller. Treat all saved state as credentials.

### Conversation fixture

The idempotent conversation fixture seeds both the control-plane organization and its organization
Postgres conversation data:

```sh
pnpm db:seed:local:conversation
./dev-cli browser open /o/demo/c/media-and-democracy
```

Participant statement translation is provider-neutral. During `pnpm dev`, the application injects a
passthrough provider: language detection returns the conversation's internal fallback language and
each configured target translation contains the submitted text unchanged. This exercises the same persistence and
display flow without sending participant text to an external API. Non-development deployments leave
translation disabled until a production provider is injected; original statements continue to work.

The fixture also includes two broader visual test discussions:

```text
/o/demo/c/multilingual-public-life    16 translated statements
/o/demo/c/complete-voting-showcase    16 statements plus every custom flow-card kind
```

The production-shaped route resolves the organization and conversation by slug, creates or resumes
an organization-scoped participant, records immutable votes and generic card submissions, and shows
the fixed cluster-result card after eight statement responses. Fixed-position cards always win;
unpositioned statements use the active participant-cluster rank when available and otherwise use a
participant-seeded stable random fallback.

The older `/__dev/conversation` page remains useful for quickly resetting a cookie-scoped preview.
It is behind `DEV_ROUTES_ENABLED`; **Start again** creates a fresh development participant without
deleting previous votes.

### Component playground

Open `/__dev/components` to render UI components against deterministic local fixtures without
creating matching application or database state. Like every `/__dev` route, the playground returns
`404` unless `DEV_ROUTES_ENABLED` is explicitly enabled.

Playground metadata lives in `src/lib/dev/component-playground/catalog.ts`; renderers live in
`src/lib/dev/component-playground/scenarios/*.scenario.svelte` and are connected by the registry.
Each renderer accepts a `state` prop. Add named states for
meaningful visual conditions such as empty, populated, disabled, or error. Fixtures must be fixed,
local, and free of credentials, current timestamps, random initial values, and application API
requests. A state represents a reproducible initial render; use component or end-to-end tests for
multi-step behavior.

Every scenario declares at least one `sections` ID in the catalog and wraps that subtree with
`PreviewSection` from `../preview-section.svelte`. Keep it available in every state. The wrapper
does not change the ordinary gallery layout; selecting it removes surrounding fixture controls and
provides the same fixed-size surface for screenshots and interactive video. Use `center` for small
standalone controls. The gallery exposes **Preview section** links for human use. Follow the
[quick proof workflow](./dev-cli.md#quick-proof-workflow) when asked to verify or change a component;
reuse existing fixtures before writing one-off browser scripts or touching the database.

The URL captures the complete selection:

```text
/__dev/components?scenario=avatar-upload&state=empty&aspect=desktop
```

The supported aspect presets are `phone`, `square`, and `desktop`. Open an interactive selection or
capture its exact canvas in an independent browser:

```sh
./dev-cli components open --scenario avatar-upload --state empty --aspect desktop
./dev-cli components screenshot --scenario avatar-upload --state disabled --aspect phone
./dev-cli components screenshot --scenario button --state default --output .dev/screenshots/button.png
```

Screenshots default to `.dev/screenshots/`, which is ignored. The capture command waits for the
playground readiness marker and captures only the fixed-size component canvas (or declared section);
it does not require an arbitrary delay. `components screenshot` is an alias of `components capture`.
See [component workflows](./dev-cli.md#component-playground) for batches, sections, themes, and the
distinction between deterministic capture and motion-preserving presentation. Commit screenshots only
when they are intentional review or test artifacts.

### UI annotations

Local `pnpm dev` mounts [Svelte Agentation](https://sv-agentation.com/) in the browser so you can
inspect elements, attach notes, and copy structured context for an AI coding agent. Press `i` to
toggle the inspector. It is omitted from production builds.

`pnpm dev` captures evlog request-wide server events, browser page/error events, and development
runtime output in one ignored, worktree-local log. Read the latest entries with:

```sh
./dev-cli logs
./dev-cli logs --source client --level warn --since 15m
./dev-cli logs --route /auth --expand
```

The [Dev CLI guide](./dev-cli.md#logs-marks-discovery-and-traces) covers marks, nested filters,
discovery, follow mode, and partially instrumented request traces. Captured events are automatically
size-limited and redact credential-like fields; application code must still never log secrets,
cookies, credentials, or raw request bodies. For Postgres inspection and bounded output files, see
[SQL inspection and exports](./dev-cli.md#sql-inspection-and-exports). CLI requests and SQL inspection
do not replace testing actual user interactions or application authorization boundaries.

## Paper MCP in Pi

The repository commits both parts of the Paper integration so it is available in new Pi sessions and
worktrees:

- `.pi/settings.json` installs the pinned `pi-mcp-adapter` package after the project is trusted.
- `.mcp.json` registers Paper's local MCP endpoint at `http://127.0.0.1:29979/mcp`.

Paper is a local MCP service, so the Paper application must be running for Pi to connect. In a new Pi
session, run `/mcp` to inspect the server or `/mcp reconnect paper` to connect it explicitly. If the
configuration changed while Pi was open, run `/reload` first. A stopped Paper application should
appear as a configured but unavailable server rather than disappearing from the configuration.

Do not add credentials or OAuth tokens to either committed file. The MCP adapter keeps credentials
in the operating-system credential store and keeps generated package files and metadata under the
ignored `.pi/` directory.

## Database changes and verification

This project currently uses one replaceable baseline migration per database. During initial
development, regenerate the relevant baseline and verify it against fresh local Postgres. See the
database section of the [README](../README.md) for schema-generation commands.

Benchmark a production-shaped report against the local Themis dataset with saved development
identity. Results are written under ignored `.dev/benchmarks/`, while the terminal only prints compact
medians and a semantic report fingerprint:

```sh
pnpm benchmark:report -- --label baseline --runs 5
pnpm benchmark:report -- --label candidate --runs 5 --compare .dev/benchmarks/<baseline>.json
```

The default command measures both anonymous and authenticated cold-browser loads of the imported
Demdis report. Use `--path`, `--base-url`, or `--mode` to target another report or one access path.
A comparison fails if the rendered report text or markup differs, independently of generated asset filenames.

Stress participant voting against a production build. Each virtual participant loads the
conversation page, holds both live streams open like a browser tab, then votes with 1.5–3.5 s think
time (the abuse guard blocks faster voting). `--serve` starts `build/` on port 3100 with the shared
PostgreSQL live transport and Sentry disabled, and records server memory:

```sh
JUNO_ADAPTER=node pnpm build
pnpm stress:voting -- --serve --users 10,100,1000 --label baseline
pnpm stress:voting -- --serve --users 10,100,1000 --label candidate --compare .dev/benchmarks/<baseline>.json
```

The terminal prints page, initial-state, vote-submit and first-live-snapshot latency percentiles,
votes per second, errors, live-message counts and server RSS per scenario; the JSON is saved under
`.dev/benchmarks/`. Use `--base-url` to target a running server (never production), `--org` and
`--conversation` for another conversation, and `--votes`, `--think-ms 1500-3500` and `--ramp-ms`
to shape the load. The demo conversation has 16 statements, so keep `--votes` at or below 15.
`JUNO_DATABASE_POOL_MAX` (default 5) sets the per-process connection pool for both databases; set
it on the command to compare pool sizes. Results depend on the database disk's fsync rate, so
measure it with `pg_test_fsync` before comparing machines.

Use focused checks while working and the complete suite before handing off runtime or routing work:

```sh
pnpm check
pnpm test
pnpm verify:full
```

`verify:full` includes formatting and lint checks, Svelte and TypeScript checks, unit and browser
tests, a production build, Cloudflare runtime tests, migration application, and Playwright E2E tests.
