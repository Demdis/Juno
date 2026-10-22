# 02 — existing invitation API guards and lifecycle audit

**READY FOR INDEPENDENT REVIEW — bounded backend slice only.** Independent verification has not been performed by this implementer. No next-ticket work is authorized by this report.

## Scope and prerequisite evidence

Candidate: `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-release-j87acj6_/candidate`.
Baseline: production 0.1.20, HEAD `b865449219fe04c546650c62bf36c90fb40041e2`, branch `finish/ticket-01-access-guard`.

Before edits, captured all 52 existing changed paths with SHA-256, full porcelain status, HEAD and index. Package preflight compared candidate package.json declarations, installed public package metadata and pnpm-lock.yaml importer resolutions: Better Auth and auth are all exactly **1.6.27**. No upgrade or dependency modification.

Public-source schema preflight: `src/lib/server/db/control/schema.ts` exports `application.schema.ts`. Its existing `controlAuditEvents` maps to baseline `drizzle/control/0000_conscious_sister_grimm.sql`, `control_audit_event`: primary-key text id; nullable text organization_id, actor_user_id and target_id; required text action and target_type; nullable jsonb metadata; required bigint created_at with existing millisecond default. Action is unconstrained text, not a new enum. Writer supplies all required non-default fields and role/state JSON metadata. No schema, migration or DB metadata query was necessary or performed. This is source compatibility evidence, not live database verification.

## Production changes and exact source proof

Only three production paths changed:

- New `auth-organization-invitation-access.ts`: byte-identical to approved Root helper. Only `/organization/get-full-organization` and `/organization/list-invitations` are guarded; authoritative session, anonymous denial, current target membership and both `memberDirectory.read` and `invitation.create`, using existing central roles. Installed slug > explicit ID > active preference semantics are retained for full organization reads, explicit ID > active preference for list reads, and harmless no-active full-organization null discovery survives. Recipient capability lookup, own organization discovery and other auth paths are unaffected.
- New `auth-organization-invitation-audit.ts`: byte-identical to approved Root helper. Existing control audit writer; SHA-256 capability fingerprint; canonical actor/result; role/state-only metadata; created/resent/accepted/declined/revoked lifecycle hooks. WeakSets retain only result/organization object identity for creation-versus-resend and active-pending cancellation classification. No raw capability or recipient email is stored in audit rows.
- `auth.ts`: exact captured preimage plus only the authorized string insertions below. A complete byte comparison passes, as does parse/print equality using installed TypeScript resolved with `createRequire(candidate/package.json)`. This is a full-file proof, not merely selected-line inspection. The remaining email service, default verification/auto-sign-in/reset behavior, session/cookie/provider options, role configuration, development-auth selection and root-bootstrap code are unchanged. No Root development-mail selection was copied.

```diff
--- auth.ts (entry)
+++ auth.ts (final)
@@ -2,6 +2,8 @@
 import * as m from '$lib/paraglide/messages';
 import { createAuthEmailService, type AuthEmailEnvironment } from '$lib/server/auth-email';
 import { organizationAccessControl, organizationRoles } from '$lib/server/auth-permissions';
+import { organizationInvitationAccess } from '$lib/server/auth-organization-invitation-access';
+import { createControlOrganizationInvitationAudit } from '$lib/server/auth-organization-invitation-audit';
 import { createControlDb } from '$lib/server/db/control/client';
 import { platformBootstrap, user } from '$lib/server/db/control/schema';
 import { developmentAuth } from '$lib/server/development-auth';
@@ -62,6 +64,7 @@
 ) => {
 	const controlDatabase = createControlDb(database);
 	const email = createAuthEmailService(env);
+	const invitationAudit = createControlOrganizationInvitationAudit(controlDatabase);
 
 	return betterAuth({
 		baseURL: env.BETTER_AUTH_URL,
@@ -122,7 +125,9 @@
 				}
 			: {}),
 		hooks: {
+			before: organizationInvitationAccess,
 			after: createAuthMiddleware(async (context) => {
+				await invitationAudit.after(context);
 				if (!['/sign-up/email', '/sign-in/email'].includes(context.path)) return;
 
 				const authenticatedUser = context.context.newSession?.user;
@@ -150,7 +155,8 @@
 				allowUserToCreateOrganization: false,
 				membershipLimit: Number.MAX_SAFE_INTEGER,
 				dynamicAccessControl: { enabled: false },
-				disableOrganizationDeletion: true
+				disableOrganizationDeletion: true,
+				organizationHooks: invitationAudit.organizationHooks
 			}),
 			sveltekitCookies(getRequestEvent)
 		]
```

