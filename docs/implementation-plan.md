# Implementation plan

**Status:** Active
**Last updated:** 2026-08-19
**Current focus:** Conversation administration, analysis execution, dynamic cohort planning, and open platform capabilities

This is Juno's sole running implementation checklist. Before adding an unchecked item, verify that the
work is not already implemented and that the requirement is not already represented elsewhere in this
file. Update it when work is completed, added, removed, or reordered. Product behavior and required
validation belong in
[product-decisions.md](./product-decisions.md); route and context decisions belong in
[routing.md](./routing.md).

## 1. Foundation

- [x] Configure SvelteKit for the Node adapter.
- [x] Configure Better Auth with email/password and anonymous users.
- [x] Separate control-plane and organization-data databases.
- [x] Define the initial control and organization schemas.
- [x] Produce one baseline migration for each database.
- [x] Provide and verify repeatable local migration commands for both databases.
- [x] Add organization ACL roles: `owner`, `admin`, `moderator`, `viewer`, and `participant`.
- [x] Add Better Auth's global admin plugin and the `platformAdmin` role.
- [x] Disable direct self-service organization creation.
- [x] Record product, routing, active-organization, and participant-identity decisions.
- [x] Report unexpected client and server errors to Sentry for the staging environment.

## 2. Routing and context

- [x] Record Svelte 5 and SvelteKit implementation conventions.
- [x] Move the current landing page under `(public)`.
- [x] Add the `(auth)`, `(account)`, `(org)`, and `(platform)` route-group layouts.
- [x] Add shared authorization boundaries for authenticated/permanent accounts, organization
      administration, platform administration, and conversation participation.
- [x] Resolve `/o/[organizationSlug]` to a trusted organization ID in the organization layout.
- [x] Add the organization-admin boundary at `/o/[organizationSlug]/admin`.
- [x] Add the platform-admin boundary at `/admin`.
- [x] Enforce authorization inside request-bound repositories, actions, remote functions, and
      endpoints rather than relying only on layout execution.
- [ ] Complete the route-level authorization test matrix covering anonymous, ordinary,
      organization-admin, conversation-grant, and platform-admin requests.

## 3. Authentication and account management

- [x] Implement minimum sign-up and sign-in pages with SvelteKit form actions.
- [x] Atomically claim the first permanent account that authenticates as the verified root platform
      administrator.
- [x] Add Resend-backed email verification and password-recovery screens.
- [ ] Add sign-out to the authenticated account shell.
- [ ] Add authenticated account settings.
- [ ] Add an account organization list with the user's memberships and roles.
- [x] Implement explicit active-organization selection through Better Auth in organization
      administration.
- [ ] Automatically select the only valid organization when a user has exactly one membership.
- [ ] Clear an invalid active organization after membership removal.
- [ ] Confirm that opening a voting link does not change the active management organization.

## 4. Organization registration and platform review

- [x] Define durable organization-registration request state.
- [x] Implement resumable approval and rejection services.
- [x] Provision the Better Auth organization, initial owner, and organization-data root on approval.
- [x] Add the authenticated organization-application form.
- [x] Add platform-admin application listing and detail pages.
- [x] Add approve and reject actions with review notes.
- [ ] Surface provisioning failures and add an explicit safe retry action.
- [ ] Add end-to-end tests proving that approval creates exactly one organization, owner membership,
      organization-state row, and audit event.
- [ ] Add recovery tests for failures between control and organization database writes.

## 5. Organization administration

- [x] Add the organization-admin shell and navigation.
- [ ] Implement organization-level settings permitted by the current schema.
- [x] Implement membership listing and assignable role changes.
- [ ] Implement membership invitations and removal.
- [ ] Complete and verify the ACL matrix for every organization-admin action.
- [ ] Detach organization participants safely when memberships are removed.
- [ ] Audit invitation, role, removal, detachment, and organization-settings mutations.

