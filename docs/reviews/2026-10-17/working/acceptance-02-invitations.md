# Acceptance 02 — Organization invitations and member management

## Latest disposition — core lifecycle follow-up

**CURRENT PARTIAL:** separate latest lifecycle run **12 PASS / 0 FAIL / 1 BLOCKED DEPENDENCY**
(the blocked case is actual elapsed expiry, not an executed failure). Original **10 PASS / 0 FAIL /
10 BLOCKED DEPENDENCY** and separate **5 smoke PASS** are retained below as distinct runs, not
summed into an overall unique total. Actual local signup/verification/password login, fresh
invitation capture, wrong-recipient denial, live resend, revoke, fresh explicit acceptance and
new-QA member role persistence/restrictions were exercised. No full02/all23/build/suite/provider
delivery sign-off. See the new lifecycle section at the end for exact remaining limits.

## Original disposition — retained history

**CURRENT PARTIAL — 10 PASS / 0 FAIL / 10 BLOCKED DEPENDENCY.** Real Root application,
**http://localhost:5184 only**, 2026-10-18 **21:00–21:04 UTC**. The ten PASS cases are the
bounded UI/read/permission cases below, not completed invitation delivery or consent acceptance.
No full ticket-02 acceptance, all-23, full-suite, build or email-readiness sign-off.

Parent accepted ticket 01's four functional criteria before this phase. Its original 13 PASS /
1 FAIL and separate post-fix 4 PASS / 0 FAIL remain separate historical runs. Ticket 03 was not begun.

## Readiness and safety preflight

Used existing Node **24.22.0**, installed `tsx`, `scripts/dev-cli.ts` and local `agent-browser`
binaries directly; every CLI call explicitly selected Root5184. No package-manager shell wrapper,
new browser stack, harness, suite, source snapshot, SQL, credentials, provider or worker startup.
Normal CLI authentication owns the single worktree browser; browser `eval` only inspected the
real DOM or made ordinary same-origin application requests. No DOM/network mocks or patches.

- Owner Members document **HTTP 200**, SvelteKit data **HTTP 200**, invitation API **HTTP 200**.
  Current list contains **one accepted invitation, zero pending**, no declined entry. Its recipient
  and capability identity were neither published nor used. Existing accepted history is not proof
  of delivery/acceptance performed in this phase.
- Canonical UI **Invite to organization exists and is enabled**. SSR/data contains **no
  `invitationEnabled` field**; source search also found none. Do not invent a false boolean or
  interpret an enabled submit button as proof of a safe local email transport.
- `src/lib/server/auth-email.ts` hardcodes the Resend HTTPS endpoint. Its provider branch exposes
  `sendOrganizationInvitation`; the console-only fallback deliberately does **not**. It must never
  print invitation links. `src/lib/server/auth.ts` conditionally wires the optional sender to the
  Better Auth organization plugin. There is no positively established local-only invitation sink
  in the observed nonsecret application state. Configuration/secret files were not inspected.
- Therefore **no send/resend button was clicked and no invitation-create/resend POST was made**,
  even to a fake address. No external-delivery permission was available. Whether a live provider is
  configured remains deliberately unknown; this is a delivery dependency, not an environment FAIL.
- Owner UI discloses **48 hours**, manual link sharing, and explicitly says email delivery is not
  confirmed. Installed Better Auth default create/resend code uses `3600 * 48`; no custom expiry
  option was found in the inspected organization configuration. This is disclosure/source evidence,
  not an elapsed-time expiry/resend execution.
- No usable explicitly QA pending invitation was available. Do not revive old links, cancel old
  fixtures or turn callback/unit tests into delivery proof.

Verified identities through normal `/__dev/users` application UI:

| Safe alias | Baseline | Use |
| --- | --- | --- |
| owner-QA (`themis_user_1`) | demdis owner; verified permanent identity | Owner read/UI baseline, final restoration |
| scoped-QA (Round2 Scoped Verification) | demdis participant-only; unverified email; no linked participant | Valid restricted reads and member-command denial; no temporary grant needed |
| no-membership-QA (Card Demo User) | Verified permanent identity; zero memberships | Valid outsider reads and member-command denial |

