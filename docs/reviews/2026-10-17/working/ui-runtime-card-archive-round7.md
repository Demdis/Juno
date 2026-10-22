# Actual Root5184 disposable-card archive — round 7

**PASS, bounded accepted soft-archive/history case only.** Actual normal owner UI mutation at **2026-10-18T16:34:01.391Z**, followed by historical-detail verification/reloads through **16:34:48Z**, exclusively at **http://localhost:5184**. No application source changes or commits. This does **not** accept all of ticket 13, all 23 tickets, complete checks, or a warning-free runtime.

## Authorization and exact target

The parent explicitly authorized retaining **only** the already-created disposable answered question card **C = `1232556a-b896-4923-a927-65bd366c51c2`** as archived in:

`/o/demdis/admin/conversations/ui-verification-2026-10-17-disposable`

This is a new exception to final fixture restoration, not a global archive/restore policy. [Round 6](ui-runtime-verification-round6.md)'s cancellation remains correct historical evidence: it had no retain-as-archived authorization and accepted no archive. Nothing in round 6 was rewritten.

Before accepting Remove, verified live CLI identity **themis_user_1**, English document, exact canonical `/flow/C`, exact question **Disposable canonical question edited**, active editor/removal controls, fixed **step 1**, exact option serialization `option-1-first|First` / `option-2-second|Second`, and **two original answers, both First**. The existing table contained the anonymous participant answer at 14:21 and Michal Horský's answer at 13:49 on Oct 18. No ambiguity or mismatch. Inventory showed one configured card and C alone at step 1. Conversation retained `UI verification canonical final` / `Round2 no-JavaScript progressive POST`, Open.

## Actual boundary traced before mutation

Read AGENTS, development guidance, browser-automation skill, canonical round 6 and ticket 13, and conversation-administration guidance. Inspected the actual implementation:

- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/flow/[flowCardId]/+page.svelte`: active manager detail renders the normal Remove form targeting canonical inventory `?/archive`, with native confirmation and current card/revision fields.
- `flow/+page.server.ts`: request-bound organization repository resolves organization/conversation; parses current card/revision; calls `archiveConversationFlowCard`; stale/not-found paths fail; successful action records outcome and redirects 303.
- `src/lib/server/repositories/organizations.ts`, `archiveConversationFlowCard`: independently requires `flow:manage`, scopes the active lookup by trusted organization/conversation/card, checks revision, then batches **card status/updatedAt update** plus typed `conversation.flow-card.archived` event containing prior config/position and before/after statuses. **No response/history deletion, replacement card, provider, or queue call in this actual path.** No external provider safety was inferred merely from development mode.
- Canonical detail loader retains authorized answer/summary reads for archived cards; detail UI omits editor/Remove unless active. Inventory separates historical cards from active inventory/order.

Source established that the authorized action was safe to exercise; the pass below rests on actual UI/network/logs and normal history presentation, not SQL or source-only assertions. No database ledger execution/certification is claimed.

## Accepted UI mutation and actual transport

Clicked **Remove** on canonical C detail once. Accepted exactly one native **confirm**:

> Remove this card from the participant flow? Existing responses will be preserved.

Actual server event:

- **POST** `/o/demdis/admin/conversations/ui-verification-2026-10-17-disposable/flow?/archive`
- **HTTP 303**, request ID **`10a3b89c-40b7-427a-a126-e93e9c49ac44`**, duration 74 ms.
- Authenticated actor `themis_user_1`; outcome **`conversation_flow_card_archived`**, conversation `8713c677-ad4b-4a72-aa97-6b2e0cd376e6`, exact C.
- **Native form redirect, not an enhanced JSON action envelope**. Do not relabel it HTTP 200/serialized success. The existing handler's destination is canonical inventory with `?archived=C`; historical detail and clean inventory were independently revisited below.

The first helper attempted `response.text()` on this native redirect. Playwright reported **“Response body is unavailable for redirect responses”** before its response object could be persisted. This is an evidence-helper failure, **not application refusal**. Consequently no exact redirect-body/envelope/header capture is claimed. The unified server event independently preserves actual HTTP status, path, actor, card and accepted outcome. The helper restored EN/closed the browser; a separate **read-only** continuation reopened it to finish history checks. **No second archive or replay occurred**; the bounded server capture contains exactly one POST, the archive above.

## Historical presentation verified

| Check | Actual result |
| --- | --- |
| Canonical detail after accepted mutation | **200**, exact authored question, **Archived** badge, response graph and both original rows. |
| Reload canonical detail, EN | **200**; complete original EN row strings equal pre-archive strings, including original identities, First answers and timestamps. |
| Retained response summary | **Responses 2; Answered 2; Left blank 0; reach 100% of 2 participants**. First **100% · 2**; Second **0% · 0**. |
| Read-only archived UI | **0 details editors, 0 archive forms, 0 named input/textarea/select controls** in EN and SK, including reloads. No editing/Remove controls. |
| Active inventory/order | **Configured cards: 0**, **No special cards**, **No positioned special cards**; separate **Archived** section retains `#1 · Disposable canonical question edited`. C is absent from active inventory and voting order, not lost from history. |
| Legacy `/answers/C` | Browser follows to exact authorized canonical `/flow/C`; archived detail retains graph and both answers. |
| Slovak historical detail and reload | **200**, **Archivovaná**, recorded answers **2**, same First/Second authored option labels and authored English question unchanged; same two historical answers/timestamps (localized date formatting). |
| Slovak inventory | Historical section retained; active inventory/order remain empty. No authored content translated or edited. |
| Existing Access and other review fixture | Before/after EN Access text identical, **0 scoped grants**. Existing round-3 information-card detail text identical, still active/editable with **0 responses**; round-3 draft/title/description unchanged in that presentation. B title/description/Open state unchanged. |