## 6. Conversations, statements, and provenance

- [x] Add request-bound tenant-scoped conversation administration repositories.
- [x] Implement permission-checked, concurrent-safe draft, open, closed, reopen, and return-to-draft
      conversation transitions with atomic organization events.
- [ ] Add and verify the terminal conversation archival transition.
- [ ] Complete and verify statement creation, ordering, moderation, publishing, denial, and archival.
- [x] Implement public listed, public unlisted, and private conversation access checks.
- [x] Add the organization-admin conversation and statement screens.
- [x] Add the public organization and conversation routes.
- [ ] Complete cross-organization isolation tests for every repository and route boundary.

### 6.1 Analysis provenance prerequisites

- [ ] Implement conversation sources, generated references, active/disabled state, and source
      administration.
- [ ] Persist first-touch participant source attribution and immutable submission-time source
      provenance.
- [ ] Implement imported external participants, selected metadata retention, validation, and repeated
      import behavior.
- [ ] Implement conversation-specific personal links, atomic pairing, conflict handling, audited reset,
      and participant-merge integration.
- [ ] Define metadata field types and sensitivity classifications that cohort filters may use.
- [ ] Verify that raw source references, imported IDs, metadata, and personal-link tokens cannot leak
      through participant APIs, logs, events, or cross-tenant queries.

## 7. Participation and immutable voting

- [ ] Verify that anonymous Better Auth users are created only when participation begins.
- [x] Find or lazily create the current user's organization membership without administrative
      privileges.
- [x] Find or lazily create the participant by `(organizationId, membershipId)`.
- [x] Reuse that participant across conversations in the same organization.
- [ ] Add an explicit test proving that the same user receives a different participant in every other
      organization.
- [x] Implement idempotent immutable vote and card submission.
- [x] Advance conversation vote and analysis-input versions atomically with accepted votes.
- [ ] Complete participant conversation-history privacy and tenant-isolation verification.
- [ ] Verify that participants can see eligible participation history without receiving organization
      administration data.
- [x] Add voting UI states for unseen, accepted, replayed/idempotent, closed, stale, and unauthorized
      submissions.
- [ ] Complete the tenant, replay, retry, and multi-organization participant-selection test matrix.

## 8. Anonymous-account linking

- [ ] Implement merge preview across all affected organizations.
- [ ] Show organizations, conversations, preserved votes, and duplicate votes before confirmation.
- [ ] Require explicit confirmation when the destination account already has participation.
- [ ] Preserve destination memberships and roles without privilege escalation.
- [ ] Merge organization participants independently for each organization.
- [ ] Preserve non-overlapping votes and invalidate duplicate anonymous votes without deleting them.
- [ ] Make merge execution resumable and idempotent.
- [ ] Schedule clustering recomputation for conversations whose effective votes changed.
- [ ] Delete or retire the anonymous identity only after every organization merge succeeds.
- [ ] Complete every linking validation in the product-decision register.

## 9. Analysis and clustering

Canonical persistence, vote-window coalescing, local Hatchet Lite, post-commit dispatch, and the
Python analysis worker are implemented locally. Python loads a vote-version cutoff from organization
Postgres and writes artifact documents, projections, and publication state there. Production Hatchet
and result UI remain pending. Dynamic draft and saved cohort analysis is planned in
[cohort-analysis.md](./cohort-analysis.md); no cohort persistence, repository, worker path, or UI is
implemented yet.

### 9.1 Shared execution foundation

- [x] Add versioned canonical analysis-job, result, algorithm, artifact, and projection metadata.
- [x] Implement canonical conversation-level vote-change coalescing.
- [ ] Finalize purpose-aware canonical/cohort job identities, run-specification hashes, manifests,
      artifact keys, and publication constraints.
- [x] Provision local Hatchet Lite on the shared Compose Postgres instance (`juno_hatchet`).
- [ ] Provision production asset storage and separate dispatch, worker, reconciliation, and operator
      credentials.
