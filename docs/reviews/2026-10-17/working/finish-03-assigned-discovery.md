# Slice 03 — assigned discovery/count composition (partial; concrete gap)

**NOT READY FOR INDEPENDENT REVIEW.** Production extraction is present, but implementation/testing stopped on the protected-fixture dependency below. No feature, full 03, full 01, or release closure is claimed. No commit, staging, push, deployment, schema, ACL role, worker, provider, or database operation.

## Concrete blocker / minimal proposal

The required non-optional server navigation `destination` flows through the existing organization layout into `PageData`. The prior-05 ordinary Chromium fixture `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/creation-permission.svelte.spec.ts` uses `satisfies PageData` and supplies `availableOrganizations` without `destination` (line 21). Fresh `pnpm check` reports **3 errors / 4 warnings**: the missing field at 21:28 and the resulting two render-prop incompatibilities at 85:4 and 97:5. All three errors have this one fixture dependency.

That file is one of the nine paths expressly required to remain byte-identical. I did not edit it, make `destination` optional, cast away the mismatch, or alter the existing layout. Stop rather than reinterpret the protected-path rule.

**Minimal requested exception:** authorize adding only `destination: '/o/example/admin'` to that fixture's sole organization option. No assertion, test case, other fixture data, or production behavior needs changing. Then finish ordinary new server/Chromium specs, formatting/lint, SQL-AST assertions, type checks, focused six-locale tests, Node build, and whole ordinary Vitest before independent review. If the exception is denied, this contract cannot pass types with both a required destination and the protected fixture unchanged.

## Candidate / preservation

Candidate: `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-release-j87acj6_/candidate`.
Branch `finish/ticket-01-access-guard`; HEAD still `b865449219fe04c546650c62bf36c90fb40041e2` (production 0.1.20 baseline).
Entry status: 4 modified / 6 untracked paths. Current status: 12 modified / 13 untracked paths; the 15 additional paths are the eight newly modified paths plus seven new files below. Repository was already modified by 14.
Index SHA-256 remains `84c332a8f8208350d45d781e573ae3cf6165039435378dc67cc4f948a642d758`; staged diff is empty.

All nine protected paths were hashed at entry and again after the failed type check; each remains identical. C = `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]`:

| Protected path | Entry = current SHA-256 |
| --- | --- |
| C/`+layout.server.ts` | `bb370b00b99e7bdf73aaf20f176fd44f66f5629be6f53d5ecf3c8fdaa9223f71` |
| C/`statements/+page.svelte` | `647c07344b315e500565d43bb569bf1475787625c04ccd521354043bc7e08eb4` |
| C/`statements/new/+page.server.ts` | `af24455d46f76b15d2056b1795298f49697aea87424fcd7b7a2387262d31f988` |
| C/`access/+page.server.ts` | `582f454325af0c6dbabb0e58ca17788e777a7e8d85d0a7c31885a54a02e68a1c` |
| C/`access/page.server.spec.ts` | `9e84c9dcc0d0e3da48a798737fb41912dc6e0dbf92229d8903def3abc1b75af1` |
| C/`layout.server.spec.ts` | `4cc6d27184cb67ca99cfc3e5c909d06231cb5c6291252dab5174fab892ff3071` |
| C/`statements/creation-permission.svelte.spec.ts` | `17a4d3c0cf10e805c5b247bac4a54a30df814c9bf150738a66722f4a5e658748` |
| C/`statements/new/page.server.spec.ts` | `4e190f50f448d1e259762f561b3639fba2e0d61c5604219496f1a672ae01b80c` |
| `src/lib/server/repositories/organizations-statement-metadata.spec.ts` | `97c5aee4990d79e1ab911fafb94cd162bda6cc301bdcc276f37221a63c83b409` |

## Actual extraction scope

A = `src/routes/(org)/o/[organizationSlug]/admin`.

