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
- Support organization-wide embedding policies with exact origins, controlled subdomain patterns, or
  intentional unrestricted public embedding.
- Support multiple reusable host integrations and conversation-specific embed placements.
- Preserve anonymous continuity without third-party cookies and optionally reuse an approved host's
  opaque user identifiers without making them Juno authentication.
- Provide responsive, accessible embedded rendering with a canonical-page fallback.

## Non-goals

The first release does not provide:

- arbitrary embedding of normal Juno pages;
- authenticated or private participation entirely inside an iframe;
- a React, Vue, or general web-component SDK;
- parent access to votes, answers, participant IDs, or personalized results;
- using unsigned host identifiers as authentication or authorization;
- signed host identity federation in the first release;
- parent-controlled card selection or progress;
- parent scripts inside Juno's origin; or
- an iframe-specific participant, vote, or analysis model.

## Themis reference

The historical Themis implementation uses a host-side loader, stores a stable external identifier in
the host's first-party `localStorage`, creates the iframe, and resizes it through `postMessage`. Juno
adopts that useful deployment pattern but does not copy its raw participant IDs in URLs, wildcard
CORS, unrestricted framing, fixed DOM IDs, permissive messaging, or referrer-based restrictions.
Every Juno embed instance has a unique frame identity and uses opaque credentials plus explicit
origin policy.

Reference implementation paths:

```text
../Themis/backend/src/embeds/router.py
../Themis/backend/src/embeds/templates/external_embed_code.html
../Themis/backend/src/embeds/templates/external_voting_embed_template.js
../Themis/frontend/src/routes/conversations/$conversationSlug/_vote.tsx
```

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

Embedding has three configuration levels: an organization policy, reusable trusted hosts, and
conversation placements. A conversation is never embeddable merely because its organization permits
embedding; every placement is explicitly created and enabled.

### Organization policy

```text
organization_embed_policy
- organization_id
- mode                           disabled | allowlist | anywhere
- allowed_origin_rules           normalized JSON array
- updated_by_user_id
- updated_at
```

Policy semantics:

- `disabled` blocks every placement immediately.
- `allowlist` permits only origins matching an organization rule.
- `anywhere` permits any origin to frame an explicitly enabled public placement.
- A placement may narrow an organization allowlist but never broaden it.
- `anywhere` is an intentional publication choice, not the default.
- Organization owners/admins manage policy and hosts under organization settings with the existing
  organization-update authority; conversation placements separately require `conversation:publish`.

Origin rules support:

```text
https://example.org
https://www.example.org
https://*.partner.example.org
```

Rules are scheme, hostname pattern, and optional exact port only. Reject paths, queries, fragments,
credentials, opaque origins, `null`, public-suffix wildcards, IP wildcards, and non-HTTPS origins
outside explicit local development. `https://*.example.org` matches non-apex subdomains and does not
match `https://example.org`; both rules are required to permit both. Wildcards match hostname labels
only and never cross to a sibling or parent domain.

### Trusted host integrations

A reusable host groups exact origins that share one external identity namespace:

```text
organization_embed_host
- id
- organization_id
- name
- status                         active | disabled
- exact_origins                  normalized JSON array
- identity_mode                  juno_anonymous | host_provided
- created_by_user_id
- updated_by_user_id
- created_at
- updated_at
```

Multiple exact origins are allowed. Host-provided identity is prohibited when the effective policy is
`anywhere`, when a placement is reached through a wildcard rule, or when the current origin is not in
the host's exact-origin list. A compromised origin in one host integration can claim any unsigned
identifier in that host's namespace, so administrators should group origins only when they share the
same trust boundary.

### Conversation placements

```text
conversation_embed
- id
- organization_id
- conversation_id
- host_id nullable
- name
- locator
- status                         active | disabled
- allowed_origin_rules nullable  optional narrowing rules
- source_id nullable
- channel nullable
- created_by_user_id
- updated_by_user_id
- created_at
- updated_at
- disabled_at nullable
```

Organizations may create multiple named placements per conversation, for example “Main website” and
“Partner campaign.” Each receives its own locator, revocation boundary, attribution, and integration
snippet. A placement without a trusted host always uses Juno-managed anonymous continuity.

Required rules:

- The locator is random, URL-safe, globally unique, and never reused.
- Every record is scoped by trusted organization and conversation IDs.
- Resolve a host and fixed source within the trusted organization.
- A channel is bounded attribution text, never authorization.
- Mutations require `conversation:publish` and use optimistic concurrency.
- Policy, host, placement, disable, and locator-rotation actions append permanent private organization
  events without locators, external identifiers, URLs containing credentials, or resume tokens.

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

### Default Juno-managed continuity

The first release uses an opaque server-issued resume credential that is:

- cryptographically random;
- persisted only as a hash;
- scoped to organization, conversation, embed configuration, and parent origin;
- expiring and revocable;
- rotatable after use or suspicious activity; and
- never equal to a user, membership, participant, or source ID.

The versioned loader stores the opaque credential in the host's first-party `localStorage` and returns
it through the messaging handshake. The server resolves it to the canonical organization participant
before calling the existing participant repository. Use a namespaced key per placement and never
expose the participant ID. The loader must continue with frame-lifetime continuity when host storage
is unavailable.

Do not rotate a credential on every vote because that creates avoidable duplicate-tab races. Renew it
near expiry or after explicit placement/security rotation.

