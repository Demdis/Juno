# Localization finalization audit

Date: 2026-10-17

## Status and scope

**Not final ticket acceptance.** Read-only production-copy audit of the actual shared worktree against HEAD, including untracked production surfaces, rather than treating writer summaries as proof. No production fixes were made by this auditor. The only authored file is this review; Paraglide generation was run through the supported command.

Read project guidance, the translate skill, development documentation, and `docs/i18n.md`. Inspected changed account, organization/invitation, conversation administration, distribution, analysis/report, participant-navigation, server-error, accessibility, and email surfaces. The production-file inventory contained 88 changed/untracked TypeScript/Svelte files after excluding tests, development routes, and database schemas. Static import traversal reached 405 production files and 1,111 referenced catalog message IDs; all those IDs have entries in every configured locale. Static inspection is not a runtime or exhaustive semantic proof.

No browser, saved authentication, schema/migration commands, commits, production build, or full test suite were run by this auditor. In particular, do not run `pnpm test` against the populated database: the then-current missing-0022/history blocker required the separate isolated test executor (historical audit state; see the POSTFIX schema qualification below).

## Source catalogs and counts

Settings source: `project.inlang/settings.json`.

- Base locale: **en**.
- Configured locales: **en, cs, sk, pl, hu, uk**.
- Registered domains: **34**.
- Globally unique English message IDs across registered domains: **1,626**.
- **10 English domains changed**, adding **213 message IDs / 1,278 locale entries**; no existing English message values were modified in these domains.
- Seven newly registered domains are analysis-workspace, report-card-output, organization-invitations, organization-workspace, admin-overview, admin-moderation, and admin-distribution.
- Existing account work is included in these counts, not overwritten or omitted: 34 added IDs, 40 current IDs.

English-changed domains under `messages/` (added IDs / current IDs per locale):

- `account`: 34 / 40.
- `organization-invitations`: 60 / 60.
- `organization-workspace`: 21 / 21.
- `conversation/admin-settings`: 4 / 42.
- `conversation/ambassadors`: 4 / 60.
- `conversation/analysis-workspace`: 23 / 23.
- `conversation/report-card-output`: 10 / 10.
- `conversation/admin-overview`: 15 / 15.
- `conversation/admin-moderation`: 24 / 24.
- `conversation/admin-distribution`: 18 / 18.

A further ten domains have Slovak-only terminology edits; their English counts are unchanged:

- `conversation/admin-flow`: 132 current English IDs.
- `conversation/admin-reports`: 118.
- `conversation/admin-report-configuration`: 36.
- `conversation/clustering`: 35.
- `conversation/public-report`: 38.
- `conversation/export-options`: 30.
- `conversation/results`: 29.
- `conversation/statements`: 23.
- `organization-admin`: 319.
- `organization-admin-activity`: 14.

Every one of these 20 changed domains has exact locale key parity and matching interpolation placeholder sets in all six configured locales. All changed catalog files are registered. Duplicate IDs were checked across all available registered catalogs independently for every locale: none found. Slovak opinion terminology changes remain present; a registered Slovak-catalog scan found no remaining `výrok` forms. No catalog or account edits were made by this auditor.

Baseline exception: `messages/development/{cs,sk,pl,hu}.json` do not exist. This is unchanged development-only fallback coverage, not a missing key in the finalized production domains; none of the 1,111 referenced production message IDs audited required that fallback.

## Copy and behavior boundaries inspected

