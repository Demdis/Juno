# Implementation plan

**Status:** Active
**Last updated:** 2026-08-14
**Current focus:** Development user inspection and impersonation

This is Juno's running implementation checklist. Update it when work is completed, added, removed, or
reordered. Product behavior and required validation belong in
[product-decisions.md](./product-decisions.md); route and context decisions belong in
[routing.md](./routing.md).

## 1. Foundation

- [x] Configure SvelteKit for Cloudflare Workers.
- [x] Configure Better Auth with email/password and anonymous users.
- [x] Separate control-plane and organization-data D1 bindings.
- [x] Define the initial control and organization schemas.
- [x] Produce one baseline migration for each database.
- [x] Apply both baselines to clean local D1 databases.
- [x] Add organization ACL roles: `owner`, `admin`, `editor`, `analyst`, and `participant`.
- [x] Add Better Auth's global admin plugin and the `platformAdmin` role.
- [x] Disable direct self-service organization creation.
- [x] Record product, routing, active-organization, and participant-identity decisions.

## 2. Routing and context

- [x] Record Svelte 5 and SvelteKit implementation conventions.
- [x] Move the current landing page under `(public)`.
- [ ] Add the `(auth)`, `(account)`, `(org)`, and `(platform)` route-group layouts.
- [ ] Add shared server guards for authenticated users, permanent users, organization context, and
      platform administrators.
- [ ] Resolve `/o/[organizationSlug]` to a trusted organization ID in the organization layout.
- [ ] Add an organization context provider for descendant Svelte components.
- [ ] Add the organization-admin boundary at `/o/[organizationSlug]/admin`.
- [ ] Add the platform-admin boundary at `/admin`.
- [ ] Ensure actions, remote functions, and endpoints use server guards instead of relying only on
      layout execution.
- [ ] Add authorization tests covering anonymous, ordinary, organization-admin, and platform-admin
      requests.

## 3. Authentication and account management

- [x] Implement minimum sign-up and sign-in pages with SvelteKit form actions.
- [x] Atomically claim the first permanent account that authenticates as the verified root platform
      administrator.
- [ ] Add sign-out, normal email verification, and password-recovery screens.
- [ ] Add authenticated account settings.
- [ ] Add `/my-organizations` with the user's memberships and roles.
- [ ] Implement explicit active-organization selection through Better Auth.
- [ ] Automatically select the only valid organization when a user has exactly one membership.
- [ ] Clear an invalid active organization after membership removal.
- [ ] Confirm that opening a voting link does not change the active management organization.

## 4. Organization registration and platform review

- [x] Define durable organization-registration request state.
- [x] Implement resumable approval and rejection services.
- [x] Provision the Better Auth organization, initial owner, and organization-data root on approval.
- [ ] Add the authenticated organization-application form.
- [ ] Add platform-admin application listing and detail pages.
- [ ] Add approve and reject actions with review notes.
- [ ] Surface provisioning failures and allow safe retries.
- [ ] Add end-to-end tests proving that approval creates exactly one organization, owner membership,
      organization-state row, and audit event.
- [ ] Add recovery tests for failures between control and organization database writes.

## 5. Organization administration

- [ ] Add the organization-admin shell and navigation.
- [ ] Implement organization settings permitted by the current schema.
- [ ] Implement membership listing, invitation, role changes, and removal.
- [ ] Enforce the ACL for every organization-admin action.
- [ ] Detach organization participants safely when memberships are removed.
- [ ] Audit sensitive membership and role operations.

## 6. Conversations and statements

- [ ] Implement tenant-scoped conversation repositories and services.
- [ ] Add conversation creation, editing, publishing, closing, and archiving.
- [ ] Add statement creation, ordering, moderation, publishing, and archiving.
- [ ] Implement public listed, public unlisted, and private conversation access checks.
- [ ] Add the organization-admin conversation and statement screens.
- [ ] Add the public organization and conversation routes.
- [ ] Test that no repository or route can read or mutate another organization's records.

## 7. Participation and immutable voting

- [ ] Create anonymous Better Auth users only when participation begins.
- [ ] Find or lazily create the current user's organization membership without administrative
      privileges.
- [ ] Find or lazily create the participant by `(organizationId, membershipId)`.
- [ ] Reuse that participant across conversations in the same organization.
- [ ] Verify that the same user receives a different participant in every other organization.
- [ ] Implement idempotent immutable vote submission.
- [ ] Advance the conversation vote version atomically with accepted votes.
- [ ] Implement participant conversation history without exposing unrelated organization data.
- [ ] Allow participants to see conversations in which they voted while withholding organization
      administration data.
- [ ] Add voting UI states for unseen, accepted, duplicate, closed, and unauthorized votes.
- [ ] Test tenant boundaries, duplicate votes, retries, and participant selection across multiple
      organizations.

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

- [ ] Finalize analysis-job and result contracts before adding their database tables.
- [ ] Add versioned analysis-job, result, algorithm, and artifact metadata.
- [ ] Implement conversation-level vote-change coalescing.
- [ ] Implement durable job orchestration and retries.
- [ ] Integrate the clustering implementation behind a versioned contract.
- [ ] Store reproducible input and output artifacts.
- [ ] Add organization-admin analysis status, retry, and result views.
- [ ] Ensure participant merges trigger recomputation with the new participant version.

## 10. Operational readiness

- [ ] Add structured audit and operational logging around sensitive workflows.
- [ ] Add rate limits and abuse protection to authentication and voting endpoints.
- [ ] Define retention and cleanup policies for anonymous users and detached participants.
- [ ] Add backup, migration, and partial-provisioning recovery runbooks.
- [ ] Add accessibility coverage for authentication, voting, and administration flows.
- [ ] Add representative end-to-end tests for each role and conversation access mode.
- [ ] Validate D1 write behavior and clustering throughput with realistic load tests.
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
- [ ] Choose a durable development and deployed log drain that works with Cloudflare Workers.
- [ ] Define Juno's standalone CLI package and stable machine-readable output conventions.
- [x] Add `dev-cli auth login`, `status`, and `clear`; verify sessions against Better Auth, revoke
      replaced sessions, and persist local cookie state atomically with owner-only permissions.
- [x] Add `dev-cli browser` as an `agent-browser` passthrough with the current server URL, saved auth
      state, and one worktree-scoped browser session injected automatically.
- [x] Reset the worktree browser session whenever the CLI identity changes so cookies and browser
      storage cannot leak between development users.
- [x] Add `dev-cli logs` with service, source, level, request, user, organization, route, and time filters.
- [ ] Add CLI auth-state inspection without exposing session tokens or credential material.
- [ ] Add safe control and organization database inspection commands.
- [ ] Add explicit confirmation and environment targeting for every mutating CLI command.
- [ ] Expand the CLI alongside application capabilities rather than duplicating business logic.

## Deferred product decisions

These remain tracked in [product-decisions.md](./product-decisions.md) and should be moved into an
implementation milestone only when needed:

- imported participants that predate accounts;
- dynamic organization-defined roles;
- explicit participation recovery after leaving and rejoining;
- multilingual conversation and statement storage;
- participant metadata conflict handling; and
- final anonymous-user and detached-participant retention periods.