| Path | Entry SHA-256 / absent | Current SHA-256 |
| --- | --- | --- |
| `src/lib/server/repositories/organizations.ts` | `3fce49b72e0fe141ffe58759ff0737253f50e117f825cfe28344331281dbdad6` | `d958e31891c4c8986a45bf8651836d75605d2d950d3c28f7ecc24ad948b78e9c` |
| `src/lib/server/repositories/ambassadors.ts` | `73136a41fa95743b91a9e32e9bfc7a0bb333cf9f4f35f0e5e00bb80b69ff4099` | `7b019e28d55524555d18fb083428dcd7ebf294186def27994dd5ebe80ed97cb6` |
| `src/lib/server/organization-workspace-overview.ts` | absent | `307f74f604b7ce05805240c346393b07fa979da7e2e7328df28e436747225845` |
| `src/lib/server/organization-navigation.ts` | `175a911cb4b2cf7d4a95ed7f0ef3f0d3db7734064ff22de507c332ef0611ff92` | `0b627f9483e5d6fac76ec6b32c1f587fee66b5cd43b4da20d17e744694f71684` |
| `src/lib/components/organization-admin-sidebar.svelte` | `e8db413eeb262c7f34074619f3083aa5afbfb720bd3893165b224f7405092e7a` | `b704b0bdd877f794f9b96f062faa686edf7b568c76194298a4140baca9ee4a0c` |
| A/`+page.server.ts` | `10f693a9fed36c380f69329ccfae40f304a02cedbf9e3df68fca77e2bd192a24` | `5351cf48a3ef48def97e62448a180381167c8133fa289fb1499233486aa2a6d2` |
| A/`+page.svelte` | `2a83171d2935ad5960a534e4b96ddd490e69edbcc0b9b72d46ece950176f3bb7` | `b08dfd8dc30925ced4966b7a4cbe6ea07447dd40e5448aadab4f95cc26b9356d` |
| A/`conversations/+page.server.ts` | `888cd6af56e298c24e103becc4b15c3e62a32616c5b6ac12fdb4157b1e21190d` | `a268390aa657b31e4c5472586ed63d7cf51a1e78190562ef39bd75d6bc74beb6` |
| A/`conversations/+page.svelte` | `6a6ab7c67a991f8490075f61574221951751977bc819e38e8761ac84bc72feb5` | `87771532a3cf953b5cfc42ed6c23c384d33235693e3088f6c56deb04437cf458` |
| `project.inlang/settings.json` | `4bead3104886e1787664f66908b44588de62b1d3280a30340b1e0efef34f5b12` | `27c344476835c6bff603e3d98f9c42daf0e9d86c45c24dce236b64ea5cf4d6ed` |

New catalog files (all absent at entry):

| Path | Current SHA-256 |
| --- | --- |
| `messages/organization-workspace/en.json` | `0e98b6e568c44d3c0d30e2857b528ec7e2af3d6b413e3189cd84d52833c0f693` |
| `messages/organization-workspace/cs.json` | `764365e8177daea7b064a15500c83c513dbfec1b739961b5ed13787b70288507` |
| `messages/organization-workspace/sk.json` | `f8a2a190af4fd737a91fe42ce000907254c309e4562f7d7d01c3dfa037f61a2c` |
| `messages/organization-workspace/pl.json` | `8c6964e8184712f255feb204eff13e930cb7b7a2a23d3f8ca177703aca8cc4aa` |
| `messages/organization-workspace/hu.json` | `7caac43c4becda9ec69bf97871f3ff82a65e69ee90978c6a56447ead07a7b98a` |
| `messages/organization-workspace/uk.json` | `9dfb4566eca47ede031627fa22b34da2cc0ee0e807684a51e7772f8e4448a78e` |

No tests or fixtures were added or modified before stopping. No organization-admin catalog change was needed: the list's shared description/empty keys already exist in the candidate.

### Exact method boundaries and intended guards (source inspection, not database verification)