## Tests: memory fixtures, not actual runtime activity

Copied only the two approved ordinary Root specs and made narrow owning-test additions. Access spec enables the normal anonymous plugin solely so its authoritative anonymous fixture field is represented by the installed schema; it adds both-directory anonymous denial coverage. Audit spec adds expired resend creating a different capability and expired cancellation producing no revoke event. No production policy was changed for test convenience.

Third spec `auth-invitation-wiring.spec.ts` uses ordinary Vitest doubles for control DB creation, adapter, minimal auth factory and hook factories. It captures registration, audit-before-bootstrap ordering for sign-in and sign-up, no bootstrap without newSession or on unrelated paths, audit failure preventing subsequent bootstrap, and baseline email-disabled options. It never constructs a real DB connection. The full-file proof above also covers all unchanged email-enabled/dev/provider configuration branches.

New owning-spec measured counts:

- `auth-organization-invitation-access.spec.ts`: **26 passed**.
- `auth-organization-invitation-audit.spec.ts`: **12 passed**.
- `auth-invitation-wiring.spec.ts`: **1 passed**.

Access tests exercise the installed plugin via in-memory `auth.handler` Requests and `auth.api`, including directory denial and permission success, slug/ID precedence, active preference, current membership/session expiry, authoritative anonymous denial, harmless null discovery, recipient lookup and own-membership discovery. Audit tests pin real installed 1.6.27 dispatch identity through creation, pending resend, expired resend/new ID, revoke/repeat/expired revoke, accept/reject/mismatch, expiry, canonical fingerprints/no recipient PII, audit failure following durable mutations, and swallowed delivery failures without delivery-success events.

All accounts, cookie headers, invitations and mutations above are synthetic memoryAdapter object-store fixtures or doubles. `http://localhost:5173` is only the synthetic Request/base URL; no listener, network request, actual runtime account/invitation/email operation, provider call or database integration was used. Chromium below is the ordinary component test project, not an authenticated application browser journey.

## Final gates

All final gates below pass. Final production bytes were already present for the earlier successful i18n compile and Node build; subsequent changes were test-only. Their successful logs are retained and referenced rather than claiming they were rerun on resume.

| Gate | Exit | Result |
| --- | ---: | --- |
| Official direct / nested pnpm and nested Node | 0 each | 11.21.0 / 11.21.0; v24.22.0 |
| Final six owned paths ESLint | 0 | Pass, after removal of unused mock parameter |
| Final six owned paths Prettier | 0 | Pass |
| Final types | 0 | **0 errors / 4 baseline warnings in 3 files** |
| Final focused ordinary server tests | 0 | **10 files / 195 tests passed** |
| Fresh final whole ordinary Vitest, including standard Chromium | 0 | **125 files passed / 16 skipped; 828 tests passed / 75 skipped (903 total)** |
| Official i18n compile | 0 | Prior successful gate on unchanged production/catalog bytes |
| Node production build | 0 | Prior successful gate on unchanged production bytes |
| Tracked and untracked whitespace | 0 / no diagnostics | git diff --check plus every untracked file check and owned-source trailing-space/newline assertions |
| Full source, path-set, hash, status, HEAD, branch and index proof | 0 | Pass |

Final whole count was measured again after the last unused-parameter edit, not reused from the earlier 828 result. Default 75 opt-in skips were preserved; no integration opt-in flags were set.

