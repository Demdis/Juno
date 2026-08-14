# Development setup

This guide describes Juno's normal local workflow, development-only user tooling, and `./dev-cli`.
Application architecture and product decisions remain in their dedicated documents; this page owns
the practical development loop.

## Prerequisites and initial setup

Use Node.js 24 LTS or newer. Install Juno's pinned dependencies, initialize both local D1 databases,
and install the browsers used by Playwright and the CLI:

```sh
corepack enable
pnpm install
cp .dev.vars.example .dev.vars
pnpm db:migrate:local
pnpm exec playwright install chromium
pnpm exec agent-browser install
```

`agent-browser` is a pinned development dependency and should be run through `./dev-cli`, not a
separately installed global version. `.dev.vars` contains local Worker configuration and secrets and
must not be committed. Its example enables `DEV_ROUTES_ENABLED` for local development; never enable
that variable in a deployed environment.

## Starting the application

For an ordinary local checkout, start Vite with:

```sh
pnpm dev
```

In an Amp orb, use the supervised service instead:

```sh
amp orb services ensure
```

The orb command prints the portal URL. `.agents/start-dev` records the assigned local port in
`.dev/config.json`, enables local development routes, and starts Vite. The CLI reads that port
automatically. Outside this setup, it defaults to `http://localhost:5173`; set `JUNO_URL` to override
the target explicitly.

## Development users

Open `/__dev/users` to inspect local users. Each user entry shows its platform role, permanent or
anonymous identity, verification and ban state, organization memberships, linked organization
participant, and active sessions. The **Sign in as user** action creates a genuine Better Auth
session without requiring or changing that user's password.

Development-created sessions are tagged in session state and write a `development.session.created`
control audit event. Cookies, session tokens, password hashes, and account credentials are not shown
on the page. The `/__dev` boundary and login endpoint return `404` unless the explicit development
flag is enabled. Their deployed behavior is checked through the
[post-deployment checklist](./post-deployment-checklist.md).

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

The CLI will grow with application-owned log, auth-state, and database inspection commands. Those
commands should call stable application or platform interfaces; they must not duplicate business
logic or bypass authorization outside the explicitly local development boundary.

## Database changes and verification

This project currently uses one replaceable baseline migration per database. During initial
development, regenerate the relevant baseline and verify it against fresh local D1 state. See the
database section of the [README](../README.md) for schema-generation commands.

Use focused checks while working and the complete suite before handing off runtime or routing work:

```sh
pnpm check
pnpm test
pnpm verify:full
```

`verify:full` includes formatting and lint checks, Svelte and TypeScript checks, unit and browser
tests, a production build, Cloudflare runtime tests, migration application, and Playwright E2E tests.
