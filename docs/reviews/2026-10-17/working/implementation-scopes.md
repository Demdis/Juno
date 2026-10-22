# Initial implementation scopes and independent challenges

Workflow: `wf_b4c87a450edb`. Historical agent outputs below; the coordinator resolves false positives and
owns the actual implementation scope. Some challengers mistakenly sought Linear issues instead of
reading local ticket files; ignore those claims of missing ticket requirements.

## Agent stage 0

## Implementation brief — tickets 01, 02, 03, 19

### Existing behavior and boundaries

- **01 — Account discovery:** `/account` currently loads conversation history via `createParticipantHistoryRepository(...).listForAccount(user.id)` in `src/routes/(account)/account/+page.server.ts` and renders it in `src/routes/(account)/account/+page.svelte`. No organization list is returned there. The server helper `listOrganizationAdministrationOptions` in `src/lib/server/organization-navigation.ts` lists the signed-in user’s Better Auth organizations, retaining only workspaces they can read or organizations with granted conversations. It is used by the organization admin layout and is a likely starting point, but its access-oriented filtering may not equal “all memberships” required by the ticket.
- **03 — Scoped overview/list:** `admin/+page.server.ts` loads `repository.getOverview(organization.id)` through the request-bound repository; `admin/+page.svelte` renders summary cards and current conversations, but its summary cards are not links. `admin/conversations/+page.server.ts` uses `repository.listConversations(organization.id)`. In `src/lib/server/repositories/organizations.ts`, `getOverview` and `listConversations` are the key data paths; `listConversations` already selects organization-wide conversations for workspace readers and granted conversation IDs otherwise. The repository has authorization tests in `src/lib/server/repositories/organizations-authorization.spec.ts`. Verify overview counts and member summary are similarly scoped before exposing them to restricted users; the ticket expressly treats count leakage as a security check.
- **19 — Conversation access and terminology:** Existing-member conversation grants already support `viewer` and `moderator` in `src/lib/server/repositories/organizations.ts`, with per-conversation permission checks, revocation, and typed private events. UI lives in `admin/conversations/[conversationSlug]/access/+page.svelte`; server commands are in `access/access.remote.ts`. Current screen says “participant” in access/search labels and calls levels “viewer” / “moderator.” `docs/access-control.md` defines viewer as read-only for one conversation, and moderator as statement moderation plus participant identity read for that conversation. This functionality is substantially present; terminology and explanatory copy are the clearest bounded work.
- **02 — Organization invitations:** No organization-member invitation implementation or relevant route appeared among the inspected account/org route paths. Better Auth organization ACL and membership exist (`src/lib/server/auth.ts`, `src/lib/server/auth-permissions.ts`), but invitation lifecycle, acceptance UI, states, resend/revoke, and expiry policy remain unverified and should be scoped after tracing Better Auth’s configured organization API and existing migrations. Do not reuse ambassador invitations.

### Bounded changes to prioritize

1. **Ship 01 independently:** Add a server-loaded, authorized organization-workspace list to `/account`, leaving existing profile/history/actions intact and rendering the section only when nonempty. First decide whether discovery means every organization membership or only organizations with workspace/conversation access; ticket acceptance says membership, while the existing navigation helper intentionally filters for administration/assigned-conversation access. Keep the link destination authorized and avoid leaking organizations.
2. **Ship low-risk 03 navigation:** Make appropriate overview summary items link to their existing authorized lists (conversations and members), retaining sidebar navigation. Before broadening summary data for restricted users, test repository scoping. Reproduce the reported ambassador omission with a known assignment; `listConversations` is the initial path to verify, not evidence by itself of a defect.
3. **Ship 19 terminology separately:** Update the access screen’s user-facing “participant” references to observer terminology and clarify conversation-only scope and read-only behavior. Preserve storage/ACL terms (`viewer`, `moderator`) unless a product-wide role rename is explicitly decided. Review translated message ownership at finalization.
4. **Defer 02 lifecycle implementation pending policy:** Expiry duration/limits are explicitly unresolved, and the combined organization-plus-conversation email flow is unsettled. Do not implement expiry or outsider onboarding UX by assumption. A discovery spike into the existing Better Auth invitation APIs can proceed without changing auth or policy.

### Files, tests, overlap

