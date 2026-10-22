# Ticket 06 — Slovak opinion terminology

## Implemented (no commit)

- Reviewed every case-insensitive `výrok` match in `messages/**/sk.json` in context. All referred to the platform's participant-submitted opinion concept; no genuinely different semantic use required an exception.
- Updated **112 message IDs / 117 value lines across 12 Slovak domains**:
  - `messages/conversation/{admin-flow,admin-report-configuration,admin-reports,admin-settings,ambassadors,clustering,export-options,public-report,results,statements}/sk.json`
  - `messages/{organization-admin,organization-admin-activity}/sk.json`
- Coverage includes participant composition/errors, completion, clustering/report accessibility, export labels, admin settings/flow, moderation, report weighting/search/counts and ambassador/activity metrics.
- Grammar: `názor` (singular nominative/accusative), `názoru` (genitive/dative singular), `názore` (locative singular), `názory` (nominative/accusative plural), `názorov` (genitive plural), `názoroch` (locative plural), `názorom` (instrumental singular / dative plural), `názormi` (instrumental plural). Preserved capitalization and masculine-inanimate adjective/pronoun agreement. Existing plural selectors now yield `1 názor`, `2–4 názory`, `5+ názorov`; the picker uses `z 1 názoru` / `z … názorov`.
- Preserved all message keys, placeholders, plural declarations/selectors, technical identifiers, other locales and organization-authored content. No route/component/schema/migration edits or direct generated-Paraglide edits.

## Verification

- `pnpm i18n:compile` — passed, run **once** (normal generation only).
- Focused JSON audit — all 12 changed domains have matching base-locale keys and placeholder sets in every configured locale (`en`, `cs`, `sk`, `pl`, `hu`, `uk`); no issues. Changed Slovak keys/placeholders also unchanged against `HEAD`.
- Focused compiled-message smoke check — **19 assertions passed**: plural forms for 0/1/2/4/5, picker genitives, agreement/instrumental forms, participant/admin/moderation/export output and unchanged English label.
- `pnpm exec prettier --check` on the 12 changed Slovak files — passed.
- `git diff --check -- messages` — passed; final own-note whitespace/format check also passed.
- Repeat case-insensitive `v[ýy]rok` search in all Slovak message files — no remaining matches.
- Did not launch `pnpm check`, `pnpm test`, full-suite checks, a server, or browser verification: baseline agent owns check/test, and shared browser/auth was explicitly out of bounds. No authentication state accessed or changed. Native-speaker/product wording review remains advisable; this is not a claim of professional translation review.

## Reviewer correction — singular locative

- Independent review caught an introduced case error in `messages/conversation/admin-reports/sk.json`, `conversation_admin_analysis_results_description`. Corrected `pri každom analyzovanom názoru` to **`pri každom analyzovanom názore`**: `pri` requires the locative; unlike `výrok → výroku`, `názor` takes `názore` here.
- Re-inspected all **12 changed lines originally containing singular `výroku`** against `HEAD`. The other 11 are valid genitives (detail, rejection, picker `z`, weights, text/number, image, language, influence) or dative (`Pokyny k názoru`). No additional confirmed locative errors; no other locale values changed in this correction.
- Focused source assertion/JSON parsing, Prettier and whitespace checks passed. Earlier compilation/smoke results above predate this correction; did not rerun compilation, a full suite or browser. Only the exact Slovak value and this note were edited. Standing by for the integrated-UI localization pass; no concurrent route translation started.

## Ticket 04 — read-only inventory for later finalization

Snapshot of current code only; do not translate routes while other agents are still scoping them.

- **Account chrome:** `src/routes/(account)/+layout.svelte` and `src/lib/components/account-sidebar.svelte` hardcode Account, Overview, Settings, Create organization and Applications (navigation/breadcrumb labels). Account overview `account/+page.svelte` hardcodes title, introductory copy, Edit profile, Account actions accessibility label, organization creation/application actions and descriptions. Conversation history already uses the `account` domain.
- **Profile settings:** `account/settings/+page.svelte` hardcodes page metadata, headings, description, name/email labels and hints, save action/success, profile-picture label/help, and six validation messages (name required/length; picture missing/size/type/action). `user-avatar.svelte` / `avatar-upload.svelte` default to English `Picture`; common image controls themselves use messages, but their English label parameter can leak into accessibility text. Finalization must follow these reusable components, not only the page.
- **Organization applications:** `account/organizations/new/+page.svelte` hardcodes form labels/help/placeholders, availability/blocking alerts/actions, submit action, logo accessibility label and generated-logo alt text. `account/organization-applications/+page.svelte` hardcodes metadata, headings/help, blocking alert, new/delete actions, empty state and section accessibility label; displays raw platform-owned `application.status`. Their `+page.server.ts` files return English validation/fallback errors and forward `OrganizationRegistrationError.message` from `src/lib/server/organizations/registration.ts` into visible forms. Translate stable error codes at presentation instead of relying on English error-string matching. Permanent-account errors in the account server boundary also need consideration.
- **Organization overview:** `src/routes/(org)/o/[organizationSlug]/admin/+page.svelte` still hardcodes Create conversation, See all conversations (twice) and No draft or open conversations yet. Adjacent `/admin/conversations/+page.svelte` already uses platform messages for create/search/filter/empty states and locale-aware dates/numbers. Overview passes the raw membership role into localized signed-in copy: audit role display separately from technical enum values.
- **Ambassadors:** current admin `ambassador/+page.svelte`, `ambassadors/+page.svelte`, `ambassador-invitation-manager.svelte`, public invitation `+page.svelte`/`+page.server.ts`, and ambassador remote error presentation already use messages for visible chrome, metrics, invitation statuses, actions, empty states and errors. The legacy public ambassador route redirects to the admin overview. Shared `src/lib/components/conversation-link-builder.svelte` already localizes source/channel labels, hints, suggestions, copy feedback and accessibility through `conversation/admin-links`; fixed channel values such as `Email` / `QR code` are link data, not an instruction to rename identifiers. Re-audit after the channel/report/discoverability work settles; the recorded English screenshot alone does not establish a remaining hardcoded gap in today's implementation.
- **Existing domain coverage:** `account` (6 messages), `conversation/ambassadors` (56), `conversation/admin-links` (31) and `organization-admin` (319) currently have matching key sets in all six configured locales. The account problem is largely copy not yet extracted, not missing locale files. Key parity alone does not prove native wording or runtime locale correctness.
- Preserve user/organization names, application descriptions/decision notes, conversation titles, source/channel names, opinions, card prompts and other authored content as content; do not move them into platform locale files. Platform status/role labels are distinct and should be localized without changing their stored values.

