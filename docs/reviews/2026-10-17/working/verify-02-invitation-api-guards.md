# Independent verification — bounded 02 invitation API guards and lifecycle audit

**VERIFIED — no backend blockers found in the assigned slice.** This is not full invitation delivery/UI/callback closure or release approval.

Read the complete finish and plan reports, actual development/access-control documentation, all three production files and three new specs, central permission definitions, installed organization invitation/organization route implementations, schema export, application schema and baseline migration source.

## Independent execution

Normal pinned Vitest server project: **10 files, 195 tests passed, exit 0**. Direct and nested pnpm both 11.21.0; nested Node v24.22.0. Official shims, cached Corepack with network disabled, benign allowlisted environment without DB/provider/auth/integration opt-ins. Actual candidate secret configuration absence checked without reading secret files. MemoryAdapter and wiring doubles only; synthetic localhost Requests do not start a listener or contact that port.

Selection and measured counts:

| Technical path | Passed |
| --- | ---: |
| src/lib/server/auth-organization-invitation-access.spec.ts | 26 |
| src/lib/server/auth-organization-invitation-audit.spec.ts | 12 |
| src/lib/server/auth-invitation-wiring.spec.ts | 1 |
| src/lib/server/auth-permissions.spec.ts | 8 |
| src/lib/server/organization-authorization.spec.ts | 5 |
| src/lib/server/authorization-localization.spec.ts | 91 |
| src/lib/server/account-organization-discovery.spec.ts | 19 |
| src/routes/(account)/account/page.server.spec.ts | 7 |
| src/routes/(org)/o/[organizationSlug]/admin/discovery.server.spec.ts | 17 |
| src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/page.server.spec.ts | 9 |

## Source, policy and schema conclusions

Independently regenerated auth.ts from Git HEAD with exactly the five authorized substitutions (two helper imports together, audit construction, before registration, first awaited after invocation, organizationHooks property). Entire bytes and installed TypeScript parse/print equality pass. Both new helpers independently compare byte-for-byte with Root. Package declarations, lock importer resolutions and installed public package metadata independently match Better Auth/auth 1.6.27. An initial verification-helper lock indentation assertion was corrected; final proof passes. No candidate file was edited.

The directory guard affects only get-full-organization/list-invitations. It requires an authoritative permanent session, current target membership and BOTH memberDirectory.read and invitation.create from existing central roles. Slug-over-ID-over-active precedence for full organization and ID-over-active for list match installed dispatch. Active preference is not authority. Harmless no-active full-organization null discovery, own organization discovery and recipient capability lookup remain separate. No new role or conversation-scoped grant policy was introduced.

Audit records derive actor and organization from authorized canonical plugin/session data, not submitted identity fields. Target IDs are SHA-256 fingerprints of URL capabilities; metadata contains role/state only, not raw capabilities or recipient emails. Installed create/resend dispatch and object identity agree with the WeakSet classification, including expired resend creating a new ID without a false resend event. Shared per-invocation organization identity joins cancel hooks and suppresses repeated/expired revocations; expired rejection is not represented as successful decline. Canonical accept/reject/mismatch and failure behavior are exercised. Awaited audit failures propagate after plugin mutations may already be durable: **not atomic rollback**. Swallowed sender failure is **not delivery success**.

Existing schema.ts exports application.schema.ts/controlAuditEvents. Baseline drizzle/control/0000_conscious_sister_grimm.sql defines control_audit_event with text primary key, nullable text organization/actor/target IDs, required unconstrained text action/target_type, nullable JSONB metadata and required bigint timestamp with existing millisecond default. Writer supplies required non-default fields. Source compatibility only; no live PostgreSQL proof or schema/SQL/metadata query.

Existing bootstrap, email-enabled and email-disabled options, verification/sign-in, provider/session/cookie/development-auth/role configuration remain unchanged by full-file proof; Root development-mail selection was not copied. Wiring test independently exercises audit-before-bootstrap, unrelated/no-newSession paths and propagated failure. No new user-facing copy was added by this slice; no translation/catalog edits were performed.

