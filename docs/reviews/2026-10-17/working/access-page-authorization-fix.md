# Access page authorization fix — source handoff

## Scope and status

Task 19: owning route UI authorization gate for conversation Access. Also affects ticket 01's extra direct-route denial check. This addresses the runtime-discovered case where an observer could directly open Access and see assignment/search controls despite the hidden navigation item. It does not expand the QA harness.

**Source implemented; runtime retest pending.** No SSR/document GET, SvelteKit data GET, owner-page 200, or observer-page 403 runtime PASS is claimed here. Parent must authorize and delegate the separate Root 5184 retest after QA owner `d5d2220e` finishes ticket 01 evidence/restoration. No further observer-grant mutations are needed or authorized by this handoff.

The backend was already denied: list, search, set, and revoke repository methods already require `conversationAccess: ['manage']`. The discovered failure was misleading UI exposure, not an established grant/candidate data leak. No remote/repository authorization was added or changed.

## Exact changed files

Only these three new files belong to this fix:

1. `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/+page.server.ts`
2. `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/page.server.spec.ts`
3. `working/access-page-authorization-fix.md` (this handoff)

All pre-existing shared-worktree changes, including the Access Svelte page and observer UI spec, are outside this fix and untouched.

### Production diff (new file, complete)

```diff
+++ src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/+page.server.ts
+import * as m from '$lib/paraglide/messages';
+import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
+import { error } from '@sveltejs/kit';
+import type { PageServerLoad } from './$types';
+
+export const load: PageServerLoad = async (event) => {
+	const repository = createRequestOrganizationsRepository(event);
+	const organization = await repository.findOrganizationBySlug(event.params.organizationSlug);
+	if (!organization) error(404, m.organization_admin_organization_not_found());
+	const conversation = await repository.findConversationBySlug(
+		organization.id,
+		event.params.conversationSlug
+	);
+	if (!conversation) error(404, m.organization_admin_conversation_not_found());
+	await repository.requireConversationPermission(organization.id, conversation.id, {
+		conversationAccess: ['manage']
+	});
+	return {};
+};
```

The colocated spec is entirely new and follows the existing Vitest route-load/action mocking pattern (nearby `reports/page.server.spec.ts` and `settings/distribution/page.server.spec.ts`). It adds nine cases: two allowed repository outcomes (owner/admin), three denied outcomes (scoped viewer/moderator/participant), an earlier conversation-read denial, two localized 404 cases, and deferred permission completion. It checks request binding, trusted slug/organization scoping, ignores forged query IDs and parent presentation flags, and verifies denied loads do not call grant listing or candidate search. These are mocked route orchestration tests, not a reimplementation or independent proof of ACL role policy, rendered UI, or HTTP status behavior.

## Source review

- Request-bound repository is created independently on every load; no `parent()` authorization dependency.
- `findOrganizationBySlug` resolves the URL slug to the trusted organization ID.
- Existing `findConversationBySlug` scopes its query by both `conversations.organizationId` and slug, then requires `conversation: ['readAll']` before loading its existing detail summaries. An unassigned participant can therefore fail at this earlier boundary. No query is duplicated or expanded here.
- Explicit awaited `requireConversationPermission` delegates the stricter Access management decision to the existing authorization boundary. Existing owner/admin role policy is unchanged; scoped grants cannot confer Access management.
- Minimal `{}` preserves inherited layout context without serializing new access data.
- Correct route-local `PageServerLoad` type import follows existing SvelteKit route convention. Full generated-route typing has not been executed.
- No Svelte changes, effects, SQL, new roles/policies, remote guards, credentials, fixture mutations, configuration changes, or harness expansion.

## Checks and limits

Executed with the directly installed `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`:

- Node reported `v24.22.0`.
- `stripTypeScriptTypes` plus unlinked/unevaluated `vm.SourceTextModule` parsed both new TypeScript files: **syntax PASS, 2 files**. This does not type-check or execute tests or application modules. Node emitted its expected experimental-feature warnings.
- `git diff --no-index --check -- /dev/null <file>` for each of the three new files emitted no whitespace diagnostics (each returned 1 because the new file differs from `/dev/null`). Ordinary focused `git diff --check` also emitted no diagnostics, but does not inspect untracked additions. No full suite was run.

**The nine Vitest cases are added but unexecuted.** Running the project runner would require configuration/bootstrap outside this task's safe execution allowance. No replacement runner, private unit harness, Vite config patch, real SDK, fork/spawn, package manager, config evaluation, browser, HTTP, logs, SQL, or auth command was used. No `process.exit` was invoked. No source captures or E2E run were produced.

The intended runtime behavior is unauthorized document/data loads rejected by the existing auth boundary before a successful Access page load, with authorized owner/admin access retained. Only a separate authorized runtime retest can establish that result.

## Translation audit

Loaded the translate skill and `docs/i18n.md`; audited only this fix rather than unrelated concurrent changes. Configured locales are `en`, `cs`, `sk`, `pl`, `hu`, `uk`. No new visible copy, labels, accessibility text, validation messages, or organization-authored content was introduced. Both 404s reuse existing Paraglide messages. The permission error is emitted unchanged by the existing authorization boundary; source review shows that boundary currently uses a hardcoded English generic error, so this handoff does **not** claim that existing error is localized. It is outside this narrow fix. No locale/domain/generated Paraglide files were changed and no translations were needed. Compile/check/test and non-English browser verification were not run under the explicit execution restrictions.

## Release

All source/doc writer ownership for these three files is released to the parent for diff review and authorized Root retest. QA owner `d5d2220e` retains ticket 01 evidence/restoration ownership. No matrix/core ledgers were edited. Historical failures and global 1041/119 status remain unchanged; this source patch does not supersede them. No commit, reset, staging, or unrelated formatting was performed.
