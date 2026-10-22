# Acceptance 04 — Account, organization and ambassador localization

## Latest disposition — parent-accepted bounded functional runtime PASS

**CURRENT FUNCTIONAL RUNTIME PASS in the bounded ticket-04 scope; parent review accepted.** The 14 focused retest cases and prior 54 happy-surface samples are not full-surface exhaustive acceptance; permanent-account-required remains catalog/generated only.
Separate actual postfix retest: **14 PASS / 0 FAIL / 0 BLOCKED**, 2026-10-18 22:29–22:32 UTC.
The prior **54 PASS / 1 FAIL** below remains historical, not rerun, erased or added to14. All six
localized Access and Members denial documents now render their expected catalog messages with
correct SSR/DOM lang; SK data still serializes403, authorized scoped SK read remains200, restored
owner Access remains200. The original English-on-SK failure is resolved by actual retest.
No all-platform/native-speaker/full-suite/build/all-23 sign-off; 05 NOT RUN. See the postfix section
at the end for exact case counts, request IDs, source-only message-family limits and cleanup.

## Original disposition — actual runtime FAIL; retained history

**54 PASS / 1 FAIL / 0 BLOCKED** in the bounded surface/locale cases below, Root application
**http://localhost:5184 only**, 2026-10-18 approximately **22:08–22:18 UTC**. This is not full
platform localization, native-speaker review, full-suite/build or all-23 acceptance. **05 NOT RUN.**
Ticket 03 remains parent-accepted functional runtime PASS; its separate original navigation and
counter-retest histories are unchanged. Ticket 02 remains partial with elapsed-expiry dependency.

**Confirmed defect:** a genuine Access authorization denial renders an English server permission
message in a Slovak document. Authorization correctly denies access; this is a **platform-copy
localization failure, not a directory leak**. No source/catalog/generated-file fix was made.

## Method, actors and boundaries

Read AGENTS, development, i18n, frontend, access-control and logging guidance, the translate and
browser-automation skills, complete ticket 04 and current canonical 02/03/matrix evidence. Used
existing Node24.22, installed tsx, normal `scripts/dev-cli.ts` saved-auth/browser/log commands and
existing browser attachment helper. All journeys hit the existing real Root server; no mocked
responses, DOM text edits, new browser stack, isolated test harness or test-suite loops. Locale
changes used the normal profile menu → Language submenu → named locale radio item. Each measured
surface was a fresh document load after selecting the locale; the response HTML `lang`, translated
SSR strings and hydrated DOM were independently sampled. Thus persistence across reload/server
rendering was checked, not merely a changed client label.

Owner Themis1: Account/settings, organization overview and **read-only** new-conversation form.
New verified QA user **43sIxi8tY7HJpCcJlca8zgMZfM7FIdkG**: existing demdis participant, no assignments,
Account history/no-workspace copy and real zero-assigned organization overview/list. Existing
Round2 Scoped Verification: original participant role and Active ambassador assignment on B,
restricted channel builder and public report discovery. No passwords/private mail identities read;
normal dev login by trusted user IDs only. No mail endpoint, provider, queue, worker, SQL/admin,
package manager, configuration/credential inspection, source capture or commit.

Private evidence: `.dev/acceptance-sequential-04/` (**0700**, current files **0600**), compact
per-surface JSON, SK screenshots, filtered safe request correlation and private CLI output.
Helpers reuse the existing normal worktree browser; these are actual app observations, not unit
or harness cases. Do not publish private screenshots/raw outputs containing account identity.

## Actual case accounting

Each cell is **one surface in one selected locale**, not every control as another PASS. The rows
sum to **54 PASS**. The separate SK denial below is **one FAIL**. Setup, retries, static audits,
cleanup and repeated evidence captures are not additional cases.

