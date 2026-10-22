# REALAPP15 — repeated Settings saves and success feedback

## Disposition

**10 PASS / 0 FAIL / 0 BLOCKED — CURRENT BOUNDED FUNCTIONAL RUNTIME PASS, parent accepted within functional scope.**
Normal Root `http://localhost:5184` only, owner-only, sequential after parent acceptance of14.
No16 started. No application/source fix was made. This establishes the ticket's repeat-save,
canonical reconciliation and toast requirements on the actual English and Slovak form; it is not
full-suite/all23 acceptance, upload proof or screen-reader speech certification.

Read AGENTS, development/frontend/conversation-administration/logging guidance, browser-automation
skill, full15 ticket, canonical matrix, latest14 report and previous Settings focus/pending/runtime
reports. Historical28 component and14 round5 runtime results are **separate, nonadditive**.

## Boundary and safety preflight

Target only `/o/demdis/admin/conversations/ui-verification-2026-10-17-disposable/settings`.
Traced `settings/+page.svelte` → its default `+page.server.ts` form action → request-bound
`updateConversationSettings` repository, with conversation-update permission and trusted organization/
conversation resolution. Selected the actual existing **internal description** textarea, not a public
surface, content-language control or participant policy. A fixed QA15 A/B marker was appended to its
original text privately. The original authored English text was never printed.

The inspected keep-cover/text-only path does not invoke AI, providers, workers or queues. It preserves
the current cover without asset I/O; no selected file, generated image, upload URL or media action.
Unchanged participation settings do not trigger the eligibility invalidation branch. Changed Settings
persist the conversation, localized surface rows and typed `conversation.settings.updated` event in
the repository batch. **Source nuance:** an exactly unchanged repository before/after returns
`changed:false` before that batch, although the action still returns success and logs its outcome.
Thus successful unchanged POSTs do not establish an extra durable audit/timestamp write; no SQL audit
count is claimed.

Before the first write, captured privately all8 normal canonical page payloads and the complete
Settings form: **54 controls**, values/checkboxes/switches, required/length/limit attributes, selected
languages/default, cover intent/media value, localized voting/report surfaces, editor contents,
button configuration, lifecycle/configuration, ordering and identities. Baseline document language
and original viewport captured too. Entry is EN-only/defaulten. No grants, memberships, identities,
roles, assignments, opinions, cards, answers, votes, reports, sources or analysis runs were changed.

## Current actual cases

Counts below are requirement cases, not a sum of source tests, POSTs, reloads and safety controls.

| Case | Expected | Actual | Result |
| --- | --- | --- | --- |
|15-01 EN changed Save1|A nondefault description persists; canonical and mounted display agree.|Ordinary form edit and keyboard Save; actual POST HTTP200 / `success`, serialized status200. Fresh independent application data GET equals the complete expected conversation with A; mounted description A. Exactly one visible localized success toast; no inline duplicate.|**PASS**|
|15-02 EN unchanged Save2|Save again without edits must retain A and every unrelated field.|Pristine Save is actually enabled. Ordinary Enter on Save produces **one further POST**, HTTP200/success/status200, not a forced submission or invented disabled no-op. Fresh complete conversation and mounted description still A; no defaults reset.|**PASS**|
|15-03 EN fresh reload|Persisted A must survive a real reload.|Real page reload/network-settled remount and fresh canonical GET both A, complete configuration otherwise baseline.|**PASS**|
|15-04 EN next edit/Save3|B must persist without stale/default state.|Changed only description to B; one normal keyboard POST200/success/status200. Display B and fresh complete canonical expected B agree; Save focus recovers.|**PASS**|
|15-05 real validation failure|No new success; useful invalid input retained; canonical stays B.|Waited until previous toast was normally removed. Filled the existing required title with whitespace; native validity accepts nonempty whitespace, server trims/rejects it. Actual POST is **HTTP200 / `failure`, serialized status400**, not HTTP400 transport and not success. Localized alert visible; title whitespace and useful description B retained in mounted form capture; zero success toasts/announcement text. Fresh complete conversation stays B. Save unlocked and focus restored. Original title corrected normally before restoration.|**PASS**|
|15-06 SK changed Save1|Localized form must persist A with one localized toast.|Normal sidebar UI language selection, actual html.lang=sk; B's content-language configuration remains defaulten/EN-only. Description A normal POST200/success/status200; mounted and fresh complete canonical state equal A. One Slovak success toast, no inline success.|**PASS**|
|15-07 SK unchanged Save2|Unchanged save must not reset A.|Enabled normal Save, one further actual POST200/success/status200; complete canonical state and mounted A unchanged. One fresh Slovak toast.|**PASS**|
|15-08 SK reload|Fresh localized remount must retain A.|Real reload and fresh canonical GET retain A and every other conversation field. English organization-authored text stays English as expected.|**PASS**|
|15-09 feedback/announcement contract|Toast replaces enhanced inline success; failed validation must not add success.|Across **7 fully captured successful cycle/restoration submissions**, each completion has exactly one visible success toast, exact locale copy and zero visible inline duplicates. Actual Chromium AX capture has exactly **one unignored StaticText** matching that localized success and a polite live region. Raw matching-name node count2 includes another AX role, not two StaticText announcements. Failure starts after old toast removal and has0 new success toasts/AX success text. `<noscript>` success is source-only fallback, not a rendered competitor.|**PASS — exposure, not speech certification**|
|15-10 ordinary keyboard/focus|Save and subsequent editing remain usable.|All8 captured cycle submissions (7 success/1 failure) use ordinary Save focus + Enter; same form Save regains actual focus and `:focus-visible`, controls unlock. Final restored description click/End yields focused textarea with collapsed caret exactly at text end; ordinary Tab reaches another focus-visible control. No DOM focus instrumentation, synthetic submit, network delay or mock.|**PASS — bounded ordinary interaction**|

