# Juno

Juno is the new participant voting platform described in [ARCHITECTURE.md](./ARCHITECTURE.md).
This repository contains the web/runtime foundation plus the initial database, authentication, and
UI-library integration. Product schemas and screens will be added deliberately in later stages.

## Project documentation

- [Architecture](./ARCHITECTURE.md) describes the proposed runtime and data boundaries.
- [Product decisions and validation register](./docs/product-decisions.md) records agreed product
  behavior, unresolved decisions, and scenarios that implementations must verify.
- [Routing and application context](./docs/routing.md) records route groups, URL structure, active
  organization handling, and organization-scoped participant resolution.
- [Implementation plan](./docs/implementation-plan.md) is the running, ordered checklist of completed
  and remaining work.
- [Development setup](./docs/development.md) covers the local application, development users,
  `./dev-cli`, and authenticated `agent-browser` workflow.
- [Post-deployment checklist](./docs/post-deployment-checklist.md) records the security and smoke
  checks that must be performed against each deployed environment.
- [Svelte and SvelteKit conventions](./docs/frontend-conventions.md) records the server-first,
  reactivity, form, context, and accessibility practices used during page implementation.

## Foundation

- Latest stable SvelteKit and Svelte with TypeScript and runes mode
- Cloudflare Workers with Workers Static Assets via `@sveltejs/adapter-cloudflare`
- Experimental SvelteKit remote functions, exercised by the home-page smoke test
- Vitest unit tests and browser-mode Svelte component tests
- Cloudflare's Vitest integration for tests that must execute in `workerd`
- Playwright end-to-end tests against the production Cloudflare build
- ESLint, Prettier, `svelte-check`, and one aggregate verification command
- Drizzle ORM over separate control-plane and organization Cloudflare D1 bindings
- Better Auth in the control database, initially configured for email/password authentication
- Tailwind CSS 4 and source-owned shadcn-svelte components

Remote functions are still experimental in SvelteKit. The opt-in is intentionally isolated in
`vite.config.ts`; upgrades must review the SvelteKit remote-functions changelog.

## Vote clustering

The relevant vote-processing code from the previous Themis project is preserved under
[`reference/themis-clustering`](./reference/themis-clustering). This is intentionally reference
material rather than a runnable service. It keeps the algorithm available to hosted development
environments while documenting how Celery, Redis, SQLAlchemy, and direct PostgreSQL result
publication will be replaced by self-hosted Hatchet Lite, a dedicated Hatchet PostgreSQL database,
long-running Python workers, Juno's D1 data layer, and immutable R2 artifacts. This processing plane
is the target architecture and is not implemented in the current development setup yet.

## Requirements

- Node.js 24 LTS or newer
- Corepack, included with supported Node releases

Activate the pinned pnpm version and install dependencies:

```sh
corepack enable
pnpm install
cp .dev.vars.example .dev.vars
pnpm db:migrate:local
```

## Local development

The normal development loop uses Vite and supports hot module replacement. The Cloudflare adapter
emulates `event.platform` and local bindings from `wrangler.jsonc`.

```sh
pnpm dev
```

To run the built application in the local Cloudflare Workers runtime instead:

```sh
pnpm preview
```

Use `.dev.vars` for local Worker secrets. It is ignored by Git; `.dev.vars.example` documents the
expected names. Non-secret local binding configuration belongs in `wrangler.jsonc`.

## Amp orbs

The repository is ready for development in an Amp orb:

- `.agents/setup` installs the pinned dependencies, creates an orb-local Better Auth secret,
  applies local D1 migrations, and installs Playwright Chromium.
- `.agents/resume` quickly repairs the local secret if a resumed snapshot does not contain it.
- `.amp/services.yaml` runs the Vite development server as a supervised portaled service.

In an orb, start or reconcile the declared service and print its authenticated portal URL with:

```sh
amp orb services ensure
```

The service receives a sticky `$PORT` and `$PUBLIC_URL` from Amp. Vite permits generated portal
hostnames only when `AMP_ORB` is set, and `.agents/start-dev` lets Better Auth infer the portaled
request origin before starting Vite.

## Database and authentication

`CONTROL_DB` owns platform-wide records and Better Auth. `ORG_DB` is reserved for
organization-owned product records. Keep their schemas and migrations separate:

```text
src/lib/server/db/control/       drizzle/control/
src/lib/server/db/organization/  drizzle/organization/
```