Translation skill audit (loaded with project i18n guidance): the three production files add no platform UI copy, catalog IDs or domains. Status-only API denials and internal developer invariant text do not create new interface chrome. Existing settings/catalogs remain unchanged. Registered catalog audit: **6 locales / 29 domains / 170 present catalogs / 4 pre-existing fallback catalogs / 0 placeholder-name mismatches**; present-catalog key parity and per-locale global ID uniqueness pass. No organization-authored content was translated and no native-language review is claimed.

### Resolved execution history

An initial new anonymous test failed because the memory fixture lacked the anonymous plugin's schema field; the owning fixture was corrected without weakening the assertion or changing production. Earlier ESLint flagged the unused mock parameter; it was removed and the final lint/type/focused/whole gates above were freshly measured. Earlier static proof attempts stopped in helper tooling before preservation finalization; no product defect or successful preservation proof was inferred from those attempts. The final proof regenerates expected auth source directly from the saved preimage, asserts each authorized replacement occurs exactly once, compares the entire file byte-for-byte, and resolves TypeScript from the candidate package rather than a bare private-directory import. Both helper files compare byte-for-byte with approved Root source. All earlier stops are superseded by actual final assertions, not erased.

## Final preservation manifest

**All 52 entry paths retain every byte and original status.** Exactly six additional changed paths are owned by this slice, giving **58** total. No exceptions or new settings edits. Table entry hash equals final hash for every preserved path; a dash means the path was clean/absent outside the entry-52 set. Status is final Git porcelain status (`??` untracked, ` M` modified). All hashes are SHA-256.

