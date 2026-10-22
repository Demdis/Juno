# Iframe conversation voting

**Status:** Agreed conversation-level model, released in 0.1.21
**Last updated:** 2026-10-22
**Roadmap:** [Open platform capabilities](./platform-capabilities-roadmap.md)

An iframe is another presentation and identity-transport mode for the same participant conversation,
not a second voting product.

## Decision authority and release status

The [review decisions](./reviews/2026-10-17/DECISIONS.md) and
[ticket 22](./reviews/2026-10-17/tickets/22-remove-organization-embed-controls.md), together with
[ticket 16](./reviews/2026-10-17/tickets/16-iframe-domain-security.md) and
[ticket 17](./reviews/2026-10-17/tickets/17-iframe-source-and-description.md), supersede this
specification's earlier organization-policy/trusted-host setup model. Removing that setup does not
remove exact per-iframe domain authorization.

The conversation-level model (required exact domains, required source, optional description, and
retired organization embed setup) shipped in release 0.1.21. Current verification status is kept in
the [review ledger](./reviews/2026-10-17/LEDGER.md), not in this specification.

## Goals

- Let organizations place a conversation inside an explicitly approved external website.
- Preserve canonical access, participant, flow-card, vote, attribution, and analysis behavior.
- Create iframe placements within the conversation, without organization-wide enablement or a
  separate trusted-host/identity setup workflow.
- Require exact allowed HTTPS origins and an existing active source for each new placement.
- Preserve anonymous continuity without third-party cookies.
- Provide responsive, accessible rendering and a canonical-page fallback.
- Preserve existing placements and their historical restrictions during the transition.

## Non-goals

The agreed work does not provide:

- arbitrary embedding of normal Juno pages;
- unrestricted or wildcard-domain defaults for new placements;
- authenticated or private participation entirely inside an iframe;
- a React, Vue, or general web-component SDK;
- new trusted-host identity configuration or signed identity federation;
- parent access to votes, answers, participant IDs, or personalized results;
- using unsigned host identifiers as authentication or authorization;
- parent-controlled card selection or progress;
- parent scripts inside Juno's origin; or
- an iframe-specific participant, vote, or analysis model.

## Themis reference

The historical Themis implementation uses a host-side loader, stores a stable external identifier in
first-party `localStorage`, creates the iframe, and resizes it through `postMessage`. Juno adopts that
deployment pattern but not raw participant IDs in URLs, wildcard CORS, unrestricted framing, fixed
DOM IDs, permissive messaging, or referrer-based restrictions. Each Juno embed instance has a unique
frame identity and uses opaque credentials plus explicit origin authorization.

Reference paths:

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

Transport-specific identity handling may be factored into shared application services. Do not call
canonical page routes as internal APIs, copy participant-flow queries into embed routes, or add an
ad hoc REST vote endpoint where a remote function fits.

## Publishing model

### Conversation-level creation

An administrator with `conversation:publish` creates a placement in conversation distribution
settings. There is no organization-wide switch to enable first. A conversation without an explicitly
created placement has no usable iframe by default.

Each new placement has:

- a random, globally unique, URL-safe locator that is never reused;
- an optional description (stored as `name`, bounded to 200 characters);
- one or more explicit exact allowed HTTPS origins;
- a required existing active organization source;
- an optional bounded attribution channel;
- active/disabled status, optimistic-concurrency timestamps, and a security generation for revocation;
- its own copyable integration snippet.

There may be multiple placements per conversation, and descriptions need not be unique. The parent
cannot choose a source or change these rules through initialization messages.

### Exact allowed domains

New placement input normalizes bare domains or HTTPS origins to explicit origins, for example:

```text
example.org                 -> https://example.org
https://www.example.org     -> https://www.example.org
```

Enter the apex domain and each subdomain separately. Do not infer wildcard subdomain support.
Origins are scheme, hostname, and optional exact port only. Reject paths other than an optional root
slash, queries, fragments, credentials, opaque origins, `null`, wildcards, and non-HTTPS schemes.
The same normalized rules drive placement authorization and the browser framing policy.