After changing Better Auth configuration, regenerate its Drizzle schema and migration:

```sh
pnpm auth:schema
pnpm db:generate:control
pnpm db:migrate:local:control
```

After changing either application schema, generate SQL and apply it locally:

```sh
pnpm db:generate
pnpm db:migrate:local
```

Drizzle Kit defines schemas and generates SQL; Wrangler applies that SQL to D1. Remote migrations
are intentionally environment-specific and are never run by install, development, or verification
commands. Apply the staging databases with `pnpm db:migrate:staging`.

The top-level D1 IDs in `wrangler.jsonc` are local-development placeholders. The `staging`
environment has separate EU-jurisdiction Cloudflare databases. Production resources and commands
remain deliberately unconfigured until the production hostname and access policy are decided.

Better Auth is created per request from `event.platform.env.CONTROL_DB`; runtime code must use
`event.locals.auth`. The static instance in `auth.cli.ts` exists only for schema generation.

Juno uses [Resend](https://resend.com/) for account verification and password-recovery email. Email
verification is required whenever both `RESEND_API_KEY` and `AUTH_EMAIL_FROM` are configured; leaving
both unset preserves the provider-free local development flow. Never configure only one value: the
Worker fails closed instead of silently deploying authentication without working email. Staging uses
Resend's `onboarding@resend.dev` test sender, which can deliver only to the Resend account owner's
address. Replace it with a sender on a verified domain before inviting other staging users.

## UI components

Tailwind uses its Vite plugin and CSS-first configuration in `src/routes/layout.css`; there is no
legacy Tailwind or PostCSS config. shadcn-svelte components are source-owned under
`src/lib/components/ui`. Add components deliberately with:

```sh
pnpm exec shadcn-svelte add <component>
```

Only Button is installed as an integration fixture; this is not yet a component catalogue.

## Verification

Fast checks used during normal development:

```sh
pnpm verify
```

This runs formatting/lint checks, Svelte and TypeScript checks, unit/component tests, tests inside
Cloudflare's `workerd` runtime, and a production build.

Run the complete browser smoke test before merging runtime or routing changes:

```sh
pnpm exec playwright install chromium # once per machine
pnpm verify:full
```

Useful focused commands:

```sh
pnpm test:watch
pnpm test:cloudflare
pnpm test:e2e
pnpm check:watch
pnpm format
```

Test file conventions are:

- `*.spec.ts` for fast Node unit tests
- `*.svelte.spec.ts` for real-browser component tests
- `*.worker.test.ts` for code requiring Cloudflare runtime APIs or bindings
- `tests/e2e/*.e2e.ts` for application-level browser flows

## Cloudflare

Generate types after changing bindings in `wrangler.jsonc`:

```sh
pnpm cf-typegen
```

Staging deployment is intentionally explicit and runs verification and staging migrations first.
Configure its secrets before the first deployment:

```sh
wrangler secret put BETTER_AUTH_SECRET --env staging
wrangler secret put RESEND_API_KEY --env staging
wrangler r2 bucket create juno-organization-assets-staging --jurisdiction eu # first deployment only
pnpm deploy:staging
```

The `ORGANIZATION_ASSETS` R2 binding stores organization logos now and is reserved for immutable
analysis artifacts later. Hatchet dispatch remains disabled, so Hatchet and its PostgreSQL database
are not prerequisites for deploying the web application.

The staging `workers.dev` hostname is publicly reachable and uses Juno's Better Auth boundary for
account, organization, and platform administration. The initial root administrator must be created
before exposing a fresh environment. Production has no deployment command yet, so it cannot be
targeted by mistake. Wrangler will request Cloudflare authentication when needed. Do not commit
`.dev.vars`, `.env` files, or secrets.

Cloudflare Access verification remains available as an optional defense-in-depth boundary. Configure
both `CLOUDFLARE_ACCESS_AUD` and `CLOUDFLARE_ACCESS_TEAM_DOMAIN` to enable Worker-side JWT
verification; omitting both leaves it disabled.

## Dependency policy

The project uses latest stable package lines and a lockfile. Experimental remote functions do not
require moving all of SvelteKit to its `next` prerelease channel. `pnpm-workspace.yaml` applies a
24-hour minimum release age to reduce supply-chain exposure; deliberate urgent upgrades can be
listed there explicitly.
