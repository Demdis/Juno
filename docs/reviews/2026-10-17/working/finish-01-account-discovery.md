# Slice 01 — Account organization entry

**READY FOR INDEPENDENT REVIEW of this bounded Account-entry implementation.** Independent verification has not yet been performed. This is not full ticket 01 closure, release approval, deployed acceptance, or permission to advance to another ticket.

## Scope and boundary

Candidate: `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-release-j87acj6_/candidate`.
Branch remains `finish/ticket-01-access-guard`; HEAD remains `b865449219fe04c546650c62bf36c90fb40041e2` (production 0.1.20 baseline).
Entry: **31 paths (12 modified / 19 untracked)**. Final: **43 paths (20 modified / 23 untracked)**. All 31 entry paths, including production, tests, workspace catalogs and settings, remain byte-identical. No existing test fixture required even a data-field exception. No production DTO optionality, `any`, suppression, role or permission change.

Read Root's helper, load and complete Account page, candidate baseline, development, frontend, access-control, administration and i18n guidance, and the translate skill. Production changes are exactly three bounded files:

1. New `src/lib/server/account-organization-discovery.ts`: exact approved Root implementation except both slug interpolations use approved `encodeURIComponent`. It independently requires a permanent account before authenticated `auth.api.listOrganizations({ headers: request.headers })`. Empty memberships return before request-context/database authorization work. Per membership, request-bound workspace read wins; otherwise current conversation grant IDs win; otherwise membership-bound ambassador summaries determine conversation-list eligibility. Pure membership is discoverable with null destination, never generic administration authority. Only id/name/destination are returned, name-sorted. No browser IDs, active preference, platform role, parent flags or extra Auth API fields supply authority. Failures propagate.
2. Account `+page.server.ts`: exact approved Root file. Existing permanent guard, normal platform-binding dependency and participant-history repository remain; same-user history and membership discovery start through `Promise.all`, returning both canonical results. No route-owned database query or parent authority.
3. Account `+page.svelte`: exact approved complete Root page. Organization section is between profile/history, omitted when empty, with server-destination links or member-without-workspace copy. Existing profile/history/action URLs, status rendering, application-create permission, components and icons remain. Approved copy-only Paraglide replacements finalize this page's chrome. No invitations, sidebar/layout, role UI, hooks or effects.

## Translation finalization

Reused existing owning `messages/account/{locale}.json`; **13 needed Account keys added to each of en/cs/sk/pl/hu/uk**. Every BASE key/value is retained; no unrelated Root keys copied. Settings and its workspace pattern are untouched; no new domain needed. Exact Root translations reused only for page-owned keys. Organization names remain authored data, not catalogs. No intentional new hardcoded platform UI copy; no authored-content translation change. Generated output comes only from the official compiler/build. Native-language review is not claimed.

A static audit verifies all six Account keysets and interpolation parity, BASE preservation, and exact Root values for additions. Six ordinary Chromium cases render the real compiled messages, checking fixed locale-specific organization/member copy and unchanged authored names, plus localized profile/overview controls. Fixture-controlled document lang and Paraglide locale agree; this is not production SSR locale detection or an authenticated locale journey.

## Ordinary test evidence

All new tests use normal installed Vitest server/client projects. No private E2E/SDK launcher, app server, actual auth state, role fixtures, external avatar request or real database. Browser fixtures satisfy required `PageData`, including accountOrganizations; avatar image is null.

- `account-organization-discovery.spec.ts`: **19 passing**. Unauthenticated/anonymous before API/context; empty fast path; workspace service outcomes; scoped viewer/moderator grant outcomes; assignment-only discovery; ordinary member null destination; grant/assignment overlap short-circuit; active preference/client ID/platform-role nonauthority; authenticated request headers; sorting/projection; hostile-slug encoding for both destinations; each independent boundary failure propagates. Role labels describe mocked service outcomes, not an invented policy test.
- Account `page.server.spec.ts`: **7 passing**. Independent guard before bindings/history/membership; standard database/history factory inputs; same account; no-vote membership; concurrent starts and unchanged history DTO; bindings/history/discovery failure rejection. Normal binding dependency is mocked, not read from real D1/Postgres.
- Account `discovery.svelte.spec.ts`: **12 passing Chromium cases**. Organization entry without voting history, owner/scoped/ambassador server links, ordinary name/no admin link, empty section omission with profile/settings/history preserved, create-application controls for both permission values, existing open/closed history links/statuses, and all six locales.
- Focused server run also executes existing actual central ACL/role and 03 repository-summary specs: `organization-authorization.spec.ts`, `auth-permissions.spec.ts`, `organizations-discovery.spec.ts`. These ground policy and query boundaries independently of new mocked outcomes. Their DB doubles/real Drizzle AST assertions do not establish PostgreSQL execution or persisted revocation lifecycle.