- **Likely owned files:**  
  `src/routes/(account)/account/+page.server.ts`, `src/routes/(account)/account/+page.svelte`, `src/lib/server/organization-navigation.ts` (or a narrowly scoped account helper), `src/routes/(org)/o/[organizationSlug]/admin/+page.svelte`, `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/+page.svelte`, and focused repository/page tests. For 02, first locate Better Auth invitation integration and organization migrations; avoid assuming these paths.
- **Tests to add/update:** account load tests for organization membership visibility and empty state; repository authorization tests for overview counts/list data under conversation grants; access-page copy/interaction checks; existing grant authorization tests remain relevant. Inspect package scripts before selecting commands. Likely focused command: `pnpm test` with the applicable Vitest file filters; run type/Svelte checks (`pnpm check`) for route/UI changes.
- **Cross-group overlap:** Ticket 01’s organization listing intersects shared navigation/auth helpers; coordinate before changing `organization-navigation.ts`. Ticket 03 and 19 both touch organization overview/access visibility and scoped roles; align semantics, but keep role-matrix policy open. Ticket 02 intersects auth and member-management work; coordinate schema/auth ownership and do not conflate organization acceptance with conversation assignment or ambassador onboarding.

## Agent stage 1

## Implementation brief

**Area:** tickets 07, 08, 09, 10, 11, 12, 13, 21  
**Read-only scope:** no files changed.

### Current state and likely gaps

The product docs describe substantial existing infrastructure, but the review tickets should be treated as verification targets, not proof of current behavior. The strongest evidence of already-present functionality is:

- **07 / 08 — Exploratory Analysis:** Analysis has an `explore` route, a run-detail route, an exploratory-analysis form, configuration parsing, run requests, and run-state queries. The form includes special-card answer filters. The separate run-detail UI includes a way back to the form. Relevant paths include:
  - `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/explore/+page.server.ts`
  - `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/explore/+page.svelte`
  - `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/runs/[runId]/+page.server.ts`
  - `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/runs/[runId]/+page.svelte`
  - `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/_components/ExploratoryAnalysisForm.svelte`
  - `/Users/beowulf/code/demdis/juno/src/lib/server/conversation-exploratory-analysis-form.ts`
  - `/Users/beowulf/code/demdis/juno/src/lib/server/conversation-analysis-configuration.ts`
  - `/Users/beowulf/code/demdis/juno/src/lib/server/repositories/conversation-exploratory-analyses.ts` (repository boundary; inspect in implementation)
- **09 / 10 — Saved reports:** There is a separate Reports route and a conversation-reports repository. The product specification says reports have stable URLs, public/private visibility, edit/list/delete, configurations, immutable revisions and report-specific runs. It also explicitly says the record has no product-facing name and currently uses an internal note; report names and output-card selection therefore appear to require product/schema/UI work. Verify current schema and UI before changing. Entry points:
  - `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/reports/+page.server.ts`
  - `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/reports/+page.svelte`
  - `/Users/beowulf/code/demdis/juno/src/lib/server/repositories/conversation-reports.ts`
  - `/Users/beowulf/code/demdis/juno/src/lib/server/repositories/conversation-reports.spec.ts`
  - `/Users/beowulf/code/demdis/juno/src/lib/server/conversation-report-access.ts`
- **11 / 12 — Cohort results and drilldowns:** The report spec documents source and card-answer cohort configuration; clustering documentation describes source-touch inclusion, weighted runs and exploratory execution. However, the clustering doc explicitly calls cohort analysis future work, so do not assume card-filtered cohort computation or cohort-consistent card distributions are already implemented. Trace the form→validation→repository→snapshot/worker path before planning changes. Context-preserving URL/detail behavior also needs direct verification; the ticket explicitly leaves dialog versus scoped subpage open.
- **13 — Canonical card results:** The conversation route has a dedicated `answers/` area and a separate `flow/` area, indicating the current split described by the ticket. Inspect both route trees and their repository callers before consolidating. Preserve canonical whole-conversation results and authorization; do not replace them with exploratory results.
- **21 — Ambassador report:** A dedicated `ambassador/` area and `ambassadors/` management route exist, but presence alone does not establish an own-source report flow. Trace the ambassador repository, assignment resolution and report access before designing one. Any creation must bind source and actor server-side, reuse the existing report access boundary, and enforce one report per ambassador/conversation without imposing that limit on administrators.

### Authorization and data boundaries

