# 02 — optional production invitation sender and repository lifecycle

**READY FOR INDEPENDENT REVIEW — this bounded backend slice only.** The previous API guard/audit slice was independently verified before this work. This report is implementation/test evidence, not a new independent verification, full feature closure or deployment approval.

## Boundary, baseline and preservation

Candidate: `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-release-j87acj6_/candidate`.
HEAD: `b865449219fe04c546650c62bf36c90fb40041e2`; branch: `finish/ticket-01-access-guard`; production baseline 0.1.20.

Entry snapshot captured all **58** previously verified changed paths, every SHA-256, complete porcelain status, HEAD and index before editing. Exactly three prior-path exceptions were authorized and implemented:

1. `src/lib/server/auth.ts`: only the approved conditional organization invitation sender block after `allowUserToCreateOrganization: false`. Existing audit before/after hooks and organizationHooks placement remain unchanged.
2. `project.inlang/settings.json`: exactly one organization-invitations domain registration after organization-authorization, preserving workspace/authorization and every existing pattern.
3. `src/lib/server/auth-invitation-wiring.spec.ts`: typed email-service double, default undefined reset, real locale/catalog imports and restoration, plus appended sender cases. Original hook/bootstrap test and all its assertions remain intact.

The other **55 prior paths are byte-identical**, with all 58 original statuses preserved. Ten newly changed paths (two formerly clean auth-email files, two new repository files and six new catalogs) bring the exact final changed-path set to **68**. No unrelated fixture, source or setting was modified.

Public installed package metadata, candidate declarations and lock importer resolutions remain Better Auth/auth **1.6.27**. No dependency/schema/migration changes or database metadata queries occurred.

## Production implementation

- `auth-email.ts`: only an optional `sendOrganizationInvitation` method/comment in `AuthEmailService` and the configured provider return implementation using the existing send helper. Entire final file equals approved Root bytes and the captured preimage with those two minimal additions. The console-only service deliberately lacks this method, so it does not log invitation capabilities. Existing verification/reset, default configuration, provider transport, templates and error handling are unchanged.
- `auth.ts`: optional sender registration only when the selected service implements invitation delivery. It derives an encoded `/account/invitations/{id}` URL from trusted configured `BETTER_AUTH_URL`, supplies exact localized Root email copy and role labels, and awaits the optional service. No request-supplied origin is used. No Root development-mail selector was copied. Email verification, auto-sign-in, resets, session/cookies, providers, roles, development-auth, audit and root bootstrap remain unchanged outside this block.
- New `repositories/organization-invitations.ts`: byte-identical to the approved Root file. Request wrapper resolves trusted organization by slug through the existing request repository. Admin directory reads require both memberDirectory.read and invitation.create; create validates normalized email and assignable participant/viewer/moderator/admin role; owner/compound roles are rejected. Cancel requires invitation.cancel and directory-owned lookup. Resend accepts pending rows only and reports canonical returned ID/path and renewed/replaced outcome, rather than reviving an old expired capability. There are no direct database writes, invented memberships or conversation grants.
- Recipient wrapper redirects absent/anonymous identities to sign-in with encoded local return path; checks matching email, current pending state and expiry at `<= Date.now()`; and calls explicit accept/reject plugin mutations. Better Auth errors become translated stable responses; unexpected errors propagate. **It has no separate emailVerified guard**, and none was invented or claimed.

### Full-file source proofs and exact hunks

Static proof regenerated auth.ts from the saved entry preimage plus the exact sender block extracted from approved public Root source; the entire final file compares byte-for-byte. The auth-email preimage plus its two authorized additions also compares byte-for-byte, and equals Root. Settings compares exactly against its single insertion. No formatter normalization or substitute test harness was needed. Existing wiring source before appended sender cases compares exactly with the preimage after only the authorized import/mock/reset changes; original hook/bootstrap case is unchanged. Every BASE auth-email test block remains exactly present. New repository is byte-identical to approved Root.

