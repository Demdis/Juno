# Svelte and SvelteKit conventions

**Status:** Active
**Last reviewed:** 2026-08-14

These conventions keep Juno aligned with current Svelte 5 and SvelteKit guidance. Revisit them when
the framework changes materially.

## Server-first data and mutations

- Load server-owned data in `+page.server.ts` or `+layout.server.ts`, not `onMount` or a client
  effect.
- Keep `load` functions pure. Return data rather than mutating a store, module variable, session, or
  database as a side effect.
- Never put request or user state in shared server module variables. Workers and development servers
  handle requests from multiple users in the same process.
- Use `+page.server.ts` form actions for ordinary page forms. Return `fail(...)` with serializable,
  field-safe validation data and use a `303` redirect after successful mutations.
- Forms must work as normal HTML forms. Add `use:enhance` when smoother submission behavior is useful;
  do not replace a form action with client `fetch` without a concrete reason.
- Use `+server.ts` for HTTP APIs and webhooks, and remote functions for type-safe programmatic server
  operations. Authorization is required at the operation itself regardless of the calling page.

## Svelte 5 reactivity

- Use `$props()` and snippets rather than legacy `export let` and slots.
- Use `$state` only for mutable component-owned state.
- Use `$derived` or `$derived.by` for values computed from props or state.
- Prefer event handlers, bindings, and explicit functions for user-triggered synchronization.
- Use keyed blocks or component boundaries when state genuinely needs to reset for a new identity.
- Use `$app/state`, not the deprecated `$app/stores` APIs.

### `$effect` policy

Treat `$effect` as an escape hatch for synchronizing with systems outside Svelte, such as a canvas,
third-party widget, browser subscription, or imperative telemetry integration.

Do not use `$effect` to:

- calculate one state value from another;
- copy props or page data into local state;
- fetch initial page data;
- submit forms or perform navigation in response to ordinary state changes;
- initialize values that can be initialized directly; or
- keep two writable values synchronized.

An effect must have a clear external side effect and, where applicable, return cleanup. Effects run
only in the browser and never during server-side rendering, so rendered state must not depend on an
effect having run.

## Layout data and context

- Parent layouts return minimal serializable context. Do not expose database records or authorization
  internals wholesale.
- Components may place layout data into Svelte context for descendants. Provide a getter that reads
  the current `data` prop rather than a captured value because SvelteKit preserves layouts and updates
  their data during navigation.
- Context supports rendering and navigation; it does not authorize server operations.
- Prefer passing state down the component tree. Avoid global client stores unless state truly spans
  unrelated route trees.

## Authentication forms

- Sign-up and sign-in use progressively enhanced SvelteKit form actions backed by Better Auth's
  server API.
- Passwords are never returned in action data, logged, placed in URLs, or copied into client state.
- Authentication errors shown to users are intentionally limited and must not expose credentials or
  internal provider details.
- Redirect targets must be local, validated paths to prevent open redirects.
- Successful authentication is followed by a server redirect so the next request loads the canonical
  session from Better Auth.

## Avatar and logo uploads

Use `src/lib/components/avatar-upload.svelte` for user pictures and organization logos. It owns file
selection, local preview, deletion intent, size/type validation, and optional caller-supplied
generated images. Set `shape="circle"` for people and `shape="square"` for organization logos.

The component does not own storage. Each callsite must authorize the mutation, upload or delete the
object through its asset-storage server operation, persist the resulting key or URL, and handle cleanup.
Generated image choices are also supplied by the callsite because generation policy differs by
resource. A separate banner uploader may use different dimensions and validation.

## Accessibility and UI behavior

- Start with semantic HTML, associated labels, browser autocomplete attributes, and keyboard-visible
  focus.
- Validation summaries and field errors must be understandable without color and announced to
  assistive technology.
- Preserve native browser behavior before adding transitions or optimistic state.
- Use optimistic UI only where rollback behavior is explicit and tested.

## Primary references

- [Svelte `$effect`](https://svelte.dev/docs/svelte/$effect), especially “When not to use `$effect`”
- [SvelteKit form actions](https://svelte.dev/docs/kit/form-actions)
- [SvelteKit loading data](https://svelte.dev/docs/kit/load)
- [SvelteKit state management](https://svelte.dev/docs/kit/state-management)
- [SvelteKit authentication](https://svelte.dev/docs/kit/auth)