| Case family / actual surface | en | cs | sk | pl | hu | uk | Evidence prefix |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 04-OA Owner Account: overview, edit profile, organizations/workspace action | PASS | PASS | PASS | PASS | PASS | PASS | `owner-{locale}-account` |
| 04-OS Owner settings: Name/Email labels, Save changes, avatar accessible labels, no save | PASS | PASS | PASS | PASS | PASS | PASS | `owner-{locale}-settings` |
| 04-OO Owner organization overview: heading, summary/create/See all chrome | PASS | PASS | PASS | PASS | PASS | PASS | `owner-{locale}-overview` |
| 04-OC Owner create form: draft heading, title/description/language/upload labels, cancel/create buttons; no submit | PASS | PASS | PASS | PASS | PASS | PASS | `owner-{locale}-create` |
| 04-PA Unassigned participant Account: empty conversation history and Member/no-workspace copy | PASS | PASS | PASS | PASS | PASS | PASS | `participant-{locale}-account` |
| 04-PO Unassigned participant overview: zero assigned current conversations/empty message | PASS | PASS | PASS | PASS | PASS | PASS | `participant-{locale}-empty-overview` |
| 04-PL Unassigned participant list: real zero list/shared-empty message, localized search label/placeholder/filter chrome | PASS | PASS | PASS | PASS | PASS | PASS | `participant-{locale}-empty-list` |
| 04-AB Existing ambassador: restricted overview, own-source metrics, optional channel label/placeholder/suggestions/link-preview and report action | PASS | PASS | PASS | PASS | PASS | PASS | `ambassador-{locale}-ambassador`, `ambassador-{locale}-compact` |
| 04-AR Existing public report destination: localized Back and report-preparing title/body; no analysis generation | PASS | PASS | PASS | PASS | PASS | PASS | `report-{locale}-public-report`, `public-report-{locale}-compact` |

All **54** measured documents: **HTTP200**, SSR `lang` = DOM `lang` = selected configured locale.
There are **90 sampled expected-message SSR/DOM comparisons**, all matched; these are evidence
checks within the 54 cases, not 90 extra application cases. Settings/create/channel field metadata
includes associated labels, placeholders and accessible names without recording field values.

### Compact observed label matrix

| Locale | Account overview / settings | New conversation heading | Ambassador heading |
| --- | --- | --- | --- |
| en | Overview / Settings | Create a draft | Share this conversation |
| cs | Přehled / Nastavení | Vytvořit koncept | Sdílet tuto konverzaci |
| sk | Prehľad / Nastavenia | Vytvoriť koncept | Zdieľať túto konverzáciu |
| pl | Przegląd / Ustawienia | Utwórz szkic | Udostępnij tę rozmowę |
| hu | Áttekintés / Beállítások | Piszkozat létrehozása | Ossza meg ezt a beszélgetést |
| uk | Огляд / Налаштування | Створити чернетку | Поділіться цим обговоренням |

SK channel sample: **Kanál**, placeholder **Napríklad Instagram alebo e-mailový newsletter**,
**Náhľad odkazu**, **Kopírovať odkaz**, **Zobraziť celkovú správu diskusie**. SK report empty/pending
sample: **Správa sa pripravuje**, with localized insufficient-published-analysis description.
This was a real available report state, not a fabricated loading state or completed analysis.
Account legitimately does **not** offer Open workspace to the unassigned participant; its translated
Member/no-workspace message is the expected branch, not missing translation.

## 04-E01 — FAIL: English server denial in Slovak

Minimal actual reproduction, using only normal UI and trusted existing QA actors:

1. Owner, English, B Access initially fully loaded **0** scoped grants. Search the existing
   Round2 Scoped Verification member, retain default **Read-only observer**, click **Set access**.
   Actual returned UI shows **1** grant/Revoke. No membership/global role/ambassador changes.
2. Sign in as that QA participant. Select **Slovenčina** through the normal profile Language menu.
   Fresh-document open B `/access` (the temporary viewer grant allows generic B read, but not
   access management; ambassador-only B would instead redirect and would not test this denial).
3. Actual Access document **HTTP403**, SSR **lang=sk**, hydrated **lang=sk**, heading **403** and
   visible body **“You do not have permission to access this conversation.”** No access controls.
   This same English sentence is the readable paragraph/accessible text, not a hidden diagnostic.