```diff
--- src/lib/server/auth-email.ts (entry)
+++ src/lib/server/auth-email.ts (final)
@@ -30,6 +30,8 @@
 export interface AuthEmailService {
 	sendPasswordReset(input: AuthEmailInput): Promise<void>;
 	sendVerification(input: AuthEmailInput): Promise<void>;
+	/** Absent for console-only development delivery: invitation links must never be logged. */
+	sendOrganizationInvitation?(input: AuthEmailInput): Promise<void>;
 }
 
 const logAuthEmail = (kind: 'verification' | 'password-reset', to: string, url: string) => {
@@ -79,6 +81,7 @@
 
 	return {
 		sendVerification: ({ to, url, copy }) => send({ to, url, ...copy }),
-		sendPasswordReset: ({ to, url, copy }) => send({ to, url, ...copy })
+		sendPasswordReset: ({ to, url, copy }) => send({ to, url, ...copy }),
+		sendOrganizationInvitation: ({ to, url, copy }) => send({ to, url, ...copy })
 	};
 }
```

```diff
--- src/lib/server/auth.ts (entry)
+++ src/lib/server/auth.ts (final)
@@ -153,6 +153,40 @@
 				ac: organizationAccessControl,
 				roles: organizationRoles,
 				allowUserToCreateOrganization: false,
+				...(email?.sendOrganizationInvitation
+					? {
+							sendInvitationEmail: async (invitation) => {
+								await email.sendOrganizationInvitation?.({
+									to: invitation.email,
+									url: new URL(
+										`/account/invitations/${encodeURIComponent(invitation.id)}`,
+										env.BETTER_AUTH_URL
+									).href,
+									copy: {
+										subject: m.organization_invitations_email_subject({
+											organization: invitation.organization.name
+										}),
+										intro: m.organization_invitations_email_intro({
+											organization: invitation.organization.name,
+											role:
+												(
+													{
+														participant: m.organization_invitations_role_participant,
+														viewer: m.organization_invitations_role_viewer,
+														moderator: m.organization_invitations_role_moderator,
+														admin: m.organization_invitations_role_admin,
+														owner: m.organization_invitations_role_owner
+													} as Record<string, () => string>
+												)[invitation.role]?.() ?? m.organization_invitations_role_unknown()
+										}),
+										action: m.organization_invitations_email_action(),
+										expires: m.organization_invitations_email_expires(),
+										ignore: m.organization_invitations_email_ignore()
+									}
+								});
+							}
+						}
+					: {}),
 				membershipLimit: Number.MAX_SAFE_INTEGER,
 				dynamicAccessControl: { enabled: false },
 				disableOrganizationDeletion: true,
```

```diff
--- project.inlang/settings.json (entry)
+++ project.inlang/settings.json (final)
@@ -30,6 +30,7 @@
 			"./messages/organization-admin/{locale}.json",
 			"./messages/organization-workspace/{locale}.json",
 			"./messages/organization-authorization/{locale}.json",
+			"./messages/organization-invitations/{locale}.json",
 			"./messages/organization-admin-activity/{locale}.json",
 			"./messages/organization-admin-sources/{locale}.json",
 			"./messages/platform-admin/{locale}.json",
```

## Localization audit

Loaded and followed the project translate skill and i18n guidance. Registered only `messages/organization-invitations/{locale}.json` and only **22 used backend keys plus schema** in each configured locale: six role labels, five email fields, eleven repository errors. Used-message closure from auth.ts and the repository is exactly those 22 IDs, with no need to expand scope. Values and placeholders equal the corresponding approved Root entries exactly in English, Czech, Slovak, Polish, Hungarian and Ukrainian. No future panel, consent UI or other catalog keys were copied. Organization names remain authored data interpolated into platform copy.