Fresh whole-suite counts below are directly measured, not an additive estimate from the prior 659/75 baseline. Prior Root historical Account tests are not reused as fresh candidate evidence.

## Gates and execution safety

All subprocess captures were created outside candidate under `/tmp/juno01-private`, with umask 077, private files and owner-private directories. Commands run in a benign allowlisted environment using existing official shims `/tmp/juno-creation05.Mzm1sd/bin`, Node 24.22.0 and existing Corepack cache `/tmp/juno-release-execution-j87acj6_/corepack`; `COREPACK_ENABLE_NETWORK=0`. Preflight rejects actual candidate `.env*` other than examples and `.dev.vars`. No installs, global package-manager changes, source-pool copies/links or DB/provider/auth/SQL opt-ins. Normal browser loopback test listening only; no shared runtime/auth/browser changes.

| Final gate | Exit | Result |
| --- | ---: | --- |
| Direct and nested official pnpm versions, before gates | 0 each | Both exactly 11.21.0 |
| Nested Node version | 0 | v24.22.0 |
| Official `pnpm i18n:compile` | 0 | Pass |
| Focused normal server | 0 | **5 files / 57 tests passed**, including 26 new Account server tests |
| Focused normal Chromium | 0 | **1 file / 12 tests passed** |
| `pnpm check` | 0 | **0 errors / 4 baseline warnings in 3 files** |
| Exact 12-path Prettier check | 0 | Pass |
| Exact six TypeScript/Svelte path ESLint | 0 | Pass |
| Six-locale key/placeholder/source audit | 0 | Pass |
| `pnpm build:node` | 0 | Pass |
| Fresh whole ordinary `pnpm test` | 0 | **121 files passed / 16 skipped; 697 tests passed / 75 skipped (772 total)** |
| Tracked `git diff --check` | 0 | Pass |
| All 23 untracked files whitespace checks | 0 or expected 1 for added-file difference | Zero diagnostic bytes for every file |
| Final source/scope/hash/index assertions | 0 | All 31 preserved; exactly 12 Account paths; all final gates zero |

Initial new-test type run found two bounded test-only issues: dynamic failure-case key inferred as arbitrary string, and missing required `form: null` in new browser render options. Fixed with a literal case tuple and the normal required render prop. Final types and all final gates pass; no production fix or old fixture adaptation was needed. No test skip, assertion weakening or behavior loosening was introduced.

## Preserved 31-path entry manifest

Every entry SHA-256 below equals its final SHA-256; no test-fixture exception was needed.

