# REALAPP20 — ambassadors' own-channel management

## Latest disposition

**8 PASS / 0 FAIL / 1 BLOCKED DEPENDENCY — CURRENT PARTIAL.** Existing own-source self-service, two native-clipboard links, bounded hosted navigation and three editorial read-denial checks pass. **Separate stored first-touch attribution is not verified; no full ticket/product/all23/suite acceptance.** No concrete application defect found. Actual normal Root **http://localhost:5184 only**;21 not started.

Parent accepts20's available **8 PASS/0 FAIL/1 BLOCKED** evidence; **CURRENT PARTIAL** remains, not stored-attribution/full-product acceptance. Parent accepted19's **bounded functional10 PASS/0 FAIL/1 BLOCKED** evidence, not final onboarding or export-policy acceptance.19's populated report/export privacy gate remains blocked.16–18 mounted/legacy/stored-attribution gaps remain. Numerical OneShot/new-dataset proposal remains **UNAPPROVED**; task notifications are not consent.

## Existing operations inventory — not a new CRUD commission

The actual assigned ambassador page already provides:

- A source-name caption, a fixed **own source**, and a separate optional free-text channel input.
- Four channel suggestions, a generated readonly link preview, native **Copy link**, Copied feedback and an overall-report link.
- Arbitrary channel strings, bounded to200 characters; **no Channel database entity, saved channel list, channel ID, create/save/edit/delete/enable/disable actions or mutation remote function**. Filling another channel changes the generated URL. Reload clears the transient channel input; that is the existing documented model, not a lost persisted edit.
- No source chooser or organization-wide source controls in this flow. Source enabled/disabled status is separate from a channel string.

**Already implemented:** all above capabilities and assignment/source authorization. **Changed by this task:** documentation/evidence only; no application code/copy fix. Generated **QA20alpha / QA20beta** through the existing UI. **0 new channel rows /0 new source rows /0 new assignments**. No unsupported CRUD was invented. Reversible persisted-channel editing and final ACTIVE channel-row states are **not applicable**, not missing acceptance operations. The original source and assignment remain active; both copied links and their fixed QA channel values are retained privately for21. Input draft persistence across reload is not claimed.

## Owning boundaries traced before runtime

Read AGENTS/development/access-control/conversation-administration/conversation-voting/logging/browser guidance, full20 ticket, canonical matrix and18/19 reports.

- Public ambassador alias redirects to the canonical administration ambassador path. Conversation layout resolves the trusted organization/conversation, checks generic conversation read or the actor's exact Active assignment, and sends ambassador-only users to their own overview rather than granting generic administration rights.
- The ambassador page independently calls request-bound `createRequestAmbassadorRepository(event).getAssignedOverview`. Repository resolves membership from the authenticated user and constrains assignment by **organization + conversation + member + active status**; source is loaded by that trusted assignment's sourceId. No browser-selected sourceId is accepted.
- Page passes only that canonical source to `ConversationLinkBuilder` fixed mode. `buildConversationLink` generates the local conversation path and source slug/channel query; `conversationProvenanceFromUrl` parses the actual copied links. URLs were not reconstructed from guessed query keys.
- Generic source load uses the request-bound source repository/organization source-read permission, separate from ambassador membership. Foreign and unassigned ambassador reads use the same assignment boundary. No ambassador channel mutation API/schema exists to replay.
- Hosted reads independently call `resolveConversationParticipation`, use the existing member/participant and invoke the canonical participant repository. Attribution insert uses `onConflictDoNothing`, then reads the per-participant/per-conversation first-touch row. A later link may retain an earlier channel or nullable attribution by design.

## Actual grouped cases

Counts are functional groups, not one PASS per request.