`docs/access-control.md` and `docs/conversation-administration.md` require every load, action and remote function to authorize independently. Organization-owned queries and mutations should extend the request-bound organization repository/context, not query D1/Postgres directly in routes. The report documentation identifies `report:read` and `report:edit` as the report permission boundary; verify actual permission wiring before relying on it. Public report responses must not expose internal configuration or identities. Ambassador source ownership must be resolved from trusted assignment state, not submitted browser parameters.

The analysis pipeline runs through Juno’s request/repository boundary and the Python worker; changes to cohort semantics should flow through that existing contract rather than adding route-level participant queries.

### Bounded work to prioritize

1. **Independently shippable UI/schema gap:** named saved-report list/edit replacing the redundant internal-note field, while preserving stable locators. Requires deciding legacy-note migration and blank-name policy.
2. **Output-card opt-in:** per-report selection, default empty, distinct from input filters. Persist it in report configuration or an explicitly scoped report field; existing reports/new cards must remain excluded by default.
3. **Analysis workflow:** verify run controls, explicit run, result positioning and save-from-current-configuration. If absent, keep save dialog limited to name, visibility and output selection; do not make it a second input editor.
4. **Cohort correctness:** only after tracing worker contracts, ensure selected source/card filters define one analyzed cohort and card distributions use that same result population.
5. **Canonical card inventory/detail:** expose canonical card results through card detail before removing the redundant Answers entry; keep existing permissions and edit/delete safeguards.
6. **URL/context and ambassador reporting:** avoid committing to storage/snapshot/publication mechanics until the open decisions below are resolved.

### Unresolved policy to retain

- Saved-report snapshot/freshness/regeneration semantics; changed-but-not-rerun inputs; legacy note migration; blank-name behavior; scope of quick source/ambassador edits; and the ambiguous history/edit dialog control.
- Card-answer semantics for skipped versus unreached, no answers, multi-option operators and unclustered results.
- Initial card visualization and whether drilldown is a dialog or scoped subpage; report detail must remain report-scoped and not expose unrestricted analysis controls.
- Ambassador publication update/replacement behavior, special-card outputs, share-link lifecycle and final tab/action names.
- Do not infer new permissions, public identity disclosure, or a cross-conversation/global ambassador scoreboard.

### Suggested ownership and checks

Own the relevant report route/components, report repository and its tests, analysis form/configuration boundary and its tests, plus canonical card/Answers route components only where necessary. Coordinate any shared report schema/configuration or worker changes with owners of concurrent schema/migration work. For ambassador work, keep changes in the ambassador surface and repository boundary separate from admin report management.

Likely focused checks: `pnpm test` with targeted Vitest specs for the changed repository/form/routes; inspect `package.json` scripts for exact filters. For worker/cohort changes, run the analysis-worker tests and applicable `analysis:verify-local` only with an existing read-only local fixture. No browser verification performed.

## Agent stage 2

## Implementation brief

### Highest-confidence, independently shippable work

1. **Require a source and explicit exact domains on iframe creation; make the description optional.**  
   The current flow already has a per-conversation placement form and source field, but the source is optional, the placement “name” is required, and origins are optional narrowing on top of an organization policy. The repository normalizes origin rules, but `normalizeOriginPolicy` currently permits wildcard rules; ticket 16 requires exact matching for this configuration.

   - **UI/action:** `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/+page.svelte`, `+page.server.ts`, and `page.server.spec.ts`. Replace name with optional description; require source selection and domain entry in the form. Do not rely on form required attributes alone.
   - **Boundary:** `src/lib/server/repositories/conversation-embeds.ts` (`createPlacement`, `updatePlacement`, configuration loading) and its `src/lib/server/repositories/conversation-embeds.spec.ts` tests. Enforce non-null, organization-scoped enabled source and non-empty exact allowed domains in repository mutations. Preserve authorization and tenant scoping. Inspect legacy null-source placements before deciding compatibility or backfill.
   - **Origin parsing:** `src/lib/embed/origin-rules.ts` and `origin-rules.test.ts` already canonicalize HTTPS origins and provide exact matching, but support wildcards. For this ticket’s placement entry, disallow wildcard rules; do not remove wildcard support elsewhere without checking all policy callers.
   - **Generated snippet/runtime:** Keep source attribution separate from description and locator. Ensure description edits cannot change locator or attribution.
   - **Policy question:** Ticket 17 flags removal of the iframe-only fixed channel as unconfirmed. Retain it pending confirmation.