### Legacy compatibility, not a second setup workflow

`conversation_embed_placement.authorization_mode` distinguishes `legacy` records from newly created
`conversation` records. New records require a source and nonempty exact origin rules, have no host
integration, and do not depend on an organization embedding policy.

Existing policies, host integrations, identity mappings, credentials, and placements remain stored.
Legacy placements retain their historical organization/host/placement policy intersection and
identity eligibility. An old organization policy is **not** a universal kill switch for new
conversation-mode placements. Conversely, retiring its setup UI must not broaden an old placement
or silently convert it to the new mode.

The historical organization embed-settings GET redirects to ordinary organization settings. Its
retired mutation actions authorize the caller and return 410; ordinary identity/name/logo settings,
Members, and Sources remain available. Do not delete historical records to remove those controls.

Legacy configurations that cannot satisfy the new editable form remain explicitly read-only.
Revocation must still work even when editing or reactivation is prohibited. Locator rotation must
revoke credentials without rewriting the old authorization configuration.

### Durable mutations

Every record and referenced source is scoped to trusted organization and conversation IDs. Each
mutation authorizes itself through the owning repository, uses optimistic concurrency, and appends
the appropriate permanent private organization event. Events must not expose locators, external
identifiers, credentials, resume tokens, or URLs containing those values. A channel is attribution,
never authorization.

Organization migration `0022_tired_rocket_raccoon` (released in 0.1.21) contains this schema and
preparatory report schema. Do not rewrite or split it.

## Routes and access

Administration:

```text
/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution
```

The runtime uses a dedicated route group, without inheriting administration or report behavior:

```text
/o/[organizationSlug]/c/[conversationSlug]/embed/[embedLocator]
```

| Conversation/configuration      | Behavior                                                                        |
| ------------------------------- | ------------------------------------------------------------------------------- |
| Public, authentication optional | Supported anonymous iframe participation                                        |
| Public, authentication required | Not eligible for anonymous embed participation; never downgrade the requirement |
| Private                         | Not supported by this anonymous transport                                       |
| Draft or archived               | Non-disclosing not-found behavior                                               |
| Closed                          | Canonical closed-conversation behavior                                          |
| No placement or disabled embed  | No embedded participation, without changing canonical access                    |
| Disallowed origin               | Browser framing is blocked and runtime origin checks do not grant participation |

An allowed origin is not a participant allowlist and never grants private access. A later
sign-in/private-embed handoff requires a separate security design; it is not implemented or
commissioned by retiring organization setup.

## Cookies and participant continuity

Assume third-party-cookie restrictions. Do not change normal Juno cookies to `SameSite=None`, require
the parent to read them, put identity/session tokens in iframe URLs, or create a separate iframe
participant type.

### Juno-managed continuity for new placements

Use an opaque server-issued resume credential that is cryptographically random, stored only as a
hash, scoped to organization/conversation/placement/parent origin, expiring and revocable, and never
equal to a user, membership, participant, or source ID.

The versioned loader stores it in the publisher's first-party `localStorage` under a namespaced
placement key and returns it through the handshake. The server resolves the canonical organization
participant before calling the participant repository. If storage is unavailable, retain
frame-lifetime continuity.

Do not rotate credentials on every vote: that creates duplicate-tab races. Renew near expiry or
after explicit placement/security rotation.

A page may repeat the same snippet. When several frames for one placement start without a stored
credential, the loader initializes the first and holds the others until it issues a credential (or
fails, is removed, or 15 seconds pass), so the visitor resumes as one participant rather than one per
frame. Frames for different placements keep separate credentials by design.

### Legacy host-provided continuity

Existing exact-origin trusted hosts may retain their historical `host_provided` continuity. This is
compatibility behavior, not a setup requirement or an option for new conversation-mode placements.
The historical mapping is:

```text
(organization_id, host_id, external_subject_digest) -> canonical participant_id
```

Store a keyed digest, never the raw subject. Subjects must be bounded and opaque, not email addresses
or display names, and must not appear in URLs, logs, events, responses, or messages back to the host.
Legacy eligibility still requires an explicitly approved exact host origin; wildcard/unrestricted
origins are not eligible. Unsigned subjects provide spoofable continuity only, never authentication,
membership, private access, or authorization. Fall back to Juno-managed continuity when unavailable.

The Storage Access API is not the baseline. Any future signed identity or authenticated handoff must
be separately designed and must not expose Better Auth sessions to the parent.

## Origin and browser enforcement

For a new placement, calculate `frame-ancestors` from that placement's exact normalized origins:

```text
Content-Security-Policy: frame-ancestors https://example.org https://www.example.org
```

Only legacy placements continue calculating the effective intersection of organization, host, and
placement rules, including their historical wildcard/anywhere semantics. Do not offer those broader
policies as defaults for new placements.

- Resolve the active placement before constructing the policy.
- Do not send conflicting `X-Frame-Options` on the embed route.
- Keep ordinary Juno routes non-embeddable with `frame-ancestors 'self'` or `'none'`.
- Apply disablement and permitted-origin changes immediately; do not share-cache embed HTML.
- Treat `Referer`, `Origin`, and `Sec-Fetch-*` as defense in depth, not the sole authority.
- Recheck placement status, source eligibility, and conversation access on every state load/mutation.

CSP controls framing; repository authorization remains the data-security boundary.

## Parent-frame messaging

The versioned protocol supports:

```text
juno.embed.ready
juno.embed.initialize
juno.embed.resize
juno.embed.navigate
juno.embed.completed
juno.embed.resume-issued
juno.embed.error
```

Every message includes `protocol: "juno-conversation-embed/v1"`, `embedLocator`, and
`frameInstanceId`.

- Both sides validate exact `event.origin`, `event.source`, protocol, locator, instance, kind, and
  payload schema.
- Use exact `targetOrigin`, never `"*"`; reject unsupported kinds or invalid/excess payload fields.
- New-placement initialization supplies only locale and a Juno resume credential. External subjects
  are relevant only to eligible historical host integrations.
- Parent input cannot select organization, participant, source, access rules, cards, next state,
  progress, or cluster IDs.
- Never send votes, answers, free text, email-card values, participant identifiers, account data,
  source IDs, or personalized cluster membership to the parent.
- Navigation requests are limited to documented top-level Juno destinations.

## Responsive and accessible rendering

Render reduced chrome around the existing voting components while preserving semantic labels,
keyboard order, focus visibility, dialogs, reduced-motion behavior, and language selection.
`ResizeObserver` emits throttled numeric height updates after content, font, dialog, validation, and
language changes. Bound accepted heights and reject negative, non-finite, or unreasonable values.
Retain a documented minimum height/internal scrolling when messaging is unavailable.

Use safe top-level navigation for external links and include an accessible canonical-conversation
fallback. The fallback retains the placement's source/channel attribution without leaking identity
or resume credentials.

## Attribution, privacy, and abuse

New placements require a fixed active source; channel is optional. Legacy placements may retain their
historical absent-source configuration. Resolve attribution in the trusted organization and retain
existing first-touch semantics. Reloads/messages cannot rewrite it. Votes, answers, and participant
statements continue snapshotting effective provenance through the participant repository.

- Do not retain full parent URLs or query strings. Any retained host-origin analytics require an
  explicit limited-metadata decision and must not leak into public responses or logs.
- Scope resume credentials to one placement and origin to prevent cross-site tracking.
- Preserve idempotency, rapid-voting protection, request limits, and immediate credential revocation.
- Never log credentials, answers, free text, raw parent URLs, or external IDs.
- Do not execute publisher branding/analytics scripts inside the Juno origin.
- Do not expose identity-bearing points or personalized results to the parent.
- Resolve identifying-card launch policy separately; setup simplification does not authorize new
  disclosure of email, long-text, or statement data.