| Path | Entry = final SHA-256 |
| --- | --- |
| `project.inlang/settings.json` | `27c344476835c6bff603e3d98f9c42daf0e9d86c45c24dce236b64ea5cf4d6ed` |
| `src/lib/components/organization-admin-sidebar.svelte` | `b704b0bdd877f794f9b96f062faa686edf7b568c76194298a4140baca9ee4a0c` |
| `src/lib/server/organization-navigation.ts` | `0b627f9483e5d6fac76ec6b32c1f587fee66b5cd43b4da20d17e744694f71684` |
| `src/lib/server/repositories/ambassadors.ts` | `7b019e28d55524555d18fb083428dcd7ebf294186def27994dd5ebe80ed97cb6` |
| `src/lib/server/repositories/organizations.ts` | `d958e31891c4c8986a45bf8651836d75605d2d950d3c28f7ecc24ad948b78e9c` |
| `src/routes/(org)/o/[organizationSlug]/admin/+page.server.ts` | `5351cf48a3ef48def97e62448a180381167c8133fa289fb1499233486aa2a6d2` |
| `src/routes/(org)/o/[organizationSlug]/admin/+page.svelte` | `b08dfd8dc30925ced4966b7a4cbe6ea07447dd40e5448aadab4f95cc26b9356d` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/+page.server.ts` | `a268390aa657b31e4c5472586ed63d7cf51a1e78190562ef39bd75d6bc74beb6` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/+page.svelte` | `6c61112f9b1c893e42dff3579ee7cc26e4a4d64d63cffa02cb318b581623f4e7` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+layout.server.ts` | `bb370b00b99e7bdf73aaf20f176fd44f66f5629be6f53d5ecf3c8fdaa9223f71` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/+page.svelte` | `647c07344b315e500565d43bb569bf1475787625c04ccd521354043bc7e08eb4` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/+page.server.ts` | `af24455d46f76b15d2056b1795298f49697aea87424fcd7b7a2387262d31f988` |
| `messages/organization-workspace/cs.json` | `764365e8177daea7b064a15500c83c513dbfec1b739961b5ed13787b70288507` |
| `messages/organization-workspace/en.json` | `0e98b6e568c44d3c0d30e2857b528ec7e2af3d6b413e3189cd84d52833c0f693` |
| `messages/organization-workspace/hu.json` | `7caac43c4becda9ec69bf97871f3ff82a65e69ee90978c6a56447ead07a7b98a` |
| `messages/organization-workspace/pl.json` | `8c6964e8184712f255feb204eff13e930cb7b7a2a23d3f8ca177703aca8cc4aa` |
| `messages/organization-workspace/sk.json` | `f8a2a190af4fd737a91fe42ce000907254c309e4562f7d7d01c3dfa037f61a2c` |
| `messages/organization-workspace/uk.json` | `9dfb4566eca47ede031627fa22b34da2cc0ee0e807684a51e7772f8e4448a78e` |
| `src/lib/server/organization-workspace-overview.spec.ts` | `7ea86d278b85190b41585c8fd1296218e8b2af76c023fc8e3fbafb6ed965c630` |
| `src/lib/server/organization-workspace-overview.ts` | `a902667fe2759b95c938972c5599d78dfca67ffe61355806b76614b3cfb8ef36` |
| `src/lib/server/repositories/organizations-discovery.spec.ts` | `117e2b2419dfe54a33732f7f40bfb0d083a8160c0e47c9f69f202e18cd17d6c4` |
| `src/lib/server/repositories/organizations-statement-metadata.spec.ts` | `97c5aee4990d79e1ab911fafb94cd162bda6cc301bdcc276f37221a63c83b409` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/+page.server.ts` | `582f454325af0c6dbabb0e58ca17788e777a7e8d85d0a7c31885a54a02e68a1c` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/page.server.spec.ts` | `9e84c9dcc0d0e3da48a798737fb41912dc6e0dbf92229d8903def3abc1b75af1` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/layout.server.spec.ts` | `4cc6d27184cb67ca99cfc3e5c909d06231cb5c6291252dab5174fab892ff3071` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/creation-permission.svelte.spec.ts` | `596dc6201562261263b4853efc1464bd448d3e082b5225e22cc0db200ffc065d` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/page.server.spec.ts` | `4e190f50f448d1e259762f561b3639fba2e0d61c5604219496f1a672ae01b80c` |
| `src/routes/(org)/o/[organizationSlug]/admin/discovery.server.spec.ts` | `297b0c64f2c0401776452b7b9df332cdd702d09e2f7c7282be5cb899d54ff4e8` |
| `src/routes/(org)/o/[organizationSlug]/admin/discovery.spec-fixtures.ts` | `3f6dd592b55b6b531c7f0920c3c9b5ba46819e9ae555ca40e8517f75baf67969` |
| `src/routes/(org)/o/[organizationSlug]/admin/discovery.svelte.spec.ts` | `e80b7456370c59078393cc2a375f8665952f57164ed533f93b312d7aade9a853` |
| `src/routes/(org)/o/[organizationSlug]/admin/sidebar-discovery.spec-fixture.svelte` | `32b0c1e449f0a539c6560638d40013da3f0f7e75c2f1d2ccd075a9a04e7f851e` |

## Account scope final hashes