- Asserted complete repository bytes equal the saved 14 preimage with **only** the `getOverview` method replaced by Root's exact method. Thus the two scoped participant-data metadata hunks remain unchanged, as does `listConversations` and every other method. Source has readAll versus granted-ID scope, current-membership participation guard, trusted organization predicates shared by aggregate/current queries, and conditional memberDirectory control query with null when forbidden. Empty-ID SQL false behavior has **not yet been exercised through dialect capture**.
- Asserted complete ambassadors file equals its saved preimage plus only Root's exact `listAssignedConversationSummaries` method and `asc` import. `requireCurrentMembership` already existed; no helper expansion. Source joins conversation and source on both organization and record ID; filters trusted organization, current membership and active assignment; projects five conversation fields, sorts title/id, then adds encoded ambassador destination. Deliberately no source-status filter. This source review is not proof of real PostgreSQL joins or assignment revocation lifecycle.
- Helper is byte-exact Root: base authorization awaited first; organization scope unchanged; assigned scope independently calls both repositories, generic-first union, explicit five-field projection, status recount, date-descending/id-ascending current-eight ordering.
- Navigation and both page server files are byte-exact Root's bounded files. Action uses selected server option destination after existing setActiveOrganization and validation, not browser next/destination. No detail/layout authorization was changed.
- Overview UI retains BASE raw signed-in role presentation; no invitation-role dependency. Members null hides card; summary links and assigned copy added; create stays gated. List adds assignment-only section and combined search/status counts while preserving generic rows/actions. These changes are not Chromium-verified yet and list indentation has not been finalized with Prettier.
- Sidebar only adds derived overview eligibility from workspace permission or presence of the current organization in server options, using it for home/overview navigation. BASE embeds icon/entry, conversation navigation, Members/Settings/Sources permission gates, and switch form remain.

## Actual gates and translation status

All shell/package/helper captures were created under umask 077 outside candidate in owner-private `/tmp/juno-03-exec` (directory 0700). Gate runner uses an allowlisted environment/PATH, official existing shims `/tmp/juno-creation05.Mzm1sd/bin`, Node 24.22 installation, existing private Corepack cache, and `COREPACK_ENABLE_NETWORK=0`; no install or global change. Guard rejects actual candidate `.env*` files except examples and rejects `.dev.vars`. Credentials and database opt-ins were not passed.

| Check | Exit | Actual result |
| --- | ---: | --- |
| Direct official pnpm version | 0 | Exactly 11.21.0 |
| Nested `pnpm exec pnpm --version` | 0 | Exactly 11.21.0 |
| Official `pnpm i18n:compile` | 0 | Completed |
| `pnpm check` | 1 | 3 errors / 4 warnings; protected fixture dependency above |
| Source preservation / extraction assertions | 0 | Nine hashes preserved, exact repository/ambassador boundaries, helper and three bounded files exact Root |
| Six-locale catalog parity check | 0 | Same six keys plus schema in en/cs/sk/pl/hu/uk; values exact Root; no interpolation placeholders |

Loaded translate skill and i18n guidance. Added only six finalized discovery messages per locale and one domain registration. No authored conversation copy or generated files were edited manually; compiler owns generated output. Native-language review is not claimed. Focused locale rendering remains pending.

**New test counts: not measured.** No new ordinary server or Chromium test run, Node build, lint/Prettier check, or whole-suite run was performed before this stop. Prior 593-pass / 75-skip numbers are not reused or presented as current evidence. All requested ACL/SQL-AST/helper/route/UI tests remain to be written and run; no full-stack or real database inference.

Root source/index/HEAD, runtime 5184, authentication and saved browser state were not changed. This report is the only intentional Root write. An accidental fetch to bare `http://localhost` failed without connecting; no authenticated browser or app-server workflow was started. No new agents, private SDK/E2E harness, SQL, seed, provider, worker, queue, or database maintenance. No release-writer/check lease was created or is held by this agent; invoked package processes have exited. Candidate remains partial and must not advance to NEXT or release review until the explicit fixture exception and remaining verification are resolved.

---

## Resumed implementation — approved exception resolved; current handoff

**READY FOR INDEPENDENT REVIEW of this bounded discovery/count slice.** This section supersedes the earlier partial status; the earlier stop and measurements are intentionally retained as history. No full 03, full 01, feature, release, production-runtime, or real-database closure is claimed. Independent verification is still required before NEXT.

Parent explicitly approved the sole prior-05 fixture exception. Its only semantic addition is `destination: '/o/example/admin'` on its existing `availableOrganizations` option. Prettier expands that option locally to multiple lines. A complete-file assertion proves current fixture bytes equal the saved preimage with only that exact field-region replacement; every assertion, case, permission input and other DTO value remains unchanged. Its three ordinary Chromium cases pass again. New fixture SHA-256: `596dc6201562261263b4853efc1464bd448d3e082b5225e22cc0db200ffc065d` (prior hash remains recorded above).