## Versioned loader and cache migration

Newly generated integration snippets load **`/embed/v2.js`**, which includes the generated-script
mounting fix. Loader asset revision `v2` is independent of the unchanged
`juno-conversation-embed/v1` message protocol, `window.JunoEmbed.mount` API, and v1 resume-storage
namespace. The legacy `/embed/v1.js` endpoint remains available for backwards compatibility.

Both asset URLs use `Cache-Control: public, max-age=31536000, immutable`. Existing installed snippets
that still reference `/embed/v1.js` must be recopied from distribution settings, or have their script
URL updated to `/embed/v2.js`, to reliably receive the fix. A browser with a fresh cached v1 response
can continue using that old body without contacting the server; changing server response headers
or the body at the v1 URL does not purge an already-fresh browser cache. Future loader body revisions
must likewise use a new asset URL rather than relying on an immutable URL being refetched.
Both URLs serve the current loader body to browsers without a fresh cached copy, so non-critical
improvements (such as the repeated-snippet credential queue) reach new visitors at the existing URL;
cached visitors keep the previous behavior until their cache expires.

## Validation and remaining acceptance

Local focused tests and mounted smoke checks are bounded evidence, not blanket completion of this
list:

- Create a new iframe without an organization policy/host; no-placement conversations stay denied.
- Require explicit exact domains and active source; apex/subdomain, scheme, and port match exactly.
- Validate generated snippets on an allowed HTTPS publisher, including multiple frames, vote/next
  state, reload continuity, mobile sizing, and attributed canonical fallback.
- Block unauthorized origins; verify disablement/rotation against previously usable placements.
- Preserve old snippet compatibility and legacy policy/host restrictions; do not broaden old records.
- Keep ordinary organization settings, Members, and Sources usable after retiring embed setup.
- Keep private/auth-required conversations ineligible for anonymous embeds.
- Preserve canonical ledger records, next state, first-touch attribution, idempotency, and replay rules.
- Prevent credentials crossing organization, conversation, placement, origin, or security generation.
- Keep legacy subject namespaces isolated and never treat them as authentication.
- Reject wrong-origin/window/protocol/locator/instance messages and malformed payloads.
- Exercise storage denial, duplicate tabs, all card layouts, dialogs, locale changes, and completion.
- Exclude sensitive values from parent messages, logs, URLs, and public errors.
- Review migration compatibility and verify the assembled release on staging before promotion.

## Implementation boundaries

```text
src/lib/server/conversation-participation.ts
src/lib/server/repositories/participant-conversation.ts
src/lib/server/repositories/participant-conversation-embeds.ts
src/lib/server/repositories/conversation-embeds.ts
src/lib/server/repositories/request-organizations.ts
src/lib/server/db/organization/conversation-embeds.schema.ts
src/lib/embed/origin-rules.ts
src/lib/embed/placement-origins.ts
src/lib/embed/messages.ts
src/routes/embed/v1.js/+server.ts  # legacy asset URL
src/routes/embed/v2.js/+server.ts  # generated snippets
src/routes/(org)/o/[organizationSlug]/(embed)/c/[conversationSlug]/embed/[embedLocator]/
src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/  # retired, authorized compatibility routes
src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/
```

## Open decisions, not added scope

- Identifying card kinds permitted in public embeds.
- Default/maximum resume-credential lifetimes and legacy keyed-digest rotation strategy.
- Host-origin retention beyond the active security binding.
- Whether future signed identity or authenticated/private embeds are required; they need a separate
  approved security design, not restoration of the retired setup workflow.

## Related documents

- [Review decisions](./reviews/2026-10-17/DECISIONS.md)
- [Conversation voting](./conversation-voting.md)
- [Conversation administration](./conversation-administration.md)
- [Access control](./access-control.md)
- [OpenID Connect and SSO](./authentication-oidc.md)
- [Data exports](./data-exports.md)
