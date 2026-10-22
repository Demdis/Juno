# Independent verification — bounded slice 04 authorization denials

**VERIFIED — no blockers found within the authorized scope.**

Reviewed the complete `finish-04-localized-denials.md`, including its superseding final disposition, development/access-control/i18n documentation and the translate skill. Historical type/format failures are resolved on the actual final bytes; they are not current blockers. This is independent verification of denial localization only, not full ticket-04/all-UI completion or release approval.

## Candidate and preservation

Candidate: `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-release-j87acj6_/candidate`.

Before and after the focused tests and type check, captured complete Git status with `--untracked-files=all`, every changed file SHA-256, HEAD, branch and index SHA-256. Git used `GIT_OPTIONAL_LOCKS=0` throughout.

- HEAD: `b865449219fe04c546650c62bf36c90fb40041e2`, unchanged.
- Branch: `finish/ticket-01-access-guard`, unchanged.
- Index SHA-256: `84c332a8f8208350d45d781e573ae3cf6165039435378dc67cc4f948a642d758`, unchanged; staged diff empty.
- Exactly **52 changed paths: 22 modified / 30 untracked**, before and after. Full path-set equality and every SHA-256 match the author's final 52-row manifest, including untracked catalogs/specs and prior untracked work. No additional changed candidate path.
- Independently checked all **43 prior paths** against the report's entry hashes: 42 remain byte-identical; removing exactly the approved single organization-authorization registration line restores the settings entry hash. No fixture exception or unrelated catalog change.
- Both candidate snapshots are byte-identical. Snapshot SHA-256: `d483d3ef598432d1704ce39bc7d0cb7cc1423047a49fdfbd061d275acceddb7f`.
- Complete status SHA-256: `f7ab9129f99fd521fc072945c53fd8b01a644af8a8ed028cc94c340de6ed4daa`.
- Canonical 52-path hash-map SHA-256 (sorted-key compact JSON): `7aa23e7588e6526ca1186e557fa7a6262f9f24430299aa5ffe78f025ecbc72ab`.

Root source/status/HEAD/branch/index snapshots also compared equal before and after verification. This report is the sole intentional Root write and was written after that comparison. No Root compile/tests, runtime commands, auth/browser operations or secret-file inspection occurred. Candidate actual `.dev.vars` and non-example `.env*` absence was checked by names/existence only.

## Independent source and policy assessment

Read the actual complete organization and Account authorization modules and new localization spec, not merely the report's descriptions. Independently used the candidate's existing TypeScript compiler to parse/print the full HEAD preimages after applying only the approved import and literal substitutions; both entire final files compare AST-normalized equal.

- Organization: exactly **5 permanent-account / 2 organization-operation / 1 conversation** existing denial substitutions.
- Account: exactly **1 permanent-account** substitution, with the local formatter wrap. This is the explicitly approved extension beyond Root's English Account guard.
- Existing 403 sites, conditions, anonymous/absent-user distinctions, encoded 303 return target, awaits/call order, role/grant/provider behavior, false predicates, update methods and Account organization-application permission method are preserved. No authorization expansion or production typing weakening.

The new spec actually invokes both production modules and real generated messages. It overwrites/restores the locale getter as an ordinary unit mock, uses provider/service doubles rather than a database, and asserts catalog-valued errors. Anonymous guards deny before API/role/grant dependencies, absent users preserve encoded 303 redirects, and both organization-denial paths plus conversation denial are tested across six locales. Central role/grant cases cover owner/admin allowance, absent/participant denial, scoped viewer/moderator access, predicate results and granted IDs. The missing-user fixture is `undefined`; permission constants explicitly use `OrganizationPermissionRequest`. Existing tests/fixtures remain unchanged.

## Translation ownership

Read all six actual catalogs. Independently verified exact byte equality with Root's owning `messages/organization-authorization/{locale}.json` files, schema plus exactly three shared IDs, exact English BASE strings, non-English values, no parameters, and no missing/extra keys. This domain—not a stale common-domain recommendation—is the correct approved owner. Global registered IDs are unique per locale; a search of all message JSON confirms these IDs have no other owner.

Settings has exactly the approved pattern insertion adjacent to the existing workspace pattern. Independently counted **6 locales / 29 registered domains / 170 present catalogs / 4 pre-existing fallback gaps**. No broader platform translation-completeness demand or native-human wording approval is implied. The three denial families are platform chrome, not organization-authored content. No generated Paraglide source was hand-edited.

## Independently rerun checks

Used existing pinned shims `/tmp/juno-creation05.Mzm1sd/bin`, Node 24.22.0, and existing Corepack cache `/tmp/juno-release-execution-j87acj6_/corepack`, with networking disabled and a benign explicit allowlist excluding DB/provider/auth/opt-in variables. Verified direct and nested pnpm **11.21.0**, nested Node **v24.22.0**.

Ordinary `pnpm exec vitest run --project server` with the author's exact 14-path focused selection: **14 files / 247 tests PASS**, including **91 new locale/policy tests**. Selection was independently recovered privately from the final focused capture and checked against actual candidate paths:

- `src/lib/server/account-organization-discovery.spec.ts`
- `src/lib/server/auth-permissions.spec.ts`
- `src/lib/server/authorization-localization.spec.ts`
- `src/lib/server/organization-authorization.spec.ts`
- `src/lib/server/organization-workspace-overview.spec.ts`
- `src/lib/server/repositories/organizations-discovery.spec.ts`
- `src/lib/server/repositories/organizations-statement-metadata.spec.ts`
- `src/routes/(account)/account/page.server.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/page.server.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/layout.server.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/page.server.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/page.server.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/discovery.server.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/page.server.spec.ts`

Independent `pnpm check`: **PASS, 0 errors / 4 baseline warnings**. Source AST, manifest, translation ownership/parity and preservation assertions also passed. Did not repeat the author's whole 789-test suite, production build, lint/format or separate i18n compile; those remain author-reported gates, not independently rerun claims. Ordinary Vitest generated-message use and the fresh type check were exercised on the final bytes.

## Evidence, exception and limits

Private verification evidence: `/tmp/juno-independent04-20261017`; directory 0700, helpers/captures 0600 from creation under umask 077. All CLI/Git/package/helper stdout and stderr were redirected privately before execution. No raw captures, environment, identities, credentials, error messages or stacks are reproduced here. Final permission audit passed.

Preserve the author's procedural exception: three original static helpers initially had 0644 modes **inside the continuously private 0700 author directory**, then were corrected to 0600. Captures were private from creation. Do not describe that original run as fully compliant with helper-mode-at-creation requirements.

No source fixes, agents, installs, metadata repair, node_modules copying/linking, custom test harness/config/loader, staging, commits, deployment or next-ticket work. No actual authentication/browser CLI/cookie journey, DB/provider interaction, runtime changes, role/user/email/invitation/analysis operations or application server. The passing server tests do not prove real cookie/SSR locale selection, native translation quality, deployed acceptance, complete slice-04 closure or release readiness.
