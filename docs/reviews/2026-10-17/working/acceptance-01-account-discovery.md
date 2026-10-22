# Acceptance 01 — Account organization discovery

## Disposition

**CURRENT REALAPP ACCEPTANCE PASS — parent review accepted the four functional criteria.**
Separate **POSTFIX RETEST: 4 PASS / 0 FAIL / 0 BLOCKED**; original counts remain below.
The formerly failing direct-Access UI case now passes on the real Root5184 application, together
with owner-positive, data-denial and authorized-observer-read checks. No all-23,
full-suite or build sign-off is inferred. Global gates remain pending; ticket 02 proceeds separately.

**Original pass retained as history:** 13 PASS / 1 FAIL / 0 BLOCKED across 14 cases, actual Root
application **http://localhost:5184**, 2026-10-18 **20:34–20:46 UTC**. The original failure and its
artifacts below are not rewritten as a pre-fix success. The other 13 passing cases were **not rerun**
in the narrow post-fix check. Counts are separate runs, not additive unique-case totals.

## POSTFIX RETEST — 2026-10-18, 20:51–20:54 UTC

Parent reviewed/released the source author's independently authorized route-load gate. See
[source handoff](access-page-authorization-fix.md): resolves trusted organization
and conversation through the request-bound repository, then awaits `conversationAccess:manage`.
Backend remote guards were unchanged. The author's **nine Vitest specs remain UNEXECUTED**;
syntax-only checks are not included in these application case counts. This QA owner changed no
application source and ran no suite, harness, snapshot or private E2E attempt.

Reacquired sole Root5184 auth/browser/CLI ownership, confirmed saved `themis_user_1`, English and
zero scoped grants. Used only the existing verified participant QA actor Round2 Scoped Verification
and B. Normal owner member search and default viewer selection created one temporary observer
grant; owner UI confirmed **1**, Read-only observer and Revoke. No other member/directory journey,
prior successful Account flow, participant interaction or remote-negative matrix was repeated.

Private evidence is **`.dev/acceptance-sequential-01-postfix/`**, directory **0700**, files **0600**.

| Fresh case | Expected | Actual observation | Result | Artifact |
| --- | --- | --- | --- | --- |
| PF-01 — owner positive | Owner direct Access remains HTTP 200, with usable assignment and grant-list controls | Owner direct document 200; baseline 0, existing QA candidate found, one viewer grant set through UI, canonical list 1 with Revoke; owner restoration document also 200 and normal revoke works | PASS | `owner-grant-baseline.png`, `owner-finish-grant.json`, `owner-finish-grant-granted.png`, `restore.json` |
| PF-02 — former 01-13 UI failure | Fresh scoped direct Access document rejects without assignment/search UI | **HTTP 403**, `lang=en`; only generic 403 permission text, **0 searchboxes**, no Assign conversation access content | PASS | `scoped.json`, `scoped-denied-document.png` |
| PF-03 — Access data boundary | Actual SvelteKit data request serializes denial, regardless of outer HTTP convention | GET B/access/__data.json **HTTP 200**, top-level `type:data`, Access page node `type:error`, **status 403** | PASS | `scoped.json` |
| PF-04 — observer read retained | Page gate does not remove legitimate conversation read | Same scoped session GET B **HTTP 200**, correct canonical conversation title present | PASS | `scoped.json` |

The displayed generic English error is **“You do not have permission to access this conversation.”**
It comes unchanged from the existing authorization boundary; no localization/new-copy improvement is
claimed. Historical backend search denial from 01-14 stands separately; it was not reproduced, and
there was no observed pre-fix remote/data leak to “repair.”

### Post-fix safe request correlation

No response request-ID header was available; normal unified CLI log correlation uses method,
normalized route and capture time. Remote/data wire paths are in private captures; logs normalize
them to B/access, as in the original pass.