Screenshots were captured in both locales at 1440×900. The EN full historical-detail reload screenshot was independently opened and visually inspected: archive badge, graph, 2 response rows, no editor/removal below the table. This is normal application historical presentation, **not raw SQL inspection**. Underlying preserved position/config is established by the traced soft-update path plus precheck; the archived UI intentionally does not expose an editable step field.

## Runtime evidence and limits

Ignored safe evidence root: **`.dev/verification-2026-10-18-round7/`**, confirmed by `git check-ignore`.

- `precheck.cjs`, `precheck.json`, `before-detail.png`: actual owner/target/options/step/two-answer precheck.
- `archive.cjs`, `result.json`: single UI accept and original rows, baseline inventory/Access/other-card presentation, honest redirect-body helper failure, initial cleanup.
- `history.cjs`, `history.json`: completed read-only EN/SK revisits/reloads, exact EN answer-row comparison, legacy destination, inventory, unchanged Access/other-card checks and final cleanup.
- `historical-{en,sk}.png`, `historical-{en,sk}-reload.png`, `after-inventory-{en,sk}.png`.
- `logs.cjs`, `summarize.cjs`, `final-{server,client,runtime}.jsonl`, `log-summary.json`, `server-500-full-structured.json`.

CLI log query began at **16:32:00Z**, collected after final browser close. **31 server events**: **29 HTTP 200, 2 HTTP 303**, exactly **one POST**, **zero HTTP >=500**. **20 client records, zero warn/error client records**. **174 runtime records labeled error by capture**, comprising **58 explicitly tagged console.warn `derived_inert` lines plus their 116 explanatory/link continuation lines**; zero tagged `ownership_invalid_binding` and zero HMR-matching records. These are not 174 distinct proven application errors or a warning-free run; baseline/regression/helper causation was not determined.

No natural SSR 500 appeared, so the structured 500 artifact is empty. No new SSR failing request ID/stack exists to report. Earlier unexplained SSR 500 causes remain unexplained; this pass does not diagnose them.

An initial helper syntax error happened before any CLI/browser operation and was corrected only in ignored verification evidence. The redirect-body capture failure is separately disclosed above. Neither is counted as an app failure or hidden by a full-green claim.

## Final state and ownership release

**C deliberately remains ARCHIVED under the explicit exception. All two original responses remain visible and unchanged; First=2, Second=0, blank=0.** No SQL restore, replacement, unarchive/backdoor, response deletion or history reset was attempted. This target is no longer active for participant flow. Its authored question/options remain intact.

Final live CLI identity **themis_user_1**, actual final document **lang=en**, browser CLI reports **Browser closed**. **Sole normal Root5184 saved CLI/auth/browser ownership RELEASED.** Scoped grants remain **0**. No other fixture mutations, grants, settings edits, user switches, opinions, new content, participant answers, provider actions, or queue actions were performed. Normal locale switching was restored to English. No broader database-wide unchanged assertion is substituted for the compared UI samples and the one-POST mutation trace.

All CLI commands used existing Node **24.22.0** with `--import tsx scripts/dev-cli.ts`, `JUNO_URL=http://localhost:5184`, existing local CLI/browser binaries, **never a package-manager wrapper**. Playwright attached only to that CLI's normal worktree-scoped browser; its returned endpoint stayed in memory. No credentials, cookies, auth files, credential headers or capability endpoints were printed/copied to evidence. No 5173/5183, SQL, migrations/schema/reset, build/full tests/E2E, dependency install, source fix, or commit. The disjoint private native about:blank smoke/profile was **not inspected, reused, killed or resolved**.

**Conclusion:** new accepted-mutation proof closes only the previously unexecuted disposable-card archive/history case in ticket 13's runtime matrix. Multiple-card relative ordering/collision coverage and unrelated acceptance/shared gates remain outside this bounded pass.
