# Iframe conversation voting

**Status:** Proposed product and engineering specification
**Last updated:** 2026-08-31
**Roadmap:** [Open platform capabilities](./platform-capabilities-roadmap.md)

This document defines how an organization can embed Juno voting on an approved external origin. An
iframe is another presentation and identity-transport mode for the same participant conversation. It
is not a second voting product.

## Goals

- Let organizations place a Juno conversation inside their own website.
- Preserve canonical access, participant, flow-card, vote, attribution, and analysis behavior.
- Restrict embedding to explicit origins selected by an authorized organization administrator.
- Work without weakening Juno's first-party cookies or depending on unrestricted third-party cookies.
- Provide responsive, accessible embedded rendering with a canonical-page fallback.

## Non-goals

The first release does not provide:

- arbitrary embedding of normal Juno pages;
- authenticated or private participation entirely inside an iframe;
- a React, Vue, or general web-component SDK;
- parent access to votes, answers, participant IDs, or personalized results;
- parent-controlled card selection or progress;
- parent scripts inside Juno's origin; or
- an iframe-specific participant, vote, or analysis model.

## Owning boundaries

Iframe voting must reuse:

- `resolveConversationParticipation(...)` semantics;
- the participant conversation repository;
- canonical `getState(...)` and `submit(...)` behavior;
- server-owned card selection and progress;
- immutable votes and generic card submissions;
- participant statement submission and translation;
- source attribution and account-link behavior;
- rapid-voting protection; and
- live-update topics and canonical server-returned next state.

The implementation may refactor shared participation work into a transport-neutral application
service. It must not call the canonical page route as an internal API or copy participant-flow queries
into the embed route.

## Publishing model

Use a conversation-scoped embed configuration rather than making every conversation embeddable.
A proposed organization Postgres shape is:

```text
conversation_embed
- id
- organization_id
- conversation_id
- locator
- status                         active | disabled
- allowed_origins                normalized JSON array
- source_id nullable
- channel nullable
- allow_parent_channel           boolean default false
- created_by_user_id
- updated_by_user_id
- created_at
- updated_at
- disabled_at nullable
```

Required rules:

- The locator is random, URL-safe, stable, globally unique, and never reused.
- Every record is scoped by trusted organization and conversation IDs.
- Allowed entries are origins only: scheme, host, and optional port.
- Reject paths, queries, fragments, credentials, wildcard subdomains, opaque origins, and `null`.
- Require HTTPS except for explicit local-development origins.
- Resolve any fixed source within the trusted organization.
- A channel is bounded attribution text, never authorization.
- Mutations use the owning distribution/publishing permission and optimistic concurrency.
- Create, configuration-change, disable, and rotation actions append permanent private organization
  events without locators, URLs, or credentials.

Start with one embed configuration per conversation if that substantially simplifies delivery. The
schema should still permit later host-specific configurations without changing the runtime contract.

## Routes

Administration remains within conversation distribution settings:

```text
/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution
```

The runtime uses a dedicated route group that does not inherit administration or report behavior:

```text
/o/[organizationSlug]/c/[conversationSlug]/embed/[embedLocator]
```

Colocated remote functions may orchestrate iframe state and submissions, but they call the same shared
participant service and repository used by canonical voting. Do not add an ad hoc REST vote endpoint.

A later authenticated flow may use a top-level authorization handoff beneath the same embed boundary.
It issues a short-lived embed grant only after normal authentication and never bypasses conversation
access checks.

## Supported access matrix

The iframe evaluates the same conversation lifecycle and access policy as canonical participation.

| Conversation policy             | Embed behavior                                                                                       |
| ------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Public, authentication optional | Supported by the first release                                                                       |
| Public, authentication required | Show a top-level “Open Juno to sign in” handoff; never downgrade to anonymous                        |
| Private                         | Not supported in the first release; later require top-level authentication and an origin-bound grant |
| Draft or archived               | Return the same non-disclosing not-found behavior as canonical access                                |
| Closed                          | Render canonical closed-conversation behavior                                                        |
| Disabled embed                  | Refuse embedded participation without changing canonical access                                      |
| Disallowed origin               | Browser blocks framing; no access-policy exception is created                                        |

