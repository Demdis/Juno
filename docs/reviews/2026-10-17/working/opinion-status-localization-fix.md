# Opinion status localization — bounded 06 grammar correction

## Disposition and release

Source/catalog correction completed; **all source, catalog and this report ownership RELEASED** to parent for review and actual runtime retest. This is static/compiler/generated-message evidence, **not runtime acceptance**. Historical canonical [Acceptance 06](./acceptance-06-slovak-terminology.md) remains **8 PASS / 1 FAIL / 3 BLOCKED**. No acceptance report, matrix or ticket changed. No browser/HTTP/auth/fixture/SQL action occurred here.

Read the full absolute canonical Acceptance 06 report, AGENTS.md, development.md, i18n.md, frontend-conventions.md and complete translate skill. Applied `/translate changes` workflow **only to this eight-key domain and its owning callsites**, not the shared worktree's other changes. Examined existing list/detail status mapping, conversation-layout archived callsite, all six catalog noun/status contexts, relevant pending moderation documentation, mock fixture and existing Vite test configuration.

## English discrepancy — resolved before live QA

Parent clarified that actual preimage English takes precedence. Restored **only the detail draft branch** to original `m.organization_admin_pending_review()`: English **Pending review**, Slovak **Čaká na kontrolu**. That finite verb is correct in the singular detail context without a feminine-adjective defect. All actual English status outputs now match the original page preimages, verified directly. Other three detail statuses retain new singular keys; list retains all eight new calls. All eight new keys / 48 catalog entries remain unchanged, including Pending in both new English contexts. No ninth message, catalog edit or recompile was needed: original generated export already exists and was verified.

The initial twelve-call implementation and its successful reversal check below are **historical**, superseded by current **8 list + 3 detail = 11 new calls**. No live QA occurred between these revisions.

## Exact owned files

Full absolute paths:

- `/Users/beowulf/code/demdis/juno/messages/organization-statement-status/en.json`
- `/Users/beowulf/code/demdis/juno/messages/organization-statement-status/cs.json`
- `/Users/beowulf/code/demdis/juno/messages/organization-statement-status/sk.json`
- `/Users/beowulf/code/demdis/juno/messages/organization-statement-status/pl.json`
- `/Users/beowulf/code/demdis/juno/messages/organization-statement-status/hu.json`
- `/Users/beowulf/code/demdis/juno/messages/organization-statement-status/uk.json`
- `/Users/beowulf/code/demdis/juno/project.inlang/settings.json`: **one added registration only**, `./messages/organization-statement-status/{locale}.json`, relative to task-entry preimage, not HEAD.
- `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/+page.svelte`: four filter calls use plural `organization_statement_filter_*`; four row `statusLabel` calls use singular `organization_statement_status_*`.
- `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/[statementId]/+page.svelte`: three `statusLabel` calls use new singular keys; draft retains original `organization_admin_pending_review()`. Both detail badge and moderation-state rendering reuse this function.
- `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/statement-inventory.svelte.spec.ts`: migrate the long pending singular mock to the new owning key and add the corresponding long plural-filter mock. Retain overflow-stress intent for both contexts; no assertions removed or weakened.
- `/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/working/opinion-status-localization-fix.md`: this report, not root working.

Ignored `src/lib/paraglide/` outputs were produced exclusively by the real installed compiler, never manually edited. No other existing catalog was edited.

## Eight keys / 48 entries

| Key | en | cs | sk | pl | hu | uk |
| --- | --- | --- | --- | --- | --- | --- |
| `organization_statement_status_pending` | Pending | Čekající na kontrolu | Čakajúci na kontrolu | Oczekujące na weryfikację | Függőben | Очікує розгляду |
| `organization_statement_status_published` | Published | Publikovaný | Publikovaný | Opublikowane | Közzétett | Опубліковане |
| `organization_statement_status_rejected` | Rejected | Odmítnutý | Odmietnutý | Odrzucone | Elutasított | Відхилене |
| `organization_statement_status_archived` | Archived | Archivovaný | Archivovaný | Zarchiwizowane | Archivált | Архівоване |
| `organization_statement_filter_pending` | Pending | Čekající na kontrolu | Čakajúce na kontrolu | Oczekujące na weryfikację | Függőben | Очікують розгляду |
| `organization_statement_filter_published` | Published | Publikované | Publikované | Opublikowane | Közzétett | Опубліковані |
| `organization_statement_filter_rejected` | Rejected | Odmítnuté | Odmietnuté | Odrzucone | Elutasított | Відхилені |
| `organization_statement_filter_archived` | Archived | Archivované | Archivované | Zarchiwizowane | Archivált | Архівовані |

Locale list comes from current project settings: en/cs/sk/pl/hu/uk. Current nouns remain Statements / Výroky / Názory / Stwierdzenia / Állítások / Твердження. Czech singular masculine/plural inanimate agreement, Slovak masculine singular/plural inanimate agreement, Polish neuter agreement (same written forms for these contexts), Hungarian idiomatic number-neutral labels and Ukrainian neuter singular/plural agreement are intentional. No mechanical opinion renaming in other locales. Pending means awaiting moderation/review: existing detail SK says “Čaká na kontrolu”; administration docs describe pending-review and Confirm publication. New SK forms correctly agree with názor/názory while retaining that meaning. Native-speaker/professional certification is not claimed.

## Isolation and preimage evidence

Before editing, copied **public** project settings and the two source pages to a newly created private temporary directory, **0700**, files **0600**:
`/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-opinion-status-hnqXo8/`.