| Path | Final SHA-256 |
| --- | --- |
| `src/lib/server/account-organization-discovery.ts` | `bc930755be5b9c5a149cfba590dad026bbc53649b29c9bc70cb89eb6192037e6` |
| `src/lib/server/account-organization-discovery.spec.ts` | `2719d91d02cbe0ff91a72edee96f2e19bef7e26acb61de4186a760ec1f626285` |
| `src/routes/(account)/account/+page.server.ts` | `367cdbc06813864dac60387e2fe47691ae812bce0e8ffa16a9de7fd686920332` |
| `src/routes/(account)/account/+page.svelte` | `04edccfc1a659065e1ac3434f6a7f73eedad80376e86cd14bf21988c719bfdd4` |
| `src/routes/(account)/account/page.server.spec.ts` | `4bf3c51812841ebc7d7c1eb3813808d4782d72f27cba56de250b87705bbdad3b` |
| `src/routes/(account)/account/discovery.svelte.spec.ts` | `cd510c7a462aade8a4fe5dbb8b014d506f9beb8afbc8e5c9341c6e9111c0d8e9` |
| `messages/account/en.json` | `b8f6ecd9fed60eb0169d38c3ebdb7c142a3b22417e21d491274f2813ba0367db` |
| `messages/account/cs.json` | `45a0cf59af5541e6a416e6b9d490a9fd194ae451d245022ddc3b4baa8f227488` |
| `messages/account/sk.json` | `ba5aac07c0c8002d494515fabe9a4d63b72b45bcfe7099eb4fb55849c7a12383` |
| `messages/account/pl.json` | `8e37b6384fed3b31bc403385d726d213983df26aa4c43bd460dcf4e0c5283586` |
| `messages/account/hu.json` | `19545d4fda17a0a04bbdaced76a3da65b2bf7538bfcdc4512b05ef5e0aaed804` |
| `messages/account/uk.json` | `b3a25152917466da8808851fceb0993fcfc8b130bac82f5badb224fe263231d4` |

## Source and preimage hashes

| Approved Root source | SHA-256 |
| --- | --- |
| `src/lib/server/account-organization-discovery.ts` | `7f0aad063173866b38c980d69c5b93a5acc89806a8ddc7fc045198aa7faebdc8` |
| `src/routes/(account)/account/+page.server.ts` | `367cdbc06813864dac60387e2fe47691ae812bce0e8ffa16a9de7fd686920332` |
| `src/routes/(account)/account/+page.svelte` | `04edccfc1a659065e1ac3434f6a7f73eedad80376e86cd14bf21988c719bfdd4` |

| Candidate existing production preimage | SHA-256 |
| --- | --- |
| `src/routes/(account)/account/+page.server.ts` | `a431233e85d1dc46bdf16ae55fe5060abbf58daa4f9535090360b1710f809fb0` |
| `src/routes/(account)/account/+page.svelte` | `70f1dff00ad67f1142dcdf59e8347b16237a615e077c48648444c53dcd05a56c` |
| `project.inlang/settings.json` | `27c344476835c6bff603e3d98f9c42daf0e9d86c45c24dce236b64ea5cf4d6ed` |

| Existing Account catalog preimage | SHA-256 |
| --- | --- |
| `messages/account/en.json` | `76dec00005f21f3f95023672858fa7fcd32d15a88ff2e176955e600e01245030` |
| `messages/account/cs.json` | `02acf127bd47824b371ff346dfa032bb6ca4d5e1d35de5acbc4f15843fd20d67` |
| `messages/account/sk.json` | `a5475aaf160e9f12c414f7eb006f09c3ca41d423152b5bd05becd1826ce17f9c` |
| `messages/account/pl.json` | `7ec7c34a579473fd81f517a2b6ffdcb08d7612efbaebaa9074f90b8a519cefb4` |
| `messages/account/hu.json` | `4181658734280075e2ce74a5eeedc34b766295ed73bba28387adffc2150205ae` |
| `messages/account/uk.json` | `da9bad5e90d5c5d5874c534fb4e0effc542cfd4c9966afc4de1e5c5f53859bd4` |

Index SHA-256: `84c332a8f8208350d45d781e573ae3cf6165039435378dc67cc4f948a642d758`; unchanged. Staged diff remains empty. Full-file assertions prove both Account route files equal approved Root and helper equals Root with only the approved two encoding expressions. Full path-set assertion excludes unexpected candidate writes.

## Handoff and limits

This report is the only intentional Root write. Root source/index/HEAD, runtime 5184/PID 62915 and saved browser/auth state were not changed. No commit, stage, push, deployment, branch switch/reset/clean, schema/migration, SQL/seed, user/invite/email, provider/worker/queue, shared runtime, new dependency or new agent activity. No release-write or check lease was created, acquired or is held by this agent; invoked check/build/test processes have exited. Existing parent lease ownership is not advanced or altered.

Evidence: owner-private `/tmp/juno01-private` contains entry snapshot, preimages, complete final manifest, gate captures/exits and final assertions. No private capture, fixture email, credential or auth state is included here. Browser component tests are not production full-stack acceptance; no real database, SSR auth lifecycle or persistent membership/revocation journey is claimed. Parent must independently verify this bounded Account entry and assess ticket 01 criteria together with its already-verified Access guard. No automatic NEXT-ticket work.