Toast evidence is one observed visible item and one AX StaticText at each completion, with prior toast
removal before every next submission; no claim about actual assistive-technology speech timing or
unobservably transient emissions. A new toast is not confused with a still-visible previous toast.
No pending/busy stress or duplicate-write burst was needed.

## Transport and safe request correlations

Unified normal CLI server events identify10 Settings POSTs in this attempt: **9 successful action
outcomes and1 validation failure**, all outer HTTP200. The primary EN/SK cycle captures contain
**7 success envelopes and1 failure envelope** including its two restoration saves. The other two
successful POSTs were preliminary instrumentation qualification and immediate baseline restoration,
not additional functional PASS cases. Each ordinary submission emitted only one observed POST.

| Operation, in actual order | HTTP / envelope | Correlated server request ID |
| --- | --- | --- |
|Preliminary description qualification|200 / success200|`19841962-e9e4-435b-9369-d8a7b8e9d0fd`|
|Immediate preliminary baseline restoration|200 / success200|`669a1039-05d3-4b06-9996-7fbcda7dc5f9`|
|EN Save1 A|200 / success200|`13ffe7c2-0305-4275-bf4c-c3455d9a7eba`|
|EN unchanged Save2 A|200 / success200|`c94f3c6b-a7c6-4f20-b838-d70d9bcff091`|
|EN Save3 B|200 / success200|`cec2753d-f52d-4e14-a8fc-308f21f04586`|
|EN whitespace-title validation|**200 / failure400**|`60d4aa51-bb8b-4416-913c-c2a85274ea40`|
|EN exact baseline restoration|200 / success200|`ee5c3aff-08e6-4046-9b9e-8b17179fe075`|
|SK Save1 A|200 / success200|`5497bb49-42ba-452e-9182-5284ddbd09d6`|
|SK unchanged Save2 A|200 / success200|`4ed90569-4589-4f94-a82d-708882afc844`|
|SK exact baseline restoration|200 / success200|`0058c8f5-7c6e-4b45-9fc1-b4b0cb8df217`|

Matched exact normal Settings method/path, ordered isolated session, successful outcome markers and
privately captured envelopes. Failure is the one POST without a saved outcome; its captured action
body establishes serialized400. Operational logs are not immutable-ledger or SQL proof.

## Exact restoration and retained data

Corrected the invalid title to its original value and normally saved the **entire baseline** after EN,
then again after SK; restored UI locale EN and genuinely reloaded. Final8 canonical reads all200.
Structural comparison has exactly **7 differences, all the shared conversation `updatedAt` field
in owning payloads**. No other canonical field was excluded. No arrays were sorted or identities/
ordering dropped to obtain equality. Typed audit/history and session/view effects may persist;
this is **not a globally unchanged database**.

Final complete form control objects, switch states, editor contents and form text **exactly equal
entry**, including cover/media, languages/default, surface strings, lifecycle/input limits and
configuration. Final document language/viewport exactly equal entry **EN,1280×577**.

- Canonical organization summary retains103 conversations/13 members; complete13-member payload
  unchanged, as are existing roles and the QA participant's single membership.
- All7 full opinion objects equal entry: **2 Published /4 Denied /1 Draft**. O-draft
  `773445dc-595b-4ef5-ab2c-d40d0c644ab3` stays final Denied, long209-character QA Draft and its
  mock/question assessment unchanged; other5 originals exact.