2. **Remove the organization embed setup gate without weakening per-placement authorization.**  
   Organization-level policy/host controls exist at `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/+page.server.ts` and `+page.svelte`; the conversation form at `.../settings/distribution/+page.server.ts` loads policy and hosts, and the repository’s runtime authorization depends on them. Ticket 22 clearly asks to remove the organization setup surface/gating, but existing placements and policy inheritance need a compatibility decision.

   - **Likely owners:** organization settings route/UI, distribution route/UI, `src/lib/server/repositories/conversation-embeds.ts`, embed schema and tests.
   - Keep per-conversation placement existence, explicit exact-domain checks, source association, and the host-origin authorization guard. Do not simply set all legacy policies to “anywhere” or delete existing placement records.
   - **Unresolved:** how legacy placements/policies/hosts behave or migrate. Resolve before removing repository/runtime dependencies on organization policy; do not infer destructive migration behavior.

### Verify first; avoid speculative feature work

3. **Attribution (18):** Existing product docs specify first-touch attribution per participant per conversation, with source/channel snapshots on accepted activity. `conversation-administration.md` and `identity-sources-ambassadors-plan.md` document this policy; `conversation-participation.ts` reads URL source/channel, and attribution has dedicated schema/repository tests. Audit the source/channel path through hosted voting, embed participation, report return, and ambassador links before changing it. The recorded discussion does not authorize a new first/last-touch policy.

4. **Ambassador channels (20):** Existing architecture describes an ambassador-fixed source and optional arbitrary channel in the link builder. Relevant surfaces include `src/routes/(org)/o/[organizationSlug]/(ambassador)/c/[conversationSlug]/ambassador/+page.server.ts`, ambassador routes, and `src/lib/server/repositories/ambassadors.ts`. Ticket 20 explicitly requires a capability inventory and demonstrated-gap fix, not a new channel CRUD system. UI/interaction status remains unverified from this read-only inspection.

5. **Ghost/external mounting (23):** `src/lib/embed/loader.ts` already implements declarative `[data-juno-embed]` mounting and `Juno.mount`, idempotency, iframe creation, and resize messaging; tests are in `src/lib/embed/loader.test.ts`. Runtime framing and placement authorization live in `src/lib/server/conversation-embed-runtime.ts`, the embed route group, and `src/lib/server/participant-conversation-embeds.ts`. The current root cause is unconfirmed. Reproduce on an authorized controlled Ghost-equivalent host before changing selectors, timing, or messaging. Preserve unauthorized-origin rejection.

### Boundaries and overlap

- Use request-bound organization context/repositories from `src/lib/server/repositories/request-organizations.ts`; routes should not query organization D1/Postgres directly. Preserve organization-admin versus participant repository boundaries and existing authorization.
- **Cross-group overlap:** ticket 16/17/22 jointly affect the distribution UI, `conversation-embeds` repository, and its tests. Ticket 18 overlaps the embed participant path and ambassador links. Ticket 23 overlaps runtime authorization and provenance but should not alter policy as a workaround. Coordinate before parallel edits to these shared files.
- **Useful product docs:** `docs/conversation-iframe-voting.md` (existing organization policy/host/placement model, now partly in tension with ticket 22); `docs/conversation-administration.md` (distribution and first-touch provenance); `docs/identity-sources-ambassadors-plan.md` (ambassador link-builder behavior).

### Focused checks for an implementation handoff

- `pnpm exec vitest run src/lib/embed/origin-rules.test.ts src/lib/server/repositories/conversation-embeds.spec.ts`
- `pnpm exec vitest run 'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/page.server.spec.ts'`
- `pnpm exec vitest run src/lib/embed/loader.test.ts`
- `pnpm exec vitest run src/lib/server/repositories/participant-conversation-attribution.spec.ts`
- `pnpm exec vitest run src/lib/server/conversation-embed-route.spec.ts src/lib/server/conversation-embed-events.spec.ts`
- `pnpm exec playwright test tests/e2e/conversation-embed.e2e.ts` (runtime/integration verification; requires the documented local setup and an authorized test host).

## Agent stage 3

## Implementation brief — tickets 05 and 14

**Scope:** Prefer bounded UI changes; no authorization or repository changes appear necessary for these tickets. Preserve the existing lifecycle semantics, stable tabs, overview moderation queue, and authorized moderation boundaries.

### Ticket 05 — Conversation overview hierarchy

**Already present**