No existing account's organization/global role or membership was changed. No newly verified disposable
admin/viewer/moderator fixture was established; switching a real imported member or promoting an
existing QA account was outside permission. Known QA member ID and organization ID were obtained
from owner-rendered form/application organization listing, retained privately, then reused in valid
negative requests. They were not guessed invalid IDs. Negative role payload selected the existing QA
member and its unchanged `participant` role; both requests rejected **403**, not validation 400,
missing-resource 404 or a successful self-lock result.

## Cases

Private artifacts: **`.dev/acceptance-sequential-02/`**, directory **0700**, files **0600**.
Counts exclude identity setup, preservation reads, source inspection and log inspection.

| ID | Expected | Observed | Result | Evidence |
| --- | --- | --- | --- | --- |
| 02-01 | Owner can access member/invitation management | Real owner navigation renders Members and invitation region in English; independent document/data GETs 200; invite button present/enabled, required email field | PASS | `owner-snapshot.txt`, `owner-read.json`, `owner-members.png` |
| 02-02 | Member/role UI offers intended assignments without ordinary owner editing | 12 members; invitation choices participant/viewer/moderator/admin, default participant; member role controls offer viewer/moderator/admin/participant; ownership rows have no role select; scoped-QA remains participant | PASS — read-only UI | `owner-snapshot.txt`, `owner-read.json`, `owner-final-members.json` |
| 02-03 | Owner can inspect invitation inventory/status | API 200: accepted 1, pending 0; UI renders accepted participant invitation with expiry and no resend/revoke buttons; no pending/declined lifecycle inferred | PASS — available inventory | `owner-read.json`, `list-presentation.json` |
| 02-04 | UI states consent/scope and actual configured-default expiry | Copy requires acceptance, explicitly disclaims conversation/ambassador assignment, distinguishes organization-wide roles; 48-hour expiry and replacement/renewal/manual-sharing copy visible | PASS — disclosure only | `owner-read.json`; source/default corroboration above |
| 02-05 | Participant-only actor cannot enter Members directly or via data | Direct document HTTP 403, actual browser navigation permission page with zero selects/no invite UI; data HTTP 200, `type:data`, page error-node 403; Account has no Members link | PASS | `scoped-denials.json`, `scoped-direct-open.txt`; direct DOM observation |
| 02-06 | Participant-only actor cannot obtain invitation directory through Better Auth metadata routes | Canonical organization `list-invitations` and `get-full-organization` each HTTP 403; no invitation UI/data returned | PASS | `scoped-denials.json` |
| 02-07 | Participant-only actor valid member-role command is denied server-side | Canonical QA member + valid unchanged participant role POST `?/updateRole`: HTTP 403, JSON `type:error`; no role change | PASS | `scoped-denials.json`, final owner baseline |
| 02-08 | Nonmember cannot load known organization Members document/data | Document HTTP 403; data HTTP 200, `type:data`, serialized error-node statuses 403/403; no invitation UI | PASS | `outsider-denials.json` |
| 02-09 | Nonmember cannot read known organization's invitation/full metadata | Both canonical-organization Better Auth directory routes HTTP 403 | PASS | `outsider-denials.json` |
| 02-10 | Nonmember valid member-role command is denied server-side | Same known QA member and valid participant payload POST: HTTP 403, JSON `type:error`; final owner reload retains QA role/member count | PASS | `outsider-denials.json`, `owner-final-members.json` |
| 02-11 | Owner creates an invitation locally, receives/copies the new usable link | Not submitted: no proven local-only delivery sink; create can invoke Resend; no safe existing pending QA link to copy | BLOCKED DEPENDENCY — local mail |
| 02-12 | Intended existing verified QA recipient signs in and explicitly accepts | No safe fresh usable QA invitation; no acceptance performed, no existing accepted fixture reused | BLOCKED DEPENDENCY — local mail/invitation |
| 02-13 | New recipient registers/verifies, returns to intended consent page and accepts | No local invitation/verification delivery proof; user creation/password workflow not authorized here | BLOCKED DEPENDENCY — local mail/new QA fixture |
| 02-14 | Recipient can decline and admin sees declined state | No usable disposable QA invitation; no old fixture changed | BLOCKED DEPENDENCY — QA invitation |
| 02-15 | Expiry actually rejects recipient acceptance | 48-hour disclosure tested separately; no usable disposable expired QA invitation/elapsed lifecycle | BLOCKED DEPENDENCY — QA lifecycle fixture |
| 02-16 | Resend renews live link or replaces expired link with correct persistence | No resend: external delivery risk; source/copy is not runtime replacement proof | BLOCKED DEPENDENCY — local mail |
| 02-17 | Revocation invalidates a pending QA invitation and persists after reload | No safe disposable pending QA invitation; accepted fixture untouched | BLOCKED DEPENDENCY — QA invitation |
| 02-18 | Organization admin positive and viewer/moderator restricted role matrix | No verified disposable admin/viewer/moderator account in approved fixture set; no existing account promoted or real member switched | BLOCKED DEPENDENCY — new verified QA role fixtures |
| 02-19 | Successful member-role change persists and can be restored normally | Existing membership changes forbidden; read-only controls and actual denied commands tested above, not successful role-save | BLOCKED DEPENDENCY — new verified QA member fixture |
| 02-20 | Fresh acceptance creates only intended membership, no implicit conversation/moderation grant; wrong recipient cannot accept | No fresh usable QA invitation/acceptance. UI disclaimer is not proof of post-acceptance grants or recipient enforcement | BLOCKED DEPENDENCY — local mail/QA invitation |

