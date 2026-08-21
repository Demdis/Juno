# Identity, profile, sources, and ambassadors — planning notes

**Status:** Product decisions reviewed
**Design deadline:** 14 September

## What already exists

- Public conversations support anonymous participation and can optionally require authentication.
- Signed-in and anonymous participation are separate today; the documented merge policy exists, but the merge flow is not implemented.
- Account settings already support name, email display, and avatar.
- Participation history, sources, channels, and ambassadors are not implemented.
- Sources and first-touch attribution are already partly specified in `conversation-administration.md`, but have no schema or UI yet.
- Conversation-scoped viewer/moderator grants exist. Organization invitations do not yet exist.

## Recommended product model

- **Authentication and anonymity are separate:** opening a conversation creates the participant, while signing in later links that activity to the account. Users have one account name; there is no separate nickname.
- **Source = who brought the participant** (for example a news publication or ambassador). Sources belong to an organization, can be reused across its conversations, and may have one note and free-form tags.
- **Channel = arbitrary optional text describing where a particular conversation link was distributed**. It is not a reusable entity or fixed taxonomy.
- An ambassador’s first assignment in an organization creates their organization source tagged `ambassador`; later conversation assignments reuse it.
- Conversation URLs carry an optional source slug and optional channel value as query parameters.

## Work packages

### 1. Configurable sign-in card and automatic activity merge — L

1. Add a new sign-in flow-card kind using the existing card configuration, placement, preview, selection, and rendering system.
2. For anonymous participants, render **Sign in**, **Create account**, and **Skip** actions. Skip acknowledges the card and continues anonymously. If already signed in, the server skips the card automatically.
3. Preserve a validated conversation return URL through sign-in, registration, email verification, and links between those screens.
4. After successful authentication, return to the conversation and automatically merge the anonymous participant into the account participant without a confirmation screen.
5. Apply the existing merge policy: preserve all non-conflicting activity; when both identities voted on the same statement, keep the account vote and retain the anonymous vote as an invalidated audit record.
6. Apply the same destination-wins rule to duplicate flow-card answers and conversation first-touch attribution. Account data wins conflicts, anonymous data fills missing data, and superseded activity remains retained for audit.
7. Make the merge durable, idempotent, organization-scoped, and responsible for required analysis recomputation.
8. Do not rewrite authorship of statements submitted before sign-in. Statements submitted afterward are linked to the signed-in account participant. Public statement anonymity remains unchanged.
9. Add card skip, redirect, merge-conflict, retry, multi-organization, and already-signed-in tests.

This replaces the older documented requirement for a merge-preview confirmation screen; update `product-decisions.md` and `conversation-voting.md` when implementation starts.

### 2. Participation history MVP — S

1. Add a simple **My conversations** list to `/account`.
2. Show only organization, conversation title, and current conversation status such as open or closed.
3. Make each item link directly to the conversation.
4. Add privacy and tenant-isolation tests.

Keep this version to the conversation list and links. Do not add progress, votes, groups, or a separate detail page. The existing account name remains the only user name.

### 3. Organization sources and optional channels — L

1. Add organization-scoped sources with a name, one editable note text field, active/disabled state, and free-form tags. Generate an organization-unique slug from the name at creation, add a collision suffix when needed, and keep the slug stable after renaming.
2. Extend the existing organization ACL with one resource: `source: ['read', 'edit']`. `edit` covers create, update, note/tags, enable, and disable.
3. Give owners/admins `source:read` and `source:edit`; give moderators/viewers `source:read` only; give participants neither. Enforce this in the request-bound repository, not only the UI.
4. Extend the append-only organization event ledger with typed private source events: source created, source updated, source enabled, source disabled, and source note updated. The note event’s before/after text covers both adding and editing the single note field. Write each event atomically with its source mutation.
5. Support both manually created sources such as news publications and automatically created ambassador sources. Ambassador sources receive the ordinary free-form `ambassador` tag.
6. Add organization-admin source management: list/search/filter, create, edit the note and tags, enable, and disable. Source management does not generate conversation links.
7. Build a reusable conversation-link component that can be adapted later for ambassador links. It selects an organization source, accepts an arbitrary optional channel string, and copies the conversation URL with both query parameters.
8. Offer Instagram, Facebook, email, and QR code only as suggestions that fill the channel text input. Do not create channel records, enforce a taxonomy, require a channel, or pre-generate anything.
9. Store first-touch attribution in a conversation-participation association keyed by organization, conversation, and participant—not on the organization-wide participant itself. An existing participant entering a new conversation gets that conversation association; later links do not replace it.
10. Snapshot the associated source and channel when accepting votes, flow-card submissions, and participant-submitted statements.
11. If a source slug is missing, unknown, or disabled, ignore it and continue the conversation without source attribution.
12. Add focused ACL/event and attribution tests covering allowed and denied roles, atomic history, organization isolation, ignored source slugs, first-touch behavior, arbitrary optional channels, participant merging, and submission snapshots.