- Overview route is the conversation `+page.svelte` and already includes an interactive next-pending-statement moderation view.
- Statement inventory exists at `statements/`; it is the intended full-list destination.
- Distribution controls already have a separate settings page at `settings/distribution/`.
- Lifecycle controls and overview data are backed by the organization-admin route/repository path; keep their existing behavior.

**Concrete changes**

- In `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+page.svelte`, make voting and public-report destinations the prominent primary actions; add an adjacent copy-link affordance for voting.
- Replace the always-visible distribution-link builder/control with a clear trigger and dialog, reusing the existing `conversation-link-builder.svelte` and UI dialog components where applicable.
- Keep the next-item moderation view, but remove the duplicate full pending-review list from the overview; preserve full-list access via `statements/`.
- Reduce summary-card density while retaining useful opinion, vote, and participant counters. Exact arrangement and graph contents remain design choices, not fixed acceptance criteria.

**Policy/bounds:** Do not redesign lifecycle/settings, tab ordering, or add a second sidebar. Retain lifecycle confirmations and current access rules. Coordinate distribution UI with tickets 16 and 17.

### Ticket 14 — Opinion/statement list containment and moderation

**Already present**

- The statements inventory uses a fixed-layout table (`statements/+page.svelte`) with a `min-w-[48rem]` table and a status badge. Table structure and some containment are present, but the ticket specifically reports status/evaluation labels colliding with dates; verify widths/wrapping around that status cell and viewport wrapper.
- The canonical statement detail route displays moderation state and history metadata. List and detail both link to the same statement-specific detail.
- The overview queue already provides moderation actions. The statement detail server/actions and permissions should be inspected before adding any controls; the cited detail-page matches show badge/history, not proof that moderation commands are exposed there.

**Concrete changes**

- In `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/+page.svelte`, make status text wrap or otherwise remain contained, ensure date and actions remain distinct, and constrain horizontal overflow to the table area rather than the page.
- In `statements/[statementId]/+page.svelte`, expose the existing authorized moderation actions if not already present. Reuse existing allowed transitions and server actions; do not add free-text editing or destructive history changes.
- Add focused UI/server tests for long status labels, long opinion text, narrower widths, and moderation through list/detail entry points. Verify canonical state agrees after returning to the other entry point, and view-only users cannot execute commands.

**Policy/bounds:** Arbitrary participant-text editing is explicitly deferred. Preserve human moderation authority and ledger/history. Coordinate Slovak terminology with ticket 06.

### Boundaries, ownership, verification

- Keep organization-admin access scoped through the existing request-bound organization context/repository. Do not add direct organization database access or trust browser-supplied organization/permission identifiers.
- Likely ownership for these changes:
  - `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+page.svelte`
  - `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/+page.svelte`
  - `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/[statementId]/+page.svelte`
  - Corresponding route-local server files/specs only if tests reveal moderation detail actions are absent.
- Related existing components: `/Users/beowulf/code/demdis/juno/src/lib/components/conversation-link-builder.svelte` and `/Users/beowulf/code/demdis/juno/src/lib/components/statement-moderation-badge.svelte`.
- The scoped scan did not locate route-local specs for the conversation overview. Identify the project’s relevant test scripts before implementation; likely checks should include focused Vitest/spec tests for the changed route/components and the repository’s standard Svelte/type checks.
- Cross-group overlap: ticket 16/17 distribution controls may touch overview or distribution UI; ticket 06 may change status-label wording. Avoid coupling those policy changes to layout fixes.

## Agent stage 4

## Overview

The brief is directionally useful, but its claim that no authorization changes are needed is not established by the page-level code alone. The overview’s load gates statement reads and pending-review reads on `conversationPermissions`, but overview actions re-fetch organization and conversation and call repository methods; confirm their authorization enforcement before declaring action boundaries safe. On the detail route, `saveTranslation` and `deleteTranslation` are present, but the page’s `canModerate` check only hides their forms: verify the repository/action authorization independently. Do not add moderation controls until the route’s actual permissions and the ticket’s acceptance checks are confirmed.

The supplied ticket numbers do not identify Linear issue IDs on their own; I could not reliably match “05” and “14” to acceptance criteria. Treat the brief’s proposed checks as scope suggestions, not verified ticket acceptance checks.

## Ticket 05 — Overview hierarchy

