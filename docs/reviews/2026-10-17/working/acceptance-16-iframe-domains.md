# REALAPP16 — required, normalized, exact iframe domains

## Disposition

**8 PASS / 0 FAIL / 2 BLOCKED — bounded actual domain-configuration/server evidence; parent accepted bounded evidence; CURRENT PARTIAL.**
This is not mounted cross-origin security, legacy compatibility, full ticket/implementation acceptance,
or a ticket17 completion claim. Normal Root `http://localhost:5184` only. No application source fix.
Ticket15's actual10/0/0 is now recorded as **parent accepted within functional scope** in its report,
ticket and the canonical matrix; its history, upload/no-JS/speech/full-suite limits remain intact.
Ticket14's parent-accepted functional scope and unexecuted20 PG/mounted-vote cases are unchanged.
06–12 result dependencies and the OneShot/new-dataset proposal remain **UNAPPROVED**.

Read AGENTS, development, access-control, frontend, conversation-administration, logging, iframe
specification/security guidance, browser skill, full16/17 tickets, canonical matrix and actual15
cases. The older proposed iframe specification describes wildcard/organization-policy capabilities;
**ticket16 and current conversation-mode implementation govern these new records**, not those legacy
options. Historical focused tests/E2E authoring are not fresh runtime PASS cases and are not summed.

## Traced owning boundaries before requests

- Administration is an actual ordinary HTML form path, **not an admin remote function**:
  `settings/distribution/+page.svelte` → named `create`/`update` actions in `+page.server.ts` →
  `createRequestOrganizationsContext(event)` → conversation-embeds repository and request-bound
  authorization. Trusted organization and conversation are resolved from route slugs; repository
  `conversation:publish` checks and organization/conversation predicates own reads and mutations.
- The action requires an explicitly selected active source, normalizes `originRules` with
  `normalizePlacementOrigins(parseOriginLines(...))`, and rejects invalid domains before calling
  `createPlacement`. The repository repeats origin/reference validation before its row/event
  transaction. No empty/unrestricted or wildcard fallback exists for new conversation-mode records.
- **Source model is intentionally organization-owned and reusable**, not conversation-owned and not
  domain-bound. Sources have name/slug/status/note/tags, no website-fetch or source-domain policy.
  The selected source is explicit; no automatic own-source fallback was assumed. The iframe itself
  remains trusted organization+conversation scoped. The authorized QA website designation is a fixed
  label/note with reserved `.test` host, not an invented source type or unsupported domain relation.
- Source setup: normal `/o/demdis/admin/sources/new` form → request context →
  organization-sources `create`, permission check, validation and transaction including typed events.
  Inspected save is validation/storage only: **no website navigation/fetch/metadata generation,
  provider, email, worker or queue action**.
- Actual frame GET resolves active conversation/placement through participant-conversation-embeds
  `resolveFramePolicy`; selected source is resolved in the trusted organization. Conversation-mode
  exact origins become effective CSP `frame-ancestors`; private/no-store and no conflicting XFO.
  Frame GET deliberately does not use a supplied HTTP Origin as its sole parent authorization.
- Participant remote path, inspected but **not invoked**: `embed.remote.ts` →
  `conversation-embed-runtime` → participant repository `resolvePlacement(origin)` checks exact policy
  before participant/credential work. Frame fragment and initialization validate exact parent origin,
  event source, protocol, locator and instance; outgoing targetOrigin is exact. Successful initialize
  can create a participant/credential, so it was not used as a supposedly read-only domain probe.

## Authorized setup and retained fixtures

Only B: `/o/demdis/admin/conversations/ui-verification-2026-10-17-disposable`.
Targeted distribution preflight returned **0 placements /164 source choices /0 legacy placements**.
One QA-like existing source was not clearly the authorized own-website fixture; it was not edited or
repurposed. No organization-source/conversation sweep or individual reads of164 sources occurred.
Normal source-list navigation after Save is application behavior, not a bulk verification sweep.

Created **exactly1 source and2 iframes**, all through genuine normal UI; no other creation:

| Record | Safe technical ID | Final retained state |
| --- | --- | --- |
| Explicit QA own website source | `9ed839b3-11cb-4446-a844-a1a6a4795f55` | Active; fixed QA16 label/note, reserved `qa16.example.test`, tags qa16/website; no external request |
| QA16 apex iframe | `f9197dea-95dd-466c-abfd-0557f7f47b1b` | Active, conversation authorization mode, explicit source above, exact `https://qa16.example.test` |
| QA16 apex and subdomain iframe | `706bf2c5-945e-43de-a457-4022cabe7224` | Active, conversation authorization mode, same explicit reusable source, exact apex plus `https://www.qa16.example.test` |

No kind/report-readiness selector exists on this actual iframe form; the path is voting. Short fixed
QA descriptions were supplied as setup. Blank-description, source-edit/attribution lifecycle and
other17 acceptance cases were **not** claimed. Capabilities/locators/snippets remain private.
Retain both new records active for17/22/23. No disable/delete/rotation or legacy edit occurred.

## Current actual cases

| Case | Expected | Actual | Result |
| --- | --- | --- | --- |
|16-01 Missing domains, normal UI|Creation must require a nonempty domain list.|Selected the explicit QA source, supplied the fixed description, left domains empty and clicked the ordinary Create iframe submit. Actual textarea `required`, `valueMissing` and `:invalid`; **0 POSTs**. This is client-blocked native validation, not a server400.|**PASS**|
|16-02 Bare → equivalent HTTPS|Bare input and equivalent HTTPS must yield the same canonical origins, without changing identity/attribution.|Normal creation from `qa16.example.test` produced exact HTTPS array; normal edit to `https://qa16.example.test` returned303 and a fresh canonical read has the **identical array**. ID, locator, source, description, mode, host/channel, status, generation and createdAt unchanged; update timestamp/audit naturally advance.|**PASS**|
|16-03 Explicit apex + subdomain|Both exact domains must be representable without a wildcard.|Second normal iframe creation from two bare lines produced the sorted two-entry HTTPS array. Same source is legitimately reusable under the actual model. Source/iframe active and conversation mode; genuine POST303 and fresh canonical inventory.|**PASS**|
|16-04 Iframe wording|required-domain authoring must use iframe terminology.|Mounted actual page has2 exact Iframes headings,1 Create iframe heading, ordinary Create iframe action and required-domain textarea. No client-wide localization/all-label certification claimed.|**PASS — bounded English surface**|
|16-05 Crafted empty list|Server must reject even when native required validation is bypassed.|Replayed the captured legitimate normal create payload with **only originRules value changed to empty**, ordinary same-origin credentials/headers and JSON action negotiation. Actual **HTTP200 / failure envelope status400 / invalid-origin-policy**. Fresh complete distribution inventory equals before.|**PASS — actual server**|
|16-06 Crafted wildcard|New conversation iframe must not gain wildcard policy.|Same captured payload, only domains changed to `https://*.qa16.example.test`. Actual **HTTP200 / failure400 / invalid-origin-policy**; complete canonical distribution inventory unchanged.|**PASS — actual server**|
|16-07 Crafted malformed origin|A path-bearing value must not become an unrestricted/repaired policy.|Same captured payload, only domains changed to `https://qa16.example.test/path`. Actual **HTTP200 / failure400 / invalid-origin-policy**; complete canonical distribution inventory unchanged. No extra policy for ports/explicit HTTP was invented.|**PASS — actual server**|
|16-08 Actual frame/header exact policies|Actual serving boundary must emit only the exact permitted HTTPS entries, neither implied apex/subdomain nor wildcard.|Real Root frame GET200 for apex-only emits exactly `frame-ancestors https://qa16.example.test`. Second iframe emits exactly both HTTPS entries. Temporarily edited **only new second iframe** via normal UI to subdomain-only: frame GET200 emits exactly `frame-ancestors https://www.qa16.example.test`, no apex. Normally restored both domains; final frame200/CSP equals original. No XFO; private/no-store. Both fixture identities/metadata restored apart from expected update timestamp/audit.|**PASS — actual configuration/header, not mounted matching**|
|16-09 Genuine mounted positive → domain-only negative|A genuine permitted parent must mount first, then changing only parent origin must demonstrate denial.|No authorized HTTPS parent fixture is available. Only Root HTTP5184 and nonresolving `.test` destinations are permitted; HTTPS origin entries cannot be exercised by inventing a localhost HTTP exception. No external navigation, TLS host/proxy/hosts/trust/security change, fake parent/DOM/network, test endpoint or initialization/credential side effect was attempted. Defer genuine positive/negative transport to23 or explicit HTTPS-fixture setup permission.|**BLOCKED — precise fixture boundary**|
|16-10 Existing legacy compatibility|Known B QA legacy records must remain compatible without broadening.|B's normal canonical placement inventory contains **no legacy record**. No artificial NULL/unrestricted record, retroactive legacy edit, SQL or other-conversation search. Disable/old-snippet compatibility is unexecuted, not universal green.|**BLOCKED — no trusted legacy fixture**|

