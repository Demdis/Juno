# REALAPP08 — Shareable, isolated exploratory Analysis state

## Latest disposition — PARTIAL / history fix parent accepted

Separate independent focused postfix: **7 PASS / 0 FAIL / 0 BLOCKED within the authorized
history-only scope**. Original **8 PASS / 2 FAIL / 2 BLOCKED** remains historical, not an additive
recount. Both history failures are resolved in actual normal UI; the two execution/result
dependencies remain. Parent accepts the independent 7/0 history postfix and e3ff independent source review with no blockers; no full08 acceptance.
See [focused actual postfix](#focused-actual-postfix--2026-10-18).

## Original disposition — PARTIAL / navigation defect; historical

**8 actual PASS / 2 actual FAIL / 2 BLOCKED DEPENDENCY.** Normal Root5184 application only.
The four-field URL, refresh, sequential authorized sharing/isolation, ordinary opinion-detail return,
and fresh post-revocation authorization work. **Shallow Back/Forward leave the displayed/submittable
weight inconsistent with the URL and its canonical server validation.** No Run was submitted to
investigate this defect. No source fix, synthetic result, save/publication, new fixture or worker
execution. NEWQAdata/one-shot execution approval remains unanswered; notifications are not consent.

Before08, the canonical07 report/matrix/ticket were updated for parent-accepted SOURCE-only07-S01:
c830 moves the unchanged AggregateCardOutput guard/props/branch/wrappers before groups/table after
metadata/tabs. Independent read-only review found no blockers; AST/order/byte-equivalence/format/
whitespace PASS, ESLint UNEXECUTED for the reported parser issue, no repair. **07 remains12/0/4**,
populated runtime pending. **06 remains separate parent-accepted7/0/1 PARTIAL**, READY-report only
remaining; historical counts and exact3/1/search NOT APPLICABLE unchanged.

## Boundaries and source preflight

Read AGENTS, development, frontend conventions, access control, conversation-reports, browser-
automation skill, full ticket08, canonical matrix and07 report. Source traced through Explore
load/action, `analysis-workspace.ts`, `ExploratoryAnalysisForm.svelte`, Explore page keyed form and
organization permission bundles. Canonical documentation destinations are this absolute directory:
`/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/working/` — not root `working/`.

- Explore GET independently uses the request-bound organizations/exploratory repositories. It
  validates URL configuration and reads history/options; it does not enqueue a run.
- Form events use shallow `pushState`; output changes can invalidate reads. No automatic execution
  call in those events. Actual history remains `runs:[]` at baseline, configured reads and end;
  bounded logs contain **0 Explore POSTs**. This is not a global database/queue inventory claim.
- Source/answer/weight parameters are numerical inputs; `outputCardIds` is separate presentation
  selection. Canonical validation, not a private invented URL, supplied every configuration below.
- `report:edit` and trusted option reads require owner/admin. Viewer/moderator only have
  `report:read`, and participant has neither. **Organization admin is the least existing eligible
  role for the second configuring analyst**; no platform elevation, owner role, custom role,
  membership creation, assignment or scoped grant was needed.
- Actor-scoped run identity/frozen configuration protections are source/history evidence only.
  They do not prove actual overlapping execution. No request to the durable Run action was made.

B only: `/o/demdis/admin/conversations/ui-verification-2026-10-17-disposable`.
F was not needed for this bounded copied-URL case. No other-conversation result search or09 work.
Used installed Node24.22/tsx directly with `scripts/dev-cli.ts`, normal saved auth/browser/log
commands, existing installed agent-browser. No shell `./dev-cli`, package manager, SQL, secrets,
configuration-value print, private browser SDK/harness, source capture, service startup, provider,
queue, email delivery, suite/build/retry, commit/reset or application-source modification.

## Available combination and private copied URL

Actual options: **164 authorized sources / 2 published opinion weight options / 3 filterable cards**
(the2 active cards plus archived C). All four required fields were available; no combination was
blocked by a missing option. Source search used an actual authorized option's displayed name;
selected its rendered checkbox. Normal Add answer condition/menu selected active card1 and its
first trusted answer value. Add statements dialog selected retained published QA05-B and3×.
Normal output checkbox selected active card1 separately. No source, opinion or participant answer
was created/edited; an unanswered active card is still a valid configured filter, not proof of a
nonempty or sufficient cohort.

A's actual browser page URL was captured privately, not fabricated, not printed and not placed in
this report. It describes one source, one special-card answer condition, one opinion at weight3,
and one output card. Server-normalized full workspace SHA-256 (sorted JSON, including output):
**`442fea180ff9f8414f6e9052f4e1d6331b747b2f68996e9a7d136aebd17eddca`**.
All four field-presence checks true; initial form entries equal URL parameters excluding the
workspace marker. This uses permitted pageURL capture, not forced clipboard or network/DOM mocks.

## Actual cases

| ID | Expected | Actual | Status |
| --- | --- | --- | --- |
| 08-01 | Baseline is canonical empty workspace with no automatic run | Owner Explore document/read200; canonical configuration`{}`, output[], actual history0; form entries0. `baseline-read.out`/decoded. | PASS |
| 08-02 | One actual multi-field URL includes source + answer + nondefault weight + output | Actual normal controls yielded all4 fields; canonical hash above; validated data200, form and URL agree, runs0. `config-a.*`. | PASS |
| 08-03 | Same authorized actor refresh restores the complete setup | Normal reload: canonical workspace and form entries exactly equal A; URL unchanged, data200/runs0. `config-refresh.*`. | PASS |
| 08-04 | Back restores controls to the configuration described by that history URL | Normal weight input3→5, then browser Back. Filling creates an intermediate URL without the weight (not necessarily a direct return to3). The actual Back URL/server workspace has no weight, **but form still submits3**. Other selected fields persist. `config-back.*`. | FAIL |
| 08-05 | Forward restores controls to its URL-described setup | Browser Forward restores URL/server weight5, **but form still submits3**. A separate later settled capture has the same mismatch, not just an immediate snapshot. `config-forward.*`, `config-forward-settled.*`. | FAIL |
| 08-06 | Ordinary detail navigation and return preserve originating workspace | Freshly reopen original A URL; actual conversation Opinions navigation, actual rendered #5 detail link, confirmed correct detail pathname; browser Back to list then Back to Explore. Full canonical workspace AND form entries equal original A, data200. `detail-confirm2.out`, `config-detail-return2.*`. This is ordinary opinion detail, not a computed-result drilldown. | PASS |
| 08-07 | Another authorized analyst opens actual copied URL and restores same configuration | Known verified QA actor B temporarily organization admin; normal dev login and open private captured A URL. Server workspace/form exactly equal A, can configure, data200/runs0. `config-b-copy.*`. | PASS |
| 08-08 | B independently changes own URL without overwriting A's original | B normal weight input→5; canonical B2 differs, form matches its URL. Switch saved auth back to owner A, reopen A's original captured URL: exact original workspace/form restored. `config-b2.*`, `config-a-reopen.*`. **Sequential two-actor state test only, not simultaneous contexts/runs.** | PASS |
| 08-09 | Revoked participant cannot use formerly authorized copied URL | Exact member role restored through normal Members UI; fresh new B dev session and actual copied document. Document403; SvelteKit data outer200 has2 error403 nodes and only2 parent data nodes. Decoded parent data contains no conversation/workspace/options/runs/report/cardOutputs; Run form absent. `members-restored2.*`, `copied-denied2.*`. No forbidden write attempted. | PASS |
| 08-10 | Restore roles/configuration/fixtures and retain no observed new run | Fresh owner bare Explore`{}`/output[]/runs0. Full8 canonical preservation reads match both08 entry and07 final exactly; final known B platform USER/participant/verified/one membership, grants0, original scoped-QA ambassador Active. Themis1/EN, browser CLOSED, Root200. Details below. | PASS |
| 08-11 | Real overlapping runs retain requesting actor/configuration association | No run requested.07 exact LOCAL execution-target permission and insufficient B dataset remain independent blockers. No parallel-context SDK workaround; source/index proof not runtime concurrency. | BLOCKED DEPENDENCY |
| 08-12 | Populated result drilldown and return preserve originating run workspace | No trusted successful B result/history row exists. No fake run/result/drilldown was constructed;08-06 proves only ordinary opinion navigation. | BLOCKED DEPENDENCY |

Counts are these12 cases only: **8 PASS / 2 FAIL / 2 BLOCKED**. Earlier07 configuration evidence,
historical tests/migration/source index proof and the07 static fix are not added to08 counts.

## Defect08-D01 — URL/server state versus submitted weight after shallow history

Bounded repro using normal owner UI:

1. Configure the actual four fields above with weight3; verify server and form agree. Refresh passes.
2. Fill the existing weight input with5. Its new URL, canonical server read and form all agree at5.
3. Browser Back enters the real intermediate history URL whose canonical configuration omits the
   weight. The form nevertheless retains/submits3. Do not assume this Back entry must be A's3 URL.
4. Browser Forward returns URL/canonical5, but form remains3. A second settled read confirms5/3.

This can mislead the analyst about what Run would submit. **Run was never clicked**; no unsafe
execution/save action was used to extend the repro. Refresh/full-document original-URL restoration
works and does not erase the observed history defect. No application fix attempted.

Source hint, not a proven root cause: `ExploratoryAnalysisForm.svelte:preserveDraft` installs a
popstate handler using `tick`, `applyAction({type:'success',status:200,data:{}})` and `invalidateAll`;
its controls initialize through untracked props. Explore page keys the form on `[data.workspace,
form]`. Trace those history/invalidation/initialization boundaries against the private mismatching
captures. No HMR explanation or speculative provider/worker explanation is asserted.

## Actor role changes, audit and authorization restoration

Private exact entry baseline proves known actor `43sIxi8tY7HJpCcJlca8zgMZfM7FIdkG` is a verified
platform USER, demdis participant, exactly one membership. Members count13. Only this existing
member was selected in normal Owner Members UI. Normal role select+Save changed it to organization
admin; fresh canonical Members and authorized copied Explore independently confirm eligibility.

Cleanup deliberately verified rather than trusting a click: first attempted participant restoration
left admin in fresh SSR (the early interaction did not establish the intended selected state).
It is **not** counted as restored or an authorization failure. A later normal select was read back
as participant **before** Save; subsequent fresh canonical Members proves participant, with the
entire members payload exactly equal entry. Logs retain3 Members POST200s: grant, unsuccessful/
no-op restoration submission, and final actual restoration. Do not claim only2 audit submissions or
zero durable audit changes. Their safe request IDs, in order:

- `b11e2b10-1802-44d5-a311-b4955d6f047e`
- `a8c9f9b8-baab-4abb-a107-9eaf05230f15`
- `a2f4a80e-a1cf-4a30-818d-e8ae2862d7af`

After confirmed restoration a **new** normal B login opened the copied URL and got the genuine
403/error403 result described above. An earlier copied read while restoration had not happened is
retained privately but excluded from the negative case. No platform role, owner role, membership,
assignment, invitation or conversation grant was changed. Local normal auth/member audits remain;
no external email/provider operation performed.

## Request correlation and bounded logs

The fetch response header did not provide a request ID; IDs below come from normal unified server
logs correlated with private capture timing/path/status. Log paths normalize data requests, so
explicit document/data outcomes additionally rely on captured HTTP responses/error nodes, not a
path-name inference alone.

| Operation | Safe request ID / actual status |
| --- | --- |
| Initial baseline data read | `08507b87-2b73-408e-ab4b-01845295c5ce`200 |
| Fresh configured reload read | `cabd16e4-e80e-45d4-9ced-c800d1185b32`200 |
| Back mismatch read | `3f70f5f1-dbfa-4228-a104-4f59d3cc739d`200 |
| Later settled Forward mismatch read | `a95cb97a-c5ea-4fc1-9bc1-0b79f77b5435`200 |
| B independent changed configuration read | `667b59a2-917f-4299-a048-49b5ccc0edb7`200 |
| Actual opinion detail navigation | `7e5c5d7b-5f3f-4195-b109-0736e98e3d39`200 |
| Fresh revoked-B copied document / data | `94014b27-0ce2-4ae4-8a34-bb9bccaf0abd`403 / `f25d903e-170b-43e1-850c-20b52765d130`200 with error403 nodes |

Final bounded capture since08 auth baseline: **119 records /95 server /24 client /0 runtime**,
cap3000 not reached; **0 observed warn/error/fatal, 0 HTTP500+, 0 Explore POSTs**. This does not
make the navigation defect a PASS and is not global health/execution certification. A few early
selector/transition captures did not reach their target; settled actual captures are identified
above, not counted as app failures. No raw CLI error, identity, row title, URL query or log body was
printed to diagnose them.

## Preservation, private artifacts and final release

All auth/browser/log CLI stdout **and stderr** were redirected at creation under umask077 to0600
files in0700 directory **`/Users/beowulf/code/demdis/juno/.dev/acceptance-sequential-08/`**, before
parsing. Summaries fail closed and expose only allowlisted status/count/boolean/hash/request-ID
fields. No raw snapshot/JSON/body/log/error fallback or identity fields were printed. All artifact
files are0600 at final audit; helper/correlation modes were tightened too. Do not publish this raw
private directory or its copied workspace URL.

- `baseline-read.*`, `config-a.*`, `config-refresh.*`, `config-a2.*`, `config-back.*`,
  `config-forward-settled.*` retain actual URL/canonical/form comparison evidence.
- `config-b-copy.*`, `config-b2.*`, `config-a-reopen.*`, `config-detail-return2.*` retain bounded
  sharing/isolation/navigation evidence. URLs exist privately only in those raw captures.
- `actor-b-baseline.out`, `members-before.decoded.json`, `members-admin.decoded.json`,
  `participant-selected-check.out`, `members-restored2.decoded.json`, `actor-b-final.out` retain
  exact baseline/elevation/restoration. `copied-denied2.*` retains genuine fresh denial.
- `preservation-before.out`, `preservation-after.out`, `before-0.json`–`before-7.json` and
  `after-0.json`–`after-7.json` compare all8 canonical reads exactly to07's `preserved-0.json`–
  `preserved-7.json`. Includes full members, full conversation including updatedAt/settings,
  active/history cards, C2 answers/summary and all6 opinion payloads.

Final actual inventory: **103 conversations /13 members; B6 opinions =2 published /3 denied /
1 draft**, not3 total. Active cards remain IDs `d1b4d3cd-bdd4-45f8-9cb2-c328da0f5669` and
`b0040e72-b9dc-43a0-9b57-e70f2aa3f356`, steps2/3, no new answers. Archived C remains
`1232556a-b896-4923-a927-65bd366c51c2`, First2/Second0/blank0, exact rows unchanged. B remains
EN-only/defaulten; prior06 two Settings audit records remain.3 historical votes/1 aggregate voter
remain insufficient for real clustering. Scoped-QA participant role unchanged; final normal
ambassadors UI, targeted to the existing member, confirms original assignment **Active**. Card Demo
no-membership was not edited. No new conversation/user/member/opinion/vote/answer/source/settings/
report/publication/durable Run request. Normal authentication/member audits and inherent read/view
state may persist: **not a globally unchanged database**.

Final saved auth **Themis1**, **English**, grants **0**; actor B **PARTICIPANT / platform USER /
one membership**, full member rows equal entry. Browser **CLOSED**; Root5184 **UP** (normal final
GET `/__dev/users`200). **ALL runtime/browser/auth/CLI/source/documentation leases RELEASED.**
Latest parent acceptance supersedes this historical remaining-work note: history fix/review/retest accepted; only genuine overlap and populated-result drilldown remain. No09 was started in08.

## Focused actual postfix — 2026-10-18

**Independent normal Root5184 runtime QA: 7 PASS / 0 FAIL / 0 BLOCKED in this focused scope.**
History fixed actual; overall08 remains **PARTIAL**, not full PASS or implementation acceptance.
Original08 **8/2/2** above is preserved without summing unaffected cases or author evidence.
Parent accepts e3ff independent Explore source review with no blockers; this tester made no source changes.
Read AGENTS, development, frontend conventions, browser skill, full canonical08, fix report and
canonical `acceptance-test-matrix.md` under this absolute working directory. The requested
`currentacceptance-test-matrix.md` does not exist; no parallel matrix was created.

### Actual cases and limits

| Focused case | Actual normal application evidence | Result |
| --- | --- | --- |
| P08-01 Four-field foreground editing/focus | Fresh empty baseline200/runs0; ordinary source search+checkbox, answer-condition menu+trusted answer, published-opinion dialog3×, output checkbox.164 sources/2 published opinions/3 cards. Original canonical workspace hash reproduced exactly. Ordinary number input clear then5; focus remains on weight, normalized FormData=actual URL=canonical server workspace. No Enter. | PASS |
| P08-02 Back, two cycles | Both settled Back targets are legitimately WITHOUT weight, not3. Actual address bar, exact submitted FormData and canonical authorized GET agree; all other3 selections preserved. | PASS |
| P08-03 Forward, two cycles | Both settled Forward targets restore5 in actual URL, canonical workspace and submitted controls; all other3 fields retained. History length9 throughout both cycles; no restore-added entries. | PASS |
| P08-04 Equal-valued target | After a real reload at3, normal click+ArrowUp changes only weight to3.01 in one history entry. One normal browser Back returns to3, equal to the previously loaded workspace, and resets edited controls/FormData correctly. No injected history state, forced input, DOM/model/network mock or synthetic branch. | PASS |
| P08-05 Fresh reload | Ordinary reload at original3 restores all4 fields, original canonical hash and exact URL/FormData; runs0. | PASS |
| P08-06 Ordinary detail return | Click actual conversation Opinions navigation, rendered #5 detail link; actual detail pathname confirmed privately. Normal Back to list, Back to Explore restores original4-field workspace and FormData exactly. This is NOT a populated analysis-result drilldown. | PASS |
| P08-07 Cleanup/preservation/no execution | Final configuration{}, output[], empty FormData, runs[]; only inert workspace marker in final URL, no configuration fields. All8 fresh canonical preservation payloads exactly equal original08 final/07 baseline. Saved auth unchanged, EN; browser CLOSED, Root200. | PASS |

Run was NEVER clicked, Enter/requestSubmit never used, and no run action was requested. All12 settled
captures have canonical runs0. Transient restoring inert/disabled/aria-busy state was not captured:
settled forms are enabled/non-inert, which is not runtime guard proof. Guard/source/mock evidence is
separate in the fix report, not an actual submission test. Actual run-adjust form remains
**UNEXECUTED**, with no trusted B run. No approval to manufacture one was inferred.

Genuine overlapping execution and populated-result association/drilldown remain the original
**2 BLOCKED DEPENDENCIES**: explicit exact LOCAL execution approval and adequate approved data/result
are still absent. One-shot/new-QA-data proposals remain unanswered; task notifications are not consent.
No two-actor/revocation rerun, role switch, grant, Run, save, publication, provider/worker/queue,
SQL/admin operation or new QA data. No09 started.07 remains12/0/4/source-order-reviewed, not populated;
06 remains separate7/0/1 with READY-report gap.

### HTTP, serialized status and safe request correlation

The canonical comparisons are real normal browser GET reads, not mocked mounted-state assertions.
Each listed data capture has **outer HTTP200 and zero SvelteKit error nodes**; no200/error403
interpretation is needed for these owner positives. IDs are correlated from normal unified logs
within each private CLI capture creation/completion window (one matching Explore request each),
not claimed to come from response headers.

| Capture | Safe request ID | HTTP / serialized errors |
| --- | --- | --- |
| Four-field configuration | `d94b1105-cd9f-4eac-ba21-4e95fbc3f9d8` | 200 /0 |
| Back cycle1 | `fb4d250a-b842-420f-97d1-05775ba90758` | 200 /0 |
| Forward cycle1 | `d6beba0e-09fb-4cf7-a63f-50c9158c13d5` | 200 /0 |
| Back cycle2 | `c4855e47-46bc-43ae-b23b-e45b1c770e62` | 200 /0 |
| Forward cycle2 | `e773e748-31ae-4d14-b6cc-4fee47533f91` | 200 /0 |
| Equal-valued single Back | `2c2a53cd-feaa-44c8-bc42-02a56bf4c841` | 200 /0 |
| Fresh reload | `bf079a4a-45f9-40dd-ae7a-ab95c1a07ad4` | 200 /0 |
| Detail return | `65ba7eda-dcf7-49dd-92d7-ede40ed3cce4` | 200 /0 |
| Final empty workspace | `f7f477c9-1e78-4924-aa64-e19380417c61` | 200 /0 |

Bounded normal logs since private entry auth capture: **64 records /48 server /16 other;
0 Explore POSTs, 0 observed warn/error/fatal, 0 HTTP500+**, cap3000 not reached.
A few tester command/selector/capture mistakes were excluded, not app failures: unsupported
browser-reload spelling, incorrectly quoted wait, artifact-name collision, ambiguous Opinions text
locator, and initial document-as-JSON preservation read. Each was corrected from specific evidence,
not blind retry; settled captures above are the counted results. No raw error/body was printed.

### Private artifacts and restoration

Audited original08/private fix wrappers before reuse; new bounded wrappers fail closed. All normal
CLI stdout AND stderr were redirected at creation to0600 files in0700 directory
**`/Users/beowulf/code/demdis/juno/.dev/acceptance-08-postfix/`**, with installed Node24.22/tsx and
`scripts/dev-cli.ts`, never the shell wrapper/package manager or a new browser stack. Only
allowlisted constants/status/counts/booleans/hashes/request IDs were emitted. No credentials,
manual auth JSON, identities, private titles/body, URL queries, config/environment values or raw
JSON/error fallback published. Final artifact mode audit passes.

`configured.*`, `five-state.*`, `back-{one,two}-state.*`, `forward-{one,two}-state.*`,
`reload-state.*`, `equal-{step,single}-state.*`, `detail-return.*`, `final-state.*` retain private
URL/FormData/canonical evidence; `preservation-settled.*` retains all8 exact canonical comparisons.
`summary.json`, `correlation.json`, `auth-{before,after}.*`, `health.*`, `close-final.*`,
`logs-final.*` retain safe derivation/restoration evidence. Do not publish the raw directory.

All8 fresh canonical reads HTTP200/no error nodes exactly equal historical08 final payloads:
103 conversations/13 members; all6 opinions2 published/3 denied/1 draft; both active cards steps2/3
unanswered, archived C First2/Second0/blank0; EN-only/defaulten settings and full membership rows
unchanged. Actor B participant/platformUSER/one membership preserved through exact members equality.
Scoped-QA role/ambassador assignment and grants0 were inherited, never mutated or re-authorized;
no new role/assignment test was claimed. Baseline owner configuration{} restored; saved auth
byte-identical to entry Themis1, English. Browser CLOSED, Root5184 UP (normal same-app GET200).
Read/view exposure may persist: this is **not a globally unchanged database** claim.
**ALL tester browser/auth/CLI/documentation leases RELEASED.** Parent now accepts the independent history postfix and e3ff source review, no blockers;08 remains PARTIAL only for genuine overlapping runs and populated-result drilldown. No source writer or source lease was acquired by this QA.