- The overview already contains the interactive next-pending moderation queue **and** separately renders `pendingStatementList` in a full pending list. The latter comes from all statements filtered to `draft`; remove it only if the intended full-list destination is confirmed and accessible to the same readers.
- The overview imports `Dialog` and `ConversationLinkBuilder`, but their presence does not prove the link builder is currently always visible or that a dialog is required. Inspect the corresponding markup before specifying replacement behavior.
- No evidence in the inspected sections establishes voting/public-report primary actions, a copy-link affordance, or summary-card density as ticket requirements. Keep these proposals conditional on the actual ticket acceptance checks/design.
- Do not change lifecycle actions or status behavior. The overview has explicit confirmation UI and expected-state form values; preserve them.
- Avoid broad ownership of overview `+page.svelte`: the same file contains moderation queue, lifecycle, configuration, and activity UI. Assign a bounded, coordinated edit, especially with tickets 16/17.

## Ticket 14 — Statement list/detail

- The inventory uses a fixed-layout table with `min-w-[48rem]` inside `overflow-hidden`; this can clip the table at narrow widths rather than contain scrolling in a table viewport. Status and moderation badges share a cell; verify actual collision at target widths before prescribing a specific layout fix.
- “Expose existing authorized moderation actions” is unsupported: detail markup shows a draft-state link to the overview queue, not detail moderation controls. The overview server has `approve`/`reject` actions; detail server only has translation actions. Do not assume those actions can safely be reused from detail: confirm server-side authorization, statement/conversation scoping, transition semantics, and concurrent-update handling first.
- The detail page also has translation save/delete controls. Their current `canModerate` visibility condition is not proof that server actions enforce that permission. Do not expand authorization or treat UI hiding as enforcement.
- Long opinion text, narrow viewport, and long labels are sensible UI tests; moderation-through-list/detail and cross-entry-point state agreement are conditional on moderation in detail being an acceptance requirement and securely implemented.

## Corrected ownership and verification

- Assign overview layout work to overview `+page.svelte`; its server file only if data changes are necessary.
- Assign containment to `statements/+page.svelte`; detail presentation to `statements/[statementId]/+page.svelte`.
- Any new detail moderation behavior requires separate review of `statements/[statementId]/+page.server.ts`, the parent layout permission context, and repository moderation methods before implementation. Do not presume authorization/schema changes are unnecessary.
- Keep translation UI/server changes out of the moderation scope; coordinate label changes with ticket 06 and distribution changes with 16/17.
- Test the actual agreed behaviors at narrow widths and with long text/labels. Add server authorization and state-transition tests only if detail moderation is explicitly accepted. Run the project’s documented Svelte/type and focused test checks after confirming its scripts.

## Agent stage 5

## Corrected actionable scope

**First gate: verify current branch behavior against the tickets.** These are review-derived acceptance checks, not proof that reported defects still reproduce. The tickets explicitly leave role-matrix details, invitation policy, and some UX unresolved.

### 01 — Account organization discovery

- Add an Account section for the signed-in user’s organizations, preserving existing history, profile, actions, and organization-context navigation. Show an empty-state-compatible Account page when there are no memberships.
- Do not assume `listOrganizationAdministrationOptions` meets the ticket: its access-oriented filtering may omit memberships. Use a request-bound, server-authorized membership source and verify it cannot expose other organizations. Make each destination valid for that user; membership alone must not imply workspace authorization.
- Acceptance tests: memberships appear; nonmembers do not; users without organizations retain Account functionality; destination access is enforced server-side.

### 03 — Role-aware overview and assigned-conversation discovery

- Make summary entries navigate to authorized lists while retaining the sidebar. Do not link a member summary into member administration unless the user is authorized there.
- Test the request-bound overview and list behavior for administrators, conversation-scoped users, and an ambassador with a known assignment. `listConversations` is a path to investigate, not evidence that the reported omission is a defect.
- Verify **all returned summary data**, including counts and member summaries, is appropriately scoped before exposing it. Hiding UI is insufficient: protect each server endpoint and direct URL.
- Acceptance tests cover authorized lists, withheld member data/navigation, no inaccessible-count leakage, and the reproduced assigned-conversation case. Do not broaden the role matrix or rename `/admin` without a product decision.

### 19 — Conversation access terminology and scope

- Update access-surface headings, search, and current-access copy to distinguish observers from voting participants. Explain read-only observer access and conversation-only moderator permissions.
- Preserve `viewer` / `moderator` storage and ACL terms unless a broader rename is explicitly decided. Verify observer reads and server-side mutation rejection, moderator scope, and cross-conversation denial; do not infer analysis/export rights.
- Coordinate outsider onboarding with ticket 02; this ticket does not settle that flow.