4. Separate actual SvelteKit data request: outer **HTTP200 / type:data / serialized error status403**.
   This is an error envelope, **not successful page authorization**.
5. Restore scoped browser locale English, sign in as owner and normally **Revoke** the sole grant;
   fully loaded empty-observer state and **0** Revoke controls confirmed.

Evidence: `denial-sk-denial.json`, `denial-sk-data.json`, `denial-sk-denial.png`, `grant.json`,
`revoked.json`. Source hint: **`src/lib/server/organization-authorization.ts:171`** calls
`error(403, 'You do not have permission to access this conversation.')`; Access's own
`+page.server.ts` correctly invokes `requireConversationPermission(... conversationAccess:manage)`.
No attempt to weaken authorization or translate organization content is appropriate.

Safe unified server-log correlation:

| UTC | Outcome | Request ID |
| --- | --- | --- |
| 22:14:28.656 | viewer grant POST200, persisted 1 in normal UI | `be4bcc59-8f6e-4cfd-8abb-2153200890c1` |
| 22:14:33.864 | Access fresh document GET403 | `bc3130cd-dc66-4316-a95b-e54402aa36d6` |
| 22:14:54.306 | revoke POST200, persisted 0 in normal UI | `086a7388-a250-4723-ad4b-d9fe60a101a3` |

## Separate static localization audit — not application PASS counts

Read-only audit from `project.inlang/settings.json`: **en/cs/sk/pl/hu/uk**, base en, **34 registered
domains**, **200 available catalogs**, **1,633 base IDs / 9,798 available entries**. All available
catalogs have matching domain message keys and unique interpolation-variable sets; **0 key or
placeholder-set mismatches**. Four absent **development-only** cs/sk/pl/hu catalogs are recorded
separately, not concealed as six-locale production coverage. No catalog/compiler/generated output
was changed. The initial naive occurrence-count comparison incorrectly flagged locale plural
branches; corrected comparison uses variable **sets**, not number of repeated branches. No defect
is asserted from that discarded diagnostic. `static-parity.json` retains final results.

Source copy-ownership audit traced Account/settings (including stable validation codes → message
calls), organization overview/list/create, ambassador page and shared
`conversation-link-builder.svelte`, plus Access route/authorization denial. Those UI surfaces use
focused platform domains for visible buttons, empty text, placeholders and a11y copy. The confirmed
server error above escapes that pattern. Other exceptional infrastructure/auth errors remain
outside the bounded runtime exercise; this is not a claim that all hardcoded platform errors are gone.

**Intentional exclusions:** organization-authored `UI verification canonical final`, description
`Round2 no-JavaScript progressive POST`, source name `Round2 Scoped Verification`, existing titles,
opinions and card prompts stay content, not Paraglide copy. Public report's **English** selector
label denotes the conversation's content language; its surrounding report chrome/document remained
selected UI locale. Instagram/Facebook/product names are not missing translations. Development
annotation toolbar English labels are dev-only. Browser-native validation follows browser/OS locale;
no platform defect inferred. No invalid saves, profile changes, clipboard calls, invitation links,
analysis/report generation or permission mutations beyond the one approved grant/revoke pair.
Compile/check/test CLI deliberately not run for this QA-only pass. A copy author must perform the
focused fix and `/translate changes`, then independent actual retest; no authored/unexecuted Vitest
specs are promoted to PASS.

## Logs, limitations and preservation

Normal CLI log capture, since22:07Z: all-source cap1000 was reached (**58 server / 49 client /
893 runtime** in that truncated selection), so it is not a complete run log. The 893 runtime records
are error-level diagnostics including **“Reading a derived belonging to a now-destroyed effect may
result in stale values”** and associated Svelte reference/stack lines; no warning-free claim.
Separate source-filtered captures avoid crowding: **226 server / 186 client** records, neither
cap1000 reached, **0 server/client warn/error**, **0 observed HTTP500+**. These bounded captures do
not establish global runtime health or the cause of the derived-effect diagnostics. Only the
proven English denial is classified as this ticket's executed copy failure.