- [x] Implement local post-commit Hatchet dispatch and Python reconciliation of pending windows.
- [x] Python loads the vote-version cutoff, runs Themis, and writes jobs, artifact documents,
      projections, and publication.
- [x] Record `insufficient-data` and `failed` jobs without moving the publication pointer.
- [ ] Harden retries, cancellation, and terminal-state repair for stuck `running` jobs.
- [ ] Regression-test Themis numerical output against preserved fixtures.
- [ ] Result UI / participant display of published clusters.
- [ ] Ensure participant merges advance analysis input and request canonical recomputation.
- [ ] Switch participant reads fully to canonical result-scoped publications and remove prototype live
      cluster tables only after publication is proven.

### 9.2 Dynamic and saved cohort analysis

- [ ] Implement authoritative source attribution and imported-participant prerequisites for the
      corresponding filter dimensions.
- [ ] Add durable draft/saved definitions, immutable revisions, explicit runs, cohort publication,
      retention, and cleanup metadata.
- [ ] Add strict versioned filter and algorithm-option contracts with stable normalization and hashes.
- [ ] Add request-bound cohort repositories, precise ACL enforcement, audit events, suppression, and
      privacy-safe result DTOs.
- [ ] Add `/o/[organizationSlug]/admin/analysis`, builder, run detail, saved-analysis detail, history,
      status, save, refresh, archive, and cleanup pages.
- [ ] Dispatch explicit cohort runs immediately through Hatchet without using the canonical
      five-second request window.
- [ ] Add manual refresh and latest-successful-result compare-and-set behavior.
- [ ] Add bounded automatic refresh policies, dependency dirtying, due-slot reconciliation, backoff,
      quotas, and overlap handling.
- [ ] Verify that no cohort result can affect `conversation_analysis_publication` or participant
      statement selection.

### 9.3 Analysis verification and release gates

- [ ] Apply the analysis migrations to fresh and representative upgraded organization databases and
      verify all purpose-shape, tenant, publication, and uniqueness constraints.
- [ ] Add shared TypeScript/Python fixtures proving filter, option, manifest, and result-contract
      compatibility, stable canonical hashes, and rejection of unknown versions or fields.
- [ ] Add Themis numerical regression fixtures plus deterministic automatic and fixed-cluster-count
      output tests.
- [ ] Test dispatch loss, duplicate delivery, lease expiry, stale fencing capabilities, worker death,
      retry, cancellation, checksum mismatch, partial staging, and terminal callback repair.
- [ ] Test that failed and insufficient-data cohort runs cannot replace the latest successful result.
- [ ] Test organization, conversation, source, imported-record, definition, run, artifact, and result
      isolation with positive and negative ACL cases.
- [ ] Test minimum cohort/cluster suppression and prove that `analysis:read` without
      `participantData:read` cannot reveal imported metadata or exact participant assignments.
- [ ] Add end-to-end coverage for estimate, immediate run, reload while running, every terminal state,
      save, edit, manual refresh, automatic policy, archive, and cleanup.
- [ ] Add an end-to-end regression proving cohort execution cannot change canonical publication or
      participant statement selection.
- [ ] Validate maximum supported matrices, concurrent-organization quotas, projection batch sizes,
      refresh storms, artifact growth, and cleanup throughput.
- [ ] Add analysis dashboards, alerts, retention/orphan reconciliation schedules, backup coverage,
      operator runbooks, and staged rollout controls before general availability.

## 10. Operational readiness

- [ ] Complete structured audit and operational-logging coverage for every sensitive workflow.
- [x] Add initial rapid-voting abuse detection and invalidation.
- [ ] Add authentication rate limits and complete voting abuse/rate-limit policy.
- [ ] Define retention and cleanup policies for anonymous users and detached participants.
- [ ] Add backup, migration, and partial-provisioning recovery runbooks.
- [ ] Add accessibility coverage for authentication, voting, and administration flows.
- [ ] Add representative end-to-end tests for each role and conversation access mode.
- [ ] Validate PostgreSQL write behavior and clustering throughput with realistic load tests.
- [ ] Define staging bootstrap and platform-administrator rotation procedures.