- Flow inventory/full configurations and archived C canonical detail/answers exact. A
  `d1b4d3cd-bdd4-45f8-9cb2-c328da0f5669` step2 and Bcard
  `b0040e72-b9dc-43a0-9b57-e70f2aa3f356` step3 remain active/unanswered; C
  `1232556a-b896-4923-a927-65bd366c51c2` remains archived First2/Second0/blank0.
- Ambassador assignment payload unchanged except shared `updatedAt`, retaining original Active
  assignment. No grant action or identity switch occurred; final normal Access document200 reload
  has0 Revoke controls. Saved-auth status verifies the identical entry owner identity, Themis1.
- Final normal `/account` document200, English, original viewport; Root5184 left **UP**. CLI confirms
  **Browser closed**. All source/document/auth/CLI/browser leases **RELEASED**. No analysis workspace
  was touched. New dataset/OneShot proposal remains **UNAPPROVED**; notifications are not consent.

## Private evidence, diagnostics and limitations

Private root **`/tmp/juno-realapp15/`**, directory0700/files0600 **from creation**, umask077 and explicit
modes. Final mode audit passes. All CLI stdout **and** stderr were privately captured before parsing;
no raw CLI JSON, identity, authored text, capability URL, credential or auth-file content published.
Evidence includes `baseline-canonical.json`, `baseline-form.json`, `baseline-conversation.json`,
`cycle-results.json`, per-save response/form/AX captures, `final-canonical.json`, `final-form.json`,
`restoration-deltas.json`, `restoration-summary.json`, `announcement-summary.json`, `final-cleanup.json`,
`safe-requests.json`, `logs-final.out`/`.err`, auth status captures and close confirmation.

Installed Node24.22 + tsx + `scripts/dev-cli.ts` directly, installed Playwright attached only to the
CLI-owned existing browser/context. No package manager/wrapper, SDK, alternate browser stack,
new context, source capture, private harness, SQL/admin/secrets/config-value access, worker/provider/
queue/email, network mock/offline fault, upload, screenshot/image library, source edit, commit/reset.
Normal application configuration loading was left to the application.

**Instrumentation corrections, not product FAILs:** initial canonical reader followed a historical
Answers data URL that redirects; used the owning `/flow/C` read instead. Resolved installed devalue
through Kit's dependency resolution rather than assuming a root package. Preliminary multiline
marker acquired normal multipart CRLF storage while textarea displayed LF; captured this explicitly,
restored baseline, then used single-line A/B markers for exact equality. An initial wait selected a
global rather than the owning form's submit control, so the preliminary toast observation was missed;
it is not counted as feedback proof. Replaced that wait with the actual owning Save enabled check.
The failure helper originally expected transport400; corrected the comparator against the already
captured actual HTTP200/failure400 **without resubmitting the failure**. Mounted failure-form evidence
already retained the invalid title/B before reconnect/reopen. Early sidebar interactions before
network-settled readiness timed out without Settings writes; normal settled sidebar selection then
completed SK and EN restoration. No500 was blindly retried or attributed to HMR.

**Output-safety deviation:** a read tool displayed a small pre-existing private CLI-helper source
before reuse was abandoned in favor of a newly authored capture wrapper. That contained fixed helper
structure/paths, not credential/authored/identity values, but violated the explicit no-private-helper-
source-dump rule. The new sanitized canonical report was initially created with ordinary0644 mode by the file-write
tool, then corrected0600 at final audit; unlike the private evidence, its0600-from-creation property
is not claimed. It contained only the safe report content, not private payloads. Strict flawless
output-allowlist/privacy compliance is **not claimed**. All actual CLI
stdout/stderr stayed private; no optional image probe/traceback was repeated.

Bounded log capture: **264 records =77 server /13 client /174 runtime**, below1000 cap; server/client
warn/error/fatal0, observed HTTP500+0. Runtime has174 warn/error diagnostic/stack records,116 containing
existing `derived_inert`; not174 independently typed bugs and not warning-free. No natural500 request
was available to correlate. Final Access/account cleanup is later than this captured cycle window.

Historical extra checks for durable file upload/retry, disconnected external focus targets and
no-JavaScript behavior remain historical/unexecuted here, **not ticket15 blockers**. No backend/storage
outage, full keyboard-editor matrix, all-locale/screen-reader/native-language certification or new
component/full-suite/build execution. Pending live-region component tests and previous runtime
focus instrumentation are not recounted. Parent has accepted these actual cases within bounded functional scope and authorized sequential16; the historical extra limits above remain unchanged.