| Path | Status | Entry SHA-256 | Final SHA-256 |
| --- | --- | --- | --- |
| `messages/account/cs.json` | ` M` | `45a0cf59af5541e6a416e6b9d490a9fd194ae451d245022ddc3b4baa8f227488` | `45a0cf59af5541e6a416e6b9d490a9fd194ae451d245022ddc3b4baa8f227488` |
| `messages/account/en.json` | ` M` | `b8f6ecd9fed60eb0169d38c3ebdb7c142a3b22417e21d491274f2813ba0367db` | `b8f6ecd9fed60eb0169d38c3ebdb7c142a3b22417e21d491274f2813ba0367db` |
| `messages/account/hu.json` | ` M` | `19545d4fda17a0a04bbdaced76a3da65b2bf7538bfcdc4512b05ef5e0aaed804` | `19545d4fda17a0a04bbdaced76a3da65b2bf7538bfcdc4512b05ef5e0aaed804` |
| `messages/account/pl.json` | ` M` | `8e37b6384fed3b31bc403385d726d213983df26aa4c43bd460dcf4e0c5283586` | `8e37b6384fed3b31bc403385d726d213983df26aa4c43bd460dcf4e0c5283586` |
| `messages/account/sk.json` | ` M` | `ba5aac07c0c8002d494515fabe9a4d63b72b45bcfe7099eb4fb55849c7a12383` | `ba5aac07c0c8002d494515fabe9a4d63b72b45bcfe7099eb4fb55849c7a12383` |
| `messages/account/uk.json` | ` M` | `b3a25152917466da8808851fceb0993fcfc8b130bac82f5badb224fe263231d4` | `b3a25152917466da8808851fceb0993fcfc8b130bac82f5badb224fe263231d4` |
| `messages/organization-authorization/cs.json` | `??` | `103c7ed29bc379fe3b62451cdcff55348fbfeae9d612bbc9c6143360000836c9` | `103c7ed29bc379fe3b62451cdcff55348fbfeae9d612bbc9c6143360000836c9` |
| `messages/organization-authorization/en.json` | `??` | `f7c449f9bd2de127bb24ba6443786c508736ddd009cd7410b337b8f58339ccd9` | `f7c449f9bd2de127bb24ba6443786c508736ddd009cd7410b337b8f58339ccd9` |
| `messages/organization-authorization/hu.json` | `??` | `f317d99edd9a481adab010badadf7a63d1f4b4ec8678d6805f8d8c360ea69a8a` | `f317d99edd9a481adab010badadf7a63d1f4b4ec8678d6805f8d8c360ea69a8a` |
| `messages/organization-authorization/pl.json` | `??` | `af46e7b274a535afbe0f1e0916106539b242c006c76b3ce3520a7c3ab5c6917c` | `af46e7b274a535afbe0f1e0916106539b242c006c76b3ce3520a7c3ab5c6917c` |
| `messages/organization-authorization/sk.json` | `??` | `52cd481121c5472f4e1745fde3a26e0b36f3880fa05a6888c3ea009215b02012` | `52cd481121c5472f4e1745fde3a26e0b36f3880fa05a6888c3ea009215b02012` |
| `messages/organization-authorization/uk.json` | `??` | `fff20764dc0b4b374cbedc2e6301e3ff6d2904fb0a65ffd062844de1370a81a8` | `fff20764dc0b4b374cbedc2e6301e3ff6d2904fb0a65ffd062844de1370a81a8` |
| `messages/organization-workspace/cs.json` | `??` | `764365e8177daea7b064a15500c83c513dbfec1b739961b5ed13787b70288507` | `764365e8177daea7b064a15500c83c513dbfec1b739961b5ed13787b70288507` |
| `messages/organization-workspace/en.json` | `??` | `0e98b6e568c44d3c0d30e2857b528ec7e2af3d6b413e3189cd84d52833c0f693` | `0e98b6e568c44d3c0d30e2857b528ec7e2af3d6b413e3189cd84d52833c0f693` |
| `messages/organization-workspace/hu.json` | `??` | `7caac43c4becda9ec69bf97871f3ff82a65e69ee90978c6a56447ead07a7b98a` | `7caac43c4becda9ec69bf97871f3ff82a65e69ee90978c6a56447ead07a7b98a` |
| `messages/organization-workspace/pl.json` | `??` | `8c6964e8184712f255feb204eff13e930cb7b7a2a23d3f8ca177703aca8cc4aa` | `8c6964e8184712f255feb204eff13e930cb7b7a2a23d3f8ca177703aca8cc4aa` |
| `messages/organization-workspace/sk.json` | `??` | `f8a2a190af4fd737a91fe42ce000907254c309e4562f7d7d01c3dfa037f61a2c` | `f8a2a190af4fd737a91fe42ce000907254c309e4562f7d7d01c3dfa037f61a2c` |
| `messages/organization-workspace/uk.json` | `??` | `9dfb4566eca47ede031627fa22b34da2cc0ee0e807684a51e7772f8e4448a78e` | `9dfb4566eca47ede031627fa22b34da2cc0ee0e807684a51e7772f8e4448a78e` |
| `project.inlang/settings.json` | ` M` | `6198bf0f75ce48eb1a962e16643b2222eea7368a89b3619bb77fc5ee84e68825` | `6198bf0f75ce48eb1a962e16643b2222eea7368a89b3619bb77fc5ee84e68825` |
| `src/lib/components/organization-admin-sidebar.svelte` | ` M` | `b704b0bdd877f794f9b96f062faa686edf7b568c76194298a4140baca9ee4a0c` | `b704b0bdd877f794f9b96f062faa686edf7b568c76194298a4140baca9ee4a0c` |
| `src/lib/server/account-authorization.ts` | ` M` | `b8ad45e6b045d9d07610967128cf0892a23b9185de3828c818b7cab469d81322` | `b8ad45e6b045d9d07610967128cf0892a23b9185de3828c818b7cab469d81322` |
| `src/lib/server/account-organization-discovery.spec.ts` | `??` | `2719d91d02cbe0ff91a72edee96f2e19bef7e26acb61de4186a760ec1f626285` | `2719d91d02cbe0ff91a72edee96f2e19bef7e26acb61de4186a760ec1f626285` |
| `src/lib/server/account-organization-discovery.ts` | `??` | `bc930755be5b9c5a149cfba590dad026bbc53649b29c9bc70cb89eb6192037e6` | `bc930755be5b9c5a149cfba590dad026bbc53649b29c9bc70cb89eb6192037e6` |
| `src/lib/server/auth-invitation-wiring.spec.ts` | `??` | `—` | `4d962689f53514553a33080443a5e3a374d6f2655d1cbde7dc1e8586eed07723` |
| `src/lib/server/auth-organization-invitation-access.spec.ts` | `??` | `—` | `0eafae30565f020c9af2fb3dd8d0572f8e8217ab60722ea56f5ba63256c4d14b` |
| `src/lib/server/auth-organization-invitation-access.ts` | `??` | `—` | `e668493cc96178b05cdf3743901a06a650b63945c1fd22b048287f67f7a5ac93` |
| `src/lib/server/auth-organization-invitation-audit.spec.ts` | `??` | `—` | `9079cb94d0ea3ac6d2b4bb42f760dd7197c3d7412451e86a4cf0c927c26ecc3c` |
| `src/lib/server/auth-organization-invitation-audit.ts` | `??` | `—` | `e0ef30b63ae3c6c6610800998aa384068fbdaae0c375035c1a96a828afa39c85` |
| `src/lib/server/auth.ts` | ` M` | `—` | `d9c0988ad3bf99877173eb50e8d408ec39d3bc6458481f4d8a4afb2b41bc547b` |
| `src/lib/server/authorization-localization.spec.ts` | `??` | `fcda4c9b2a94d80e86f76751eb5993869e21054915550079ac1c1e99f646293a` | `fcda4c9b2a94d80e86f76751eb5993869e21054915550079ac1c1e99f646293a` |
| `src/lib/server/organization-authorization.ts` | ` M` | `3c9c6cd76080c35bcee5028caaf6cfe5f669bc290ca641793301a8f89ab2c673` | `3c9c6cd76080c35bcee5028caaf6cfe5f669bc290ca641793301a8f89ab2c673` |
| `src/lib/server/organization-navigation.ts` | ` M` | `0b627f9483e5d6fac76ec6b32c1f587fee66b5cd43b4da20d17e744694f71684` | `0b627f9483e5d6fac76ec6b32c1f587fee66b5cd43b4da20d17e744694f71684` |
| `src/lib/server/organization-workspace-overview.spec.ts` | `??` | `7ea86d278b85190b41585c8fd1296218e8b2af76c023fc8e3fbafb6ed965c630` | `7ea86d278b85190b41585c8fd1296218e8b2af76c023fc8e3fbafb6ed965c630` |
| `src/lib/server/organization-workspace-overview.ts` | `??` | `a902667fe2759b95c938972c5599d78dfca67ffe61355806b76614b3cfb8ef36` | `a902667fe2759b95c938972c5599d78dfca67ffe61355806b76614b3cfb8ef36` |
| `src/lib/server/repositories/ambassadors.ts` | ` M` | `7b019e28d55524555d18fb083428dcd7ebf294186def27994dd5ebe80ed97cb6` | `7b019e28d55524555d18fb083428dcd7ebf294186def27994dd5ebe80ed97cb6` |
| `src/lib/server/repositories/organizations-discovery.spec.ts` | `??` | `117e2b2419dfe54a33732f7f40bfb0d083a8160c0e47c9f69f202e18cd17d6c4` | `117e2b2419dfe54a33732f7f40bfb0d083a8160c0e47c9f69f202e18cd17d6c4` |
| `src/lib/server/repositories/organizations-statement-metadata.spec.ts` | `??` | `97c5aee4990d79e1ab911fafb94cd162bda6cc301bdcc276f37221a63c83b409` | `97c5aee4990d79e1ab911fafb94cd162bda6cc301bdcc276f37221a63c83b409` |
| `src/lib/server/repositories/organizations.ts` | ` M` | `d958e31891c4c8986a45bf8651836d75605d2d950d3c28f7ecc24ad948b78e9c` | `d958e31891c4c8986a45bf8651836d75605d2d950d3c28f7ecc24ad948b78e9c` |
| `src/routes/(account)/account/+page.server.ts` | ` M` | `367cdbc06813864dac60387e2fe47691ae812bce0e8ffa16a9de7fd686920332` | `367cdbc06813864dac60387e2fe47691ae812bce0e8ffa16a9de7fd686920332` |
| `src/routes/(account)/account/+page.svelte` | ` M` | `04edccfc1a659065e1ac3434f6a7f73eedad80376e86cd14bf21988c719bfdd4` | `04edccfc1a659065e1ac3434f6a7f73eedad80376e86cd14bf21988c719bfdd4` |
| `src/routes/(account)/account/discovery.svelte.spec.ts` | `??` | `cd510c7a462aade8a4fe5dbb8b014d506f9beb8afbc8e5c9341c6e9111c0d8e9` | `cd510c7a462aade8a4fe5dbb8b014d506f9beb8afbc8e5c9341c6e9111c0d8e9` |
| `src/routes/(account)/account/page.server.spec.ts` | `??` | `4bf3c51812841ebc7d7c1eb3813808d4782d72f27cba56de250b87705bbdad3b` | `4bf3c51812841ebc7d7c1eb3813808d4782d72f27cba56de250b87705bbdad3b` |
| `src/routes/(org)/o/[organizationSlug]/admin/+page.server.ts` | ` M` | `5351cf48a3ef48def97e62448a180381167c8133fa289fb1499233486aa2a6d2` | `5351cf48a3ef48def97e62448a180381167c8133fa289fb1499233486aa2a6d2` |
| `src/routes/(org)/o/[organizationSlug]/admin/+page.svelte` | ` M` | `b08dfd8dc30925ced4966b7a4cbe6ea07447dd40e5448aadab4f95cc26b9356d` | `b08dfd8dc30925ced4966b7a4cbe6ea07447dd40e5448aadab4f95cc26b9356d` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/+page.server.ts` | ` M` | `a268390aa657b31e4c5472586ed63d7cf51a1e78190562ef39bd75d6bc74beb6` | `a268390aa657b31e4c5472586ed63d7cf51a1e78190562ef39bd75d6bc74beb6` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/+page.svelte` | ` M` | `6c61112f9b1c893e42dff3579ee7cc26e4a4d64d63cffa02cb318b581623f4e7` | `6c61112f9b1c893e42dff3579ee7cc26e4a4d64d63cffa02cb318b581623f4e7` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+layout.server.ts` | ` M` | `bb370b00b99e7bdf73aaf20f176fd44f66f5629be6f53d5ecf3c8fdaa9223f71` | `bb370b00b99e7bdf73aaf20f176fd44f66f5629be6f53d5ecf3c8fdaa9223f71` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/+page.server.ts` | `??` | `582f454325af0c6dbabb0e58ca17788e777a7e8d85d0a7c31885a54a02e68a1c` | `582f454325af0c6dbabb0e58ca17788e777a7e8d85d0a7c31885a54a02e68a1c` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/page.server.spec.ts` | `??` | `9e84c9dcc0d0e3da48a798737fb41912dc6e0dbf92229d8903def3abc1b75af1` | `9e84c9dcc0d0e3da48a798737fb41912dc6e0dbf92229d8903def3abc1b75af1` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/layout.server.spec.ts` | `??` | `4cc6d27184cb67ca99cfc3e5c909d06231cb5c6291252dab5174fab892ff3071` | `4cc6d27184cb67ca99cfc3e5c909d06231cb5c6291252dab5174fab892ff3071` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/+page.svelte` | ` M` | `647c07344b315e500565d43bb569bf1475787625c04ccd521354043bc7e08eb4` | `647c07344b315e500565d43bb569bf1475787625c04ccd521354043bc7e08eb4` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/creation-permission.svelte.spec.ts` | `??` | `596dc6201562261263b4853efc1464bd448d3e082b5225e22cc0db200ffc065d` | `596dc6201562261263b4853efc1464bd448d3e082b5225e22cc0db200ffc065d` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/+page.server.ts` | ` M` | `af24455d46f76b15d2056b1795298f49697aea87424fcd7b7a2387262d31f988` | `af24455d46f76b15d2056b1795298f49697aea87424fcd7b7a2387262d31f988` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/page.server.spec.ts` | `??` | `4e190f50f448d1e259762f561b3639fba2e0d61c5604219496f1a672ae01b80c` | `4e190f50f448d1e259762f561b3639fba2e0d61c5604219496f1a672ae01b80c` |
| `src/routes/(org)/o/[organizationSlug]/admin/discovery.server.spec.ts` | `??` | `297b0c64f2c0401776452b7b9df332cdd702d09e2f7c7282be5cb899d54ff4e8` | `297b0c64f2c0401776452b7b9df332cdd702d09e2f7c7282be5cb899d54ff4e8` |
| `src/routes/(org)/o/[organizationSlug]/admin/discovery.spec-fixtures.ts` | `??` | `3f6dd592b55b6b531c7f0920c3c9b5ba46819e9ae555ca40e8517f75baf67969` | `3f6dd592b55b6b531c7f0920c3c9b5ba46819e9ae555ca40e8517f75baf67969` |
| `src/routes/(org)/o/[organizationSlug]/admin/discovery.svelte.spec.ts` | `??` | `e80b7456370c59078393cc2a375f8665952f57164ed533f93b312d7aade9a853` | `e80b7456370c59078393cc2a375f8665952f57164ed533f93b312d7aade9a853` |
| `src/routes/(org)/o/[organizationSlug]/admin/sidebar-discovery.spec-fixture.svelte` | `??` | `32b0c1e449f0a539c6560638d40013da3f0f7e75c2f1d2ccd075a9a04e7f851e` | `32b0c1e449f0a539c6560638d40013da3f0f7e75c2f1d2ccd075a9a04e7f851e` |