| Case | Actual evidence | Result |
| --- | --- | --- |
|20-01 Assigned entry/discovery/source ownership|Existing Round2Scoped organization PARTICIPANT, grants0, normal saved-auth login. Public ambassador alias reaches canonical B ambassador200. Canonical source active and different from QA16 publisher9ed. Discovery has **1 assigned B /0 generic conversations**; own organization summary conversations1/members:null. Source-name caption rendered, distinct channel caption, **0 source chooser /0 forms**. Trusted assignment, not a browser source selection.|PASS|
|20-02 Two actual native-clipboard links|Filled QA20alpha then QA20beta. Each actual **Copy link** click produced Copied feedback; only then read native clipboard with ordinary origin-local clipboard permission. Both URLs have **exact http://localhost:5184 origin**, actual generator equality, parser-confirmed same canonical source slug and different channel values. Links remain private; no publisher website visited. Copy stage's sole nonGET was normal telemetry, not a configuration command.|PASS|
|20-03 Existing channel edit/reload model|Changing alpha→beta updates the actual preview without a source or channel-row mutation. Fresh own DTO source exact. Real reload clears free-text draft, retains canonical active source, shows0 forms/source chooser; refilling fixed beta works. No saved-channel list or ACTIVE channel identity is alleged.|PASS|
|20-04 Alpha hosted read/reload|Origin-validated actual copied alpha link navigated as the same existing Round2 organization member: document200/canonical data200; real reload retains the exact copied URL and canonical data200. No votes/answers/consent/composer submission.|PASS — navigation only|
|20-05 Beta hosted read/own return|Origin-validated actual copied beta link document200/data200; separate QA value retained in its URL. Returned normally to assigned own overview and refilled beta. Both actual participant DTOs expose **0 stored sourceId/sourceSlug/channel/firstEnteredAt fields**. Neither URL is treated as canonical first-touch proof.|PASS — navigation only|
|20-06 Organization-wide source denial|Assigned ordinary actor's real generic organization Sources document **403**; independent data **outer200/error-node403**. No source list/editor received, no forged-source CREATE or mutation attempted.|PASS|
|20-07 Foreign conversation ambassador denial|Known existing F ambassador document **403**, data **outer200/error-node403**, with own B200 control. This tests an existing unassigned conversation, not a random nonexistent UUID.|PASS|
|20-08 Unassigned existing-member denial|Known QA43 existing platform USER/organization participant/member1, with no B assignment, normal login. B ambassador document **403**, data **outer200/error-node403**. No global role change, membership creation or assignment. This is an **unassigned-actor denial**, not a second active ambassador ownership fixture.|PASS|
|20-B01 Separate stored two-channel first touches|Normal hosted DTO exposes no attribution row; the same actor's second link cannot certify two independent stored registrations. No known authorized safe second fresh existing-member first-touch fixture/canonical normal row reader was established. Card Demo was not entered because it would create a membership. No SQL/debug endpoint/new SDK harness/new accounts/votes/analysis or invented last-touch rule to force proof.|BLOCKED DEPENDENCY|

No actual other-active-ambassador fixture was available/created. Cross-ambassador mutation isolation is not promoted from unassigned403; no valid no-op channel edit exists in this free-text model. Source ownership is verified for the existing assigned read/link boundary, not a global mutation audit. Overall report button was inventoried, not clicked/tested as21 or a ready report.

## Technical fixture handoff for21

B: `/o/demdis/admin/conversations/ui-verification-2026-10-17-disposable`.

- **Current trusted own assignment ID:** `32458233-b52f-4496-af90-5b05f4cebe38`.
- **Current trusted own publisher source ID:** `0d698764-a480-48e5-9f72-331fe9e4379c` — active; **not** QA16 source `9ed839b3-11cb-4446-a844-a1a6a4795f55`.
- Channels: **QA20alpha**, **QA20beta**. **Channel IDs: none — free-text values, not rows.** Same source for both.
- Private technical context: `/tmp/juno-qa20/fixture-context-private.json`; actual native copied URLs: `/tmp/juno-qa20/copied-links-private.json`. Do not publish source identity/slug or copied/capability URLs.
- Existing source/assignment retain their original ACTIVE state. No two persisted channel configs can be promised under this actual model. Two reusable generated links are retained for21, not two fresh participant registrations.

## Preservation and read-side effects

Fresh **all10 complete canonical payload arrays exactly equal entry**, without exclusions/sorting: Overview, Settings, opinions, flow, archived C, Access, ambassadors page, Members, Distribution and organization overview. Entry Access also matched19 final after filtering null/skip transport nodes; no grant command was issued. Ambassador page data itself does not contain assignment rows: the actual existing owner UI's **listAmbassadorAssignments query200/result** separately supplied the current Active assignment/source, not an invented page-payload assignment assertion.

