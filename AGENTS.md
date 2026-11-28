# Juno agent guidance

## Default implementation workflow

1. Read the relevant product and engineering docs before changing code. Start with
   [development.md](./docs/development.md), then follow the feature-specific links below.
2. Trace the existing route, remote-function, authorization, and repository boundaries before adding
   a new path. Extend the owning boundary instead of creating parallel data access in a route.
3. Implement and verify the feature in English first. Temporary hardcoded English UI copy is
   acceptable while wording and interaction design are changing; do not interrupt normal feature
   iteration to maintain every locale by hand.
4. Before committing or handing off a completed user-facing change, load and follow the project
   `translate` skill with `/translate changes`. It moves finalized platform copy into focused
   Paraglide domains, translates every configured UI locale, and runs the localization checks.
5. Run focused checks while iterating and the complete checks appropriate to the change before
   handoff. Use the browser and unified logs for runtime work rather than reasoning from code alone.

## Svelte and UI

- Follow [frontend-conventions.md](./docs/frontend-conventions.md).
- Strive to use **no `$effect`**. Prefer `$derived`, event handlers, bindings, keyed blocks, and clear
  component boundaries. Use an effect only to synchronize with an external imperative system such as
  a browser subscription or third-party widget, and include cleanup when applicable. Rendered or
  server-owned state must never depend on an effect running.
- Do not use an effect to copy props, derive state, fetch initial data, submit ordinary forms,
  navigate after routine state changes, or synchronize two writable values.
- Use `runed` for reactive utilities such as `Debounced`, `Throttled`, `watch`, and `onCleanup`
  instead of writing custom equivalents.
- Use existing shadcn components under `src/lib/components/ui` before building custom controls.
  Preserve semantic HTML, labels, keyboard behavior, and visible focus states.
- Use the component playground for isolated states and `./dev-cli browser` for production-shaped
  interaction and screenshot verification.

## SvelteKit server boundaries

- Prefer SvelteKit remote functions in colocated `*.remote.ts` files for type-safe interactive queries
  and commands. Keep the client thin and return canonical server state after mutations.
- Use `+page.server.ts` and `+layout.server.ts` for initial SSR data and narrow context. Use form
  actions when progressive no-JavaScript form behavior is an explicit requirement, and `+server.ts`
  only for actual HTTP APIs, webhooks, downloads, or protocol endpoints. Do not add ad hoc client
  `fetch` endpoints where a remote function fits.
- Every load, action, remote function, and endpoint must authorize itself. Parent layouts provide
  rendering context, not proof of authorization. Follow [access-control.md](./docs/access-control.md).
- Route and remote files orchestrate validation, authorization, repositories, and response shaping;
  they must not grow duplicate domain queries or mutation logic.
- Never accept organization IDs, participant IDs, permissions, progress, or next-state choices from
  the browser when the server can resolve or derive them.

## Conversation boundaries

- Read [conversation-voting.md](./docs/conversation-voting.md) for participant flow and
  [conversation-administration.md](./docs/conversation-administration.md) for organization-admin
  behavior.
- Participant conversation reads and interactions must go through
  `resolveConversationParticipation(...)` and its participant conversation repository. The database
  is authoritative: remote commands validate the submitted card against canonical state and return
  the complete next state. Do not persist client-selected next cards or duplicate participant-flow
  queries in routes.
- Organization conversation administration must use the request-bound organization repository from
  `createRequestOrganizationsRepository(event)` or `createRequestOrganizationsContext(event)`.
  Do not query the organization database directly from admin routes, bypass repository permission checks, or
  reuse the platform-admin repository for tenant administration.
- Keep organization-admin, participant, and platform-admin repository boundaries separate. Every
  organization-owned query and mutation must remain scoped to the trusted organization and, where
  applicable, conversation.
- Durable conversation mutations belong in repository methods and must append the appropriate typed
  organization event in the same logical operation. Preserve immutable ledgers and history; prefer
  explicit state transitions and soft deletion over destructive rewrites.
- Participant card selection and initial page reads must load only the data required for the current
  card. Load statement translations only after selecting the statement.

## Translation ownership

- Paraglide owns platform interface chrome. Organization-authored conversation titles,
  descriptions, statements, prompts, options, cluster labels, and summaries belong to the content
  translation model and must not be hidden in UI message files.
- During feature iteration, write and refine English copy only. At finalization, `/translate changes`
  audits visible text, accessibility copy, errors, validation, and server messages rendered to users;
  organizes messages into small feature domains; and translates every locale configured in
  `project.inlang/settings.json`.
- Do not edit generated files under `src/lib/paraglide` directly. Follow [i18n.md](./docs/i18n.md).

## Development and safety

- Use `./dev-cli` for saved development authentication and authenticated `agent-browser` commands.
- Read unified server/browser logs with `./dev-cli logs`; add filters or `--expand` when details are
  needed. Follow [logging.md](./docs/logging.md) when instrumenting code.
- Use `/__dev/users` only for local user inspection and switching; development routes must stay
  disabled in deployed environments.
- Never print or commit `.dev.vars`, `.dev/auth.json`, or `.dev/agent-browser-state.json`.
- Do not reset, clean, overwrite, or reformat unrelated work in the shared worktree. Coordinate with
  the owner of concurrent schema and migration work rather than regenerating or deleting it.

## Release documentation boundary

- This repository is public. Keep application build instructions, migration review and browser/runtime
  compatibility here; start with [publishing.md](./docs/publishing.md) and [deploy.md](./docs/deploy.md).
- Keep host inventories, operator access, live configuration, backup/recovery procedures and incident
  evidence in the separate `juno-deployment` repository or private operator records as appropriate.
- Never copy runtime secrets, recovery keys, database exports or private infrastructure identifiers
  into docs, examples, issues or build contexts. Publishing an image does not authorize deployment.