**Crucial distinction for16-08/09:** a crafted local HTTP-client GET with allowed apex Origin returned
200. Changing **only that header** to the unlisted subdomain also returned200 with the **same exact
apex-only CSP**. This is expected for a frame policy document, not an actual request-origin rejection.
It proves the real served restriction, **not** a successful cross-origin parent/handshake or a mounted
domain denial. The browser cannot forge Origin; no browser-origin forgery was attempted. No series
of missing-token/handshake failures was misreported as domain enforcement. No participant remote
initialization/state/submission, credential issuance, vote or answer occurred.

For crafted validation, unchanged complete inventory is actual application proof. Source inspection
establishes action rejection before repository row/event transaction; an independent durable-event
ledger count was **not** available/claimed through SQL. These are not HTTP4xx transport responses.

## Exact mutations and safe request correlation

Nine actual configuration POSTs, in order. Source creation's303 was correlated from normal logs;
its immediate attempted redirect-body read was unsupported by Playwright, so no response body was
assumed and **no creation retry** occurred. Fresh canonical source ID/count qualified the one write.

| Operation | Actual HTTP | Server request ID |
| --- | --- | --- |
|One normal QA source creation|303|`6194d890-9827-4c35-80c6-fbae37425a6b`|
|One apex iframe creation|303|`c6743a4a-a664-4bd8-bf49-62e0e66ca1a6`|
|One two-domain iframe creation|303|`9c908f80-69f0-4ae1-ab28-55f93928fb55`|
|Apex equivalent HTTPS edit|303|`9d352889-f8b5-4a01-975f-e94ac40fd437`|
|Crafted empty, serialized failure400|200|`a2a14b05-80cf-4c64-a515-460fecfb1bb4`|
|Crafted wildcard, serialized failure400|200|`e5103b8e-d094-4439-866c-5aa20297d152`|
|Crafted path, serialized failure400|200|`2e3977da-abae-4a2a-bcc4-29a90c970faf`|
|Second iframe temporarily subdomain-only|303|`62f99a70-418e-45e3-81b4-470c9f86a439`|
|Second iframe restored explicit both|303|`8302af3b-27dc-4345-b312-72bce459fb03`|

Permission mutation replay was an optional comparison and was **not executed**; no grant was needed
for the bounded domain cases. Actual scoped viewer403/create-edit configuration denial and trusted
foreign-organization source rejection remain unexecuted here; repository authorization/tenant
predicates are **source evidence only**, not a fabricated permission PASS. No unknown source ID was
submitted. Grants remained0 throughout; roles/assignments/auth never changed.

## Final baseline preservation and release

Before writes saved9 complete normal canonical payloads privately: overview, Settings, opinions,
flow, archived C detail, Access, ambassadors, members and distribution. Final comparisons:

- **7 entire non-distribution payloads exactly equal entry:** Settings, opinions, flow, C, Access,
  ambassadors and members. No field normalization/exclusion or array sorting used.
- Overview differs **only** by the new source inserted in its ordered `activeSources` array.
  Removing precisely that added source ID gives complete entry equality, preserving original order.
  Positional diff reported196 paths (one length plus195 shifted fields), not196 mutated records.
