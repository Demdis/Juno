# Acceptance 05 — Conversation overview action hierarchy

## Latest disposition — CURRENT BOUNDED FUNCTIONAL RUNTIME PASS; parent review accepted

**CURRENT BOUNDED FUNCTIONAL RUNTIME PASS in ticket05 scope**, parent review accepted; independent dbea review found no issues. Separate actual postfix **8 PASS / 0 FAIL / 0 BLOCKED**, Root5184, 2026-10-18 23:04–23:11 UTC. Former viewer creation-affordance defect resolved; scoped viewer and scoped moderator both reject creation document/data/action correctly while retaining legitimate reads and moderator controls. Owner creation UI remains usable without submission. Original **12 PASS / 1 FAIL** below remains historical, not rerun or summed with8. See [actual postfix retest](#postfix-actual-retest--2026-10-18) for IDs/envelopes and preservation. No06, full-suite or all23 sign-off.

## Original disposition — bounded actual runtime FAIL; retained history

**12 PASS / 1 FAIL / 0 BLOCKED**, Root **http://localhost:5184 only**, actual application window
2026-10-18 approximately **22:40–22:52 UTC**. These are the 13 grouped cases below, not individual
assertions, pure checks, historical runs or all-23 acceptance. No06 work. No source fix or commit.

**Failure:** the scoped read-only viewer can follow **View all opinions** and receives six legitimate
rows, but that list also renders an **Add statement** creation anchor. Overview correctly hides
Distribution link, lifecycle and all moderation controls. A valid viewer approval request was denied
**HTTP403 / serialized `type:error`**; this is a UI capability affordance defect, not demonstrated
unauthorized mutation. No create request was attempted as viewer. Stop-on-defect: no further durable
feature mutations; temporary viewer grant revoked normally and zero confirmed after reload.

## Method and safe boundaries

Read AGENTS, development, frontend, access-control, conversation administration, browser-automation
skill, complete ticket05, canonical matrix and04 postfix evidence. First updated04's latest report,
ticket preface and matrix disposition to **parent-accepted bounded functional runtime PASS**. Its
historical54PASS/1FAIL and separate14PASS remain separate; permanent-account-required is still only
catalog/generated coverage. No full-surface exhaustive claim.

Used installed Node24.22 and existing `.dev/verification-2026-10-18-round6/common.cjs` attachment/CLI
helpers, existing saved authentication, actual Chromium and normal `scripts/dev-cli.ts` commands.
No new harness/browser stack, package manager, SQL/admin, keys/config inspection, manual auth JSON,
worker/queue, external provider, email send, DOM modification, JavaScript API monkeypatch or network
mock. Only Root5184; server not restarted. Screenshots and canonical response captures stay private.

Before creation, explicit parent release confirmed independent review of the local-only mock resolver
branch. Authenticated **GET `/__dev/mail` HTTP200 / mode `local-only` / count0** positively proved the
same local runtime gates; no messages were printed. Read the actual admin create page/action and
`createAdminStatement`: one English textarea, no Generate control, no auto-translation checkbox/switch;
no automatic translation call on this path. Repository creates draft plus submission event and
schedules advisory assessment only. The ordinary UI created **exactly three** unique QA-tagged
questions. Canonical detail data proved every row **draft / assessment complete / model mock /
reason question** before any manual moderation. This establishes local advisory plumbing, not
external AI quality. The actual advisory responses were not fabricated.

## Expected / actual grouped cases

| Case | Expected | Actual | Result / evidence |
| --- | --- | --- | --- |
| 05-01 Destinations and hierarchy | Voting/report prominent, adjacent copy, secondary lifecycle/configuration, stable existing tabs | At1440px voting/copy/report share y340, height44; x296/438/565. Canonical voting path matched with no participant navigation. Existing Overview/Statements/Special cards/Settings/Distribution/Analysis/Reports/Access/Ambassadors tabs retained; lifecycle and configuration below destinations. Report destination inspected, not followed into participant flow | **PASS** `owner-baseline.json`, private overview screenshot |
| 05-02 Native copy success | Browser clipboard contains canonical voting URL and success feedback | Real clipboard permissions granted; real click produced copied status; native clipboard read matched canonical path and empty query. URL retained privately only | **PASS** `clipboard.private.txt`, `owner-baseline.json` |
| 05-03 Native denial fallback | Denied browser API gives selectable canonical URL | CDP `Browser.setPermission` clipboard-write denied; actual click rendered “Could not copy automatically…” and readonly Canonical voting URL. Focus selected entire value, canonical path/no query matched. No JS patch. Reset browser permissions afterward | **PASS** `native-denial.json` |
| 05-04 Distribution dialog | Trigger conceals builder; keyboard Tab/Escape/return and cancel work without creating anything | Distribution link opened named dialog, initial focus inside, Tab remained inside, Escape dismissed and returned focus to trigger. Reopened and Close dismissed. No source/link creation submitted | **PASS** `distribution-keyboard.json` |
| 05-05 Lifecycle cancellation | Existing confirmation appears; cancel preserves open state | Close conversation opened “Close this conversation?”; Cancel dismissed. Reload still offered Close conversation. No lifecycle POST/close/reopen or analysis trigger | **PASS** `lifecycle-cancel.json` |
| 05-06 Compact canonical counters | Opinion/pending/vote/participant counters reflect canonical server values | Initial DOM/canonical3/0/3/1. After three drafts6/3/3/1; after approve6/2/3/1; final DOM/canonical6/1/3/1. Compact four-column summary remained | **PASS** baseline/final canonical private JSON, `final-counters.json` |
| 05-07 Full inventory and detail | Full Opinions link works and retained decisions can be inspected | View all opinions navigated to real Statements route, six rows. Denied detail rendered Denied and exact custom reason. No separate History heading found; canonical moderator/time/status retained, not claimed as a new history UI | **PASS** `full-opinions.json`, `denied-detail-ui.json`, final detail private JSON |
| 05-08 Authorized fresh queue setup | Exactly3 admin drafts, ready local assessments before manual review | Three normal Add statement actions outer200 / success / serialized200; each canonical detail draft with complete mock/question assessment. No fourth row | **PASS** `create-results.json`, `creation-surface.json`, `draft-proof.json` |
| 05-09 Skip | Client selection changes without durable moderation | Settled DOM hidden statement ID changed from1c9f… to3ed9…; bounded request observer saw no POST during successful measured skip. No server mutation claim. Immediate first read was premature and separately corrected using web-first assertion | **PASS** `skip.json` |
| 05-10 Approve | UI approval persists Published and queue advances | Approved actual current ID3ed9…; outer200/success/serialized200. Reload pending2 and next ID1c9f…; canonical detail Published with moderation timestamp | **PASS** `approve-action.json`, final detail private JSON |
| 05-11 Custom rejection | Other + custom reason persists Denied and advances | Selected Other, filled required Comment, Reject statement returned outer200/success/serialized200. Reload pending1, remaining ID7734…; rejected storage state (Denied UI), type other, exact reason and moderator timestamp retained | **PASS** `reject-action.json`, `final-moderation.json` |
| 05-12 Single-item moderation | Retain interactive next item, no duplicate full pending list | Final overview has one moderation form, zero tables, one remaining draft; Skip disabled for the last item. Full-list access remains separate | **PASS** `final-moderation.json` |
| 05-13 Read-only comparison | Legitimate reads work; creation/lifecycle/moderation controls hidden | B overview200 and six-row list readable. Overview create/lifecycle/approve/reject/skip controls absent. **List still renders one Add statement anchor**. Valid approval of remaining draft denied403/type:error and draft preserved | **FAIL** `viewer-comparison.json`; source hint below |

Setup retries/timeouts, local-mode proof, permission restore, auth changes, cleanup, source inspection
and log correlation are not extra cases. An initial wrong accessible name (Copy link versus Copy
voting link) and an initial expectation of a textarea before selecting Other were automation locator
mistakes, not application failures. No duplicate approve/reject submitted. Denial feedback followed
native CDP permission control; permission-state introspection itself was not used as a PASS oracle.

## Minimal defect repro / source hint

1. Owner gives existing Round2 Scoped participant a temporary **viewer** grant for B in Access.
2. Normal saved-auth login as that existing identity; open B. All expected overview mutations hidden.
3. Click **View all opinions**. The real Statements document returns200 and six rows, plus an
   **Add statement** anchor (role/link count1). This is the rendered creation affordance under test;
   no separate screenshot or click-to-create permission evaluation was performed after detecting it.
4. Separately, one valid ordinary action-format approval POST for remaining draft returns403/error.
   It cannot be treated as outer200 success; no mutation occurred.
5. Restore owner; Revoke and reload confirms zero. No additional feature mutation after discovery.

Read-only source hint: `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/+page.svelte:73–78`
renders `newStatementHref` unconditionally. Fix belongs to parent/source owner. QA made no source fix.
This linked-list affordance is adjacent to05's overview comparison and may be coordinated with14/19;
its exact ownership does not convert the failed stated read-only expectation to PASS.

## Request correlation

Safe request IDs from bounded normal unified logs; parameterized route templates only, no raw titles,
capability URLs, credentials or request bodies:

- Owner overview200: `01d8edb5-779b-4aa9-897c-668039c87766`.
- Local-mode proof200: `d5e9857e-bb0b-489a-a8c6-8d38bd6c6927`.
- Three create POST200/success: `a6e0c2d7-fac2-4665-884d-14f2db26fb33`,
  `0a0e2d93-3c58-47dd-a704-9b3eb9c3b03e`, `45e28d2d-adf9-4e5a-bd4f-b9b21a1e2d7e`.
- Approve200/success: `cfe6bde5-489f-4bb5-add0-d98a3d935ef6`.
- Reject200/success: `6d67163e-66b8-42cc-9c4f-67767e7bf4d3`.
- Viewer overview200: `38ab3658-5342-413e-82fe-597278488f3c`.
- Viewer Statements200 / rendered creation anchor: `b51d4cc8-b9c8-4a2a-8f60-bc71086d5602`.
- Viewer valid approval denied403: `054ed808-1222-43e5-86dd-c10d75a74e96`.
- Temporary viewer grant200: `3712f0a7-4a54-4380-b15d-4bda37019492`.
- Revoke200: `e056dd3b-92c4-4e84-9c87-9af06c09f0d3`; zero-grant reload200:
  `f0cf1fca-2898-4df4-82e9-bb889a4f1a79`.
- Final canonical overview200: `b0d06f51-6ea2-4be7-8f07-292b8e83348a`.

CLI log window since22:39Z, limit1000: **101 records**, zero observed warn/error/fatal-level records
or HTTP500+. Bounded capture only, not global warning-free certification or external service health.
Full compact safe correlation is private `safe-logs.json`; raw filtered CLI logs remain private.

## Mutations, retained fixtures and final cleanup

**Intentionally retained three new statement rows and their immutable submission/moderation audit:**

| Safe fixture alias | Trusted statement ID | Final state |
| --- | --- | --- |
| QA05-C | `773445dc-595b-4ef5-ab2c-d40d0c644ab3` | Draft — fresh pending item retained for14 |
| QA05-B | `3ed9f7d8-2684-45b8-97b7-6d2d354bf149` | Published |
| QA05-A | `1c9f9c72-fc94-42cd-84fb-e96c58d46c56` | Denied (`rejected` storage), custom reason |

Aliases correspond to create tag bodies, not queue-order assumptions. IDs/body mapping is recorded
in private canonical detail evidence. Public report uses fixed QA aliases rather than raw bodies.
No old statement/archive/card records removed; no AI retry; no participant navigation/vote/answer.
Temporary B viewer grant0→1→0 has normal permanent access audit. No global roles, membership or
ambassador assignment changed. No settings/distribution-source mutation and no lifecycle transition.

Final normal UI/read-only proof: **103 conversations / 13 members**, scoped participant + original
Active ambassador assignment; verified QA user retains one participant membership/no new assignment;
Card Demo still no memberships. Two active question cards retained at steps2/3. C remained Archived,
with2 recorded answers and two First answer rows; no answer mutation was submitted. The earlier
canonical First2/Second0/blank0 baseline is preserved; this final check did not independently
re-derive every option percentage. B remains Open, canonical **6 statements /1 pending /3 votes /
1 participant**. This is explicitly **not “global database unchanged”**: the three authorized rows
and associated durable events are intentionally retained.

Private evidence directory **`/Users/beowulf/code/demdis/juno/.dev/acceptance-sequential-05/`**, mode
**0700**, every file **0600 from creation** under umask077; permission audit all0600 true. Contains
private screenshot, copied URL, canonical detail/data, private normal CLI outputs and bounded logs.
No private copied URL is published in this report. One early unsanitized terminal inspection included
an account identity; subsequent terminal output was restricted to allowlisted fields. Do not republish
that output or raw private evidence. No auth cookie/credential was printed or read manually.

Final saved identity **Themis1 / English**, viewer grants **0**, browser **CLOSED** by normal CLI,
Root5184 final loopback health **HTTP200 / server UP**, all browser/auth/CLI/documentation leases
**RELEASED**. No06 started. Parent owns defect disposition/fix and any subsequent focused retest.
No test suite/build/source-only checks are promoted to real-app PASS; no full-suite/all23 or native
speaker/AI-quality sign-off.

## Postfix actual retest — 2026-10-18

### Scope and current result

**8 PASS / 0 FAIL / 0 BLOCKED**, actual Root5184 application, approximately23:04–23:11 UTC.
Parent explicitly released the [statement creation UI/direct-route authorization fix](statement-create-ui-authorization-fix.md)
for bounded actual retest; independent narrow review was running separately and is not declared
complete here. This resolves the former observed Add statement affordance failure and verifies
related direct creation-page/data/action authorization. The original12PASS/1FAIL remains above;
**none of its12 successful queue/clipboard/dialog cases was repeated or added to8**.

Sole normal saved-auth/browser/CLI lease reacquired, installed Node24.22 and existing attachment/CLI
helper reused. No other port, package manager, SQL/admin/config/key inspection, new harness, source
capture/fix, provider/worker, fixture creation, AI retry, email or commit. No source/copy was changed
by QA. Source author's scoped translate audit found no new copy/catalog/generated change; see fix
handoff. Its **19 Node policy/mocked cases are source checks, not actual-app cases**. Vitest and
full checks/build remain **UNEXECUTED** in this retest.

### Actual expected/observed cases

| ID | Expected | Actual | Result / request correlation |
| --- | --- | --- | --- |
| 05-P01 Owner positive | Create metadata true; Add visible; clicking opens usable creation form | Owner list200, canCreateStatements:true/canModerate:true, six rows, Add visible. Actual click navigated to new; fresh document reload200 with English textarea. No submit | **PASS** list `710298e2-83c3-4aed-8aa8-393ee5cbc1a2`, data `c6e218a8-32d3-4222-8ead-a8068bdb92dc`, new document `2369ff90-af87-4396-8a5d-570a1f5882a5` |
| 05-P02 Scoped viewer legitimate reads and affordance | B/list readable, create/moderate false and Add absent | Overview200, Statements200/six rows; canonical canCreateStatements:false/canModerate:false; Add anchor count0 | **PASS** list `eb742d33-f73c-4825-b954-b465b7e8838e`, metadata `d3588e29-387a-4128-ab69-c7762dce6f12`, B `7a8ccf3a-10cd-4d2e-8cfa-35b01bcded72` |
| 05-P03 Viewer direct document/data denial | Deny actual creation load with exact permission error, no form | Direct document403; exact existing English conversation-denied message; zero form/textarea. Data outer200/type:data with node403 and same exact message | **PASS** document `b191e923-faf7-4af3-ade9-58eb7483f4da`, data `6277708b-e8c8-4cf5-9e7b-488d81648d38` |
| 05-P04 Viewer valid action denial | Valid create payload denied by permission, not CSRF or field validation | Same-origin ordinary URL-encoded form POST to known B/new with body-en, normal saved session, Origin and SvelteKit action/Accept headers. HTTP403/type:error; exact permission message, no cross-site error. No statement created | **PASS** `07209a6a-5413-4c63-9e1c-1ad688443a0d` |
| 05-P05 Scoped moderator read/control split | Read/moderate retained; no creation capability or anchor | Changed only same B grant viewer→moderator through Access search/select/Set access. Reload confirmed Conversation moderator. Normal scoped login: list200/six rows, B200, canModerate:true/canCreateStatements:false; Add count0; real list Confirm and Deny buttons present, neither clicked | **PASS** list `f09c38a7-db57-48ca-ab89-07cc7ec95008`, metadata `1812dd88-08a3-4e8a-9d3c-a7eb89226598`, B `e64d262e-498d-4856-bfcf-473611cc7189` |
| 05-P06 Moderator direct document/data denial | Moderation does not grant create-page access | Document403/exact conversation-denied message/no form; data outer200/type:data/node403/exact same denial | **PASS** document `c33122cd-a1f6-4073-aebc-2f93cd00bd85`, data `2783dc1f-32da-446a-8b71-0983ba7d3726` |
| 05-P07 Moderator valid action denial | Valid create payload403 with permission error, no new row | Same known-B same-origin URL-encoded body-en action as viewer; HTTP403/type:error/exact permission message, not CSRF. No publish/deny/create or status mutation | **PASS** `8dcba7d6-8f2a-42b5-9fb9-5eda5426cf01` |
| 05-P08 Restored owner positive | Revoke scoped grant0; owner create UI still available without submission | Owner normal login; revoke and reload empty access. Owner list six rows/Add visible; actual click then fresh new document200/English form; no submission | **PASS** revoke `2b02d0e4-fb84-4906-8816-63da8bb5ba9e`, empty-access reload `3cd3aebf-c8a7-4465-af3b-67a179a1c642`, owner list `b212d10b-a59f-43d6-8a5c-ea25f878b660`, new document `c92c3ee6-3fd3-4fbd-ad18-99b2ebb0938c` |

Exact permission text checked against existing `organization_authorization_conversation_denied`:
“You do not have permission to access this conversation.” Neither error action response contains a
separate serialized status field; the HTTP403 and `type:error` plus exact guard message are the
observed outcome. Data outer200/node403 is rejection, not authorized success. Optional empty-body
probe was deliberately omitted; no extra cases counted. No unauthorized-created-row SQL assertion:
app inventory remains six rows and the three trusted statuses remain unchanged.

A first owner click waited for a document navigation request although SvelteKit used client navigation;
corrected to wait for URL/form and then independently reloaded the actual document. A grant check
initially used “Moderator” instead of actual “Conversation moderator”; persisted grant was verified
with the correct label before scoped login. These were observation/locator mistakes, not extra cases,
application500s, role-control defects or duplicate access changes.

### Retained state, evidence and cleanup

Only normal temporary B access changes **0→viewer→moderator→0**, with normal permanent access audit.
Viewer set200 `030f12f3-20f8-465a-91ac-5e0ce803d8bf`; same-grant moderator set200
`27bfda34-b0f2-4c69-9465-79e38187f041`; revoke ID above. No global roles, participant memberships,
assignments, statements, sources, cards or lifecycle changed. Two valid denied creation probes did
not create rows; no owner create submission or moderation action. Existing QA rows unchanged:

- `773445dc-595b-4ef5-ab2c-d40d0c644ab3`: **Draft**, retained fresh for14.
- `3ed9f7d8-2684-45b8-97b7-6d2d354bf149`: **Published**.
- `1c9f9c72-fc94-42cd-84fb-e96c58d46c56`: **Denied** (`rejected`).

Final actual canonical detail GETs200 independently confirmed all three statuses. Normal UI still
shows **103 conversations/13 members**, original scoped participant + Active ambassador assignment,
new QA one participant membership, Card Demo no-membership. Two existing active QA cards remain at
steps2/3. C remains Archived, **2 recorded answers /2 First answer rows**. No retained fixture was
removed, archived or changed. This does not erase the original05 statement/access mutation history.

Private artifacts: **`/Users/beowulf/code/demdis/juno/.dev/acceptance-sequential-05-postfix/`**,
**0700**, files **0600 from creation**, final permission audit passed. `owner-positive.json`,
`viewer-results.json`, `moderator-results.json`, canonical private list/data/action responses,
`cleanup.json`, `safe-logs.json`, normal CLI private outputs and `final-state.json`. No raw account
identity, copied capability URL, auth cookie or private payload was printed in this retest.

Normal CLI logs since23:03Z, cap1000: **90 records /65 server /25 client /0 runtime**; zero observed
warn/error/fatal-level records or HTTP500+. This is bounded log coverage, not global warning-free
certification. Full safe request correlation retained privately; expected403s are not500 defects.

Final saved **Themis1/English**, **grants0** after reload; browser **CLOSED** via normal CLI;
Root5184 **UP**, final loopback GET `/__dev/users` **HTTP200**. All auth/browser/CLI/documentation
leases **RELEASED**. Current bounded05 functional runtime PASS awaits parent/independent-review
handoff; no06 started, no full-suite/build/all23 or new ticket19 acceptance claim.