## Request correlation and bounded logs

Normal unified CLI log capture **20:59:00–21:05:00Z**, 1000-record cap, actually **52 records:
40 server / 12 client / 0 runtime**, zero parse errors. No observed HTTP 500+, warn/error level or
recognized `state_referenced_locally` warning tag in this bounded window. Not general warning
certification. No unknown 500 was encountered or assigned an invented cause.

Logger normalizes data requests to their application route. Actual wire responses/envelopes are
recorded separately in the browser observations; outer HTTP 200 is not treated as authorization PASS.
No request-ID response header was captured; IDs are correlated from CLI logs by method/path/time.

| UTC / request | Outer HTTP / actual outcome | Safe request ID |
| --- | --- | --- |
| 21:01:20.971 owner Members document | 200 HTML | `03499569-7ae3-47f5-b239-ab392fd3b039` |
| 21:01:21.009 owner Members data | 200 data | `f6d58bdf-1359-4080-b3e9-e67a0655071f` |
| 21:01:21.033 owner invitation directory | 200; accepted 1/pending 0 | `645d4b55-a928-41e5-b59d-a87e3e15bf48` |
| 21:02:11.719 scoped Members document | 403 HTML | `b8f39ff9-aac9-4124-9a0d-cadc554581c7` |
| 21:02:11.747 scoped Members data | 200 data / page node 403 | `d884d326-6b06-45e6-89d4-254ab07c2aec` |
| 21:02:11.758 scoped invitation directory | 403 | `2aa6b3da-e52b-4832-bd0c-1afee4c7602c` |
| 21:02:11.766 scoped full organization | 403 | `029bce7c-e140-4afc-8ee1-ca684e55b199` |
| 21:02:11.774 scoped member-role POST | 403 JSON `type:error` | `bb7fba7a-48cd-4d32-8885-22ee735cf0ca` |
| 21:02:47.237 nonmember Members document | 403 HTML | `b97a2b03-5fc2-4edb-967a-bed805f42e80` |
| 21:02:47.258 nonmember Members data | 200 data / nodes 403/403 | `856f2796-bef6-4d6a-b98a-d8400faefcca` |
| 21:02:47.270 nonmember invitation directory | 403 | `4fa2a135-2f81-4025-8afe-341002a24d35` |
| 21:02:47.280 nonmember full organization | 403 | `f663622f-0976-4808-b5aa-eb9f6be3f6f5` |
| 21:02:47.291 nonmember member-role POST | 403 JSON `type:error` | `b690fee8-780b-408c-9e31-94735d1eab53` |
| 21:02:49.087 owner Members reload | 200; QA role participant, member count 12 | `ed69718f-1882-486e-8cf6-24235be40c4b` |

No application bug established in the executed cases. Absence of a nonsecret transport-readiness
boolean is a safety/readiness observation, not a claimed email-delivery defect. No invitation
mutation guards were runtime-tested by invoking provider-enabled create/resend commands.