### 02 — Organization invitations

- Keep implementation deferred. The acceptance checks require email/link invitations, explicit acceptance, lifecycle management, expiry, and permission enforcement; expiry duration and invitation/member limits are open policy, and outsider flow is unsettled. A discovery-only trace of configured Better Auth APIs, migrations, and current member-management routes is in scope. Do not reuse ambassador invitations or silently grant moderation/conversation access.
- Before implementation, confirm policy and API/schema ownership; test direct-route/command authorization and explicit organization consent. Do not make auth or schema changes based solely on the brief.

### Ownership and verification

- Split ownership: **01** owns Account route files and a narrowly scoped account data helper; avoid changing shared `organization-navigation.ts` without coordination.
- **03** owns overview UI, repository scoping, and authorization tests. **19** owns the conversation access UI/copy and focused access tests. Avoid parallel edits to shared overview/access surfaces; align their visibility semantics first.
- **02** is a separate discovery/policy task; assign auth, invitation schema/migrations, and lifecycle implementation only after decisions and ownership are agreed. No ambassador-invitation reuse.
- Add focused tests for the acceptance checks above; inspect `package.json` for supported test commands before choosing them. Keep i18n review for finalized UI copy.

## Agent stage 6

## Corrected actionable scope

**Treat tickets as acceptance targets, not verified defects.** The handoff explicitly warns these are review-derived and may not reproduce. Confirm each against the current UI and repository before implementation: `/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/IMPLEMENTATION.md`.

### 07 / 08 / 11 / 12 — Analysis state and cohort semantics

- Keep Analysis distinct from Reports, as ticket 07 directs. Verify configure → explicit run → inspect → save before assuming controls or result placement are missing.
- Ticket 08 calls for URL-restorable, analyst-isolated state, but leaves persistence architecture open. Do not assume a shared conversation-level configuration or prescribe a new storage/schema mechanism.
- Ticket 11 requires output distributions to use the analyzed cohort; it does **not** settle skipped versus unreached answers, missing answers, multi-option operators, or unclustered opinions. Trace request → repository → worker and resolve those semantics before expanding behavior.
- Ticket 12 requires context-preserving drilldowns where provided, not every possible detailed view. Dialog versus scoped subpage and initial report visualization remain open.
- These tickets overlap the analysis form/configuration, run routes, report configuration and worker contract. Assign one owner for analysis state/cohort contract; split UI, worker and report consumers into coordinated changes rather than parallel edits to shared configuration files.

Acceptance checks: `docs/reviews/2026-10-17/tickets/{07-analysis-configure-run-save,08-shareable-isolated-analysis-state,11-cohort-consistent-card-results,12-context-preserving-analysis-drilldowns}.md`.

### 09 / 10 — Saved-report management and output selection

- Ticket 09 confirms report naming and a compact list, but not legacy-note migration, blank-name policy, revision freshness, or which lightweight parameters are editable. Resolve those before schema changes.
- Current schema has `internal_note`, JSON `configuration`, revisions and a unique stable locator; configuration v1 already includes input `cardAnswerFilters` but no output-card selection. Do not conflate input filters with output eligibility or silently alter revision/snapshot behavior.
- Ticket 10 supports per-report output opt-in, default-off including future cards. Add only after validating card IDs server-side and ensuring public output exposes aggregate results—not identities or internal configuration.
- Share ownership of the report schema/repository and migration explicitly; separate UI work from schema/revision work. Do not have tickets 09 and 10 independently modify the same report configuration/schema.

Evidence: `/Users/beowulf/code/demdis/juno/src/lib/server/db/organization/conversation-reports.schema.ts`, `/Users/beowulf/code/demdis/juno/src/lib/server/conversation-report-configuration.ts`, `/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/tickets/09-named-report-management.md`, `10-opt-in-report-card-output.md`.

### 13 — Canonical card results

- Verify the Answers and card-inventory destinations and their callers before removing a route/tab. Acceptance requires retaining canonical whole-conversation results and existing permissions/edit/delete safeguards; it does not authorize reusing filtered analysis details as canonical results.
- Keep this UI/repository work separate from analysis-context drilldowns in ticket 12. Inventory-to-detail, mutation, and identity access must continue through existing authorized boundaries.