### New ordinary regression evidence

All tests use the installed normal Vitest server/client projects. No private SDK launcher, Root historical harness, authenticated app server, SQL executor or external service is involved.

- `src/lib/server/repositories/organizations-discovery.spec.ts`: **18 passing** actual repository tests with actual central ACL and fluent DB doubles. Owner/admin organization scope and permitted member count; global viewer/moderator null members and no control select; scoped viewer/moderator predicates on both reads; zero/revoked grant provider states; foreign organization and stale-grant/nonmember denial before selects. Real Drizzle ASTs are compiled through `PgDialect`: both overview predicates carry trusted organization plus granted IDs, and empty `inArray` really compiles to `false`. Current-state query carries draft/open constraints and limit eight.
- The same spec exercises actual assignment summaries: current membership lookup, five-field projection, encoded restricted destination, assignment FROM table, both tenant-and-ID join pairs, organization/member/active-assignment predicate parameters, title/id ordering. It verifies no source-status constraint in joins/predicate and no source/private fields in the projection. Canned empty results cover the revoked/foreign/unassigned boundary response; actual central ACL still denies generic conversation read and member directory access. Missing membership denies before select. **These are AST/control-flow checks, not PostgreSQL execution or persistent revocation lifecycle proof.** Disabled-source discovery is established by absence of a disabling-source predicate, consistent with the owning existing detail behavior; mock rows are not claimed to simulate real joins.
- `src/lib/server/organization-workspace-overview.spec.ts`: **12 passing** ordinary pure-composition cases: organization-scope identity unchanged/no discovery reads; ambassador-only zero-to-one correction; overlap counted once with generic preferred; explicit five-field projection drops destinations/source/metrics/identities; all-status recount versus current draft/open; deterministic date-descending/id-ascending newest-eight; stale base totals removed when discovery is empty; base authorization awaited and failure short-circuited; either independent boundary failure rejects rather than returning partial counts; authorized base member count preserved.
- A/`discovery.server.spec.ts`: **17 passing** actual helper-backed overview load, list serialization and generic-first assignment dedup, independent failures, actual navigation option composition and switch action. Workspace/grant/assignment option destinations, pure-member exclusion, membership-backed option list and stable name sort; one case uses real central ACL role/grant policy. Switch chooses only its selected server option, ignores browser next/destination and the active-organization API's returned slug, rejects forged/ineligible organizations before mutation, and retains validation/mutation-failure behavior. Request parent supplies trusted organization context; browser query organization is ignored. These route tests double request repositories, not the database.
- A/`discovery.svelte.spec.ts`: **18 passing normal Chromium component cases**, with fully typed ordinary fixture data and a standard Sidebar.Provider wrapper. Assigned overview counts/link/caption, members absent, create absent; owner member/create links and raw BASE signed-in role retained; overview empty copy; assignment-specific restricted list links and combined status counts; search/status changes, no-match versus zero-discovery empty states; route-deduplicated overlap retains generic link. Sidebar assigned Overview eligibility is tested without Members/Settings/Sources/legacy iframe widening; current organization absent from options receives no Overview; owner keeps legacy iframe and other existing gated entries. Switcher forms submit only organization ID to the existing action. No client-supplied destination is used as authority.
- Six Chromium locale cases use the **real official Paraglide output** for en/cs/sk/pl/hu/uk, assert each localized description against fixed expected copy, and exercise current/empty/see-all and ambassador-list copy. Locale and fixture-owned document lang are checked. This verifies ordinary component localization, not production SSR locale detection or an authenticated locale journey.
- C/`statements/creation-permission.svelte.spec.ts`: **all 3 prior cases pass** following the approved one-field fixture adaptation.

The new ordinary test-only files are exactly the four specs above plus A/`discovery.spec-fixtures.ts` and A/`sidebar-discovery.spec-fixture.svelte`. No other existing fixture needed adaptation. No `any`, production DTO loosening, destination optionality, suppression or permission change was introduced.

### Actual resumed gates

All final required gates passed after the final source/test formatting and expanded six-locale assertions. The complete ordinary suite was freshly measured, not derived by adding focused counts or reusing the prior 593 baseline.