Helper limits: initial preservation regex omitted the colon in `access: 0`, producing false; the
corrected read confirms zero. Initial accepted-row check was case-sensitive `Accepted`; real UI is
lowercase `accepted`, subsequently recorded with redacted row text. These were observation mistakes,
not app failures. Neither caused a mutation/retry. The negative command response is HTTP 403 and
`type:error`; no separate numeric serialized `status` field was captured or invented.

## Preservation, handoff and next dependency

Normal owner login restored **`themis_user_1`**, live CLI status succeeds, final documents **English**.
Owner Members reload retains **12 members**, scoped-QA **participant**, accepted invitation history
unchanged. No invitation was sent, resent, copied, opened, accepted, declined or revoked. No temporary
grant was created; final Access read confirms **0 scoped grants**, zero Revoke buttons.

Final real flow inventory retains both active QA single-select cards at **steps 2/3** with their
trusted IDs unchanged. Existing archived C remains **Archived, 2 recorded answers, First 2 /
Second 0 / blank 0**. No participant vote/answer/content/card/lifecycle mutation. Private preservation
artifacts: `final-flow.json`, `final-archived.json`, `final-grants-confirmed.json`.

CLI reports **Browser closed**; final Root5184 `/__dev/users` health **HTTP 200**. Server **left UP**.
**Root5184 normal browser/saved-auth/CLI and canonical documentation writer ownership RELEASED.**
Saved owner authentication retained. No operations on other worktrees/5173/5183. Only normal
development-session audit changes; no membership/global policy changes, new app stack or commits.
No app UI copy/source changed, so no translation/source check workflow or suite was run here.

**Concrete future local-delivery extension (recommendation only, not implemented):** extend the
existing `AuthEmailService` factory in `src/lib/server/auth-email.ts` with an explicitly selected,
dev-only local sink that implements `sendOrganizationInvitation` without network delivery or URL
logging. Keep `src/lib/server/auth.ts`'s existing sender callback. Expose only nonsecret transport
readiness from the Members server load (`.../admin/members/+page.server.ts`); retrieve captured mail
through an owner-only local dev view/storage, never public logs. Then use fresh verified QA fixtures
to run 02-11–20. A mocked callback alone is not delivery proof.

Parent can advance to **03** without stalling 01–23 on email. Resume precisely the blocked cases
when local capture and new explicitly approved QA role/member fixtures are available.

## Follow-up — one bounded local invitation-to-decline flow

**2026-10-18, Root http://localhost:5184 only. Separate follow-up: 5 PASS / 0 FAIL /
0 BLOCKED within this five-case scope.** Main flow 21:36:05–21:36:53 UTC; preservation
reads continued afterward. The original **10 PASS / 0 FAIL / 10 BLOCKED DEPENDENCY** run above
is retained unchanged as history, not summed with this run or silently rewritten. This closes the
local producer/consumer uncertainty for this one invitation and exercises fresh creation/decline
(previously blocked 02-11/02-14), **not full ticket 02 or all 23**. Acceptance, resend, revocation,
signup/verification, elapsed expiry and the positive role/member matrix remain unexecuted here.
The independently reviewed 29 pure cases are not application cases in these counts.

### Safety gate and method

Before submission, the normal saved owner session's actual `/__dev/mail` returned **HTTP 200**,
`mode: local-only`, `Cache-Control: private, no-store`, own count 0. A fresh same-session gate
was repeated immediately before the one successful submit. Independently inspected current auth
factory selection, the shared static-dev/exact-development-flag predicate, GET guards, and hook
request-bound `createAuth` call. The activated lazy branch chooses the local service instead of
calling the original provider factory. The local sender has no network/log/external fallback;
invalid origin rejects. No secret presence/configuration was read, and no provider permission or
external deliverability is inferred.

Used existing Node 24.22.0, installed tsx and `scripts/dev-cli.ts` with Root5184 explicitly selected;
no package-manager wrapper, source fix, SQL/admin access, credential/manual auth-state read,
provider/worker/queue operation, new app stack, SDK/harness, suite, or commit. Canonical recipient
identity came privately from actual `/__dev/users`; this existing verified permanent fake fixture
had zero memberships. UI email fill and the real enabled participant submit control drove exactly
one new invitation; no direct create API substitute or old capability was used. Normal saved-auth
login switched to the intended recipient. Capability navigation was private through that same
CLI-owned browser. No accept/resend/revoke/signup/reset action was invoked.

