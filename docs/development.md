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
pnpm db:setup:local
pnpm exec playwright install chromium
pnpm exec agent-browser install
```

`pnpm db:setup:local` starts only Postgres, applies both database migrations, and loads demo users and
conversation fixtures. It is safe to rerun: it does not drop databases or delete votes, but it
reapplies fixture-owned demo content. Use `pnpm db:up --postgres-only` to restart Postgres without
migrating or reseeding, or `pnpm db:seed:local:conversation` to reload just the fixtures. Hatchet and
the Python analysis worker are opt-in so ordinary UI and authentication work starts faster.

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
# default dump path: /Users/beowulf/Desktop/themis-old-backup.dump
pnpm db:ingest:themis restore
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

Fresh orbs run `.agents/setup` automatically: it installs dependencies and browsers, creates
`.dev.vars` from the example with a random auth secret if missing, and runs `pnpm db:setup:local`.
It also compiles generated translation modules so checks work before starting Vite.
`.agents/resume` ensures Postgres is running after activation or wake without reinstalling,
migrating, reseeding, or waiting for Hatchet. To repair an orb whose initial setup failed, run
`.agents/setup` again, then
`amp orb services ensure`. These hooks require a working Docker daemon with Compose, as provided by
the Juno orb environment.

The seeded public discussions work without an account:

- `/o/demo/c/media-and-democracy`
- `/o/demo/c/multilingual-public-life`
- `/o/demo/c/complete-voting-showcase`

The default setup seeds two verified users: `admin@juno.test` (platform admin and demo organization
owner) and `participant@juno.test` (demo organization participant). Open `/__dev/users` and click
**Sign in as user** on either account; no password or email delivery is needed. For agent-driven
testing, use `./dev-cli auth login --email admin@juno.test`. Reseeding does not reset their roles or
sessions. These accounts have no password credentials and must never be seeded into deployed data.

Vote history and computed analysis are not seeded by default. Clustering additionally requires
`pnpm db:up` and `pnpm analysis:worker`; load sample votes with `pnpm db:seed:local:analysis` only
after starting that worker and the web server.

The orb command prints the portal URL. `.agents/start-dev` records the assigned local port in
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

Run `./dev-cli` from the repository root. It owns one authenticated identity and one
worktree-scoped `agent-browser` session.

Select a local user by email or ID:

```sh
./dev-cli auth login --email user@example.test
./dev-cli auth login --user-id <better-auth-user-id>
```

The command calls the local development login endpoint, verifies the returned session against Better
Auth, and saves cookie state under `.dev/`. It revokes the previously saved session before replacing
it. State files are written atomically with owner-only permissions and are ignored by Git. Treat them
as credentials: do not print, share, or copy them into artifacts.

Inspect or clear the saved identity with:

```sh
./dev-cli auth status
./dev-cli auth clear
```

`status` verifies the live server session rather than trusting the local file. `clear` revokes the
session and removes both CLI and browser state. Login changes and clearing also reset the scoped
browser so storage from one user cannot leak into another user's run.

Pass `agent-browser` commands through the CLI:

```sh
./dev-cli browser open /__dev/users
./dev-cli browser snapshot -i
./dev-cli browser open /o/example/admin
```

Relative paths are resolved against the current Juno server. On `open`, the CLI injects the saved
authentication state and always selects a stable worktree-scoped browser session. All arguments
after `browser` otherwise pass through unchanged, so use `pnpm exec agent-browser --help` for its
full command surface.

Record a browser flow as an ignored WebM verification artifact with the same authenticated session:

```sh
mkdir -p .dev/recordings
./dev-cli browser open /o/example/admin
./dev-cli browser set viewport 1280 720
./dev-cli browser record start .dev/recordings/admin-flow.webm
# Run browser interactions, with short waits when the video is for human review.
./dev-cli browser record stop
```

Always run `record stop` so the video is flushed to disk. For detailed recording guidance, run
`pnpm exec agent-browser skills get core --full`.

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

Playground entries are discovered from
`src/lib/dev/component-playground/scenarios/*.scenario.svelte`. Each file exports `scenario`
metadata from its module script and accepts a `state` prop in its renderer. Add named states for
meaningful visual conditions such as empty, populated, disabled, or error. Fixtures must be fixed,
local, and free of credentials, current timestamps, random initial values, and application API
requests. A state represents a reproducible initial render; use component or end-to-end tests for
multi-step behavior.

The URL captures the complete selection:

```text
/__dev/components?scenario=avatar-upload&state=empty&aspect=desktop
```

The supported aspect presets are `phone`, `square`, and `desktop`. Open a selection or capture its
exact canvas through the worktree-scoped browser:

```sh
./dev-cli components open --scenario avatar-upload --state empty --aspect desktop
./dev-cli components screenshot --scenario avatar-upload --state disabled --aspect phone
./dev-cli components screenshot --scenario button --state default --output .dev/screenshots/button.png
```

Screenshots default to `.dev/screenshots/`, which is ignored. The capture command waits for the
playground readiness marker and captures only the fixed-size component canvas; it does not use an
arbitrary delay. Commit screenshots only when they are intentional review or test artifacts.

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

Filters are available for service, source, minimum level, request, user, organization, route, and
time. Use `./dev-cli logs --help` for the full list and `--json` for NDJSON output. Captured events
are automatically size-limited and redact credential-like fields; application code must still never
log secrets, cookies, credentials, or raw request bodies.

Inspect Postgres through the CLI. Local Compose is the default. `--staging` SSHs to `larrisa` and
runs as the `juno_readonly` role against Coolify Juno Postgres (`juno_control` and
`juno_organization`). There is no production target yet.

```sh
./dev-cli sql 'select slug, status from conversation limit 10'
./dev-cli sql --db control 'select id, email from "user" limit 5'
./dev-cli sql --staging --db organization 'select count(*) from vote'
./dev-cli sql --staging --json 'select count(*) from conversation'
./dev-cli sql --staging --install-readonly-role
```

Staging is always read-only. Override the SSH host with `--ssh-host` or `JUNO_STAGING_SSH_HOST`.
Connection strings and passwords are never printed. Piped SQL and `--file` work; with no statement
and a TTY, local opens a small REPL and staging attaches to `psql`. Prefer this for inspection; do
not use it to bypass application authorization.

The CLI will grow with application-owned auth-state and database inspection commands. Those
commands should call stable application or platform interfaces; they must not duplicate business
logic or bypass authorization outside the explicitly local development boundary.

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

Use focused checks while working and the complete suite before handing off runtime or routing work:

```sh
pnpm check
pnpm test
pnpm verify:full
```

`verify:full` includes formatting and lint checks, Svelte and TypeScript checks, unit and browser
tests, a production build, Cloudflare runtime tests, migration application, and Playwright E2E tests.