### Optional host-provided continuity

An exact-origin trusted host with `identity_mode = host_provided` may send an opaque stable
`externalSubject` during initialization. Juno stores a keyed digest, never the raw value, and maps:

```text
(organization_id, host_id, external_subject_digest) -> canonical participant_id
```

The mapping is reusable across that host's conversation placements. The subject must be bounded,
opaque, and must not be an email address or display name. It never appears in URLs, logs, organization
events, responses, or messages back to the host.

Because the browser-supplied subject is unsigned, this mode provides continuity only. It does not
prove a person's identity, grant private access, satisfy required authentication, or authorize any
Juno operation. A malicious user or compromised allowed host can claim another subject. Hosts that
need stronger guarantees require a separate signed identity design.

If no subject is supplied, storage is unavailable, or host-provided mode is not permitted for the
current exact origin, fall back to Juno-managed anonymous continuity.

The Storage Access API is not the baseline. Authenticated participation later uses top-level login
followed by a short-lived, origin-bound embed grant rather than exposing a Better Auth session to the
parent.

## Origin and browser enforcement

Every embed HTML response sets a route-specific header calculated from the effective organization,
host, and placement policy:

```text
Content-Security-Policy: frame-ancestors [effective normalized origin rules]
```

An intentional effective `anywhere` policy emits the corresponding unrestricted `frame-ancestors`
source. Disabled or invalid configurations return a non-embeddable response.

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
- Parent initialization may supply only locale, a Juno resume credential, and—when enabled for the
  exact trusted host—an opaque external subject.
- The parent cannot supply organization, participant, source, access-rule, card, next-state, progress,
  or cluster IDs.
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

Attribution uses the fixed source and channel from the placement, or no source when neither is
configured. The parent cannot choose or rewrite attribution.

The server resolves source values within the trusted organization and retains existing first-touch
semantics. Reloads and later messages cannot rewrite attribution. Votes, answers, and participant
statements continue snapshotting effective provenance through the participant repository.

Do not retain the full parent URL or query string. If host origin is retained for distribution
analytics, document it explicitly as limited metadata and exclude it from public responses and logs.

## Privacy and abuse

- Describe the pseudonymous relationship that embedding may create between Juno and the host.
- Scope Juno resume credentials to one conversation placement and origin to prevent cross-site
  tracking.
- Treat host-provided identity as pseudonymous, spoofable continuity unless a later signed protocol
  explicitly establishes stronger assurance.
- Disable host-provided identity for wildcard and unrestricted origins.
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

### 2. Publishing configuration

Add organization policy, origin-rule parsing, reusable host integrations, conversation placements,
fixed attribution, organization events, and immediate disablement/rotation.

### 3. Public anonymous iframe

Add CSP, a dedicated shell, canonical state/submission services, Juno-managed resume credentials, and
a canonical-page fallback. Support only public conversations without required authentication.

### 4. Versioned host loader

Publish an immutable, minimal loader with copyable markup, strict messaging, resize behavior,
first-party resume storage, multiple-embed support, and optional SRI metadata. This is not a general
component SDK.

### 5. Host-provided continuity

Add exact-origin host namespaces and keyed external-subject mappings. Keep this explicitly separate
from authentication and authorization.

### 6. Authenticated/private participation

Add top-level sign-in and short-lived origin-bound embed grants only after a separate security design.
Reauthorize membership and conversation access on every load and submission.

### 7. Advanced publishing

Consider signed host identity, host-specific presentation, and privacy-safe usage analytics.

## Validation

- Canonical and iframe submissions produce equivalent ledger records and next states.
- No selector, participant resolution, vote SQL, or analysis scheduling is duplicated in iframe code.
- Exact, multiple-origin, wildcard-subdomain, narrowed placement, disabled, and `anywhere` policies
  produce the expected `frame-ancestors` behavior.
- Wildcard rules never match the apex, sibling domains, public suffixes, or the wrong scheme/port.
- Organization policy, host, origin, placement, and locator changes apply immediately.
- Allowed origins never bypass authentication or private access.
- The supported anonymous flow works with third-party cookies blocked and degrades when host storage
  is unavailable.
- Resume credentials cannot cross organization, conversation, placement, or origin boundaries.
- Host subjects map consistently across placements for the same organization host but never across
  organizations or host namespaces.
- Host-provided identity is rejected for wildcard, unrestricted, unlisted, and disabled origins.
- Spoofing a host subject cannot grant authentication, membership, private access, or authorization.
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
src/lib/embed/origin-rules.ts
src/lib/embed/messages.ts
src/routes/embed/v1.js/+server.ts
src/routes/(org)/o/[organizationSlug]/(voting)/c/[conversationSlug]/conversation.remote.ts
src/routes/(org)/o/[organizationSlug]/c/[conversationSlug]/embed/[embedLocator]/
src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/
src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/
```

## Open decisions

- Which identifying card kinds are allowed in public embeds?
- What default and maximum lifetimes apply to Juno resume credentials?
- Should host origin be retained as distribution metadata beyond the active security binding?
- Which keyed-digest secret and rotation strategy owns external-subject mappings?
- When are signed host identity and authenticated/private embeds required?

## Related documents

- [Conversation voting](./conversation-voting.md)
- [Conversation administration](./conversation-administration.md)
- [Access control](./access-control.md)
- [OpenID Connect and SSO](./authentication-oidc.md)
- [Data exports](./data-exports.md)