Private evidence: **`.dev/acceptance-02-mail-followup/`**, verified directory **0700**, every file
**0600**, owner-only from creation. Recipient, raw mail/copy, capability and request output remain
private. Public invitation fingerprint only: **`81139b4ba4e83303`** (SHA-256 capability prefix).

| ID | Actual application observation | Result | Private evidence |
| --- | --- | --- | --- |
| 02-F01 | Owner Members UI creates one participant invitation after positive local-only gate; UI reports updated, pending row and fresh link; inventory grows 1→2 | PASS | `fresh-send-gate.private.txt`, `single-send-click.private.txt`, `owner-new.json` |
| 02-F02 | Intended recipient's own GET is HTTP 200/private-no-store/local-only and contains exactly one newly timestamped organization-invitation; recipient matches; all five copy fields nonempty and copy names organization; captured capability exactly equals owner fresh link | PASS | `recipient-mail.json`, `captured.json`, `fingerprint.json`, `audit.json` |
| 02-F03 | Actual captured link renders intended demdis.sk consent with Participant (no administration access), expiry 48 hours after creation, explicit organization membership/not ambassador/not scoped grant disclosure, separate accept/decline controls | PASS | `consent-read.private.txt`; capability-open output private |
| 02-F04 | Recipient explicitly clicks Decline once, sees declined with no accept button; fresh owner Members document shows new declined row, old accepted row retained, total 2 invitations/12 members; recipient still verified with no memberships | PASS | `recipient-final.json`, `owner-final.json` |
| 02-F05 | Recipient query for another inbox returns identical own messages; owner's own inbox stays empty and lacks recipient message; owner query using recipient address still returns identical empty own inbox, both HTTP 200 | PASS | `recipient-query-isolation.private.txt`, `owner-final.json` |

### HTTP and bounded request correlation

Actual mail API status/body fields are separately observed, not inferred from UI. Actual mutation
HTTP statuses below come from unified request logs; raw remote/action envelopes were **not separately
inspected** and no serialized success/status field is invented. Mutation success is corroborated by
canonical UI, captured mail and fresh owner reload. Consent document was actual HTTP 200.

| Operation | HTTP | Request ID |
| --- | --- | --- |
| Owner create via Members | 200 | `871ee3e1-829e-4c08-bd6c-b357224529db` |
| Recipient own capture GET | 200 | `ec999293-e1fa-45d3-87b3-27afc1271908` |
| Recipient other-inbox query | 200 | `4a3a837d-41d6-4c5c-9873-5a0c3691eac9` |
| Captured consent document | 200 | `33ed9143-d793-4a7b-bad6-33089bcf7adf` |
| Explicit decline POST | 200 | `40a3c604-a399-4348-af4a-69688267f404` |
| Fresh owner Members document | 200 | `97c32352-b098-4f35-ae2c-43987bfb571e` |
| Owner own inbox / recipient-query inbox | 200 / 200 | `c596de7b-d471-4c4c-89aa-f37496b3399f` / `70f109fe-98cf-4e9e-b995-eab866fb4985` |

Bounded normal unified CLI extraction from successful submit through 21:38:05Z: **31 records,
25 server / 6 client / 0 runtime**, zero observed HTTP 500+ or warn/error-level records. Not a
whole-session/global warning certification. Safe route-template IDs are in `safe-log-summary.json`;
no raw response body is included in this report.

Observation-tool corrections, not app bugs: first CLI text selector reported element not found
before any submit; semantic DOM button selection then submitted once. Initial preservation helper
used the C alias as part of the UUID and the wrong route, causing 303→404; canonical original
flow-detail route then returned 200 with intact history. Initial step ancestor and asynchronous
ambassador readiness checks were too narrow/early; corrected DOM ancestor read and text readiness
confirmed preservation. None caused a second invitation, decline or fixture mutation. No application
bug or remaining blocker was established within these five cases.

### Final preservation and release