- `0.preimage`, settings SHA256: `b2fa6de0f77e950b69e89d1d6974a4be673c5a5d2c3b5f92dbd6480eb1ea43be`.
- `1.preimage`, list SHA256: `22f2f29b5e07260d63cf4c732183d0b0d3a7ee459eae94185feec601f0fd4cb8`.
- `2.preimage`, detail SHA256: `099940fc715488a2fbf86580b13bda533ecf323ad377d5c871db5f6b0179dacb`.

Executed settings structural reversal removes just the new registration and exactly equals task-entry settings. All existing registrations (including seven earlier domains and recent organization-authorization), local installed plugin, locale list and other settings remain unchanged. Reviewers must **not attribute the entire shared HEAD diff to this task**. Current complete source reversal of the **eleven** new message calls exactly reproduces both task-entry page preimages; the original detail pending call requires no reversal.

## Executed checks — PASS

Used installed `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, direct installed tools only; no package-manager invocation, download, install, new plugin, network fallback or Vite bootstrap.

1. **Real installed Paraglide 2.23.2 compile**, exit0:
   `node node_modules/@inlang/paraglide-js/bin/run.js compile --project ./project.inlang --outdir ./src/lib/paraglide --emit-ts-declarations --strategy cookie preferredLanguage baseLocale`.
   Catalogs and registration were written first; real compilation succeeded and all eight actual generated exports were checked callable **before source calls were changed**, avoiding introducing calls to missing exports. Existing local plugin method retained.
2. **Direct pure Node assertions**, exit0: exactly eight keys in each of six catalogs, 48 nonempty entries; no missing/extra IDs; empty placeholder sets in parity; no key collisions across other available registered catalogs; all eight generated declarations exist; all **48 actual explicit-locale generated outputs** equal source catalog values; all eight English outputs exactly match original generic values pairwise.
3. **Context preservation**, same executed audit: generated generic SK archived remains **Archivovaná**, all remains **Všetky**; conversation layout still calls generic archived. No global feminine-to-masculine replacement or generic deletion/rename.
4. **Historical initial syntax and copy-only structure audit**, exit0: both Svelte pages parsed and the initial twelve-call reversal exactly equaled task-entry bytes (8 list / 4 detail). **Superseded as current evidence** by the parent-requested correction: direct Node audit rerun, exit0, confirms **8 list / 3 detail** new calls, exact eleven-call reversal to original preimages, both real Svelte parses, and pairwise equality of every actual English status output between current source calls and preimage calls. Original generated pending-review export is callable and returns **Pending review / Čaká na kontrolu** for en/sk. All 48 generated outputs still match unchanged catalogs. Existing control flow, variants, selection/counts, identifiers, permissions, links, authored-text expressions, markup and layout remain unchanged. No behavior/authorization/lifecycle change.
5. **Focused Prettier**, exit0, all matched files use style: direct `node node_modules/prettier/bin/prettier.cjs --check` on settings, six new catalogs, both pages and impacted mock fixture. Check-only, no unrelated formatting.
6. **Focused ESLint**, exit0/no diagnostics: direct `node node_modules/eslint/bin/eslint.js` on both pages and impacted mock fixture.
7. **Scoped `git diff --check`**, exit0; separate direct audit of the untracked report and six catalogs found no trailing whitespace. Private-preimage audit confirmed directory0700, all three files0600, and all three SHA256 hashes above exactly match.

After the one-call correction, focused direct Prettier and ESLint were rerun on both pages: **exit0**, no diagnostics. No compiler rerun or generated-file change was made for this follow-up. Scoped source/report whitespace audit also passed.

The selected scope adds no hardcoded production chrome; new labels use generated calls. Organization-authored bodies, titles, descriptions, comments and content translations remain separate and untouched. Other chrome and domains were deliberately not broadened into this audit.

## Explicitly UNEXECUTED

- Existing Svelte SSR and browser/Node app tests, including statement inventory and moderation reason cases: **UNEXECUTED**. Existing test projects extend Root `vite.config.ts`, loading application plugins/SDK/bootstrap and browser machinery; unsafe under this task's explicit boundary. No replacement harness/config/fork or new test driver was created. Generated-message checks are **not app cases**.
- Skill-wide `pnpm check`, `pnpm test`, builds/full suite/E2E/worker/Cloudflare: **UNEXECUTED** under no-PM/no-bootstrap constraints. Direct compiler substitutes only for i18n compilation, not type checks or behavioral suites.
- Actual Slovak SSR/DOM/UI retest, document lang, counts and runtime logging: **UNEXECUTED**, parent-owned. Expected list filters now Čakajúce na kontrolu / Publikované / Odmietnuté / Archivované; row statuses Čakajúci na kontrolu / Publikovaný / Odmietnutý / Archivovaný; detail draft remains original Čaká na kontrolu, with other detail statuses Publikovaný / Odmietnutý / Archivovaný. Existing all label remains Všetky. No fixture mutation required for canonical existing denied detail and published/rejected/archived filters.

## Preservation and handoff

No browser, HTTP, auth, fixtures, SQL, credential/.dev.vars inspection, provider, worker, harness, source capture, install/download, package manager, commit/reset or unrelated reformatting. No authorization/status/schema/API identifier changes. No authored-content rewriting or generic conversation-status changes. No runtime or documentation lease outside this report was acquired.

Caller-reported Root5184 UP, Themis English, grants0, 103 conversations/13 members is **not remeasured here**; no live-state preservation certification is inferred from source checks. Historical 06 evidence and all blockers remain intact. Parent owns actual bounded retest and any later matrix/ticket disposition. All owned writing is released.