- Distribution intentionally changes source choices **164→165**, placement count **0→2**.
  All164 original source choice objects equal entry. The only added source is the ID above.
  Both final iframe configurations, source, locator, description, status, generation and createdAt
  equal their just-created fixtures; expected updatedAt/audit from equivalent/subdomain edits remain.
- Fresh normal organization summary **HTTP200:103 conversations/13 members**. All13 full member
  objects equal entry; existing roles, the QA platform user's one membership, and original Active
  ambassador assignment unchanged. No identity switch or global-role operation.
- All7 opinion objects exact: **2 Published /4 Denied /1 Draft**. Denied
  `773445dc-595b-4ef5-ab2c-d40d0c644ab3` reason/reviewer retained; QA14 long209-character mock Draft
  unchanged. No moderation/statement creation.
- Active unanswered cards `d1b4d3cd-bdd4-45f8-9cb2-c328da0f5669` step2 and
  `b0040e72-b9dc-43a0-9b57-e70f2aa3f356` step3 unchanged. Archived
  `1232556a-b896-4923-a927-65bd366c51c2` full detail/answers exact, First2/Second0/blank0.
  Settings including EN-only/defaulten exact. No report/run/card/vote/answer/account mutation.
- Saved-auth live status exactly equals entry owner status, **Themis1**. Final normal account page
  English; Access has0 Revoke controls; no temporary grants. After final summary read browser was
  again explicitly **CLOSED**, scoped session info active:false. Final Root GET **200 / UP**.
  All source/document/runtime/browser/auth/CLI leases **RELEASED**. No17 started.

Ordinary typed source/iframe events and normal session/read history intentionally remain. This is
**not a globally unchanged database**; source/embed count increases are authorized future fixtures.

## Evidence, diagnostics and limits

Private root `/tmp/juno-realapp16/`, directory0700/files0600 **from creation**, umask077 on every
artifact-writing shell command. Canonical16 report also precreated0600 before content write. Private
CLI stdout **and** stderr captured before allowlisted parsing; no identities/emails/authored text,
capability links/locators/snippets, credentials/config values, raw JSON/errors/stacks or existing
private helper source emitted. Fresh helper used only normal CLI browser attachment; no source
snapshot, isolated app/harness, SDK browser launch, new page/context or E2E execution.

Private artifacts include baseline/final-canonical, original/new fixture records, legitimate create/
update request payloads, per-crafted response envelopes and before/after inventories, equivalent
comparison, frame header captures, subdomain/restoration canonical records, final organization/
auth/closed-session proof, safe POST correlations and complete CLI log captures. Capability-bearing
records stay private and are not copied into this report.

Installed Node24.22 + tsx + `scripts/dev-cli.ts` directly. No shell wrapper/package manager,
5173/5183, service restart/start, SQL/admin/secrets/manual auth JSON/config inspection, external host
navigation, provider/email/Hatchet/worker/queue, source edits, commits/reset. Normal application
configuration loading was left to the application. No full-suite/build/localization rerun; no
user-facing source/copy change requiring translation. Port/explicit-HTTP policy not extended.

**Instrumentation corrections, not product defects:** initial CDP parsing briefly omitted the
websocket path; corrected to attach to the CLI's existing endpoint, with no alternate launch.
Historical `/settings/access` data path yielded two404 preflight reads; corrected to owning `/access`.
Those reads precede writes and are not acceptance failures. Source Save303 redirect-body capture
was unsupported; canonical/log confirmation was used without repeating the write. No500 was blindly
retried. Initial diagnostic connections do not become runtime security PASS cases.

Final bounded unified logs **90 records =74 server /16 client /0 runtime**, below1000 cap;
**2 server warnings**, both those known preflight404s, **0 observed HTTP500+**. Safe warning request
IDs `49213dc5-29f2-400b-92ea-dee35140df5f` and `7912a2a2-2a76-4a69-bd63-9b9d9d80c03f`.
This is not warning-free/global log certification. Final anonymous Root liveness GET follows this
capture. No concrete product defect found in executed bounded cases. Parent accepted the bounded8/0/2 evidence, not full16 acceptance; both mounted HTTPS-parent and legacy-fixture gaps remain. Sequential17 is now expressly authorized; no18 authorization inferred.