Saved owner **themis_user_1**, live CLI status succeeds; English retained. Card Demo User remains
verified with **no membership**. Fresh owner Members retains **12 members**, scoped QA role
**participant**, previous accepted invitation unchanged. Access grants **0**, no Revoke controls.
Normal owner Ambassadors UI after readiness confirms Round2 Scoped Verification's **pre-existing
Active assignment**, retained, not newly created or removed. The two original active question-card
IDs remain at **steps 2/3**. Archived C remains **Archived / 2 answers / First 2 / Second 0 /
blank 0**. No role/grant/assignment/card/answer/content/lifecycle mutation outside the single
organization invitation's create→decline transition.

**Intentionally retained:** ONE newly declined QA invitation and its durable audit/history,
fingerprint **`81139b4ba4e83303`**. No deletion or old accepted-invitation reuse. Browser **CLOSED**;
final Root `/__dev/users` health **HTTP 200**, server **UP**. Saved owner auth retained.
**All Root5184 normal browser/auth/CLI and canonical documentation ownership RELEASED.**
Ticket 03 docs/counts and its separate pending counter-fix review are untouched. No source/UI copy
changed in this follow-up; no translation or source suite was run. Actual local capture is verified
for this bounded flow, not persistence across restarts or provider delivery.

## Core lifecycle follow-up — new QA identity, 2026-10-18

**Separate run: 12 PASS / 0 FAIL / 1 BLOCKED DEPENDENCY**, Root5184 only, approximately
21:49–21:58 UTC. No arithmetic join with original10/10blocked or separate5smokePASS. First the
03 counter/safety post-fix run passed; only then were new02 actions performed. No04 work.

### Root bootstrap, identity and local-delivery safety

Read actual signup server load/action and normal-login bootstrap behavior. An authenticated signup
data request returned a **redirect envelope**, so was correctly treated as **unknown**, not false.
After normal CLI auth clear/open of the real signup page, canonical data GET was **HTTP200 /
type:data / `isInitialSetup:false`**. That exact false gate was repeated immediately before signup.
A fresh authenticated owner mail preflight returned **HTTP200 / local-only / private,no-store**
before leaving owner auth for signup; owner create/resend phases independently rechecked local mail.
Current request-bound auth factory/shared predicate still select the reviewed dev-only service;
no configuration/secret presence or external sender was inspected or invoked.

Created **ONE** clearly QA-labeled disposable identity through the actual Signup UI. Unique `.invalid`
email and strong generated password were written directly into the existing private0600 fixture file
**`.dev/acceptance-02-mail-followup/new-qa.json`**, never public arguments/output. Safe user ID:
**`43sIxi8tY7HJpCcJlca8zgMZfM7FIdkG`**; alias **new-lifecycle-QA**. Actual development Users initially
showed **platform user / email unverified / permanent / zero memberships**, not platform admin/root.
No existing account's credentials changed; no root ownership change was attempted.

Used legitimate development login **only to read this unverified new user's own inbox**. Actual GET
captured one newly timestamped verification message with nonempty copy. Followed that real capability
privately through the owned browser; actual verification GET302 and subsequent session GET200 showed
the correct now-verified nonanonymous identity. Then cleared that development state and performed
**normal email+password UI login**, with explicit Account redirect and actual verified session proof.
Later recipient journeys and role checks used fresh normal password UI sessions, not development
login masquerading as password auth. Initial verification was followed while the mailbox dev session
existed: **automatic sign-in continuity was not independently isolated from that pre-existing
session**, so it is not claimed as a separate auto-sign-in regression PASS. Verification itself and
normal verified password login are actual runtime observations.

No package manager/new harness/app stack, SQL/admin/credentials/config read, manual auth JSON read,
provider/worker/queue, password reset, source fix or commit. Extended the already established private
CLI/browser helper rather than introducing another auth/browser stack. Artifacts remain in the
existing **0700 directory, all files0600**. No capability/recipient/password/invitation ID is public.

### Actual cases