- Invitation roles/statuses use presentation helpers rather than localized values for decisions. Invitation email subject, introduction, role label, action, expiry, and ignore guidance use messages; organization names remain interpolation content. This does not establish recipient-preference locale selection at runtime.
- Account/navigation copy and organization discovery remain localized; organization and user names are still content. Sidebar trigger and rail callers supply localized accessibility labels.
- Overview lifecycle/rejection confirmations, statement moderation controls, distribution validation presentation and legacy explanations, ambassador channel guidance, and settings feedback use messages. Stored rejection values, source/channel codes, URLs, and origin rules remain unchanged.
- Settings still captures FormData before locking controls, guards duplicate submissions, calls `update({ reset: false })`, reconciles canonical state on success, preserves failure-state inputs, and shows the localized pending label with explicit `disabled={saving}` and `aria-busy`. This static inspection does **not** replace the independent pending-button/runtime review.
- Report publication copy retains explicit output opt-in, public-link exposure warnings, presentation-only/no-regeneration behavior, and unavailable frozen projections without live fallback. Save/edit controls and safe remote presentation errors use messages. Aggregate prompts, options, and rating endpoint labels remain frozen authored content.
- No authored names, opinions, card prompts/options, custom rejection reasons, cluster labels, or report text were found moved into platform messages in the inspected changes. Lack of authored-content translation remains a content-model concern, not a catalog workaround.
- No localization overlap loss was identified in these inspected boundaries. Authorization, cohort/provenance, canonical-tab isolation, repository mutations, refresh policy, and complete runtime behavior still require their dedicated tests/reviews; this report does not certify them.

## Residual copy findings (not fixed)

1. **New hardcoded retired-route fallback:** `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/+page.svelte:2-3` contains `Iframe setup moved` and `Iframes are created in each conversation’s settings.` These are platform copy, not authored content or protocol data. The successful server load redirects, so the normal GET does not render this component; nevertheless the source fallback is unlocalized and is not an intentional translation exemption.
2. **Hardcoded HTTP error in changed route:** `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/+page.server.ts:11` uses `Organization not found`. This can reach an HTTP error presentation and should use the existing organization-not-found message. The literal predates this localization pass.
3. **Baseline embed error copy:** `src/routes/(org)/o/[organizationSlug]/(embed)/c/[conversationSlug]/embed/[embedLocator]/+page.server.ts:18,22,29,40` still returns `Embed unavailable.` in expected error paths. These literals are unchanged by the provenance diff, but remain English user-visible server errors in an audited changed surface.
4. **Imported mobile-sidebar accessibility gap:** `src/lib/components/ui/sidebar/sidebar.svelte:51-52` has `Sidebar` / `Displays the mobile sidebar.` The changed account/organization shells import this unchanged shared component, and their localized trigger/rail overrides do not translate its sheet title/description. `src/lib/components/ui/sidebar/sidebar-trigger.svelte:36` also retains `Toggle Sidebar` in screen-reader text, although the audited callers override the button's accessible name with localized `aria-label`. This is a shared-component baseline gap, not a catalog-parity failure. `src/lib/components/ui/sheet/sheet-content.svelte:49` has `Close`; the mobile sidebar hides its close button, so this specific sidebar path does not establish an exposed close-label defect.
5. **Baseline global metadata:** `src/routes/+layout.svelte:33` retains `Juno participant voting platform` as the description. It is unchanged by the logging-redaction diff but remains platform metadata outside Paraglide.

Internal developer diagnostics in embed parsing, allocator/invariant failures, and aggregate-projection validation are not automatically platform UI copy. For example, placement-origin exceptions are caught and mapped to localized distribution errors. Unexpected-error handling on staging can expose exception text (`src/hooks.server.ts`); that existing diagnostic policy is outside this copy audit and should not be mistaken for guaranteed localization of every internal exception.

## Verification actually executed by this auditor

- `pnpm i18n:compile` — one invocation: **passed**, successful Paraglide compile.
- `pnpm check` — one invocation: **passed**, 0 errors, 4 warnings in 3 files.
- Focused `pnpm exec prettier --check`: **passed**, 230 changed/untracked source/catalog/settings files.
- Focused `pnpm exec eslint`: **failed**, 2 errors in one changed file; see below.
- `git diff --check`: **passed** for the tracked shared diff.
- Exact keys / interpolation placeholders for all 20 changed domains: **passed** across all six locales.
- Registered catalog duplicate-ID checks per locale: **passed**.
- Transitive referenced production message coverage: **passed**, 1,111 IDs have all six locale entries.
- Full `pnpm test`: **not run here**; delegated to separate isolated executor.
- Non-English runtime smoke / document language: **not run**, remains a gate.