## Preservation and limits

Before and after tests, captured full porcelain status including untracked paths, SHA-256 file manifest, HEAD, branch and index hash. Exact state equality passes for all **58** paths; all match the implementer final manifest, including the prior 52 independently verified paths. Candidate HEAD b865449219fe04c546650c62bf36c90fb40041e2, branch finish/ticket-01-access-guard. Git optional locks disabled. Root tracked/untracked source status/hashes, HEAD, branch and index independently unchanged before report writing. No Root runtime/auth/browser operation; no inspection of saved auth/browser secrets. Runtime process identity was not separately queried.

No source fixes, formatting, new tests, installs/repairs, agents, staging, commits, deploys or next work. Whole suite, types, build and i18n were not independently rerun; their author results are not claimed as independent evidence. Real PostgreSQL, production auth/provider delivery, full UI and signup/verification callback continuity remain unverified and outside this slice.

All CLI stdout/stderr was redirected privately before execution. Evidence directory is 0700; captures created under umask 077 are 0600. **Execution caveat:** the public-source-only review helper was initially created by the file tool as 0644 inside that 0700 directory, detected and changed to 0600 before subsequent work. Thus the requested helper-file 0600-from-creation constraint was not fully met; no secret content or raw capture was exposed. Private evidence: /tmp/juno-independent02-review-20261017. Only this assigned report is written in Root.

## Full independently measured 58-path manifest

Before SHA-256 equals after SHA-256 on every row; status also unchanged.