| Actual request / UTC | Outer HTTP / serialized outcome | Safe request ID |
| --- | --- | --- |
| Owner direct GET B/access 20:52:57.795 | 200 HTML, assignment shell present | `7e8c76d1-ad70-401e-85ce-ed87a1f2a304` |
| Owner set-access remote POST 20:54:24.445 | 200, `type:result`; list becomes 1 | `20fccdb2-038e-4066-b6ee-565c3b50afd3` |
| Scoped direct GET B/access 20:54:42.325 | **403 HTML**, no assignment/search controls | `35581b3d-08b5-47fc-884d-d8c793ece719` |
| Scoped GET B/access/__data.json 20:54:43.023 | **200**, data page-node **403** | `c0c107d3-e51b-4be3-91e1-ee34e6950d7d` |
| Scoped authorized GET B 20:54:43.150 | **200 HTML**, canonical title present | `d537e0a8-6035-4c11-b6ea-06c4cd6e26e2` |
| Owner revoke remote POST 20:54:46.932 | 200, `type:result`; list becomes 0 | `77417664-a5b1-4b24-8203-5902c21b7ede` |
| Owner Access reload GET 20:54:47.222 | 200 HTML; persisted grants 0 | `6ead1959-239b-4b98-8380-445f82e62e2b` |
| Final C GET 20:54:47.892 | 200 HTML; archived history preserved | `ac026476-2760-44ec-be55-baf7677e4693` |
| Final flow GET 20:54:48.505 | 200 HTML; two active cards steps 2/3 | `bcbb0dbf-a4a7-4920-b3a2-32e60ffc3247` |

`safe-logs.json` covers **20:50:00–20:55:00Z**, **30 server / 8 client / 0 runtime records**, below the
1000-record/source cap; no observed 500+, warn/error-level or recognized warning-tag records in that
bounded window. This does not erase the original window's warnings or certify general warning
absence. The first helper waited for an inaccessible select label after search and timed out before
any grant submission. Continued against the already visible single candidate, verified its default
`viewer` value, then clicked Set access once; no repeat search or duplicate grant.

### Post-fix restoration and ownership release

`restore.json` and screenshots independently confirm normal owner revoke, **0 scoped grants after
full reload**, owner/English; C still **Archived, 2 answers, First 2 / Second 0 / blank 0**, original
visible rows/timestamps; the two intentional active QA cards remain **steps 2 and 3**, untouched.
No card was archived. Final saved identity was restored by normal CLI login as `themis_user_1`.
CLI returned **Browser closed**; final loopback GET `/__dev/users` **HTTP 200**. **Root5184 left UP.**
Only the necessary temporary grant/revoke and normal development session audit history were added;
no content/global policy/member/invitation/provider/email/worker/SQL change occurred.

**Root5184 browser/auth/CLI and canonical documentation writer ownership RELEASED.** No browser
operations after closure. Parent may review this bounded successful fix retest before advancing;
**02–23 remain NOT RUN**. Historical evidence below remains unchanged.

## Original sequential pass — historical evidence

These are real browser/application requests with genuine development Better Auth sessions, not
component fixtures, mocked responses, DOM edits or test-only APIs. Existing CLI was invoked directly
with Node **24.22.0**, installed `tsx`, `scripts/dev-cli.ts`, existing local binaries and target 5184;
the shell wrapper was avoided because it invokes a package manager. Browser inspection attached to
the same CLI-owned session after `browser open` injected saved authentication. No independent browser
stack was launched.

## Readiness and trusted setup

- **App / database-through-real-SSR:** usable. Account, owner overview, known foreign control,
  disposable flow, archived answer history and Access read successfully. This verifies required
  application read paths, not a direct database/schema audit. Existing local 0022 application is
  historical setup evidence, not a migration executed here.
- **Auth / English / browser / logging:** usable. `/__dev/users` verified identities and memberships;
  normal CLI login/status and the worktree browser worked. Unified log review is bounded below.
- **UI fixtures:** usable; two explicitly authorized dummy single-select cards were created in the
  exact disposable conversation, retained active for later ticket 13, and reloaded at finalization.
- **Not certified/started:** provider/email delivery, Hatchet/shared workers/queues. These are
  feature-specific dependencies, not blockers for Account discovery. Direct Postgres maintenance
  credential approval remains pending and was neither needed nor used.

Verified identities, not inferred roles:

| Identity | Normal dev-tool membership evidence | Use |
| --- | --- | --- |
| `themis_user_1` | demdis owner; Juno Demo participant | Existing saved owner; restored finally |
| `E4Qpv9b2cfk3BopRDgl8L8nD8wEdyPdZ` / Round2 Scoped Verification | demdis participant-only; no linked participant | Existing clearly labeled QA actor; temporary read-only observer grant only for target |
| `XzQjt9vune9k4I6J6s5rnnSjyYbrGLNG` / Card Demo User | No memberships | Existing fake QA identity for conditional Account and denied reads |