Automation corrections: first direct CLI open lacked the existing helper's executable PATH and
triggered a daemon version restart; using the existing normal helper restored the single canonical
session. Anchored Language-menu text and an early wrong literal “Assign access” timed out before
any mutation; corrected normal menu locator/actual **Set access** performed the sole grant. Initial
preservation region locator was ambiguous with the notification region; named Organization summary
resolved it. These are not extra app failures or extra passes.

Final actual owner overview **103 conversations / 9 open / 2 drafts / 13 members**; the new verified
QA participant is the intentional **13-member baseline**, not the old12. Normal Users independently
confirms scoped participant, new QA participant with exactly one membership and Card Demo User
with none. Owner Access **0** scoped grants; original Round2 Scoped **Active ambassador assignment**
retained, no new QA assignment. Two retained active QA question cards present at **steps2/3**; archived
C **1232556a-b896-4923-a927-65bd366c51c2** remains **Archived / answers2 / First2 / Second0 / blank0**
with original response rows/timestamps. No content, profile, card, answer, membership/global role or
assignment changes. The authorized temporary grant/revoke adds natural immutable audit history only.

Final saved CLI identity **themis_user_1**, **English**; live auth status succeeds. Browser **CLOSED**.
Final normal Root5184 `/__dev/users` health **HTTP200**, server left **UP**. All normal Root
browser/auth/CLI and canonical documentation ownership **RELEASED**. Parent owns focused copy-fix
handoff and actual retest before proceeding to **05**; this run did not start05.

## Postfix actual retest — 2026-10-18

Read the released [focused source/translate handoff](organization-authorization-localization-fix.md).
Reacquired sole normal Root5184 auth/browser/CLI ownership; reused existing normal browser and
locale helpers. No source, catalog, locale-control or authorization changes; no PM/SQL/provider/
worker/config/credential read, new SDK, harness, Vitest, suite, source capture or commit. Independent
source review belongs to the parent; this is the separate actual runtime evidence.

Owner's fully loaded Access baseline0 → sole normal **Set access** with default viewer for existing
Round2 Scoped → persisted1. Scoped QA remains organization participant with the same Active
ambassador assignment. Each locale was selected through the normal Language menu, followed by fresh
Access and Members document loads. Expected messages were read from the new locale JSONs. Each
body is visible text immediately beneath semantic heading403, with **zero form/input/select/textarea
controls**. No DOM edits, mock responses or client-only translation substitution.

### Fresh cases — 14 PASS / 0 FAIL / 0 BLOCKED

| Case | Expected and actual | Result |
| --- | --- | --- |
| 04-R-A-en/cs/sk/pl/hu/uk — six cases | Access fresh document403 in each locale; SSR and DOM lang selected; exact conversation-denied message in both response HTML and visible DOM; no access controls. Non-English documents contain no English permission sentence | **6 PASS** |
| 04-R-M-en/cs/sk/pl/hu/uk — six cases | Members direct document403 in each locale; exact organization-operation-denied message in SSR/DOM, correct lang, no member-management form/controls | **6 PASS** |
| 04-R-SK-read — one case | While viewer grant active, canonical B document200, no redirect, langsk, organization-authored title preserved. SK Access data separately outer200/type:data/error403 with localized denial and no old English sentence; data check belongs to the SK denial case, not another PASS | **1 PASS** |
| 04-R-owner — one case | Restore scoped localeEN, sign in as owner; normal Revoke returns0. Fresh owner Access200/langen with usable search control and fully loaded empty-observer state, no Revoke controls | **1 PASS** |

Actual SK Access: **“Nemáte oprávnenie na prístup k tejto diskusii.”**
Actual SK Members: **“Nemáte oprávnenie vykonať túto operáciu v organizácii.”**
The English catalog deliberately preserves the original English sentences. All12 denial documents
match their own locale JSONs; none returned500. No directory access was gained. The status, denial,
and authorized-read distinctions remain intact; outer data200 is never counted as authorized Access.