Every existing catalog captured at entry retains its SHA-256. Registered global catalog audit passes: **6 locales / 30 domains / 176 present catalogs / 4 existing missing-catalog fallbacks / 0 placeholder-name mismatches**. Present-catalog key parity and global message-ID uniqueness per locale pass; each new catalog has exactly schema plus the same 22 keys. Generated Paraglide output was compiled by the official command, never edited directly. Tests use actual generated messages and exact locale catalog expectations, not a fake-English module. Locale getter is restored after each wiring case.

No native-human review or authenticated SSR/cookie locale journey is claimed. No organization-authored content was moved into platform catalogs.

## Ordinary tests and measured final gates

All tests are ordinary candidate Vitest tests. Repository cases exercise the installed plugin through memoryAdapter object stores and synthetic cookies/Requests; logger is disabled. New precise expiry-boundary coverage uses a Date.now mock and API double, with clock restoration. Missing user uses undefined; anonymous redirect checks the encoded local return path. Added explicit moderator acceptance persistence and email normalization case. Root consent/resend/expiry/role/tenant assertions remain in the new spec.

Email-service BASE cases/assertions are retained; only the two approved invitation cases plus a rejected-provider privacy/HTML-escaping case were added. Configured delivery uses injected fake fetch. The new console-only case also injects a fake fetch and proves it is not called. Provider error assertion is exact status-only text, excluding provider body, recipient, key and capability. HTML interpolation is escaped and no invitation link is logged.

Wiring uses DB/auth factory/adapter doubles only. Added absent/console-only no-sender cases and a six-locale by six-role matrix (including owner label and unknown-role fallback). Callback tests pin trusted origin, encoded opaque ID, recipient and exact localized copy, preserve audit hook registration, and await the fake sender rejection. This tests the callback contract, **not** actual plugin delivery propagation or successful email delivery. The original root-bootstrap/global-hook case remains intact.

Measured owning-spec counts:

- `auth-email.spec.ts`: **8 passed**.
- `auth-invitation-wiring.spec.ts`: **39 passed**.
- `repositories/organization-invitations.spec.ts`: **19 passed**.
- `auth-organization-invitation-access.spec.ts`: **26 passed**.
- `auth-organization-invitation-audit.spec.ts`: **12 passed**.

Repository coverage includes invitation-only creation before explicit acceptance, participant/moderator role persistence, no conversation grant, unauthorized admin operations, mismatch, expired/revoked/declined no-join, same-ID pending resend, expired resend new ID with old link unavailable and replacement pending approximately 48 hours, reuse of another existing pending invitation with its actual role/ID, foreign-organization cancel/resend 404, absent/anonymous sign-in, rejected owner/compound roles, and exact wrapper expiry equality before any mutation. Expiry tests use finite fixture dates/mocked clock, not real elapsed waiting or new expiry policy.

| Gate | Exit | Final evidence |
| --- | ---: | --- |
| Official direct / nested pnpm; nested Node | 0 each | 11.21.0 / 11.21.0; v24.22.0 |
| Owned Prettier | 0 | All 13 owned paths pass |
| Owned ESLint | 0 | Six owned TypeScript files pass |
| Official i18n compile, before tests | 0 | New 22-key domain compiled successfully |
| Focused normal server | 0 | **12 files / 260 tests passed** |
| Types | 0 | **0 errors / 4 baseline warnings in 3 files** |
| Node production build | 0 | Pass on final bytes |
| Fresh whole normal Vitest, including managed Chromium | 0 | **126 files passed / 16 skipped; 889 tests passed / 75 skipped (964 total)** |
| Tracked and all untracked whitespace | 0 / no diagnostics | git diff --check and no-index checks, plus owned trailing-space/newline assertions |
| Exact source/catalog/preservation/status/HEAD/index assertions | 0 | Pass |

The final focused/types/lint/format/build/whole runs occurred after the last test-only fake-fetch edit. Whole count is a fresh measured run, not reuse of 828 from the previous slice or an additive estimate. The default 75 opt-in skips remain; no integration flags were enabled. Initial and final gates passed; no failed product gate is being concealed. The official compile preceded tests and later source edits were test-only.