An allowed embedding origin is not a participant allowlist and never grants access to a private
conversation.

## Cookies and participant continuity

Normal Juno and Better Auth cookies are not a reliable cross-site iframe identity transport. Browser
third-party-cookie restrictions must be assumed.

Therefore:

- Do not change the main Juno cookies to `SameSite=None` merely to support embedding.
- Do not require the parent to read Juno cookies.
- Do not put participant IDs, Better Auth tokens, session tokens, or external IDs in iframe URLs.
- Do not create a separate iframe participant type.

### First-release continuity

The simplest release may provide frame-lifetime anonymous continuity and clearly state that reopening
the host page can create a new anonymous participation identity.

For durable continuity, use an opaque server-issued resume credential that is:

- cryptographically random;
- persisted only as a hash;
- scoped to organization, conversation, embed configuration, and parent origin;
- expiring and revocable;
- rotatable after use or suspicious activity; and
- never equal to a user, membership, participant, or source ID.

The host stores the opaque credential in its own first-party storage and returns it through the
versioned messaging handshake. The server resolves it to the canonical organization participant
before calling the existing participant repository.

The Storage Access API may be evaluated later but is not the baseline. Authenticated participation
uses top-level login followed by a short-lived, origin-bound embed grant rather than exposing a Better
Auth session to the parent.

## Origin and browser enforcement

Every embed HTML response sets a route-specific header:

```text
Content-Security-Policy: frame-ancestors [normalized allowed origins]
```

Requirements:

- Resolve the active embed before constructing the policy.
- Do not send a conflicting `X-Frame-Options` header on the embed route.
- Keep ordinary Juno routes non-embeddable with `frame-ancestors 'self'` or `'none'`.
- Apply allowed-origin changes and disablement immediately; do not share-cache embed HTML.
- Treat `Referer`, `Origin`, and `Sec-Fetch-*` as defense in depth, not the sole authority.
- Recheck embed status and conversation access on every state load and mutation.

CSP controls where the browser may frame the UI. Conversation authorization remains the data-security
boundary.

## Parent-frame messaging

Use a minimal, versioned `postMessage` protocol:

```text
juno.embed.ready
juno.embed.initialize
juno.embed.resize
juno.embed.navigate
juno.embed.completed
juno.embed.resume-issued
juno.embed.error
```

Every message includes:

```text
protocol: "juno-conversation-embed/v1"
embedLocator
frameInstanceId
```

Rules:

- Both parent and frame validate exact `event.origin`, `event.source`, protocol, locator, instance,
  kind, and payload schema.
- Use an exact `targetOrigin`; never `"*"`.
- Ignore unknown message kinds and excess fields.
- Parent initialization may supply only locale, an opaque resume credential, and an allowed channel.
- The parent cannot supply trusted IDs, access rules, card IDs, next state, progress, or cluster.
- Never send votes, answers, free text, email-card values, participant identifiers, account data,
  source IDs, or personalized cluster membership to the parent.
- Parent navigation requests are limited to documented top-level Juno destinations.

## Responsive and accessible rendering

- Render a reduced-chrome shell around the existing voting components.
- Preserve labels, keyboard order, focus visibility, dialogs, reduced-motion behavior, and language
  selection.
- Use `ResizeObserver` to emit throttled numeric pixel-height updates after content, fonts, dialogs,
  validation, and language changes.
- Bound accepted heights; reject negative, non-finite, or unreasonable values in the host helper.
- Remain usable without resize messaging through a documented minimum height and internal scrolling.
- Open external links in a safe top-level tab; never allow arbitrary parent navigation.
- Include an accessible link to continue on the canonical Juno conversation page.

## Attribution

Attribution precedence is:

1. fixed source and channel from the embed configuration;
2. an optional parent channel only when explicitly enabled; and
3. no source.

