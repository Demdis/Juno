# Statement creation UI and direct-route authorization fix

## Disposition

Bounded source fix implemented and direct mocked regressions passed. **Not an actual-app runtime PASS.** Parent review and owner/viewer/moderator UI/direct-data retest remain required. The canonical acceptance-05 report remains historical **12 PASS / 1 FAIL / 0 BLOCKED**; neither that report, ticket05 nor the matrix was edited.

Read the project AGENTS, development, frontend, access-control, conversation-administration and i18n documentation, translate skill, and the complete canonical report at `/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/working/acceptance-05-overview-hierarchy.md` before finalization.

The observed defect was an unauthorized creation affordance, not demonstrated data leakage or successful unauthorized creation. Existing `createAdminStatement` already requires `statement:create`. This patch does not broaden authorization or change role policy.

## Exact files and patch-owned changes

The worktree contains extensive pre-existing work. In particular, list moderation/containment/localization changes and the existing test fixtures were present before this task; they are preserved, not attributed to this fix.

1. `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+layout.server.ts`
   - Add one `canCreateStatements` Promise.all result, check `{ statement: ['create'] }` against canonical organization/conversation IDs, and return the flag alongside `canReadStatements`.
   - All other flags, role policies and existing reads are unchanged. The new metadata is presentation context, not an authorization boundary.
2. `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/+page.svelte`
   - Wrap only the existing Add statement anchor in `{#if data.conversationPermissions.canCreateStatements}`.
   - Keep the complete read-only inventory and existing `canModerate` row controls intact; no effects or copy added.
3. `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/+page.server.ts`
   - Share a small typed `resolveCreationContext(event)` between load and action. Each invocation creates the request-bound repository, resolves organization/conversation from route slugs, retains the existing localized 404 errors, and **awaits** `requireConversationPermission(org.id, conversation.id, { statement: ['create'] })`.
   - Load no longer trusts parent conversation data; it derives languages from the authorized canonical conversation.
   - Action checks before reading FormData or validating any body, including empty/invalid bodies. Existing language selection, translations, repository create call, validation responses, eligibility invalidation, logging and `{ created: true }` response remain unchanged.
   - The repository's existing create guard is unchanged. No SQL, direct role parsing or parallel domain access was added.
4. `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/creation-authorization.test.mjs`
   - New directly runnable Node built-in tests using actual route/layout modules, actual Better Auth role bundles and actual `createOrganizationAuthorization`, with request repositories and unrelated infrastructure mocked through Node module hooks. No app bootstrap, private harness, database or network.
5. `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/moderation-list-reason.ssr.spec.ts`
   - Add `canCreateStatements: false` to the existing read-only `satisfies PageData` fixture only.
6. `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/[statementId]/moderation-reason.ssr.spec.ts`
   - Add `canCreateStatements: false` to the existing read-only `satisfies PageData` fixture only.
7. `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/statement-inventory.svelte.spec.ts`
   - Add an independent creation-capability parameter to the existing fixture (owner-like default true); explicitly pass false for the two read-only uses. Wrap the newly lengthened render invocation for formatting.
   - No new casts or weakened types. Existing casts and all authored/English fixture content are unchanged.
8. `/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/working/statement-create-ui-authorization-fix.md`
   - This source-review handoff only.

## Checks actually executed

Using installed **Node v24.22.0**, from `/Users/beowulf/code/demdis/juno`:

```sh
node 'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/creation-authorization.test.mjs'
```

**19 tests passed, 0 failed**, including:

- owner/admin load and action independently resolve and authorize trusted IDs;
- global viewer/moderator and participant with scoped viewer/moderator grants reject both load and action with 403 before body parsing;
- actual scoped/global moderator authorization still allows moderation but not creation;
- both paths await an explicitly deferred authorization promise;
- both missing-organization and missing-conversation paths retain 404 before body/permission work;
- authorized empty-body validation retains 400 without mutation;
- successful action keeps canonical scope, language preference, trimmed translations, invalidation, logging and response;
- actual layout returns create/read/moderate capabilities independently for all six tested role/grant cases;
- Svelte compiler accepts the list, with a source assertion that only the creation anchor uses the new flag and row controls retain `canModerate`. This is syntax/source coverage, **not rendered UI coverage**.

The request-bound repository and persistence are mocked; these tests do not prove actual HTTP statuses, database effects, live updates, UI rendering, redirects or deployed localization. The denial tests use actual authorization policy but stub message functions to stable IDs.

A first `node --test` invocation treated bracketed route segments as glob syntax and discovered **0 tests**; that was not counted as a pass. The direct file invocation above executed all 19, and was repeated successfully after formatting the new test.

Direct existing Prettier CLI checked the changed production files, new Node test and two typed SSR fixtures successfully. The inventory fixture initially failed after its invocation grew; a targeted line wrap corrected it (no unrelated formatting). Final focused Prettier check of all seven source/test files: **PASS**. Final `git diff --check`: **PASS**.

Focused catalog audit: existing Add statement, organization/conversation 404 and conversation-denied message IDs are present in all configured locales **en, cs, sk, pl, hu, uk**. An initial broader scan stopped on an unrelated absent development/cs catalog; the corrected domain-scoped audit passed. No catalog files were changed.

## Translation audit — patch scope only

Loaded the translate skill and followed its audit for these three production boundaries. No platform copy was introduced or reworded. The existing Add statement label remains `m.organization_admin_add_statement_action()`. Both 404 messages remain existing Paraglide calls. Early denial delegates to the existing localized `organization_authorization_conversation_denied` guard. No new accessibility labels, hints, metadata, errors or validation copy.

- Translated locales: none newly translated; existing required messages verified in all six configured locales.
- Changed message domains/generated files: **none**.
- New hardcoded platform-copy exceptions: **none**.
- Organization-authored content: untouched; remains outside Paraglide.
- Native-speaker review: not claimed.

## Deliberately unexecuted / parent follow-up

Per the explicit bounded source-only contract: no package-manager command, Vitest/config/SDK bootstrap, full typecheck/build/full suite, i18n generation, shared verification metadata update, browser, HTTP, authentication operation, fixture mutation or SQL was run. Existing modified Vitest fixtures were **not executed**. Their updates preserve the new PageData field without changing authored copy or weakening types. No local AI resolver/mock/production logic, migrations, grants or role bundles were changed.

Parent should review and then perform the actual owner/viewer/scoped-moderator list and direct creation-page/direct-data/action retest. Verify creation remains available to owner/admin, read-only inventories stay readable, moderators retain moderation controls but no creation anchor, and unauthorized creation load/action return the correct early 403. Do not promote the historical acceptance-05 failure until actual retest evidence exists.

No commit/reset or unrelated formatting. No saved identity, server state, retained one-published/one-denied/one-draft QA rows, grants, memberships or conversation counts were manipulated or re-verified by this task. The inherited Root5184/Themis-English/grants0/103-conversations/13-members baseline is not a fresh runtime assertion here.

All source and documentation ownership for this bounded patch is **RELEASED** at handoff. No browser/auth/QA lease was acquired.