## Final complete SHA-256 manifest

Entry hashes are from the 58-path pre-edit snapshot. A dash denotes a newly changed path outside that set, not an exemption for old content. Exactly the three declared exceptions differ among the original 58; every other entry hash equals final. Status is final Git porcelain status.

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
| `messages/organization-invitations/cs.json` | `??` | `—` | `426049c7c540869f30335a3489800d010612257089b16e8fe6c851e0f2f82cad` |
| `messages/organization-invitations/en.json` | `??` | `—` | `2f8220511c7245c74bd0a9fa636cb0c4229bd0bc2f5b3a5528ff4d019f1e63de` |
| `messages/organization-invitations/hu.json` | `??` | `—` | `f2523459b7a8b90477c160f9226b0bb3bd0465c7d66704921ded320725491cf8` |
| `messages/organization-invitations/pl.json` | `??` | `—` | `a5679907db58a90586bd3dbfed57964e649147934c2f37481b1aca6ddd924400` |
| `messages/organization-invitations/sk.json` | `??` | `—` | `b1a5b784fb074201d6a20496d63d5e1907d976bf625843a1347cb1e0f11f298d` |
| `messages/organization-invitations/uk.json` | `??` | `—` | `cb670e3f589ccc7896febfda3ee42c85711661fb4bf44d2476dcc9b6ee40f0c6` |
| `messages/organization-workspace/cs.json` | `??` | `764365e8177daea7b064a15500c83c513dbfec1b739961b5ed13787b70288507` | `764365e8177daea7b064a15500c83c513dbfec1b739961b5ed13787b70288507` |
| `messages/organization-workspace/en.json` | `??` | `0e98b6e568c44d3c0d30e2857b528ec7e2af3d6b413e3189cd84d52833c0f693` | `0e98b6e568c44d3c0d30e2857b528ec7e2af3d6b413e3189cd84d52833c0f693` |
| `messages/organization-workspace/hu.json` | `??` | `7caac43c4becda9ec69bf97871f3ff82a65e69ee90978c6a56447ead07a7b98a` | `7caac43c4becda9ec69bf97871f3ff82a65e69ee90978c6a56447ead07a7b98a` |
| `messages/organization-workspace/pl.json` | `??` | `8c6964e8184712f255feb204eff13e930cb7b7a2a23d3f8ca177703aca8cc4aa` | `8c6964e8184712f255feb204eff13e930cb7b7a2a23d3f8ca177703aca8cc4aa` |
| `messages/organization-workspace/sk.json` | `??` | `f8a2a190af4fd737a91fe42ce000907254c309e4562f7d7d01c3dfa037f61a2c` | `f8a2a190af4fd737a91fe42ce000907254c309e4562f7d7d01c3dfa037f61a2c` |
| `messages/organization-workspace/uk.json` | `??` | `9dfb4566eca47ede031627fa22b34da2cc0ee0e807684a51e7772f8e4448a78e` | `9dfb4566eca47ede031627fa22b34da2cc0ee0e807684a51e7772f8e4448a78e` |
| `project.inlang/settings.json` | ` M` | `6198bf0f75ce48eb1a962e16643b2222eea7368a89b3619bb77fc5ee84e68825` | `7da7b4fc528316645c4d05371ab13d8809f8f6df5295ef8744128fdee4504ade` |
| `src/lib/components/organization-admin-sidebar.svelte` | ` M` | `b704b0bdd877f794f9b96f062faa686edf7b568c76194298a4140baca9ee4a0c` | `b704b0bdd877f794f9b96f062faa686edf7b568c76194298a4140baca9ee4a0c` |
| `src/lib/server/account-authorization.ts` | ` M` | `b8ad45e6b045d9d07610967128cf0892a23b9185de3828c818b7cab469d81322` | `b8ad45e6b045d9d07610967128cf0892a23b9185de3828c818b7cab469d81322` |
| `src/lib/server/account-organization-discovery.spec.ts` | `??` | `2719d91d02cbe0ff91a72edee96f2e19bef7e26acb61de4186a760ec1f626285` | `2719d91d02cbe0ff91a72edee96f2e19bef7e26acb61de4186a760ec1f626285` |
| `src/lib/server/account-organization-discovery.ts` | `??` | `bc930755be5b9c5a149cfba590dad026bbc53649b29c9bc70cb89eb6192037e6` | `bc930755be5b9c5a149cfba590dad026bbc53649b29c9bc70cb89eb6192037e6` |
| `src/lib/server/auth-email.spec.ts` | ` M` | `—` | `5df3459ad10770e27066a6041873e805e2f7c0237b01e326b762f03d302007e6` |
| `src/lib/server/auth-email.ts` | ` M` | `—` | `ab10787c4c9cb33e80482f40a73fb3c9247b086eceade63abb73d09cfab1f685` |
| `src/lib/server/auth-invitation-wiring.spec.ts` | `??` | `4d962689f53514553a33080443a5e3a374d6f2655d1cbde7dc1e8586eed07723` | `fde30115e604b9116347c49090bacda54f8d247e96ed2eaddf099f7d17ac09dc` |
| `src/lib/server/auth-organization-invitation-access.spec.ts` | `??` | `0eafae30565f020c9af2fb3dd8d0572f8e8217ab60722ea56f5ba63256c4d14b` | `0eafae30565f020c9af2fb3dd8d0572f8e8217ab60722ea56f5ba63256c4d14b` |
| `src/lib/server/auth-organization-invitation-access.ts` | `??` | `e668493cc96178b05cdf3743901a06a650b63945c1fd22b048287f67f7a5ac93` | `e668493cc96178b05cdf3743901a06a650b63945c1fd22b048287f67f7a5ac93` |
| `src/lib/server/auth-organization-invitation-audit.spec.ts` | `??` | `9079cb94d0ea3ac6d2b4bb42f760dd7197c3d7412451e86a4cf0c927c26ecc3c` | `9079cb94d0ea3ac6d2b4bb42f760dd7197c3d7412451e86a4cf0c927c26ecc3c` |
| `src/lib/server/auth-organization-invitation-audit.ts` | `??` | `e0ef30b63ae3c6c6610800998aa384068fbdaae0c375035c1a96a828afa39c85` | `e0ef30b63ae3c6c6610800998aa384068fbdaae0c375035c1a96a828afa39c85` |
| `src/lib/server/auth.ts` | ` M` | `d9c0988ad3bf99877173eb50e8d408ec39d3bc6458481f4d8a4afb2b41bc547b` | `849b754e5e986d2f46515a0d010d0833cd0f21446cc2e6f5fde8349be56623e8` |
| `src/lib/server/authorization-localization.spec.ts` | `??` | `fcda4c9b2a94d80e86f76751eb5993869e21054915550079ac1c1e99f646293a` | `fcda4c9b2a94d80e86f76751eb5993869e21054915550079ac1c1e99f646293a` |
| `src/lib/server/organization-authorization.ts` | ` M` | `3c9c6cd76080c35bcee5028caaf6cfe5f669bc290ca641793301a8f89ab2c673` | `3c9c6cd76080c35bcee5028caaf6cfe5f669bc290ca641793301a8f89ab2c673` |
| `src/lib/server/organization-navigation.ts` | ` M` | `0b627f9483e5d6fac76ec6b32c1f587fee66b5cd43b4da20d17e744694f71684` | `0b627f9483e5d6fac76ec6b32c1f587fee66b5cd43b4da20d17e744694f71684` |
| `src/lib/server/organization-workspace-overview.spec.ts` | `??` | `7ea86d278b85190b41585c8fd1296218e8b2af76c023fc8e3fbafb6ed965c630` | `7ea86d278b85190b41585c8fd1296218e8b2af76c023fc8e3fbafb6ed965c630` |
| `src/lib/server/organization-workspace-overview.ts` | `??` | `a902667fe2759b95c938972c5599d78dfca67ffe61355806b76614b3cfb8ef36` | `a902667fe2759b95c938972c5599d78dfca67ffe61355806b76614b3cfb8ef36` |
| `src/lib/server/repositories/ambassadors.ts` | ` M` | `7b019e28d55524555d18fb083428dcd7ebf294186def27994dd5ebe80ed97cb6` | `7b019e28d55524555d18fb083428dcd7ebf294186def27994dd5ebe80ed97cb6` |
| `src/lib/server/repositories/organization-invitations.spec.ts` | `??` | `—` | `03d5d3f005f6d2116b10078643eb6fd8b797431009d4c726bf085a2de823f8bd` |
| `src/lib/server/repositories/organization-invitations.ts` | `??` | `—` | `6fc5dd172cbc9b15cfdbad0cb09aea2597a0647a23aa8c621b85cebfa9947dae` |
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

