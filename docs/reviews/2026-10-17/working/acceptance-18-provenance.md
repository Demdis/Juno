# REALAPP18 — source/channel provenance across hosted and embedded flows

## Latest disposition

**3 PASS / 0 FAIL / 4 BLOCKED — CURRENT PARTIAL.** Actual hosted-link generation and bounded
navigation evidence only; **not stored-attribution, mounted iframe, full-report-return-to-vote,
numerical reporting, or full-ticket acceptance**. No concrete product defect found in executed cases.
Root `http://localhost:5184` only.19 not started; all ownership released at exit.

Parent accepted17's bounded **8/0/3** evidence, still PARTIAL: trusted foreign/inactive source,
legacy compatibility and mounted attribution remain unexecuted. Corrected pending-parent language
in17's canonical report and ticket without changing counts or gaps.16 remains parent-accepted bounded
**8/0/2**, still PARTIAL;15 functional10/0/0 and14 functional acceptance unchanged. New numerical
fixture/OneShot proposal remains **UNAPPROVED**; notifications are not consent. Historical test
counts are not added to this report's actual cases.

## Policy and owning boundaries — inspected before participant entry

Read AGENTS/development/access-control/conversation-voting/conversation-administration/
conversation-reports/logging/browser guidance, full18 ticket, canonical matrix and16/17 reports.

1. **Documented first touch, not a chosen rule:** `docs/conversation-administration.md:227–294`
   defines organization-owned reusable publisher sources; channel is optional bounded free text,
   not a source, database Channel entity, transport, authorization or source taxonomy. Lines282–285
   specify per-participant/per-conversation first-touch retention, later links not rewriting it.
   `docs/conversation-iframe-voting.md:340–346` applies the same semantics to fixed placement source
   and channel. Every ambassador is a source; the converse is not implied.
2. **Canonical resolver:** `src/lib/server/conversation-participation.ts:61–149` independently
   resolves organization/conversation/access, permanent identity and participant. The browser does
   not choose participant IDs. `participant-conversation.ts:337–384` resolves the active source
   within trusted organization, inserts the conversation attribution **onConflictDoNothing**, then
   reads the existing canonical row. A nullable attribution row can already exist from an earlier
   untracked entry: this implementation does **not** upgrade it on a later meaningful referral.
   Therefore no last-touch or first-meaningful-touch expectation was imposed on the existing actor.
   Document wording “first valid” is not used to assert an overwrite which this implementation
   explicitly prevents; no runtime null-to-source defect is alleged without canonical row evidence.
3. **Hosted generation:** owner Overview's `ConversationLinkBuilder` uses `activeSources` supplied
   by request-bound organization authorization/repository. `conversation-link-builder.svelte` and
   `conversation-link.ts` emit local conversation links from actual chosen source **slug**, optional
   channel, sorted query parameters. No ID/parameter guessing and no publisher-website navigation.
4. **Navigation is not storage:** `conversation-provenance.ts` whitelists source/channel hints,
   drops unrelated query/fragment data and requires a local path. Participant `+page.server.ts`
   resolves canonical participation but returns conversation/state/map, **not the stored attribution
   row**. Actual participant DTO inspected here has **0 sourceId/sourceSlug/channel/firstEnteredAt
   keys**. Its incoming URL cannot certify stored assignment or retention.
5. **Report path:** participant `+page.svelte:280–289` supplies provenance to the results surface;
   report `+page.svelte:30–36` builds the return link from URL hints. Canonical report server load
   still calls participation resolution. This is not the separate read-only report-variant boundary
   in `docs/conversation-reports.md:188–207`. No variant creation/publication was invoked.
6. **Iframe:** existing placement resolution in `participant-conversation-embeds.ts` and
   `conversation-embed-runtime.ts` derives fixed source/channel from trusted placement, separately
   from origin/transport/credentials.17's actual generated-frame resolution evidence is referenced
   nonadditively, not promoted to an initialized participant-attribution PASS.
7. **Statistics:** `docs/conversation-reports.md:320–345,454–461` distinguishes configuration from
   source analytics and excludes source rows without valid votes. Source choice in an Analysis
   filter is not numerical proof.08/17 configuration evidence is not recounted here.

## Actor eligibility and deliberate limits