| ID | Expected and actual runtime result | Result / private evidence |
| --- | --- | --- |
| 02-L01 | Actual signup data bootstrap flag false; normal Signup UI creates exactly one new QA platform-user identity, unverified/no memberships | PASS — `b-bootstrap-preflight.json`, `b-new-user-state.private.txt`, `new-qa.json` private |
| 02-L02 | New user's own local verification capture, real capability verification, verified session and subsequent normal password UI login work | PASS — `b-verification-inbox.json`, `b-verification-message.json`, `b-verified-session.json`, `b-normal-session-*.private.txt` |
| 02-L03 | Owner UI creates first participant invitation to new verified QA; actual own recipient inbox captures one invitation and capability matches fresh owner inventory | PASS — `b-inventory-first.json`, `b-own-inbox-first.json` |
| 02-L04 | Wrong existing Card Demo recipient opens fresh invitation: clear unavailable/belongs-to-another-account page, no Accept control, no membership acquired | PASS — actual document **HTTP200**, data **HTTP200/type:data**, **not403**; `b-wrong-result.json`, final identities |
| 02-L05 | Owner live Resend invokes actual local mail again; recipient inbox grows1→2, **same live invitation/link**, expiry increases and is48h from latest mail timestamp (within5s) | PASS — `b-inventory-first.json` vs `b-inventory-resent.json`, `b-own-inbox-resent.json`; policy allows same live URL, no false invalidation expectation |
| 02-L06 | Owner Revoke persists canonical API **canceled**; fresh recipient old capability document/data200 unavailable/no Accept, own organization list still empty | PASS — `b-inventory-revoked.json`, `b-cap-state-revoked.json`, `b-membership-after-revoke.json` |
| 02-L07 | Owner fresh invitation after canceled creates different pending invitation, own recipient inbox grows2→3, actual latest captured capability matches; explicit Accept succeeds, fresh owner inventory accepted and member list13/new participant; recipient Account lists demdis | PASS — `b-inventory-second.json`, `b-own-inbox-second.json`, `b-accepted-state.private.txt`, `b-inventory-accepted.json`, `b-owner-proof-accepted.json`, `b-membership-accepted.json` |
| 02-L08 | Acceptance creates only intended membership: new participant overview assigned conversations0/no RecentB; B/F/Members document403, data200/type:data/error403; no implicit scoped grant or ambassador assignment | PASS — `b-participant-boundaries.json`, `b-participant-overview.json`, final Access0 and owner Ambassadors new-QA-absent |
| 02-L09 | Owner normal Members participant→admin persists; fresh normal QA session Members document/data200, invite and role controls present, owner rows noneditable | PASS — `b-role-persisted-admin.private.txt`, `b-role-check-admin.json` |
| 02-L10 | Owner admin→viewer persists; fresh normal QA session Members document403/data200/type:data/error403, no invite/role controls | PASS — `b-role-check-viewer.json` |
| 02-L11 | Owner viewer→moderator persists; fresh normal QA session same Members403/data200/error403 restriction, no invite/role controls | PASS — `b-role-check-moderator.json` |
| 02-L12 | Owner moderator→exact participant persists; fresh QA participant Members denial remains; canonical owner reload and independent Users show platform user, verified, exactly one demdis participant membership | PASS — `b-owner-proof-final.json`, `b-role-check-participant.json`, `b-final-fixtures.json` |
| 02-L13 | Actual elapsed48h expiry rejects use | BLOCKED DEPENDENCY — no authorized expired QA fixture; no global clock/DB edit or waiting48h |

These are scoped runtime cases, not proof of every admin/viewer/moderator mutation permission.
Current original-case mapping: fresh create02-11, existing verified accept02-12, actual signup and
verification/new-recipient accept portion02-13, live resend portion02-16, revoke02-17, bounded
Members role matrix02-18, successful role-save02-19 and membership/no-implicit-access/wrong-recipient
portion02-20 now have runtime evidence. Decline02-14 remains the separate earlier smoke. **Still
not closed:** elapsed expiry02-15; **expired** resend/replacement/old-expired-link semantics; signup
started from an already-received invitation and its exact return-path continuity; isolated automatic
sign-in after verification; exhaustive role/mutation matrix. No new fixture/provider dependency is
claimed for flows that actually passed. No real Resend deliverability or restart persistence claim.

### HTTP/envelopes and bounded logs

Actual mail responses were200/local-only; signup page data bootstrap flag false came from the real
`type:data` payload. Wrong-recipient and revoked capabilities intentionally render unavailable with
**HTTP200**, actual data **HTTP200/type:data**, not an invented403/410. New participant and viewer/
moderator Members denials are actual document403 but data outer200 with serialized error-node403.
Normal login action logs showHTTP200; this is not misclassified as failed login or invented303.
Successful normal login is proved by actual Account destination and verified session. Mutation
remote/action envelopes were not independently retained; outer200 alone is never the success proof.
Fresh canonical states, mail, normal recipient session and owner reload provide that proof.