Other observed accounts were not switched/mutated. The scoped view rendered an Ambassador link,
but owner Ambassadors inventory showed no accepted assignments; **no ambassador role is inferred**
from that link. This phase proves temporary observer discovery, not ambassador-only acceptance.

Locators used below:

- **B:** `/o/demdis/admin/conversations/ui-verification-2026-10-17-disposable`
  — UI verification canonical final, Open, English; internal description
  `Round2 no-JavaScript progressive POST`.
- **F:** `/o/demdis/admin/conversations/round2-unassigned-control-disposable`
  — existing Draft, owner GET 200 before scoped denial. This is a valid existing foreign-to-grant
  control, not an invalid UUID or guessed missing resource. Read only; never mutated.
- **C:** `1232556a-b896-4923-a927-65bd366c51c2`, archived existing single-select under B.

## Original acceptance cases — historical 13 PASS / 1 FAIL

Artifact stems below refer to private `.dev/acceptance-sequential-01/`; JSON records include actual
paths, timestamps, text and, for journey/probe captures, HTTP/envelope details. Matching PNGs exist
for document/journey stems. These counts exclude setup and preservation checks.

| Case | Expected | Observed | Result | Artifact references |
| --- | --- | --- | --- | --- |
| 01-01 | Owner Account lists own memberships without inventing workspace rights | demdis Open workspace; Juno Demo labeled Member · No workspace access | PASS | `users.json`, `owner-account.json` |
| 01-02 | Owner can enter authorized workspace through Account | Actual Open workspace click reaches `/o/demdis/admin`; owner overview and existing sidebar present | PASS | `owner-click.json/png`, `owner-overview.json` |
| 01-03 | Existing Account/profile settings remain reachable | Account Edit profile and Settings point to `/account/settings`; actual GET 200 renders existing name/email/settings form | PASS | `owner-account.json`, `owner-settings.json` |
| 01-04 | Scoped QA Account discovers only its organization workspace | demdis only; Open workspace points to `/o/demdis/admin/conversations`; empty participated-conversation list retained | PASS | `scoped-account.json` |
| 01-05 | Scoped destination opens assigned conversation and survives fresh document navigation | Actual Account click → list → exact B; independent subsequent B/list document GETs retain assignment | PASS | `scoped-click.json`, `scoped-conversation.json`, `scoped-conversation-reload.json`, `scoped-list-reload.json` |
| 01-06 | Limited actor receives only authorized list/counts, not organization totals/directory | List All 1/Open 1/Draft 0, only B; direct org overview explicitly scopes counts to shared conversations, 1/Open 1/Draft 0; no Members link/total, create action or unrelated conversation | PASS | `scoped-click.json`, `scoped-list-reload.json`, `scoped-org-entry.json` |
| 01-07 | Valid existing unassigned conversation denies scoped document request | F GET HTTP 403, no foreign title returned; owner had established F HTTP 200 | PASS | `valid-foreign-owner.json`, `scoped-probes.json` |
| 01-08 | Same valid unassigned boundary holds for SvelteKit data request | F `/__data.json` HTTP 200, top-level data envelope with error nodes status 403, Conversation not found; no foreign title | PASS | `scoped-probes.json` |
| 01-09 | Member directory and other organization administration are server-protected | Scoped GET `/o/demdis/admin/members` 403 and `/o/demo/admin` 403 | PASS | `scoped-probes.json`; existing organizations verified in `users.json` |
| 01-10 | User with no memberships retains sensible Account without organizations section | Card Demo User Account and fresh second GET show profile/edit link and empty My conversations; no Your organizations/Open workspace | PASS | `no-membership-account.json`, `no-membership-account-reload.json` |
| 01-11 | No-membership Account settings remain available | Actual `/account/settings` GET 200 renders own profile fields | PASS | `no-membership-settings.json` |
| 01-12 | No-membership actor cannot read known organization/owned/foreign admin resources | demdis overview, members, B, F, B/access and demo admin document GETs 403; B/F data requests HTTP 200 with serialized error nodes 403 | PASS | `no-membership-probes.json` |
| 01-13 | Direct Access navigation should be gated for read-only observer rather than expose assignment UI | B/access document HTTP 200 renders Assign conversation access, searchable assignment shell and misleading count 0 while owner had count 1; Access nav link itself absent | **FAIL** | `scoped-access-direct.json/png`, `granted-access.json`; direct probe also 200 |
| 01-14 | Limited actor must not receive member search data via visible unauthorized shell | Normal search with existing QA name/email yields HTTP 200 remote error envelope status 403, no candidates returned | PASS | `scoped-access-search-denial.json/png` |