The preferred **existing verified Card Demo** has no membership. Source inspection established that
normal hosted participation by a permanent account calls `ensureParticipantMembership` before
participant resolution. `src/lib/server/repositories/participant-context.ts:44–67` would create a
participant membership if missing. Doing that would change13 members and exceed this task's
participation/source/exposure-only write scope. **Did not sign in or enter as Card Demo.** No member
creation/removal, promotion, participant reassignment, new account, cookie editing or anonymous reset.

Used only the known verified existing QA platform participant already visited B in06, with its
existing one demdis membership. It is appropriate for navigation/retention limits, **not a fresh
first-touch registration fixture**. Did not use Round2Scoped or disturb its original Active ambassador
association. No safe second existing verified, already-member, fresh-to-B actor was established from
permitted prior evidence; no broad directory/13-member identity search. Two fresh channel registrations
therefore remain unavailable. No passwords or authJSON were inspected.

## Actual PASS cases

| Case | Expected within available scope | Actual | Result |
| --- | --- | --- | --- |
|18-01 Same publisher, separate generated channels|Actual owner sharing UI supports source plus independent free-text channel; no new channel entity or configuration required.|Opened actual **Distribution link** dialog; selected existing source9ed through its searchable chooser and ordinary ArrowDown/Enter. Filled supported channel field with **QA18alpha**, captured actual readonly generated link, then **QA18beta** and captured second link. Both parsed to exact Root5184 origin, same conversation and selected source slug, distinct expected channel values. No configuration POST/source/placement/assignment mutation.|**PASS — actual generated links**|
|18-02 Hosted A entry and actual reload|Generated tracked hosted link is usable and its navigation hints survive real reload without a vote.|Normal saved-auth login as known existing QA participant; actual generated alpha entry, canonical participant data200, actual browser reload, canonical data200. Exact URL retains selected source slug and QA18alpha. No stored-source claim: returned state contains no attribution row.|**PASS — navigation only**|
|18-03 B, Back/Forward and plain canonical entry|Generated beta remains distinct in supported navigation; history and removing hints do not require forged attribution or submitting a card.|Actual generated beta hosted entry/data200. Then same CLI-owned page navigated alpha→beta using origin-validated ordinary location navigation, actual Back→alpha, Forward→beta with URL waits, then ordinary canonical no-query entry/data200. All expected exact URLs match. Existing actor/server policy may retain its earlier source/channel regardless of these URL changes; no overwrite or persistence PASS inferred.|**PASS — navigation only**|

No invented arbitrary source, foreign party/grant ID, manual next state or client-authoritative
attribution was submitted. Both generated links and the plain canonical URL were parsed for **exact
http://localhost:5184 origin before navigation**. No reserved.test/publisher website was visited.

## BLOCKED requirements

| Case | Missing actual proof | Precise gate |
| --- | --- | --- |
|18-04 Same source through hosted and authorized iframe|Initialized mounted participant attribution comparable to hosted source.|No genuine authorized HTTPS parent fixture; iframe initialization/credential issuance explicitly forbidden. Existing exact CSP GET200 and17's trusted source resolution are configuration evidence only. No fabricated Origin, TLS/proxy/hosts/trust/security change or new infrastructure.|
|18-05 Stored first-touch and two distinct channel registrations|Actual canonical source/channel row before/after competing/removed links; fresh A and B registrations separately attributable.|Allowed participant DTO has no stored attribution fields; no permitted normal admin DTO observed exposes the current actor's attribution row. SQL/debug endpoints/new SDK harness are forbidden. Existing QA actor is not fresh; preferred fresh no-member actor would create an out-of-scope membership; no safe second fresh existing member available. URL beta is **not** proof beta replaced alpha, and URL alpha is **not** proof alpha ever became stored source. No numerical channel counts fabricated.|
|18-06 Full report → return to discussion → vote|Actual report-link/return provenance followed by accepted immutable vote snapshot.|On the actual current participant surface after alpha/reload there is **no report anchor**. Source shows report navigation belongs to the results surface; current B lacks trusted ready results. Prior09–12 PREPARING/report:null evidence remains nonadditive; no ready full report asserted. No fabricated report URL used to pretend a clicked link, and no vote/answer/consent/composer command allowed. Hence even a preparation-page return would not satisfy the full path.|
|18-07 Reporting/ambassador utility|Useful numerical source/channel cohort and ambassador statistics based on actual recorded attribution.|No trusted ready B publication and no authorized vote/new numerical fixture. No Run/save/publication/jobs/provider work to manufacture data. Existing QA16 source is **not asserted to belong to an ambassador**; original assignment unchanged. No configuration-filter option masquerades as result/statistics proof.|