ESLint failures:

- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/flow/+page.svelte:130:11`: `svelte/no-navigation-without-resolve`.
- Same file, `196:59`: `svelte/no-navigation-without-resolve`.

Type/Svelte warnings (not compile errors):

- `src/routes/(account)/account/settings/+page.svelte:12:20` and `12:34`: initial capture of `form` and `data` (`state_referenced_locally`).
- `src/routes/(org)/o/[organizationSlug]/(voting)/c/[conversationSlug]/+page.svelte:65:6`: `butterflyFlight` updated without `$state` (`non_reactive_update`).
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/+page.svelte:20:46`: initial capture of `form` (`state_referenced_locally`).

The previously reported `CacheStorage.default` diagnostic did not recur in this actual full `pnpm check` invocation. Earlier writer-focused test results are not reclassified as this auditor's runs or as full-suite acceptance.

## Intentional literals and remaining gates

Intentional non-message values include product name `Juno`, `ORG` initials fallback, user/organization names, conversation/report titles and authored markdown, opinions, frozen card descriptors and options, custom rejection reasons, rating endpoint text, URLs/IDs/filename stems, domain examples, CSP origins, loader markup, mathematical notation, and stored role/status/filter codes. Browser-native validation is browser-owned. These exceptions do not excuse the residual platform-copy findings above.

Translations have **not** received native-speaker review. Key and placeholder parity, static coverage, and successful generation do not prove semantic equivalence or idiomatic translation in every locale.

Remaining acceptance gates: resolve/review residual hardcoded platform copy and focused lint errors; run non-English production-shaped smoke with document `lang` verification; obtain independent pending-button/settings-save review; complete isolated full tests and remaining functional/security/product reviews. This document is evidence for localization finalization work, not final ticket approval.

## POSTFIX — bounded independent-audit fixes

The preceding auditor counts, one-invocation results, and residual-findings list are historical evidence, not rewritten postfix results. This postfix addresses only the five findings and two navigation lint errors, after writers A/B/C released their files.

### Disposition of all five findings

1. Retired organization setup fallback: title and description now use `conversation_admin_distribution_retired_title` and `conversation_admin_distribution_retired_description`. The normal successful GET still authorizes and redirects; no setup controls or route behavior changed.
2. Retired-route organization error: reuses existing `organization_admin_organization_not_found`. Status, authorization, and redirect destination are unchanged.
3. Public embed errors: all four expected errors in the bounded participant embed page server now use `conversation_embed_error_unavailable`. English remains exactly **Embed unavailable.**; no identifiers, failure reasons, or internal diagnostics are disclosed. Statuses, headers, repository boundaries, and canonical provenance logic are untouched.
4. Shared sidebar: sheet title, mobile description, and trigger screen-reader text now use `common_sidebar_title`, `common_sidebar_mobile_description`, and `common_sidebar_toggle`. Prop spreading/caller accessibility overrides, mobile state, and close-button hiding are unchanged. The shared Sheet Close label was not changed: it remains hidden on this sidebar path, and unrelated shared-UI cleanup is outside the bounded findings.
5. Global metadata: description now uses `common_platform_description`, preserving **Juno**. Logging/redaction and all other root-layout behavior are unchanged.

Both flagged native flow links now call typed parameterized `resolve` using route ID `/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/flow/[flowCardId]` with the existing organization slug, conversation slug, and card ID. The group is a typed route identifier, not a URL segment. No query was added or removed; permission gates, active/historical contexts, and other links are unchanged. No lint suppression or type escape was added.

### Exact catalog changes

All seven new IDs have entries in **en, cs, sk, pl, hu, uk**; **7 IDs / 42 locale entries** added:

- Existing `common` domain: `common_sidebar_title`, `common_sidebar_mobile_description`, `common_sidebar_toggle`, `common_platform_description` — 4 added / 12 current IDs per locale. These are shared chrome/metadata, not account-owned text.
- Existing `conversation/admin-distribution` domain: `conversation_admin_distribution_retired_title`, `conversation_admin_distribution_retired_description` — 2 added / 20 current IDs per locale.
- Existing `conversation/embed` domain: `conversation_embed_error_unavailable` — 1 added / 89 current IDs per locale.

No domain or registry changes. There remain **34 registered domains**, now **1,633 globally unique English IDs**. Relative to the original historical localization audit, additive totals are **220 IDs / 1,320 locale entries**, **12 English-changed domains**, and **22 changed domains** including the existing ten Slovak-only terminology domains. Existing account work, all original 213 IDs / 1,278 entries, and Slovak názor terminology were preserved. No generated Paraglide files were edited manually.

### Postfix verification actually executed

- `pnpm exec prettier --write` on exactly the seven owned source files and eighteen touched locale files — passed.
- `pnpm i18n:compile && pnpm check` — first postfix attempt compiled successfully but found **2 errors / 4 warnings** because the initial route ID omitted the `(org)` group. Corrected the typed route ID, then ran the entire command again: **compile passed; check passed with 0 errors / 4 warnings in 3 files**. These are new postfix runs; the original auditor's single-run statement remains historical.
- `pnpm exec eslint` scoped to all seven owned source files — **passed, 0 errors**.
- `pnpm exec prettier --check` scoped to the seven sources and eighteen catalogs — **passed**.
- `git diff --check` — **passed** for the shared tracked diff.
- Review-document `pnpm exec prettier --check docs/reviews/2026-10-17/working/localization-finalization.md` initially flagged appendix formatting; `pnpm exec prettier --write` on that document followed by the same check — **passed**; final `git diff --check` — **passed**.
- `pnpm exec vitest run --project server 'src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/page.server.spec.ts' 'src/routes/(org)/o/[organizationSlug]/(embed)/c/[conversationSlug]/embed/[embedLocator]/canonical-provenance.spec.ts' 'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/flow/canonical-card.server.spec.ts'` — **3 files / 17 tests passed**. These are focused mocked server tests, not database or browser tests.
- Direct `node --input-type=module -e` catalog audits reading the actual settings registry — **exact key and interpolation-placeholder parity passed for all 200 available registered locale catalogs**; duplicate-ID checks passed independently for each of the six locales, **1,633 IDs each**. Four absent development-only catalogs remain the unchanged documented baseline exception.
- Source/diff inspection confirmed only the requested copy and two native-link fixes in the bounded production scope. Organization-authored content, URL/protocol literals, and prior authors' work were not translated or rewritten. No new effects.

No database, authentication, browser, real E2E, build, full suite, or commit commands were run in this postfix. Existing browser-only `canonical-card.svelte.spec.ts` navigation coverage was inspected but not executed under the explicit no-browser restriction. No new SSR/runtime verification is claimed. A wider literal search also finds baseline sidebar-rail defaults and embed-runtime errors outside the released scope; they were not silently folded into these five fixes.

**Current schema qualification:** the missing-0022/history blocker mentioned earlier describes the original audit's historical state. Per coordinator-provided status, original 0022 is now **APPLIED / SCHEMA_READY** through the reviewed local exception. This postfix did not inspect or apply database state. Original-data fixtures remain forbidden; that status is not permission to run tests against the original populated data.

All bounded source/catalog/review files are **RELEASED** after these edits. Fresh coordinator full-suite execution, non-English production-shaped smoke/document `lang` verification, and independent review remain acceptance gates. Native-speaker review is still **unproven**; catalog parity and compilation are not evidence of idiomatic translation. This postfix is not final ticket acceptance.