No source/channel analytics pages, channel-performance UI, direct/no-source totals, link expiry, or QR generation are included in this slice. The data can support those pages later. Source and channel parameters attribute traffic only; they never grant conversation access.

This changes the current `conversation-administration.md` draft from conversation-owned sources with opaque references to reusable organization-owned sources with generated slugs. Reconcile that document when implementation starts.

### 4. Ambassador assignments, invitations, and dashboard — XL

#### Model and authorization

1. Model ambassador access as a separate conversation-assignment table, not an exclusive organization role. An ambassador remains an organization member and may independently also be an owner, admin, moderator, viewer, or participant.
2. Scope each assignment by organization, conversation, and member, with one assignment per member per conversation. Keep a unique organization-member-to-source association so concurrent or later assignments always reuse that ambassador’s source. Track active/revoked status, inviter, invitation, and accepted/revoked timestamps.
3. Add `ambassadorAssignment: ['manage']` to the organization ACL for owners/admins only. Enforce invitation management and ambassador reads in a dedicated request-bound ambassador repository.
4. An active assignment grants only the assigned conversation’s Ambassador overview and own-source statistics. Permissions combine: existing organization roles and conversation grants independently add their normal administration tabs and actions.
5. Support the same account being an ambassador in multiple conversations and organizations without sharing memberships, assignments, or source data across organizations.

#### Invitation and acceptance

6. Owners/admins create a shared, conversation-specific ambassador invitation link instead of directly assigning a member. Store a hash of its long random token, expiry, active/revoked state, creator, and conversation in a separate invitation-link table. Keep v1 simple with a fixed seven-day expiry.
7. The link is not tied to an email or user and may be accepted by multiple people until it expires or is revoked. Each member can accept it idempotently only once for that conversation; one acceptance does not consume or disable the shared link.
8. Opening the link requires sign-in or registration with a validated callback back to the invitation. An already signed-in user goes directly to a simple confirmation page naming the inviter, organization, and conversation, with **Accept** and **Decline**.
9. Declining does not mutate or disable the shared link. Accepting is atomic: if needed, add the user to the organization with the basic participant role; otherwise preserve all current roles.
10. Create the conversation ambassador assignment and create or reuse that member’s organization ambassador source, tagged `ambassador`. Associate the assignment with that source, then redirect to the conversation’s Ambassador overview.
11. Support active, expired, and revoked invitation links; many acceptance records; active and revoked assignments; existing and new accounts; retries; concurrency; and audited organization events.

#### Ambassador conversation view

12. Add an **Ambassador overview** tab inside the existing organization conversation-administration area. Show it to active ambassadors; render every other tab normally from the user’s combined permissions.
13. Show basic overall conversation totals: participants, valid votes, and participant-submitted statements.
14. Show the same three totals for the ambassador’s source: first-touch participants, source-snapshotted valid votes, and source-snapshotted participant statements.
15. Provide the reusable link builder with the ambassador source fixed and automatically included. The ambassador may optionally enter arbitrary channel text, then copy the URL; they cannot select another source.
16. Link to the ordinary public report when it is publicly available. Custom/private reports and predefined report buttons are deferred.
17. Revoking an assignment removes the Ambassador overview but does not disable the source, rewrite historical attribution, or invalidate previously copied URLs. Links are generated URLs, not stored link records.

Add repository, ACL, shared-link multi-acceptance, idempotency/concurrency, expiry/revocation, callback, cross-organization, dashboard-scope, source-count, and audit-event tests. No configurable ambassador dashboards, custom reports, exports, channel analytics, or minimum-count suppression are included in this first version.

## Suggested order

1. Finalize participant, profile, source, and ambassador screen designs from these decisions.
2. Implement the configurable sign-in card, callback URLs, and automatic activity merge.
3. Implement the simple participation history.
4. Implement source management, conversation-link building, and source/channel attribution.
5. Implement ambassador invitation links, assignments, membership acceptance, and the Ambassador overview.
