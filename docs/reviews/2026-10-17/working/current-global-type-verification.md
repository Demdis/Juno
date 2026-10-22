# Current global Svelte/TypeScript verification

Executed once, 2026-10-18 16:00:55–16:01:15 UTC, at `/Users/beowulf/code/demdis/juno`. Exit **0**: **0 errors, 4 warnings in 3 files**. Installed Node **v24.22.0**, svelte-check **4.7.5**. Used existing `.svelte-kit` types; no bootstrap, sync, build, package manager, installation, or Paraglide compilation.

## Actual command

```sh
env -i PATH=/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin:/usr/bin:/bin HOME=/Users/beowulf LANG=en_US.UTF-8 NO_COLOR=1 CONTROL_DATABASE_URL=postgres://typecheck:typecheck@127.0.0.1:1/typecheck_control ORGANIZATION_DATABASE_URL=postgres://typecheck:typecheck@127.0.0.1:1/typecheck_organization WRANGLER_SEND_METRICS=false /Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node /Users/beowulf/code/demdis/juno/node_modules/.pnpm/svelte-check@4.7.5_picomatch@4.0.5_svelte@5.56.9_@typescript-eslint+types@8.67.0__typescript@6.0.3/node_modules/svelte-check/bin/svelte-check --tsconfig ./tsconfig.json
```

## Exact baseline warnings

- `src/routes/(account)/account/settings/+page.svelte:12:20`: `state_referenced_locally`, initial `form` captured.
- `src/routes/(account)/account/settings/+page.svelte:12:34`: `state_referenced_locally`, initial `data` captured.
- `src/routes/(org)/o/[organizationSlug]/(voting)/c/[conversationSlug]/+page.svelte:65:6`: `non_reactive_update`, `butterflyFlight` not declared with `$state`.
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/+page.svelte:20:46`: `state_referenced_locally`, initial `form` captured.

No errors or warnings fixed, filtered, or hidden.

## Current source identity

Read-only SHA-256 manifests before and after cover 1,245 files: `src` (including generated Paraglide files), `scripts`, `tests`, analysis-worker source/tests, `messages`, `project.inlang`, `drizzle`, `workers`, existing `.svelte-kit/types` and root `.svelte-kit` files, plus selected root metadata/configuration files listed in the private result JSON. Python caches, dependency directories and virtual environments excluded. Docs excluded, so documentation-only drift is permitted.

Before and after aggregate SHA-256, identical:

`51b543056b1eaf6be74f9313e60262f4c092d23dfc44e0f6f7e99e5ff834294c`

Changed covered files: **0**. HEAD observed before and after: `15daacbb5e973af9bec81a4814aba90e7c93c474`. This establishes only selected current-root/input stability during this check, not historical integrity or a clean worktree.

Private evidence: `.dev/current-global-type-verification.log`, `.before.json`, `.after.json`, and `.result.json` (each sharing the `current-global-type-verification` prefix).

## Limits

Global diagnostics use the current `tsconfig.json` inclusion rules; this is not a claim that every repository script belongs to that TypeScript project. No application runtime, browser, auth, SQL, DB, provider, Vitest, E2E, full suite or commit was run. Fake database URLs target port 1. This was typechecking, not application execution. An initial preflight incorrectly required the optional `.svelte-kit/types/index.d.ts`; it launched no checker and made no writes. Existing 82 generated declaration files were present; the single actual check succeeded without generating missing types.

Scoped new-UI 0/0 was not global evidence. Actual new PostgreSQL cases remain **NOT EXECUTED**; a type pass is not full-suite proof. Browser ownership remains Root9f/5184; no browser was touched.