At the inventory checkpoint, no ticket 04 UI changes had been made. The bounded Account pass below supersedes the Account/profile gaps listed above; other surfaces remain inventory only.

## Ticket 04 — bounded Account finalization (ownership released)

- Reloaded the translate skill and `docs/i18n.md`; restricted the changes audit to released Account overview, actual group layout `src/routes/(account)/+layout.svelte`, profile settings, and account-only sidebar. No `account/+layout.svelte` exists in this checkout.
- Added **34 messages per locale** to the existing `messages/account/{en,cs,sk,pl,hu,uk}.json` domain (**40 message IDs total per locale**). No new domain or `settings.json` registration was needed. Preserved all six existing history/account messages and audited their current use, including history status and empty state.
- Localized Account metadata/headings/help, Edit profile, organization membership discovery (Your organizations, Open workspace, Member · No workspace access), creation/application entry cards, breadcrumbs/sidebar labels/tooltips, profile fields/help/save success, picture accessibility label and six validation errors. These surfaces have no toast strings to extract. No opinion terminology is introduced by the new Account copy; ticket 06 Slovak forms are unchanged.
- Preserved the discovery helper and canonical `organization.destination`, capability gates, existing links, field names, action/error codes and profile mutation/storage behavior. `settings/+page.server.ts` was inspected but required **no edit**: it already returns stable validation codes, now translated at the page boundary. Its infrastructure-only `Cloudflare storage bindings are unavailable.` error remains technical copy as requested.
- Changed UI files: `src/routes/(account)/account/+page.svelte`, `src/routes/(account)/+layout.svelte`, `src/routes/(account)/account/settings/+page.svelte`, `src/lib/components/account-sidebar.svelte`. Added focused `src/routes/(account)/account/localization.spec.ts`.
- Kept organization/user names, email addresses, conversation titles and stored role/status/route identifiers as data, not messages. No auth/auth-email, invitations, organization/conversation/ambassador/report implementation, discovery helper, schema or migration edits were made in this pass. Generated Paraglide was produced by the compiler only, never edited directly.

### Account verification

- `pnpm i18n:compile` — passed once explicitly for this Account pass (also incorporates the earlier reviewer locative correction).
- `pnpm exec vitest run --project server 'src/routes/(account)/account/localization.spec.ts' src/lib/server/account-organization-discovery.spec.ts src/lib/server/user-avatar.spec.ts --maxWorkers=1` — **3 files / 22 tests passed**. Includes six-locale key/placeholder completeness and nonempty values, compiled localized output, standalone Svelte compilation for all four UI files, canonical discovery destination/gates and stable server validation-code mapping.
- Focused ESLint, Prettier and `git diff --check` — passed. Template AST audit found only the product name `Juno` and breadcrumb separator `/` as literal text, and no literal platform accessibility labels in these four files. The first draft of the ad hoc AST audit incorrectly counted CSS attributes as template text; corrected it to audit attributes separately, then it passed.
- No broad check/test race, full-suite/browser/auth activity, or commits. Full integration type checks, runtime non-English/document-lang verification, layout/long-text review and native-speaker wording review remain with the integration pass.

### Explicit Account exceptions / later scope

- Shared `Sidebar.Trigger` still contains generic English screen-reader-only `Toggle Sidebar` internally; the Account call site now supplies a localized **`aria-label`** that takes precedence as the accessible name. Account rail supplies localized `aria-label` and `title`. Did not edit shared sidebar primitives used by active owners; localize their generic fallback text centrally once ownership settles.
- Shared `user-avatar.svelte` / `avatar-upload.svelte` retain generic `Picture` defaults; Account profile settings now explicitly supplies a localized picture label. The uploader's common control/error strings already use Paraglide. Other callers' default-label gaps remain a separate shared-feature audit, not this pass.
- Shared `src/lib/server/account-authorization.ts` still has English permanent-account denial text. It affects active invitation/other features and was inventoried rather than edited under this bounded assignment.
- Application creation/tracking page bodies and their rendered server errors remain outside this released pass (their Account navigation/card entry copy is now localized). Invitations remain owned by the organization-invitations agent. Organization, ambassador, report and other integrated UI localization awaits explicit later assignment.
- **Scope released:** Account overview/layout/profile/sidebar, Account locale additions and focused regression test are ready for integration. No more edits planned to this slice; standby for the next settled localization assignment.
