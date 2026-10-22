# Organization authorization localization — focused source release

## Disposition

The three-message authorization-copy family is localized and source/catalog/document ownership is **RELEASED** for parent review and separate actual QA. This is source/static/generated-message evidence, **not a UI retest PASS**. Acceptance 04 and its ticket/matrix remain unchanged; the confirmed runtime failure remains pending independent retest.

Read AGENTS.md, development.md, i18n.md, access-control.md, the complete translate skill, the complete canonical [acceptance-04-localization.md](./acceptance-04-localization.md), and the complete authorization source before editing. Applied `/translate changes` workflow strictly to this three-message family, not unrelated worktree changes.

## Confirmed runtime defect and reproduction

Canonical evidence: [Acceptance 04, 04-E01 — FAIL: English server denial in Slovak](./acceptance-04-localization.md#04-e01--fail-english-server-denial-in-slovak).

The prior actual run used the existing Root app at http://localhost:5184. Owner temporarily gave the existing Round2 Scoped Verification member a read-only viewer grant on B (0 → 1). That participant selected Slovenčina through the normal profile Language menu and freshly opened B's Access page. Generic conversation read was allowed by the grant, but `conversationAccess:manage` was correctly denied: **HTTP403**, SSR and hydrated document **lang=sk**, heading **403**, visible/accessibly readable body **“You do not have permission to access this conversation.”**, and no access controls. The separate data request was outer HTTP200 with a serialized error status403, not successful authorization. Owner then revoked the temporary grant (1 → 0), restoring English and the saved owner identity. Original source hint was organization-authorization.ts:171, now the translated call at line172.

Prior evidence filenames: `denial-sk-denial.json`, `denial-sk-data.json`, `denial-sk-denial.png`, `grant.json`, `revoked.json` in the private artifact directory identified by the canonical report. Those artifacts were not read or recaptured here. The prior actual GET403 request ID was `bc3130cd-dc66-4316-a95b-e54402aa36d6` at 22:14:33.864 UTC. No new browser, HTTP, CLI auth, fixture or log action was performed during this source task.

## Owned files and exact change

All paths below are relative to `/Users/beowulf/code/demdis/juno/`:

- `src/lib/server/organization-authorization.ts`: add `import * as m from '$lib/paraglide/messages'`; replace all eight occurrences of the three literal messages with focused message functions. Counts: permanent-account required **5**, organization operation denied **2**, conversation denied **1**.
- `messages/organization-authorization/{en,cs,sk,pl,hu,uk}.json`: six new focused catalogs, three keys each, **18 total message entries**.
- `project.inlang/settings.json`: add only `./messages/organization-authorization/{locale}.json` to the existing path-pattern list. Preserve existing local plugin selection, locale list, other domains and pre-existing edits. This is domain registration, not a configuration repair.
- This canonical report: `docs/reviews/2026-10-17/working/organization-authorization-localization-fix.md`.
- Generated ignored output under `src/lib/paraglide/` was produced by the real installed compiler, never hand-edited. It includes the three generated message JS/declaration modules and their barrel exports; compiler-managed aggregate output may also be rewritten normally.

No existing catalog had any of these exact English messages. A small organization-authorization domain preserves ownership rather than conflating different access-denial contexts.

## Keys and all six translations

| Locale | `organization_authorization_permanent_account_required` | `organization_authorization_operation_denied` | `organization_authorization_conversation_denied` |
| --- | --- | --- | --- |
| en | A permanent account is required. | You do not have permission to perform this organization operation. | You do not have permission to access this conversation. |
| cs | Je vyžadován trvalý účet. | Nemáte oprávnění provést tuto operaci v organizaci. | Nemáte oprávnění k přístupu k této diskusi. |
| sk | Vyžaduje sa trvalý účet. | Nemáte oprávnenie vykonať túto operáciu v organizácii. | Nemáte oprávnenie na prístup k tejto diskusii. |
| pl | Wymagane jest stałe konto. | Nie masz uprawnień do wykonania tej operacji w organizacji. | Nie masz uprawnień do dostępu do tej dyskusji. |
| hu | Állandó fiók szükséges. | Nincs jogosultságod ennek a műveletnek az elvégzéséhez a szervezetben. | Nincs jogosultságod hozzáférni ehhez a beszélgetéshez. |
| uk | Потрібен постійний обліковий запис. | У вас немає дозволу на виконання цієї операції в організації. | У вас немає дозволу на доступ до цього обговорення. |

English spelling and punctuation are byte-for-byte unchanged. Discussion terminology follows existing administrative copy (cs diskuse, sk diskusia, pl dyskusja, hu beszélgetés, uk обговорення). No placeholders. Native-speaker/professional review is not claimed.

## Authorization invariants

The source was initially clean relative to HEAD. An executed structural/string reversal check removed only the new import and replaced the eight message calls with the original English literals; the resulting entire source was **exactly equal to HEAD**. This proves no other authorization-source edits, not merely similarity of intent.

All `error(403, ...)` statuses, `redirect(303, ...)` literals and sign-in destinations, conditionals, user checks, permissions, grant/role logic, SDK calls, request-bound bindings, fallbacks and `isAPIError` handling remain unchanged. Only the error body is localized. No new policy errors, SDK calls or alternative boundary were introduced. Calls remain inside the existing denial branches; generated dispatch uses `options.locale ?? getLocale()`, so the server's existing request locale is consulted when the message is emitted, not captured during module initialization. No explicit locale override or global locale mutation was added to application source.

## Executed checks — PASS

Used installed Node `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node` and installed direct CLIs only. No package manager, install/download, Vite invocation, new harness, configuration patch or dependency manipulation.

1. **Real Paraglide compile:**
   `node node_modules/@inlang/paraglide-js/bin/run.js compile --project ./project.inlang --outdir ./src/lib/paraglide --emit-ts-declarations --strategy cookie preferredLanguage baseLocale`
   — exit0, “Successfully compiled inlang project.” Installed package version **2.23.2**, existing settings select only the installed local message-format plugin. Catalogs and domain registration were written first; this explicit compilation succeeded **before** authorization source acquired message calls. No download/install prompt or network fallback was observed.
2. **Focused catalog/static/generated audit**, inline direct Node using installed TypeScript and assertions — exit0:
   - Locales read from project settings; all six catalogs contain exactly the same three IDs, no missing/extra keys and **18 entries**.
   - All values nonempty; empty placeholder sets match; no collisions for the three keys across any other registered available catalog.
   - All three English catalog values exactly match the original literal messages.
   - Source call counts **5/2/1** and complete reversal-to-HEAD equality, proving import/copy-only authorization edits.
   - TypeScript parser reports **zero syntax diagnostics** for the changed source. This is syntax validation, not full type checking.
   - Actual generated barrel exports are callable and all three declaration files exist.
   - All **18 generated explicit-locale outputs** exactly match catalogs; generated dispatch explicitly contains the ordinary `getLocale()` fallback. This is generated-message verification, not a test of request middleware, denial behavior or browser rendering.
3. **Focused Prettier**:
   `node node_modules/prettier/bin/prettier.cjs --check src/lib/server/organization-authorization.ts project.inlang/settings.json 'messages/organization-authorization/*.json'`
   — exit0, all matched files use Prettier style. Check-only; no unrelated formatting.
4. **Focused ESLint**:
   `node node_modules/eslint/bin/eslint.js src/lib/server/organization-authorization.ts`
   — exit0, no diagnostics.
5. **Scoped `git diff --check`** for source, settings and new domain — exit0. Final report included in a subsequent scoped whitespace check.
6. **Scoped final copy audit**: the complete authorization-source diff contains exactly one import and eight replacements. The three hardcoded messages no longer occur in this owning module; generated calls cover `requireOrganizationPermission` and `createOrganizationAuthorization.user`, `.require`, `.requireConversationPermission`, `.listGrantedConversationIds`. No authored content was moved into UI catalogs.

## Explicitly UNEXECUTED / limits

- Existing `organization-authorization.spec.ts` and organization-permissions/Access tests, including the separately noted nine Access specs: **UNEXECUTED**, not counted as passing. Inspection of the existing Vitest configuration shows that its server project extends the Root Vite configuration and loads the application plugin stack. Running it would violate this task's no-Vite-config/bootstrap boundary; no replacement unit driver or private harness was built. No tests were edited or role assertions weakened.
- Skill baseline `pnpm check` / `pnpm test`: **UNEXECUTED** under the explicit no-package-manager and no-bootstrap constraints. No global type/Svelte check, full suite, build, Cloudflare, SQL, worker/provider or E2E run. The direct real compiler replaces only the compile command, not these broader gates. Historical full-suite results were not rerun or promoted to current evidence.
- Actual localized 403 SSR/DOM/data-envelope retest: **UNEXECUTED**. Parent must review source then independently repeat the bounded canonical normal-UI reproduction and cleanup. Expected SK message is **“Nemáte oprávnenie na prístup k tejto diskusii.”**, with the same real HTTP403, `lang=sk`, denial and absence of access controls. Restore the grant baseline and English owner identity after that separately authorized QA.
- No intentional hardcoded platform-copy exception remains within these three messages in the edited module. Identical/other legacy errors outside it (for example account authorization) are deliberately out of scope, not declared localized.
- Organization-authored titles, descriptions, opinions/statements, questions, source names and options remain untouched and outside Paraglide; no new content-translation claim.

## Preservation and release

This source-only operation did not inspect credential files or change sessions, fixtures, database rows, authored content, access assignments, roles, cards or answers. It performed no browser/HTTP/auth/admin/SQL actions, source capture, package-manager command, private harness operation, commit/reset, dependency cleanup or symlink shortcut. Other worktree edits were not overwritten. Current selected dependency metadata was not modified by this task.

The caller's reported Root baseline remains **not remeasured here**: app5184 up, Themis English, 0 scoped grants, 13 members, 103 conversations; archived C answers2, two retained active question cards, new verified QA participant and original ambassador assignment. No assertion of live preservation based on new runtime observation is made.

All owned source/catalog/report writing is finished and released. Browser/auth/CLI ownership was not acquired. Actual QA and any acceptance-ticket/matrix disposition belong to the parent after review.