Final actual **103 conversations /13 members /165 sources /3 active iframe placements /7 opinions =2 Published/5 Denied/0 Draft**. All complete165 source choices/3 placement configs,7 opinion objects, member/role/settings/flow/C payloads exact. Astep2/Bcardstep3 active/unanswered; C archived First2/Second0/blank0 unchanged. EN-only/defaulten unchanged. Round2 original membership remains PARTICIPANT and original assignment/source active; grants0 retained. No original source/channel/iframe/card/opinion altered.

Only ordinary saved-auth/session/audit plus **allowed hosted-read effects** may persist: participant resolver/link checks, attribution insert attempts, voting-state/exposure reads. Exact participation/exposure/attribution row deltas and effective first-touch source/channel are not exposed by the permitted DTO and **not measured**. No fresh participant attribution/registration or globally unchanged database is claimed. No write cleanup/rollback was attempted.

Final saved owner **Themis1 /EN**, independently checked normal auth status. Entry/final browser viewport and inner size exact; no viewport command/change (inherited original1280×577; CDP viewportSize remains null, not fresh numeric viewport certification). Normal CLI browser **CLOSED**; Root anonymous GET **200/UP**. All source/runtime/auth/browser/CLI/document ownership **RELEASED**.21 not started.

## Transport/logs/private evidence and limitations

Private `/tmp/juno-qa20/`, directory0700/files0600 from creation under umask077; final file-mode audit all0600. CLI/browser/helper executables had shell-level stdout **and stderr** private redirection; child CLI streams private too. Installed Node24 + tsx + `scripts/dev-cli.ts`, normal saved auth/browser/log commands. Existing19 attachment helper statically audited (no launch/newContext/SQL/manual authJSON), adapted only its private artifact directory, then used to attach to the CLI-owned browser; no new SDK browser/context launch.

Representative exact native document correlations (full route/status evidence private):

| Operation | Transport | Request ID |
| --- | --- | --- |
|Assigned actor: generic Sources document|GET403|`167df582-827c-4edd-88ef-b03d58b1a409`|
|Assigned actor: foreign F ambassador document|GET403|`d668cb46-7f67-4ea9-88d8-3c13903cdc14`|
|Unassigned QA43: B ambassador document|GET403|`b51fda33-b6d3-4708-8757-555ed62f22a4`|

Actual canonical document statuses are distinct from independent data outer200/error403. Owner assignment query is actual200/result with devalue data decoding, not a successful mutation. Private request correlation: `requests-private.json`, `request-safe.json`, normal CLI log captures, clipboard/DOM/canonical comparisons. Final bounded log window **146 records =126 server/20 client/0 runtime**, below1000 cap, **0 observed warn/error/fatal and0 observed HTTP500+**; not global log/ledger certification.

Helper-only stops, not app defects: initial dependency resolution corrected to the already installed devalue path; initial direct session-info inspection did not provide an attach endpoint, so the audited existing CLI attachment was used. Initial baseline used the wrong Access path, got404 and stopped read-only; corrected to existing /access before actor/channel tests. Null/skip node comparison normalized before confirming19 baseline. Assignment extraction initially looked in page load (which intentionally returns no rows); actual ordinary UI query then captured, result.data decoded and duplicate references deduplicated by stable assignment ID. Those finalization stops happened before closure, with no mutation retries or application500. Final successful restoration/closure supersedes those stopped helpers.

One initial shell setup redirection referenced its not-yet-created directory and emitted only a technical missing-path diagnostic before any enclosed executable ran; corrected initialization used private parent-level captures. No executable/CLI/browser output, identity/content/endpoint or helper source was exposed by that setup failure. No claim that this initialization was flawlessly executed.

No SQL/admin/secrets/.dev.vars/manual authJSON/config-value inspection, package manager/shell wrapper, source edit/source capture/private application harness, new services/TLS/proxy/hosts/trust/browser-security changes, provider/email/invite, new member/user/assignment/grant, votes/answers/consent/moderation, workers/Hatchet/queue, report/run/new dataset, commits/reset/full suite/build. Clipboard permission was ordinary target-local permission, not mocked navigator. No platform copy change; translation workflow not required for documentation-only evidence.

## Remaining gates

Separate configuration/copy/navigation PASS from **stored two-fresh-channel attribution BLOCKED**. No18 mounted iframe/legacy/statistical gap is closed by these checks.21 own-source report execution remains untouched. Parent19 functional acceptance is bounded; final onboarding and observer experimentation/export policy remain OPEN. No numerical fixture/executor approval inferred and no all23/full-suite sign-off.