| Operation | Actual logged HTTP | Safe request ID |
| --- | --- | --- |
| Signup UI POST | 200 | `01509a87-6b6c-40b5-b792-263b1c112ebe` |
| Actual verification capability GET | 302 | `a82b989a-543f-4f29-bd72-d05acb41866a` |
| First owner invitation | 200 | `0109085d-5381-4998-b474-1edf45787542` |
| Verified normal login example | 200 | `ac188fee-290a-4da1-85be-557a5e6f85c5` |
| Live resend | 200 | `bf1793b0-14fd-4000-afc8-162ce0c809f2` |
| Revoke | 200 | `66db5dd0-4201-4a96-bba3-409f86f8e7dd` |
| Fresh invitation after revoke | 200 | `390f58cf-896e-4d95-b36c-45e54a30f3ec` |
| Explicit Accept | 200 | `d9f2ae7f-f238-4325-8cbb-3eff8379a1c8` |
| New-QA role admin / viewer | 200 / 200 | `6b1b5300-5e4b-45f6-bcc3-9855717e7dda` / `1d8651aa-b022-4f08-b007-6d170e3d0745` |
| New-QA role moderator / restored participant | 200 / 200 | `e03da8b4-28db-4ec8-aa70-e834eec70a27` / `9fab7256-55c7-40df-8e75-7d236d80f66b` |

Combined continuation CLI window (03 counter then02, through final preservation): **326 records,
253 server / 73 client / 0 runtime**, cap600, zero observedHTTP500+ or warn/error-level records.
This is bounded, not a global warning certification. Safe operation IDs in
`continuation-operation-ids.json`; raw private captures never included in public evidence.

Observation corrections, not app failures: authenticated signup data redirects, so only the later
unauthenticated actual false flag authorized signup. Early normal-login fills raced hydration,
clearing email before submission; browser validity observation showed email empty/invalid and no
login POST. Explicit network-idle readiness resolved observation before successful normal login.
One early Resend lookup used the wrong literal button label and emitted no command. One early
Revoke click before hydration emitted **no POST**, inventory stayedpending and old link was still
valid; after UI readiness the sole actual Revoke POST succeeded, canceled persisted and old link
became unavailable. These were not counted as extra cases or application failures. Final history
helper searched English literal canceled, while UI uses its localized status label; canonical API
correctly records canceled1. No source workaround or additional invitation beyond the authorized
two lifecycle creations was performed. No application bug established in these executed cases.

### Retained fixtures, preservation and release

Intentional new fixture: **new-lifecycle-QA**, user **`43sIxi8tY7HJpCcJlca8zgMZfM7FIdkG`**,
**verified / platform user / permanent / demdis participant**, exactly one membership. Private
credentials reference only: `new-qa.json`. **13 organization members** is the expected retained
baseline, not12. New invitation history: **one canceled, one accepted**; latest current pending0.
Original accepted invitation and prior smoke's declined invitation
(fingerprint **`81139b4ba4e83303`**) remain untouched. Final overall inventory4: accepted2,
declined1, canceled1. Do not delete these audit/history records or recycle their capabilities.

Independent Users confirms **Card Demo User no memberships**, Round2 Scoped exact **participant**,
new QA exact participant/platform user/verified. Fully loaded Access **grants0 / no Revoke controls**.
Owner Ambassadors confirms original Round2 Scoped **Active assignment** and **no new QA assignment**.
Both retained active card IDs at **steps2/3**; archived C **Archived / answers2 / First2 / Second0 /
blank0**, unchanged. No content/answer/card/lifecycle mutation. Owner Themis/English restored; live
CLI status succeeds; browser **CLOSED**, final Root5184 health **HTTP200**, server **UP**.
**All normal Root5184 browser/auth/CLI and canonical documentation ownership RELEASED.**
No04 work, no all23/suite/build sign-off. Parent owns next handoff; do not stall all23 on unexecuted
expiry/remaining onboarding subpaths.