### 21 — Ambassador own-source report

- Do not assume an existing ambassador surface proves own-source reporting exists. Verify assignment resolution, source ownership and report access first.
- Never trust submitted source/filter parameters. Resolve the active assignment and source server-side; enforce one report per ambassador/conversation atomically, without restricting administrator report multiplicity.
- Avoid deciding publication refresh/replacement, special-card visibility, or link lifecycle without policy. Keep ambassador entry/repository work separate from admin report management; coordinate only the report access/schema interface.

### Authorization and verification

Authorize every load, action and remote function independently; use request-bound organization repositories, not route-level database queries. Do not rely on `report:read` / `report:edit` until actual wiring is verified. Public-report and ambassador flows must not infer permissions or identity disclosure.

Read `/Users/beowulf/code/demdis/juno/docs/access-control.md` and `conversation-administration.md`; run targeted repository/form/route tests after confirmed changes. Worker changes require analysis-worker tests. No browser or auth changes are implied by this read-only review.

## Agent stage 7

## Corrected scope and ownership

**Ticket acceptance checks were not independently verified:** Linear lookups for bare IDs `16, 17, 18, 20, 22, 23` returned “Could not find referenced Issue,” and searching Linear for “iframe” returned no issues. The brief’s ticket interpretations should therefore be treated as reported scope, not confirmed acceptance criteria. Obtain the actual issue identifiers/descriptions before committing to ticket-specific behavior.

### 16 — Placement requirements and origin validation

- **UI/action owner:** distribution `+page.svelte`, `+page.server.ts`, and `page.server.spec.ts`. Make description optional and require source/domain values in server-side validation, not just HTML attributes.
- **Repository owner:** `src/lib/server/repositories/conversation-embeds.ts` and its specs. Current mutation inputs allow `sourceId?: string | null`; creation assigns null when absent. A source is organization-scoped when provided, but this does not establish the proposed “enabled source” invariant—inspect status checks before specifying it. Enforce the agreed requirement in repository mutations as well as the route.
- The repository uses `normalizeOriginPolicy`; do not assume that requiring a non-empty domain list means the policy is exact-only. Confirm permitted modes and wildcard handling in `origin-rules.ts`; make placement-entry validation exact-only without removing wildcard support for other callers.
- Inspect existing null-source placements before requiring non-null at the schema level or choosing a migration. Keep description separate from source attribution and locator. Verify whether the form’s existing “name” is actually the locator before replacing it.
- Ticket 17’s fixed-channel question is unresolved per brief: retain current behavior until confirmed.

### 22 — Organization setup removal: do not bundle with placement validation

The organization policy/host surface and runtime authorization form a dependency chain. Removing settings UI is not equivalent to removing policy enforcement. First inventory runtime reads, legacy placements, policy inheritance, and host checks; define compatibility/migration and authorization behavior with product/security owners. Preserve tenant scoping and host-origin rejection. Do not default policies to “anywhere,” delete placements, or remove repository/runtime checks as a UI cleanup. Ship only after the approved behavior and migration are testable.

### 18 — Attribution: audit, don’t redesign

Trace source/channel from hosted and embed participation through report return and ambassador links. Compare with the documented first-touch-per-participant-per-conversation behavior and existing snapshots/tests. No evidence here authorizes first/last-touch changes; avoid shared-path edits until an explicit acceptance decision exists.

### 20 — Ambassador channels: inventory and demonstrate gap

Inspect ambassador link builder, routes, and repository; document current fixed-source/optional-channel behavior and test it. Ticket scope as described does not justify adding channel CRUD. Treat UI/interaction status as unverified.

### 23 — External/Ghost mounting: reproduce before changing runtime

The brief reports loader mounting/idempotency and runtime authorization, but root cause is unconfirmed. Reproduce on a controlled authorized host and capture failure mode first. Do not change selectors, timing, messaging, or authorization as a workaround; preserve rejection of unauthorized origins.

### Parallel ownership / checks

Avoid concurrent edits to distribution route files or `conversation-embeds.ts`/specs across 16/17/22. Give one owner those shared files; others can independently audit attribution (18), ambassador capability (20), and reproduce mounting (23), reporting findings before proposing shared runtime changes. Keep request-bound organization context/repositories and participant/admin repository boundaries.

Run the listed focused unit tests for changed areas; use the Playwright embed test only with its documented local setup and authorized test host.