HEAD and branch remain exactly as stated above. Index SHA-256 remains `84c332a8f8208350d45d781e573ae3cf6165039435378dc67cc4f948a642d758`; staged diff is empty. Final status path-set equality is exactly entry52 plus auth.ts, the two helpers and three specs, and every entry status is unchanged. Owner-private evidence includes entry snapshot/preimage, commands and exits, final status and full final SHA manifest under `/tmp/juno-bounded02-private`. Public report contains only technical paths, hashes, counts and public-source hunks, not raw private captures or fixture identities/cookies/capabilities.

## Durability, delivery and follow-ons

Audits are awaited and failures propagate, but installed plugin writes may already be durable before an audit failure. This is **not atomic rollback**. Lifecycle events do **not** assert successful invitation delivery; the plugin can swallow sender failures or schedule delivery in background work. Expired rejection is not logged as successful decline and no-op/repeated/expired cancellation is not represented as a fresh revocation. Tests pin these installed behaviors without adding application consent policy.

This is only protection/auditing of existing APIs, not full invitation feature closure, recipient UI availability, callback continuity or release approval. Sender, repository lifecycle, Members/recipient UI, signup/verification-return callbacks, provider delivery and actual runtime acceptance remain explicit follow-ons; the candidate's absent recipient route remains a known gap. No emailVerified policy was invented in a recipient wrapper. Do not infer delivery or full invitation-flow readiness from memory tests.

## Safety and handoff

This report is the only intentional Root write. No Root source/index/HEAD/runtime/auth/browser operations or checks; no schema/SQL/migration operations; no installs, dependency repair/copy/link, custom test runner/config, SDK/private SOURCE/E2E harness, real identity/role/provider/invitation/email operations, stage/commit/deploy/reset/clean/branch switch or subagents. Candidate actual `.dev.vars` and non-example `.env*` absence was asserted without reading secrets.

All CLI/helper/package stdout and stderr were shell-redirected privately before execution, under umask 077. Evidence directory mode is 0700 and every evidence file is 0600, including from creation; no helper source was printed. Commands used the existing official shim, Node 24.22.0 and cached Corepack with network disabled, in a benign allowlisted environment without inherited DB/provider/auth or integration-opt-in values. Git optional locks were disabled. No release/check lease was acquired or held; all foreground checks returned.

**READY FOR INDEPENDENT REVIEW of this bounded existing-API directory-access and lifecycle-audit slice only.** No next work was started.