## Read-side writes and preservation — not a global unchanged-DB claim

All hosted entries used existing QA participant only. The resolver's normal attribution insert attempt
and voting-state/exposure behavior were allowed; any inherent read-side participation/exposure/session
history is **intentionally retained**, with no SQL cleanup/rollback. Exact underlying row-write counts,
firstEnteredAt and effective stored source/channel are not exposed by the allowed DTO and **not
independently measured**. No fresh source/channel registration is claimed. Membership inventory is
actually unchanged13; no new member was accepted as an incidental side effect.

Fresh entry/exit **all9 complete canonical payload arrays exactly equal**, without field exclusions,
sorting or normalization: Overview, Settings, opinions, flow, archived C, Access, ambassadors, members,
Distribution. In particular:

- Fresh normal organization summary **103 conversations /13 members**.
- Source inventory **165**; all source objects and **3 complete active iframe configurations exact**.
  Existing source9ed; original two descriptions restored as inherited, third blank; fixed channels
  remain blank/null. No source/placement creation, configuration edit, rotation or external navigation.
- All7 opinions exact: **2 Published /4 Denied /1 Draft**. Prior long209-character Draft retained;
  O-draft remains Denied. No statement submission or moderation.
- Cards Astep2/Bcardstep3 remain active/unanswered, C archived with **First2 /Second0 /blank0**;
  complete flow/C answer objects exact. Settings EN-only/defaulten unchanged.
- All member/role/grant/ambassador objects exact; scoped grants **0**, Round2 original Active assignment
  untouched. No grant or assignment commands. Admin Analysis/Explore **not visited**; no workspace edit.
- Saved normal owner identity line equals entry after restoration: **Themis1 /EN**, original viewport
  unchanged (**1280×577**), final HTML language en. CLI-owned browser explicitly **CLOSED**; final Root
  anonymous GET **200 /UP**. All source/runtime/auth/browser/CLI/document ownership **RELEASED**.

## Logs, tooling and safety qualifications

Private captured unified CLI window filtered from18 entry: **61 records /54 server /7 client /
0 runtime**, cap1000 not reached; **0 observed warn/error/fatal /0 observed HTTP500+**. Bounded only,
not global warning/ledger certification. Normal successful hosted/document/data navigation observed;
no malformed action/serialized-error probe or concrete defect/request-ID escalation needed. Complete
normal request IDs/status/method/path correlation retained privately in `request-evidence.json`.

Private captures `/tmp/juno-qa18/`: normal canonical entry/exit DTOs, generated links, actual navigation
and data reads, eligibility/policy-derived limits, owner restoration/liveness, CLI stdout+stderr and
log correlation. All CLI/app/browser execution had shell-level stdout **and** stderr redirection
before execution; child output captured privately too. No transient browser debug endpoint was printed.
Browser close retires its endpoint. No arbitrary runtime identities, bodies, titles, queries or error
stacks emitted in summaries; only explicit enums/numbers/booleans.

**File-mode deviation:** directory was0700 and shell-created CLI/data captures0600 from creation under
umask077. Eight tool-created private helper scripts initially had0644 (inside the0700 directory),
not the requested0600-from-creation. Detected at final mode audit and corrected all to0600. This is
an operational safety deviation, not a product PASS or a claim of perfect creation-mode compliance.
Report was separately precreated0600 before writing. No captured identity/credential data file was
in the eight helper-script exceptions.

**Harness limitations, not product failures:** initial private helper failed dependency resolution
before requests, corrected installed devalue path. First report-link lookup stopped on actual absent
anchor, preserved as18-06 BLOCKED. Initial CLI `browser open` history attempt landed at the initial
blank document because normal `open` reinjects saved browser state; no app-origin redirect defect
inferred. Corrected the navigation-only mechanism to same-page origin-validated location navigation;
actual Back/Forward then passed. All diagnostic errors/debug output remained private; no unsafe
mutation retry, HMR guessing or source fix.

Installed Node24.22 + tsx + `scripts/dev-cli.ts` directly, saved auth/browser/log commands only; no
wrapper/package manager/SQL/admin/secrets/manual authJSON/config-value inspection/source edits/new SDK
browser or private app harness/source capture/services/workers/Hatchet/queues/providers/email/votes/
answers/consent/opinions/report jobs/commits/reset. No full-suite/build/localization rerun: no application
source or user-facing copy change.19 remains NOT RUN; this report does not authorize its execution.