01-13 is a **UI/page-gating failure pending parent classification/fix**, not demonstrated directory
data leakage or a backend permission bypass. 01-14 independently proves search denial, not every
mutation boundary. No Access mutation was attempted as the scoped actor. No broad ticket-19 matrix
or inferred analysis/export/report rights are claimed. Profile **read/navigation**, not profile-save,
password/email change or upload, was exercised; real-user profile mutation was outside this phase.

## Request proof and log correlation

Browser responses had no request-ID header. IDs below come from normal unified CLI server logs,
correlated by method/path/time to existing captures. The logger normalizes SvelteKit data and remote
requests to the application route: a route path in logs is **not** proof that a remote request was an
HTML document. Actual wire paths/envelopes come from browser captures. No full parameters, query
values, cookies, capability URLs or credentials are included.

| Existing request / UTC | Actual HTTP and serialized result | Safe log request ID |
| --- | --- | --- |
| Owner Account GET 20:35:03 | 200 HTML; no action envelope | `db3bc597-b1c5-40f3-b00c-b689eb357510` |
| Owner click workspace data GET 20:41:04 | 200, data envelope; logger path `/o/demdis/admin` | `a5fa0121-5f8c-4948-aecc-63a0bf3027fc` |
| Owner F GET 20:41:06 | 200 HTML | `b3ad9271-26bf-445f-81bc-f4c3a0ce3a50` |
| Scoped Account GET 20:42:53 | 200 HTML | `0eb0a8e1-006e-4033-b2ae-5618bd8032c7` |
| Scoped list data GET 20:43:02 | 200, data envelope | `a4e256b9-a69d-42b7-866c-17429817ca10` |
| Scoped B data GET 20:43:03 | 200, data envelope | `9eb8a604-197d-4cfb-b142-53f0a390d925` |
| Scoped Members GET 20:43:27.422 | 403 HTML | `25cea213-fc0e-44a2-928d-1e75d64d1e0e` |
| Scoped F GET 20:43:27.497 | 403 HTML | `609393e5-1165-4e9e-9327-0cf84f035b9e` |
| Scoped F data GET 20:43:27.531 | **200**, data nodes **403** | `a0fad790-c5e9-40ab-a865-a74aaf2e28c7` |
| Scoped B/access document GET 20:43:38.453 | **200 HTML**, unauthorized assignment shell | `364f8cc2-6f90-467f-8f4c-a3b2029f70e1` |
| Scoped search remote GET 20:44:00.895 | **200**, `{type:error,status:403}` | `f4523a8e-613f-46a2-98ac-13a5865454fd` |
| No-membership Account GET 20:44:03.597 | 200 HTML | `f48100e5-65fe-4152-a220-5669c92796c2` |
| No-membership settings GET 20:44:16.677 | 200 HTML | `fb60915f-d58c-4d25-9827-d3af8d92783b` |
| No-membership B GET 20:44:18.772 | 403 HTML | `79af1188-2be0-4263-af07-8f7537d2d429` |
| No-membership B data GET 20:44:18.796 | **200**, data nodes **403** | `a5ef443e-1b93-42b4-83bd-5b3945382797` |
| Owner create card 1 POST B/flow/new 20:40:03 | **303**, native redirect; no JSON action envelope | `c6017160-87cb-48f3-b323-f657d9fcabbd` |
| Owner create card 2 POST B/flow/new 20:40:05 | **303**, native redirect; no JSON action envelope | `144765af-e5ed-407f-84e0-e7973dda5460` |
| Owner grant remote POST 20:41:19 | 200; grant success established by subsequent owner count 1; original helper timed out before saving envelope | `7c2225c2-1717-478d-9810-b8c1f996f7df` |
| Owner revoke remote POST 20:44:34 | **200**, `{type:result}`; count 0 afterward | `5f88f53d-9ce5-4c47-aea1-62798dad24d5` |
| Final C GET 20:46:00 | 200 HTML | `31498b25-793f-45c6-b2c7-d20fd3508c59` |
| Final flow GET 20:46:02 | 200 HTML | `b9f9a0e5-da35-423d-afe3-0b0f66e2c962` |
| Final Access GET 20:46:03.197 | 200 HTML | `c132ba20-bae5-4af4-8728-924a940f23ae` |

