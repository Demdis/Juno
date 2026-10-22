# Ambassador workspace overview summary fix

## Status and acceptance limit

Source fix implemented; runtime retest is pending parent delegation. Per parent evidence, **03's eight navigation/read cases PASS, but the additional overview-count case FAILED until retest** (overview 0 versus list 1). This is **not a full 03 PASS**. Pure/mock tests below do not replace authenticated UI verification.

`working/acceptance-03-role-aware-overview.md` was requested but is absent from this checkout: the read returned ENOENT, and `working/` contained only `second-e2e-cleanup-audit.md` before this report. Consequently its full contents could not be reviewed. No 03 matrix/report was edited. The supplied parent contract guided this narrow fix.

## Exact owned files and delta

1. **New** `src/lib/server/organization-workspace-overview.ts`
   - A small server composition helper with type-only repository import and structural minimal methods.
   - Calls request-bound `repository.getOverview(trustedOrganizationId)` first, preserving its authorization failure.
   - For `scope: 'organization'`, returns the exact original object and makes no list/assignment requests.
   - For `scope: 'assigned'`, calls existing `repository.listConversations` and `ambassadors.listAssignedConversationSummaries` with the same trusted organization ID.
   - Unions discovery rows by conversation ID (generic-read row first on overlap), explicitly projecting only `id`, `slug`, `title`, `status`, `updatedAt`.
   - Recomputes total/draft/open/closed counts from that union. Archived conversations count toward total only. Current conversations are open/draft, descending updatedAt, ascending ID on ties, maximum eight.
   - Preserves base `scope` and `members`, including unauthorized `members: null`. No full list rows, source/assignment/member identities, destinations, or organization totals are added to assigned output.
2. **Modified only in load/imports** `src/routes/(org)/o/[organizationSlug]/admin/+page.server.ts`
   - Replaces `createRequestOrganizationsRepository(event)` with `createRequestOrganizationsContext(event)`.
   - Replaces direct `repository.getOverview(organization.id)` with `getOrganizationWorkspaceOverview(context, organization.id)`.
   - Keeps parent-derived trusted organization, date `toISOString()` response shaping, and all actions unchanged.
3. **New** `src/lib/server/organization-workspace-overview.test.mjs`
   - Eight small Node built-in tests, importing only the helper at runtime. No private runner/harness.
4. **New** `working/ambassador-overview-summary-fix.md` (this handoff).

All other pre-existing work is outside this task and was left unmodified. No commit, staging, reset, fixtures, migrations, permission changes, or mutations.

## Source proof: no access broadening

Reviewed `AGENTS.md`, `docs/development.md`, `docs/access-control.md`, `docs/conversation-administration.md`, and the translation skill. Traced existing request context, overview, list, and ambassador discovery implementations.

- `repositories/organizations.ts:getOverview` (around line 475) remains untouched: its `conversation:readAll` check, `listGrantedConversationIds`, participate requirement, member-directory check, and scoped SQL are unchanged.
- `repositories/organizations.ts:listConversations` (around line 572) remains untouched: only organization-wide generic readers or current authorized grant scopes supply its rows. The no-grant participant path still returns an empty list.
- `repositories/ambassadors.ts:listAssignedConversationSummaries` (around line 847) remains untouched. It independently requires current membership via `requireCurrentMembership`, selects current-member active assignments, and joins conversation/source records on trusted organization plus record ID. Its DTO contains five summary fields plus destination. Disabled sources intentionally remain visible. The helper relies on this boundary rather than guessing active eligibility, roles, source statuses, or membership itself.
- `admin/conversations/+page.server.ts` already composes those same two boundaries and hides duplicate assignments by conversation ID. The overview now counts that same discovery union.
- The helper has no SQL, runtime repository imports, role parsing, grant writes, permission overrides, or browser input. Every data request uses a repository method that authorizes itself; layout context remains context, not proof.
- Conversation-detail/mutation authorization, observer restrictions, foreign-organization denials, ambassador canonical redirects, and authorization/readAll/grant definitions are not changed. No new detail destination is emitted. Runtime observer/foreign 403 behavior was not reverified by this source-only task.

## Verification actually run

Direct installed Node **24.22.0**:

```sh
/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node --test src/lib/server/organization-workspace-overview.test.mjs
/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node --check src/lib/server/organization-workspace-overview.ts
/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node --check src/lib/server/organization-workspace-overview.test.mjs
/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node --check 'src/routes/(org)/o/[organizationSlug]/admin/+page.server.ts'
git diff --check -- 'src/routes/(org)/o/[organizationSlug]/admin/+page.server.ts'
```

Results: **8/8 tests PASS**, all syntax checks PASS, tracked route whitespace diff check PASS.

Covered:

- ambassador-only discovery counts 1 without broad read or member totals;
- grant-only and overlap deduplication;
- consuming repository-selected DTOs without inventing eligibility (including disabled-source DTO);
- exact trusted-org arguments for every method on two separate organization calls;
- unchanged rejection identity/status from base, generic list, or assignment list (unknown-role/foreign-org failures represented by mocks);
- total/status counts, archived exclusion from current cards, newest-eight limit and deterministic ID tie-break;
- global overview identity/no extra calls;
- five-field whitelist and scope/member preservation.

These are composition tests, **not executed real repository authorization/SQL tests**. Active-assignment filtering, current-member selection, unknown-role rejection, and tenant joins were source-traced; mock tests only establish that the helper delegates and propagates those outcomes rather than proving repository behavior anew.

Not run: Vitest, project config evaluation, typecheck, build, full test suite, localization compile, HTTP, authenticated browser, logs, database/SQL, provider calls, SDK, subprocess harness, or runtime server interaction. No credentials/config files accessed. Runtime QA02 remains with parent; no Auth/mail/Members files or auth-session actions touched.

## Localization audit

Loaded `.pi/skills/translate/SKILL.md`; audited this task's helper and route delta. **No UI copy, accessibility labels, user-facing errors, message IDs, locale domains, Paraglide, or organization-authored content changed.** No translations required; zero locale/domain edits. Existing route message calls and all rendered components remain unchanged. Full localization/tooling checks intentionally not run under the source-only constraints.

## Handoff / ownership

Parent should review this source delta and delegate the additional overview-count runtime retest plus relevant regressions. Do not mark full 03 passed from these mock results. All source and documentation ownership for this task is now released; no ongoing agent process, browser session, or runtime ownership remains.