Final HEAD and branch remain as stated above. Index SHA-256 remains `84c332a8f8208350d45d781e573ae3cf6165039435378dc67cc4f948a642d758`; staged diff is empty. Complete final status equals the entry path set plus only the 13 owned paths (three overlaps), with all original path statuses unchanged. Owner-private evidence under `/tmp/juno-lifecycle02-private` includes the entry snapshot/preimages, existing-catalog baseline hashes, command exits/captures, exact-source assertions, final full manifest and complete status. This report includes only public-source hunks and technical hashes/counts/paths, not raw private captures or fixture identities/cookies/capabilities.

## Limits and mandatory follow-ons before deployment

This is optional sender and admin/recipient repository logic, **not UI or callback-route implementation**. Synthetic localhost:5173 URLs are in-memory Request/baseURL strings only: no listener, network fetch to the app, actual account/invitation/email creation, real role fixture, database integration, provider call or authenticated browser activity occurred. Managed Chromium is only the normal component-test project.

No successful delivery claim follows from a configured sender, returned invitation or audit event; the installed plugin can swallow delivery errors or run work in background. The previously verified lifecycle audit semantics remain unchanged: audit inserts are awaited, failures propagate, and plugin invitation/membership mutations may already be durable; there is no atomic rollback promise. Lifecycle events do not establish email delivery.