| Final gate | Exit | Measured result |
| --- | ---: | --- |
| Nested official `pnpm exec pnpm --version` before resumed gates | 0 | Version line 11.21.0; same allowlisted official shim/cache configuration |
| Nested `pnpm exec node --version` | 0 | v24.22.0 |
| Official `pnpm i18n:compile` | 0 | Pass |
| Focused normal server regression suite | 0 | **10 files / 133 tests passed**, including new 03, central ACL/roles, prior metadata/access/creation/layout regression specs |
| Focused normal Chromium | 0 | **2 files / 21 tests passed**: 18 new discovery cases and 3 prior creation cases |
| `pnpm check` | 0 | **0 errors / 4 baseline warnings** in 3 files |
| Changed-file Prettier check | 0 | All **23** slice-touched paths pass |
| Changed TypeScript/Svelte ESLint | 0 | Pass |
| Six-locale catalog and placeholders audit | 0 | Six keys plus schema, identical keysets, exact Root values, no placeholder mismatches |
| Normal `pnpm build:node` | 0 | Pass |
| Fresh whole ordinary `pnpm test` | 0 | **118 files passed / 16 skipped; 659 tests passed / 75 skipped** (734 total), including normal Chromium |
| Tracked `git diff --check` | 0 | Pass |
| Every current untracked path whitespace check | 1 each | **19** expected added-file differences; **zero diagnostics**, not gate failures |
| Final full-source/hash/scope assertions | 0 | Pass; details below |

Expected iteration corrections, not hidden final failures: first new Chromium run had four sidebar failures because the ordinary browser's initial viewport selected the closed mobile sidebar. Added only a desktop viewport in the new spec; subsequent focused and whole runs pass. Its first type run also exposed a missing required `form: null` in the new list test render; fixed in the new test only. First changed-path formatting invocation included four generated Vitest PNG attachments and exited 2 because no text parser applies to PNGs. Those generated attachments were moved to owner-private evidence outside candidate, excluded from source lists, and the corrected formatting/check/lint all pass. No production behavior fix was needed after extraction. No failed test was skipped or weakened.

### Final exactness and complete path/hash accounting

Final status: **12 modified / 19 untracked = 31 changed paths**. Exactly **23** are touched by this slice (nine production files, six catalogs, one domain registration, six new ordinary test/fixture files, one approved prior fixture update); the other eight protected paths retain their entry bytes. HEAD, branch and index remain as above; staged diff remains empty. No new lease was created or is held by this agent; all invoked checks/build/test processes have exited.

Verified again against the saved entry source, not just a hunk review:

1. Full organizations repository equals the complete 14 preimage with **only exact Root getOverview replacement**. Both 14 metadata hunks and all other methods remain byte-identical.
2. Full ambassadors file equals its preimage plus only the exact Root summary method and `asc` import. Existing membership helper unchanged.
3. Both page server files and navigation equal the bounded Root files. Helper equals Root with only two Prettier line-wrap changes (method type signature and comparator expression); runtime expressions/projections/order are unchanged.
4. Full sidebar equals its preimage plus only the two presentational eligibility changes described above. Legacy embeds and other permission gates are byte-preserved.
5. Settings equals HEAD plus only the one workspace pattern. Each six-key locale file matches the corresponding Root values exactly. Existing organization-admin catalogs unchanged.
6. Complete prior-05 fixture equals its preimage plus only the approved field-region replacement/local formatting. The **other eight protected hashes in the first table remain their current final hashes**, including protected production Access/layout/creation files and metadata spec.
7. Final porcelain paths equal precisely the union of the original ten paths and the slice's expected additions. No schema/auth/roles/provider/worker/layout production expansion or generated capture remains in this manifest.

The initial tables above supply all entry hashes and still-current hashes for unchanged rows. The following table is the **current final manifest for all 23 slice-touched paths**; together with the eight unchanged protected rows above it accounts for all 31 current paths. A and C keep their definitions above. Six new spec/fixture paths were absent at entry.