Private `safe-server-logs.json` retains the remaining safe request correlations, including all
no-membership negative probes. `safe-log-summary.json` covers **20:34:00–20:46:10Z**: **88 server,
42 client, 8 runtime records**, zero parse errors, each source below the requested 5000-record cap.
No server HTTP 500+ or client error-level event was found. All records have info transport level;
**four runtime records contain `state_referenced_locally` warning tags**, so this is **not** a
warning-free claim. Warning uniqueness, baseline/regression and causation were not established.
Historical unrelated 500s are not resolved by this bounded window.

Helper limitations: initial inspection saved evidence but held its attachment open until command
timeout; the script was corrected to exit without closing the shared browser. First fixture attempt
timed out locating Voting step before submitting; no card was created on that attempt. Grant helper
waited for the wrong Revoke label after the grant had succeeded; independent owner inventory proved
count 1 and the later normal Revoke completed. These are helper limitations, not additional
application failures. No mutation was replayed to obtain a missing envelope.

## Fixtures, final preservation and release

Authorized target baseline was **zero active cards**, C archived with two existing answers, **zero
scoped grants**, owner/English. Normal UI created exactly these two intentionally retained fixtures:

| Trusted ID | Initial full prompt | Initial options, in order | Initial placement |
| --- | --- | --- | --- |
| `d1b4d3cd-bdd4-45f8-9cb2-c328da0f5669` | `QA sequential 2026-10-18 T13 card 1 — dummy question` | `QA 1 Alpha`; `QA 1 Beta` | Fixed, step **2** |
| `b0040e72-b9dc-43a0-9b57-e70f2aa3f356` | `QA sequential 2026-10-18 T13 card 2 — dummy question` | `QA 2 Alpha`; `QA 2 Beta` | Fixed, step **3** |

Both are Single select; optional/default unchecked Answer required and Other controls were not
changed. Creation inputs and success inventory are in `create-fixtures.cjs`, `fixtures.json`,
`fixture-1.png`, `fixture-2.png`, `fixture-inventory.json/png`. Final fresh flow document independently
confirms two active cards, IDs/prompts and persisted **2 then 3** placement. Options were submitted
through UI, not independently recaptured in a later detail view. No participant flow or answers
were entered. Keep these active for later ticket 13; archive through normal UI **only at final
testing cleanup**, not now.

Final preservation checks are setup checks, **not ticket-13 acceptance**:

- `final-archived-C.json/png`: C remains **Archived**, same title, **2 recorded answers**,
  **First 2 / Second 0 / Left blank 0**, both original visible answer rows/timestamps. Screenshot
  visually inspected. C was never edited, unarchived, recreated or deleted.
- `final-two-active.json/png`: two active QA questions at steps **2/3**, C under Archived;
  screenshot visually inspected.
- `final-grants.json/png`: owner, `lang=en`, **Members with conversation-scoped access: 0** after
  normal UI revoke. Saved owner `themis_user_1` independently confirmed with live CLI status.
- CLI returned **Browser closed**. Final loopback GET `/__dev/users` returned **HTTP 200**;
  **Root5184 server left UP**. `cleanup.json` records the explicit handoff state.

**All Root5184 browser/saved-auth/CLI ownership and canonical documentation writer ownership are
RELEASED.** No further browser operations after closure. Saved owner authentication is retained.
Intentional two new active cards and naturally retained create/grant/revoke audit history mean
**the database is not globally unchanged**. No direct SQL, maintenance credentials, source/config
fix, harness/snapshot/clone/suite rerun, package manager, migrations, external email/provider,
worker/queue startup, org/global-role/membership/invitation changes, non-disposable mutation or commit.
Private directory is **0700**, files **0600**; no auth/cookie/environment files were manually read or
copied into evidence. This report and the [living matrix](acceptance-test-matrix.md) are the only
canonical review documents created in this phase.

Historical implementation/test evidence remains separate in
[implementation-progress.md](implementation-progress.md),
[ticket-acceptance-audit.md](ticket-acceptance-audit.md) and earlier runtime reports. No all-23,
complete-suite, production-email, worker-readiness or ticket-01 completion claim follows.