No real-elapsed expiry, actual provider delivery, authenticated signup/verification-return continuity or recipient UI was verified. Recipient route and capability-redaction integration **must follow before any invitation-feature deployment**. Those routes are still absent from this slice. This is not release-ready full02, feature deployment approval or closure of callback/recipient/UI work. No deployment is authorized now.

## Safety and handoff

This report is the only intentional Root write. Shared Root source/index/HEAD/runtime/auth/browser remained untouched; no Root compile/test/runtime/browser checks. No stage/commit/deploy/reset/clean/branch switch, database/SQL/migration, install/global package manager/dependency repair or node_modules copy/link, analysis/queues, agents, custom test runner/config, SDK/private SOURCE/E2E/native harness, real identity/role/invitation/email/provider operation or application server. Candidate actual `.dev.vars` and non-example `.env*` absence was asserted without reading secrets.

Every CLI/helper/package stdout and stderr was privately shell-redirected before execution under umask 077. Evidence directory is 0700; every evidence file is 0600 from creation, including static proof artifacts. No private helper was created with the file-write tool or printed publicly. Commands used the authorized existing shim, Node 24.22.0 and Corepack cache with network disabled, in an allowlisted environment without inherited DB/provider/auth/integration variables. Git optional locks were disabled. No release/check lease was acquired or held; all foreground checks completed.

**READY FOR INDEPENDENT REVIEW of this optional production sender and invitation-repository slice only.** No next work started.