The server resolves source values within the trusted organization and retains existing first-touch
semantics. Reloads and later messages cannot rewrite attribution. Votes, answers, and participant
statements continue snapshotting effective provenance through the participant repository.

Do not retain the full parent URL or query string. If host origin is retained for distribution
analytics, document it explicitly as limited metadata and exclude it from public responses and logs.

## Privacy and abuse

- Describe the pseudonymous relationship that embedding may create between Juno and the host.
- Scope resume credentials to one conversation and origin to prevent cross-site tracking.
- Apply current idempotency and rapid-voting protection.
- Add embed-level request limits and immediate credential/configuration revocation.
- Never log credentials, answers, free text, raw parent URLs, or external IDs.
- Do not allow parent branding or analytics scripts to execute inside the Juno origin.
- Decide whether identifying card types—especially email, long text, and participant statements—are
  enabled in embeds before launch.
- Do not expose identity-bearing points or personalized cluster membership to the parent.

## Implementation phases

### 1. Shared participant boundary

Refactor transport-specific cookie handling away from access, identity resolution, state loading, and
submission. Preserve canonical route behavior with regression tests.

### 2. Public anonymous iframe

Add embed configuration, allowed origins, CSP, dedicated shell, canonical state/submission services,
fixed attribution, and a canonical-page fallback. Support only public conversations without required
authentication.

### 3. Host helper

Publish the small versioned messaging and resize helper plus copyable integration markup. This is not
yet a general component SDK.

### 4. Durable anonymous resume

Add origin-scoped opaque resume credentials, expiry, revocation, and host first-party persistence.

### 5. Authenticated/private participation

Add top-level sign-in and short-lived origin-bound embed grants. Reauthorize membership and
conversation access on every load and submission.

### 6. Advanced publishing

Add multiple host configurations, locator rotation, host-specific presentation, and privacy-safe
usage analytics.

## Validation

- Canonical and iframe submissions produce equivalent ledger records and next states.
- No selector, participant resolution, vote SQL, or analysis scheduling is duplicated in iframe code.
- Disallowed origins are blocked by `frame-ancestors`.
- Allowed-origin changes and disablement apply immediately.
- Allowed origins never bypass authentication or private access.
- The supported anonymous flow works with third-party cookies blocked.
- Resume credentials cannot cross organization, conversation, embed, or origin boundaries.
- Source attribution remains first-touch and tenant-scoped.
- Parent input cannot select participants, cards, progress, source IDs, or next state.
- Every mutation rechecks access and embed status.
- Messaging ignores wrong origins, windows, protocols, locators, instances, and malformed payloads.
- Resize works across every card kind, error, dialog, language, mobile width, and completion state.
- No sensitive value appears in parent messages, logs, URLs, or public errors.
- Replay, duplicate tabs, and stale submissions retain canonical idempotency behavior.

## Likely implementation files

```text
src/lib/server/conversation-participation.ts
src/lib/server/repositories/participant-conversation.ts
src/lib/server/repositories/request-organizations.ts
src/lib/server/repositories/organizations.ts
src/lib/server/db/organization/conversation-embeds.schema.ts
src/lib/server/db/organization/schema.ts
src/routes/(org)/o/[organizationSlug]/(voting)/c/[conversationSlug]/conversation.remote.ts
src/routes/(org)/o/[organizationSlug]/c/[conversationSlug]/embed/[embedLocator]/
src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/
```

## Open decisions

- Is frame-lifetime continuity acceptable for the first release?
- Which identifying card kinds are allowed in public embeds?
- Is one embed configuration per conversation sufficient initially?
- Which permission owns embed publishing?
- Should host origin be retained as distribution metadata?
- When are authenticated/private embeds required?

## Related documents

- [Conversation voting](./conversation-voting.md)
- [Conversation administration](./conversation-administration.md)
- [Access control](./access-control.md)
- [OpenID Connect and SSO](./authentication-oidc.md)
- [Data exports](./data-exports.md)