Evidence: `.dev/acceptance-sequential-04-postfix/` directory0700/files0600; `{locale}-access.json`,
`{locale}-members.json`, `sk-access-data.json`, `sk-authorized-read.json`, `owner-positive-restored.json`,
SK error screenshots, `results.json`, preservation/identity captures and `safe-logs.json`.
The54 prior happy-surface documents were **not rerun**.

### Safe request proof

| Locale | Access GET403 request ID | Members GET403 request ID |
| --- | --- | --- |
| en | `7ddbf71b-6b7f-4cc7-b34b-10e4fabbaf83` | `95629c9c-4c61-4268-973b-9e6e9e6f4e1e` |
| cs | `1070c75d-5082-424d-8d04-877cc74901de` | `e33adb54-1300-4401-b7e5-ea8f5484b280` |
| sk | `340f23f4-a36e-49c8-acf6-9747debc211c` | `9fa1e964-487c-49cb-a3cf-928de75cf59a` |
| pl | `b78bbd54-8944-43a1-8d7e-f4eafef59216` | `2294c128-4367-4744-a9bd-0b16ebae3c1e` |
| hu | `de870466-26e8-4798-88a5-2926d2c567f6` | `5473fbe5-cf07-4a27-8a61-b7063ff22194` |
| uk | `32204c1e-645c-4f5f-9f44-aa2ab4e598b2` | `1e5c536b-7265-473a-b6b6-c837b13ff67c` |

Grant POST200 `0a455cfa-ac17-4dc5-b638-9a6c7fd90bcd` at22:29:08.041;
SK Access document403 at22:29:37.524; SK data outer200
`31db62be-7df2-4bba-85a3-235642a0e798` at22:29:40.365 (wire/error-envelope recorded separately);
SK canonical B GET200 `df774dc0-fd77-45ab-8f1d-c678397bb68d` at22:29:46.142;
Revoke POST200 `c332d099-1a34-411d-be6a-dcaf91576466` at22:30:50.096;
fresh restored owner Access GET200 `bed3719d-ef31-4a5b-9ae6-7976cdcb3020` at22:30:50.814.
All UTC; canonical UI state, not POST200 alone, proves grant1/revoke0.

### Source/static evidence remains separate

The source author completed focused `/translate changes` for the new three-key
`organization-authorization` domain, all six catalogs/18 entries, real installed Paraglide2.23.2
compile/generated exports/all18 explicit-locale outputs, parity/collision/syntax/lint/format checks;
see the [full source release](organization-authorization-localization-fix.md). These are **not**
extra runtime cases or tests rerun here. Conversation-denied and organization-operation-denied now
have six-locale actual rendering evidence. **Permanent-account-required was NOT rendered**: no
anonymous fixture was created; that family has catalog/generated-output evidence only. Specs,
global checks, suite/build remain UNEXECUTED. No native-speaker review claim.

### Preservation, logs and release

Final actual owner summary **103 conversations / 9 open / 2 drafts / 13 members**. Access fully
loaded **grants0**; original scoped participant and **Active** ambassador assignment unchanged,
no new QA assignment. Normal Users independently verifies new QA
**43sIxi8tY7HJpCcJlca8zgMZfM7FIdkG** is **verified / platform user / demdis participant / exactly one
membership**; Card Demo still has no memberships. Both active QA cards remain at **steps2/3**.
Archived C **Archived / answers2 / First2 / Second0 / blank0**, original rows/timestamps preserved.
Only the permitted grant/revoke and its natural audit history were added; no content, profile,
assignment, membership or global role changes.

Bounded normal unified logs since22:28Z: **620 records / 62 server / 39 client / 519 runtime**,
cap1000 not reached; **0 server/client warn/error**, **0 observed HTTP500+**. Runtime error-level
records again include the pre-existing destroyed-derived-effect diagnostic and associated lines;
not a warning-free/global-health certification or a new classified copy failure.

Final saved CLI **themis_user_1**, **English**, live auth status succeeds. Browser **CLOSED**;
Root5184 health `/__dev/users` **HTTP200**, server **UP**. All normal Root auth/browser/CLI and
canonical documentation ownership **RELEASED**. Parent review/handoff owns any next05 authorization;
no05 work and no all23/full-suite sign-off.