## 11. Development tooling

- [x] Add a production-inaccessible `/__dev` route boundary.
- [x] Add `/__dev/users` for inspecting development users and their auth, role, organization,
      membership, participant, and session state.
- [x] Add a development-only login endpoint that selects a user by email or ID and issues a genuine
      Better Auth session; never forge cookies or require the selected user's password.
- [x] Audit development logins and make their elevated origin visible in inspected session state.
- [x] Make the development gate fail closed outside an explicitly enabled local environment.
- [x] Track deployed-environment checks for disabled development routes in the dedicated
      [post-deployment checklist](./post-deployment-checklist.md).

## 12. Logging and application CLI

- [x] Integrate evlog's SvelteKit request-wide events with the existing Better Auth hook.
- [x] Add structured errors and automatic request, user, organization, route, status, and duration
      context with secret redaction.
- [x] Add browser logging and a rate-limited server ingest path for selected client events.
- [ ] Choose a durable development and deployed log drain for the Node server.
- [x] Define the current versioned development CLI command surface and NDJSON log output.
- [x] Add `dev-cli auth login`, `status`, and `clear`; verify sessions against Better Auth, revoke
      replaced sessions, and persist local cookie state atomically with owner-only permissions.
- [x] Add `dev-cli browser` as an `agent-browser` passthrough with the current server URL, saved auth
      state, and one worktree-scoped browser session injected automatically.
- [x] Reset the worktree browser session whenever the CLI identity changes so cookies and browser
      storage cannot leak between development users.
- [x] Add `dev-cli logs` with service, source, level, request, user, organization, route, and time filters.
- [x] Add CLI auth-state inspection without exposing session tokens or credential material.
- [ ] Add safe control and organization database inspection commands.
- [ ] Add explicit confirmation and environment targeting for every mutating CLI command.

## 13. Organization-admin Paper fidelity

The web implementation remains tracked in the sections above. This section tracks the separate work of
keeping the `Organization Admin` page in the Paper file `Juno / Themis 3.0 — Screen map v0.1`
faithful to the running local routes. An artboard is complete only after it has been compared with a
local browser screenshot using realistic fixture content, the correct navigation state, and the exact
route layout and controls. The existing Paper coverage tracker records the first two routes as verified;
the remaining artboards exist but still require that comparison.

- [x] Verify `/o/[organizationSlug]/admin` — Overview.
- [x] Verify `/o/[organizationSlug]/admin/conversations` — Conversations.
- [ ] Verify `/o/[organizationSlug]/admin/conversations/new` — New conversation.
- [ ] Verify `/o/[organizationSlug]/admin/members` — Members.
- [ ] Verify `/o/[organizationSlug]/admin/settings` — Settings.
- [ ] Verify `/o/[organizationSlug]/admin/conversations/[conversationSlug]` — Conversation overview.
- [ ] Verify `/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings` — Conversation
      settings.
- [ ] Verify `/o/[organizationSlug]/admin/conversations/[conversationSlug]/access` — Conversation
      access.
- [ ] Verify `/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements` — Statements.
- [ ] Verify `/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new` — New
      statement.
- [ ] Verify `/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/[statementId]` —
      Edit statement.
- [ ] Verify `/o/[organizationSlug]/admin/conversations/[conversationSlug]/flow` — Voting flow.
- [ ] Verify `/o/[organizationSlug]/admin/conversations/[conversationSlug]/flow/new` — New flow card.
- [ ] Verify
      `/o/[organizationSlug]/admin/conversations/[conversationSlug]/flow/[flowCardId]` — Edit flow card.