| Path | Status | Before and after SHA-256 |
| --- | --- | --- |
| `messages/account/cs.json` | ` M` | `45a0cf59af5541e6a416e6b9d490a9fd194ae451d245022ddc3b4baa8f227488` |
| `messages/account/en.json` | ` M` | `b8f6ecd9fed60eb0169d38c3ebdb7c142a3b22417e21d491274f2813ba0367db` |
| `messages/account/hu.json` | ` M` | `19545d4fda17a0a04bbdaced76a3da65b2bf7538bfcdc4512b05ef5e0aaed804` |
| `messages/account/pl.json` | ` M` | `8e37b6384fed3b31bc403385d726d213983df26aa4c43bd460dcf4e0c5283586` |
| `messages/account/sk.json` | ` M` | `ba5aac07c0c8002d494515fabe9a4d63b72b45bcfe7099eb4fb55849c7a12383` |
| `messages/account/uk.json` | ` M` | `b3a25152917466da8808851fceb0993fcfc8b130bac82f5badb224fe263231d4` |
| `messages/organization-authorization/cs.json` | `??` | `103c7ed29bc379fe3b62451cdcff55348fbfeae9d612bbc9c6143360000836c9` |
| `messages/organization-authorization/en.json` | `??` | `f7c449f9bd2de127bb24ba6443786c508736ddd009cd7410b337b8f58339ccd9` |
| `messages/organization-authorization/hu.json` | `??` | `f317d99edd9a481adab010badadf7a63d1f4b4ec8678d6805f8d8c360ea69a8a` |
| `messages/organization-authorization/pl.json` | `??` | `af46e7b274a535afbe0f1e0916106539b242c006c76b3ce3520a7c3ab5c6917c` |
| `messages/organization-authorization/sk.json` | `??` | `52cd481121c5472f4e1745fde3a26e0b36f3880fa05a6888c3ea009215b02012` |
| `messages/organization-authorization/uk.json` | `??` | `fff20764dc0b4b374cbedc2e6301e3ff6d2904fb0a65ffd062844de1370a81a8` |
| `messages/organization-workspace/cs.json` | `??` | `764365e8177daea7b064a15500c83c513dbfec1b739961b5ed13787b70288507` |
| `messages/organization-workspace/en.json` | `??` | `0e98b6e568c44d3c0d30e2857b528ec7e2af3d6b413e3189cd84d52833c0f693` |
| `messages/organization-workspace/hu.json` | `??` | `7caac43c4becda9ec69bf97871f3ff82a65e69ee90978c6a56447ead07a7b98a` |
| `messages/organization-workspace/pl.json` | `??` | `8c6964e8184712f255feb204eff13e930cb7b7a2a23d3f8ca177703aca8cc4aa` |
| `messages/organization-workspace/sk.json` | `??` | `f8a2a190af4fd737a91fe42ce000907254c309e4562f7d7d01c3dfa037f61a2c` |
| `messages/organization-workspace/uk.json` | `??` | `9dfb4566eca47ede031627fa22b34da2cc0ee0e807684a51e7772f8e4448a78e` |
| `project.inlang/settings.json` | ` M` | `6198bf0f75ce48eb1a962e16643b2222eea7368a89b3619bb77fc5ee84e68825` |
| `src/lib/components/organization-admin-sidebar.svelte` | ` M` | `b704b0bdd877f794f9b96f062faa686edf7b568c76194298a4140baca9ee4a0c` |
| `src/lib/server/account-authorization.ts` | ` M` | `b8ad45e6b045d9d07610967128cf0892a23b9185de3828c818b7cab469d81322` |
| `src/lib/server/account-organization-discovery.spec.ts` | `??` | `2719d91d02cbe0ff91a72edee96f2e19bef7e26acb61de4186a760ec1f626285` |
| `src/lib/server/account-organization-discovery.ts` | `??` | `bc930755be5b9c5a149cfba590dad026bbc53649b29c9bc70cb89eb6192037e6` |
| `src/lib/server/auth-invitation-wiring.spec.ts` | `??` | `4d962689f53514553a33080443a5e3a374d6f2655d1cbde7dc1e8586eed07723` |
| `src/lib/server/auth-organization-invitation-access.spec.ts` | `??` | `0eafae30565f020c9af2fb3dd8d0572f8e8217ab60722ea56f5ba63256c4d14b` |
| `src/lib/server/auth-organization-invitation-access.ts` | `??` | `e668493cc96178b05cdf3743901a06a650b63945c1fd22b048287f67f7a5ac93` |
| `src/lib/server/auth-organization-invitation-audit.spec.ts` | `??` | `9079cb94d0ea3ac6d2b4bb42f760dd7197c3d7412451e86a4cf0c927c26ecc3c` |
| `src/lib/server/auth-organization-invitation-audit.ts` | `??` | `e0ef30b63ae3c6c6610800998aa384068fbdaae0c375035c1a96a828afa39c85` |
| `src/lib/server/auth.ts` | ` M` | `d9c0988ad3bf99877173eb50e8d408ec39d3bc6458481f4d8a4afb2b41bc547b` |
| `src/lib/server/authorization-localization.spec.ts` | `??` | `fcda4c9b2a94d80e86f76751eb5993869e21054915550079ac1c1e99f646293a` |
| `src/lib/server/organization-authorization.ts` | ` M` | `3c9c6cd76080c35bcee5028caaf6cfe5f669bc290ca641793301a8f89ab2c673` |
| `src/lib/server/organization-navigation.ts` | ` M` | `0b627f9483e5d6fac76ec6b32c1f587fee66b5cd43b4da20d17e744694f71684` |
| `src/lib/server/organization-workspace-overview.spec.ts` | `??` | `7ea86d278b85190b41585c8fd1296218e8b2af76c023fc8e3fbafb6ed965c630` |
| `src/lib/server/organization-workspace-overview.ts` | `??` | `a902667fe2759b95c938972c5599d78dfca67ffe61355806b76614b3cfb8ef36` |
| `src/lib/server/repositories/ambassadors.ts` | ` M` | `7b019e28d55524555d18fb083428dcd7ebf294186def27994dd5ebe80ed97cb6` |
| `src/lib/server/repositories/organizations-discovery.spec.ts` | `??` | `117e2b2419dfe54a33732f7f40bfb0d083a8160c0e47c9f69f202e18cd17d6c4` |
| `src/lib/server/repositories/organizations-statement-metadata.spec.ts` | `??` | `97c5aee4990d79e1ab911fafb94cd162bda6cc301bdcc276f37221a63c83b409` |
| `src/lib/server/repositories/organizations.ts` | ` M` | `d958e31891c4c8986a45bf8651836d75605d2d950d3c28f7ecc24ad948b78e9c` |
| `src/routes/(account)/account/+page.server.ts` | ` M` | `367cdbc06813864dac60387e2fe47691ae812bce0e8ffa16a9de7fd686920332` |
| `src/routes/(account)/account/+page.svelte` | ` M` | `04edccfc1a659065e1ac3434f6a7f73eedad80376e86cd14bf21988c719bfdd4` |
| `src/routes/(account)/account/discovery.svelte.spec.ts` | `??` | `cd510c7a462aade8a4fe5dbb8b014d506f9beb8afbc8e5c9341c6e9111c0d8e9` |
| `src/routes/(account)/account/page.server.spec.ts` | `??` | `4bf3c51812841ebc7d7c1eb3813808d4782d72f27cba56de250b87705bbdad3b` |
| `src/routes/(org)/o/[organizationSlug]/admin/+page.server.ts` | ` M` | `5351cf48a3ef48def97e62448a180381167c8133fa289fb1499233486aa2a6d2` |
| `src/routes/(org)/o/[organizationSlug]/admin/+page.svelte` | ` M` | `b08dfd8dc30925ced4966b7a4cbe6ea07447dd40e5448aadab4f95cc26b9356d` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/+page.server.ts` | ` M` | `a268390aa657b31e4c5472586ed63d7cf51a1e78190562ef39bd75d6bc74beb6` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/+page.svelte` | ` M` | `6c61112f9b1c893e42dff3579ee7cc26e4a4d64d63cffa02cb318b581623f4e7` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+layout.server.ts` | ` M` | `bb370b00b99e7bdf73aaf20f176fd44f66f5629be6f53d5ecf3c8fdaa9223f71` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/+page.server.ts` | `??` | `582f454325af0c6dbabb0e58ca17788e777a7e8d85d0a7c31885a54a02e68a1c` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/page.server.spec.ts` | `??` | `9e84c9dcc0d0e3da48a798737fb41912dc6e0dbf92229d8903def3abc1b75af1` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/layout.server.spec.ts` | `??` | `4cc6d27184cb67ca99cfc3e5c909d06231cb5c6291252dab5174fab892ff3071` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/+page.svelte` | ` M` | `647c07344b315e500565d43bb569bf1475787625c04ccd521354043bc7e08eb4` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/creation-permission.svelte.spec.ts` | `??` | `596dc6201562261263b4853efc1464bd448d3e082b5225e22cc0db200ffc065d` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/+page.server.ts` | ` M` | `af24455d46f76b15d2056b1795298f49697aea87424fcd7b7a2387262d31f988` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/page.server.spec.ts` | `??` | `4e190f50f448d1e259762f561b3639fba2e0d61c5604219496f1a672ae01b80c` |
| `src/routes/(org)/o/[organizationSlug]/admin/discovery.server.spec.ts` | `??` | `297b0c64f2c0401776452b7b9df332cdd702d09e2f7c7282be5cb899d54ff4e8` |
| `src/routes/(org)/o/[organizationSlug]/admin/discovery.spec-fixtures.ts` | `??` | `3f6dd592b55b6b531c7f0920c3c9b5ba46819e9ae555ca40e8517f75baf67969` |
| `src/routes/(org)/o/[organizationSlug]/admin/discovery.svelte.spec.ts` | `??` | `e80b7456370c59078393cc2a375f8665952f57164ed533f93b312d7aade9a853` |
| `src/routes/(org)/o/[organizationSlug]/admin/sidebar-discovery.spec-fixture.svelte` | `??` | `32b0c1e449f0a539c6560638d40013da3f0f7e75c2f1d2ccd075a9a04e7f851e` |

Candidate index SHA-256: `84c332a8f8208350d45d781e573ae3cf6165039435378dc67cc4f948a642d758` (unchanged).