| Slice-touched path | Final SHA-256 |
| --- | --- |
| `src/lib/server/repositories/organizations.ts` | `d958e31891c4c8986a45bf8651836d75605d2d950d3c28f7ecc24ad948b78e9c` |
| `src/lib/server/repositories/ambassadors.ts` | `7b019e28d55524555d18fb083428dcd7ebf294186def27994dd5ebe80ed97cb6` |
| `src/lib/server/organization-workspace-overview.ts` | `a902667fe2759b95c938972c5599d78dfca67ffe61355806b76614b3cfb8ef36` |
| `src/lib/server/organization-navigation.ts` | `0b627f9483e5d6fac76ec6b32c1f587fee66b5cd43b4da20d17e744694f71684` |
| `src/lib/components/organization-admin-sidebar.svelte` | `b704b0bdd877f794f9b96f062faa686edf7b568c76194298a4140baca9ee4a0c` |
| A/`+page.server.ts` | `5351cf48a3ef48def97e62448a180381167c8133fa289fb1499233486aa2a6d2` |
| A/`+page.svelte` | `b08dfd8dc30925ced4966b7a4cbe6ea07447dd40e5448aadab4f95cc26b9356d` |
| A/`conversations/+page.server.ts` | `a268390aa657b31e4c5472586ed63d7cf51a1e78190562ef39bd75d6bc74beb6` |
| A/`conversations/+page.svelte` | `6c61112f9b1c893e42dff3579ee7cc26e4a4d64d63cffa02cb318b581623f4e7` |
| `project.inlang/settings.json` | `27c344476835c6bff603e3d98f9c42daf0e9d86c45c24dce236b64ea5cf4d6ed` |
| `messages/organization-workspace/en.json` | `0e98b6e568c44d3c0d30e2857b528ec7e2af3d6b413e3189cd84d52833c0f693` |
| `messages/organization-workspace/cs.json` | `764365e8177daea7b064a15500c83c513dbfec1b739961b5ed13787b70288507` |
| `messages/organization-workspace/sk.json` | `f8a2a190af4fd737a91fe42ce000907254c309e4562f7d7d01c3dfa037f61a2c` |
| `messages/organization-workspace/pl.json` | `8c6964e8184712f255feb204eff13e930cb7b7a2a23d3f8ca177703aca8cc4aa` |
| `messages/organization-workspace/hu.json` | `7caac43c4becda9ec69bf97871f3ff82a65e69ee90978c6a56447ead07a7b98a` |
| `messages/organization-workspace/uk.json` | `9dfb4566eca47ede031627fa22b34da2cc0ee0e807684a51e7772f8e4448a78e` |
| C/`statements/creation-permission.svelte.spec.ts` | `596dc6201562261263b4853efc1464bd448d3e082b5225e22cc0db200ffc065d` |
| `src/lib/server/repositories/organizations-discovery.spec.ts` | `117e2b2419dfe54a33732f7f40bfb0d083a8160c0e47c9f69f202e18cd17d6c4` |
| `src/lib/server/organization-workspace-overview.spec.ts` | `7ea86d278b85190b41585c8fd1296218e8b2af76c023fc8e3fbafb6ed965c630` |
| A/`discovery.server.spec.ts` | `297b0c64f2c0401776452b7b9df332cdd702d09e2f7c7282be5cb899d54ff4e8` |
| A/`discovery.svelte.spec.ts` | `e80b7456370c59078393cc2a375f8665952f57164ed533f93b312d7aade9a853` |
| A/`discovery.spec-fixtures.ts` | `3f6dd592b55b6b531c7f0920c3c9b5ba46819e9ae555ca40e8517f75baf67969` |
| A/`sidebar-discovery.spec-fixture.svelte` | `32b0c1e449f0a539c6560638d40013da3f0f7e75c2f1d2ccd075a9a04e7f851e` |

Evidence remains outside candidate under owner-private `/tmp/juno-03-exec`, including `final-manifest.json`, `final-verification`, gate exit files and captured output. Shell capture permissions/umask and allowlisted network-off tool environment were retained. Compiler/build-generated ignored artifacts were produced only through the official tools; no generated source was manually edited. Root source/index/HEAD/runtime/auth/browser remain intentionally untouched; this audit document is the only Root write. Normal Chromium component testing is not a candidate authenticated full-stack journey. No DB opt-ins, real DB integration/maintenance, app server, shared browser session, SQL seed, worker/provider/email/auth actions or new agents. No commit, staging, push, deployment or NEXT-ticket work. Independent review must decide whether to accept this bounded slice before any further progression.