- [ ] Verify `/o/[organizationSlug]/admin/conversations/[conversationSlug]/report` — Report.

## 14. Organization admin polish

Recorded locally and not started. Implement one item at a time from
[organization-admin-polish.md](./organization-admin-polish.md). Do not mix this work into the
in-progress schema, auth, or avatar changes already in the worktree.

- [x] Swap voting controls to Agree, Skip, Disagree.
- [x] Fix selected/highlight contrast on the organization admin dashboard.
- [x] Add small dashboard actions for create conversation and see all conversations, plus a draft/open list.
- [x] Show participant count on the conversation overview stat cards.
- [x] Add participants to the activity chart and let the administrator choose the visible metric.
- [x] Add hardcoded typed rejection reasons and keep Other as free text.
- [x] Preview special cards in the create/edit form from the current input.

## 15. Open platform capabilities

The shared roadmap is [platform-capabilities-roadmap.md](./platform-capabilities-roadmap.md). Detailed
product and engineering boundaries are defined in
[authentication-oidc.md](./authentication-oidc.md),
[conversation-iframe-voting.md](./conversation-iframe-voting.md), and
[data-exports.md](./data-exports.md).

### 15.1 OpenID Connect

- [ ] Approve the first provider, account-admission policy, trusted exact-email linking policy, and
      recovery path.
- [ ] Add one deployment-configured Better Auth generic OIDC provider behind a disabled-by-default
      setting, with PKCE, validated UserInfo, encrypted tokens, and safe redirects.
- [ ] Add sign-in UI and verify that OIDC creates no organization or platform authority.
- [ ] Add explicit account link/unlink lifecycle only after the login path is proven.
- [ ] Design organization-specific SSO and SCIM separately from the deployment-wide provider.

### 15.2 Iframe conversation voting

- [ ] Approve identifying-card, credential-lifetime, and retained-host-metadata policies.
- [x] Reuse canonical participant selection, state, submission, attribution, and vote persistence
      without duplicating the participant conversation repository.
- [x] Add organization embedding policy, multiple exact/subdomain origins, optional unrestricted
      public embedding, reusable host integrations, and named conversation placements.
- [x] Add dedicated CSP and public anonymous iframe rendering for conversations that do not require
      authentication.
- [x] Add a versioned origin-checked host loader with strict messaging, resizing, multiple-embed
      support, and first-party persistence of origin-scoped opaque resume credentials.
- [x] Add optional opaque host-provided continuity for exact trusted origins without treating it as
      authentication or authorization.
- [x] Verify allowed and denied origins, live policy/placement disablement, canonical vote
      persistence, resume continuity without cookies, message isolation, resizing, and exact-origin
      host continuity in a separate-origin Chromium browser test.
- [ ] Design authenticated/private iframe grants only after top-level authentication handoff is
      verified.

### 15.3 Data exports

- [ ] Approve export classifications, research/identity permission names, package retention, and
      treatment of free-text and email answers.
- [x] Add privacy-safe aggregate canonical-analysis JSON and statement CSV downloads for callers
      with conversation-scoped `report:read` (viewer or higher).
- [ ] Add an asynchronous, versioned, pseudonymous single-conversation research ZIP with manifest,
      schemas, checksums, cutoffs, invalidations, provenance, and canonical analysis output.
- [ ] Add private object retention/cleanup, current-permission download checks, and export audit
      events.
- [ ] Defer identity-bearing participant exports until recent authentication, explicit purpose,
      retention, and data-subject policies are complete.

## Deferred product decisions

These remain tracked in [product-decisions.md](./product-decisions.md) and should be moved into an
implementation milestone only when needed:

- dynamic organization-defined roles;
- explicit participation recovery after leaving and rejoining;
- multilingual conversation and statement storage;
- participant metadata conflict handling; and
- final anonymous-user and detached-participant retention periods.
