# Recording 1 — exhaustive working analysis, not final tickets

## Scope, method, confidence

- Source: `../sources/recording-1.srt`, **all 1,321 cues read in order**, using `read` in five contiguous chunks: lines 1–1200, 1201–2400, 2401–3600, 3601–4800, 4801–5284. No transcript sampling. Last spoken cue ends 01:08:50.640.
- Video: `../media/recording-1.mp4`; ffprobe duration 4132.580416 s (01:08:52.580), 4096×2304. **Visual review was sampled, not continuous playback**: ffmpeg extracted 30 representative stills, each read as an image, at the times in the evidence register below. JPEGs are scaled to 1440 px wide, quality 5, roughly 75–120 KB each. No claim of watching every frame or independently auditing the app.
- Transcript is noisy automatic transcription of predominantly Slovak/Czech discussion, with occasional badly hallucinated Polish/English/Russian. Quotes below are **verbatim SRT**, including errors, not polished translations. Interpretations in English are contextual. Speaker labels are retained; identities/decision authority are not assumed.
- This document inventories candidate work, issues, and unresolved design decisions for synthesis with recording 2. It does not create final tickets or implement anything. IDs here are local analysis references only.
- Status vocabulary: **Confirmed** = explicitly requested/agreed, often reinforced in final recap; **Observed** = issue visible in sampled recording or directly reported; **Proposal** = suggestion not clearly settled; **Deferred** = explicitly left for later; **Superseded** = earlier approach overtaken by subsequent discussion. “AC” is a scoped candidate acceptance criterion, not an independently approved specification. Additional extrapolation is marked **Inference**.
- No current-repository behavior was used to override recording evidence. In particular, this is a review of the recorded build, not a claim that every issue still exists today. Screenshots include incidental terminal content and real organization/user details; treat evidence as internal review material.

## Handoff links and broad visual coverage addendum

- Readable transcript supports exact links such as [`cue 1297`](../sources/recording-1.md#cue-1297). General form: `../sources/recording-1.md#cue-N`; all numbered cue references below map to these anchors.
- Review viewer supports [`recording 1 at 01:07:40`](../watch.html?recording=1&t=4060); general form `../watch.html?recording=1&t=SECONDS`. No final tickets were written here.
- Added and examined **`../evidence/r1-contact-2minute.jpg`**, a compressed 2880×1620 JPEG (361,594 bytes), to complement the 30 readable selected stills. It contains **35 evenly spaced snapshots from 00:00 to 01:08:00 at two-minute intervals**, row-major left-to-right, six columns. Cell index zero is 00:00; time in seconds is index × 120; bottom-right cell is blank. This broad sampling corroborates the progression from Account → organization/members → conversation Overview → Analysis/Reports → Answers/detail and repeated report-context comparison. It does not establish every interaction or replace the full transcript reading. Minute samples plus selected frames are still **sampling**, not continuous video review.
- A first whole-video contact-sheet extraction timed out; the persisted sheet was successfully built using individually seeked frames and ffmpeg tiling. No failed extraction is counted as reviewed evidence.
- Read `working/coverage-audit.md` after finishing the primary analysis. Its R1 checklist agrees on the key reversals and unresolved details. All R1 items are accounted for here, including minor/deferred requests. Its history-dialog suggestion remains qualified: the last SRT referent is noisy, and the sampled 68m35s Reports frame does not expose a named history control. Keep this as reconciliation question, not a confidently specified new history feature.

## Executive reading / important decision traps

1. The large 18:16–1:08:50 reporting discussion **does not end with removing Analysis**. Final direction: live configurable Analysis playground → run → inspect filtered result → save as named public/private report, selecting special cards for output. Reports tab is the compact saved-report list.
2. **Input cohort filtering and output card visibility are independent controls.** Output statistics still describe the filtered analysis cohort. They explicitly accept a school-completion chart becoming 100% when the cohort is filtered to graduates; analysts own usefulness.
3. The initial suggestion “public special card appears in every report, private in none” **is not final**. Final direction is per-report selection, default off, including manual opt-in for cards added later.
4. **Canonical card/opinion details and filtered analysis drill-downs are different contexts.** The protracted disagreement is about maintaining this distinction, preserving filters, and avoiding indistinguishable screens with different counts—not simply relocating a chart.
5. The separate Answers tab is repeatedly challenged and the final recap removes it in favor of special-card details plus analysis. A phase-based replacement of all navigation was discussed but not adopted as a final navigation specification.
6. Terminology change `výrok` → `názor` is explicitly agreed at 16:15–16:33. The final recap says “výroky zostávajú výrokmi” in context of keeping that functional area, not an explicit terminology reversal. Flag for synthesis rather than silently undoing the earlier agreement.
7. Organization invitations include considerably more than an “Add member” button: email/copy link, authentication/registration, explicit confirmation, expiration, statuses, resend and revoke. Role scope and seat limits remain partly unresolved.

## Complete coverage timeline

The contiguous cue ranges below cover every cue, including exploratory and non-task material; silence between cues is included in adjacent time windows. End of media after cue 1321 has no additional transcript content.

| Time span       |      Cues | Discussion and disposition                                                                                                                                                                                                                |
| --------------- | --------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 00:00–01:49     |      1–12 | Setup, iPhone/ambassador fragments, recording screen+audio; mostly unintelligible logistics, no reliable device bug/request.                                                                                                              |
| 01:50–03:14     |     13–40 | Account landing, platform admin private to team, participant history; possible future profile/demography/downloads; organizations hard to find, add to Account overview.                                                                  |
| 03:19–04:28     |     41–60 | Missing Slovak chrome translations; organization overview totals should provide direct navigation alongside sidebar; member entry point.                                                                                                  |
| 04:29–06:40     |    61–105 | Admin invitations, pending list, expiry, email/link, existing/new accounts, confirmation, accepted/declined states, resend/revoke; limits question.                                                                                       |
| 06:55–07:31     |   106–121 | Organization overview polish/filter suggestions; pending statements on org overview not endorsed; current overview broadly works.                                                                                                         |
| 07:32–09:38     |   122–169 | `/admin` naming vs shared overview, organization vs conversation permissions; moderators/ambassadors limited to accessible discussions; member visibility; ambiguous participant role. Reconfirm clickable totals.                        |
| 09:40–10:46     |   170–194 | Open discussion; redundant breadcrumb/back/header criticism; tabs acceptable; second sidebar floated then not pursued; voting/report links must stand out.                                                                                |
| 10:47–12:59     |   195–236 | Conversation overview purpose, prominent voting/report links, quick actions, distribution link in dialog; cards/statistics; discuss review priority.                                                                                      |
| 12:59–14:57     |   237–281 | Lifecycle block disliked; broader design deferred; simpler lifecycle actions/dialogs, distribution dialog, voting open/copy split controls.                                                                                               |
| 15:15–16:33     |   282–313 | Source activity empty in selected example, stats sizing, duplicate review sections remove list version; rename statements to opinions, other-language consistency noted.                                                                  |
| 16:34–18:15     |   314–339 | Debate tab mergers, Answers vs Special cards; Settings last/icons idea; inspect live analysis vs reports.                                                                                                                                 |
| 18:16–20:55     |   340–382 | Initial remove Analysis idea; Reports page too text-heavy; create/configure in one dialog, name not note, compact list with open/copy/edit. **Create-first/remove-Analysis approach later superseded.**                                   |
| 20:58–24:38     |   383–452 | Mixing-board playground alternative; configure datasets/weights, see results, then freeze/save; alternate list-first subpage with run/regenerate/save considered.                                                                         |
| 24:38–27:32     |   453–524 | Agreement to keep Analysis and Reports distinct; run to inspect, save with name; saved list; quick edit name/ambassador parameters in dialog; avoid delete/recreate changing links. Analysis-service/concurrency implementation concern.  |
| 27:44–30:03     |   525–566 | Answers special-card terminology/navigation; public report as source for client-written reports, need demographic context; general public-report redesign cautioned.                                                                      |
| 30:08–32:48     |   567–623 | Public/private-card inclusion proposal, then per-report visibility; clarify display vs cohort filtering as separate problems.                                                                                                             |
| 32:48–35:46     |   624–679 | Show special-card answers in Analysis alongside standard report; corporate privacy example; filter inputs separately from selected output cards; cohort-relative 100% example.                                                            |
| 35:47–38:16     |   680–732 | Input → analysis → output model; ambassador/source filters scope all shown results; analyst controls card visibility even if redundant.                                                                                                   |
| 38:17–39:43     |   733–772 | Default no special cards in saved reports; newly added cards manually enabled; placement/name unsettled; keep convenient direct canonical card details and merge/remove Answers.                                                          |
| 39:49–43:39     |   773–842 | Need one analytical workspace; detail navigation must retain configuration; consider output selection in report edit; unfiltered input-card summaries vs filtered output problem; technical vs basic activist workflows.                  |
| 43:40–47:32     |   843–911 | Card list → detail with edit/delete + results; compare opinion detail; worry about mixed contexts; remove Answers; Analysis configuration then result, avoid duplicate unfiltered/filtered results.                                       |
| 48:09–52:33     |   912–993 | Phase-oriented preparation/live/evaluation navigation proposal; pure moderation tab, setup vs response views, relevance of settings/distribution/analysis/reports. Exploration, not final replacement IA.                                 |
| 52:33–54:45     |  994–1038 | Merge redundant tabs, preserve role-specific capabilities; stable tabs with phase-sensitive Overview suggested; reiterate no duplicate overall+filtered summaries.                                                                        |
| 54:45–58:42     | 1039–1118 | Default all-data report; analytical drills for cards/opinions; zero-response cards/unclustered statements questions; need contextual insights; filtered drill must use selected source cohort.                                            |
| 59:00–1:02:23   | 1119–1176 | Existing public-report vs internal-analysis interaction inconsistency; public report detail dialog idea; keep context; analytical subpage allowed; identical appearance/different data concern.                                           |
| 1:02:27–1:04:56 | 1177–1234 | Canonical opinion/card details show all data vs filtered analysis details; alternative separate all-results report rejected in favor of discussed design; live vs stamped report semantics; dialog/context concern not completely solved. |
| 1:04:57–1:06:09 | 1235–1263 | Recap: statements overflow/table fix, moderation in list and detail; no statement text editing yet; card list/detail edit/delete/results; Answers removed.                                                                                |
| 1:06:09–1:07:29 | 1264–1293 | Final Analysis recap: modifiers first, run, filtered overview/result, special cards above groups; saved-report card visualization remains distinct question; special-card modifier section.                                               |
| 1:07:31–1:08:50 | 1294–1321 | Save Analysis as Report between controls/result; dialog inherits config, name/visibility/output cards; URL-backed shareable config; Reports compact named list open/copy/remove; last dialog reference ambiguous.                         |

## Evidence register (all frames examined)

Paths in all findings are relative to `../evidence/`. These are captured **existing UI**, not mockups or implemented final design.

| Files (`r1-*.jpg`)                                                                                                                     | What was visually checked                                                                                                                                                                                        |
| -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `r1-02m10s.jpg`, `r1-02m55s.jpg`                                                                                                       | Account Overview with profile and “Moje diskusie”; English Account/Overview/Settings/Edit profile mixed with Slovak; no organization section in visible content.                                                 |
| `r1-03m25s.jpg`, `r1-04m10s.jpg`, `r1-08m10s.jpg`, `r1-09m40s.jpg`                                                                     | Organization Overview: totals 103 conversations, 8 open, 4 drafts, 22 members; conversation list; English Create conversation/See all conversations; sidebar. Stills cannot alone prove totals are nonclickable. |
| `r1-06m05s.jpg`                                                                                                                        | Members table with owners/admins/moderators/participant roles and role-save controls; no invitation UI in visible top region.                                                                                    |
| `r1-11m05s.jpg`, `r1-15m50s.jpg`                                                                                                       | One-at-a-time pending moderation card and separate pending list duplicate the same statement; large cards; settings summary.                                                                                     |
| `r1-14m10s.jpg`, `r1-50m40s.jpg`                                                                                                       | Conversation Overview top: header public report/preview buttons; dense tab row; large lifecycle block and inline source/channel distribution form.                                                               |
| `r1-17m20s.jpg`, `r1-46m40s.jpg`                                                                                                       | Answers tab, participant/answer/reach totals, per-card table, response distribution cards; long labels compressed/truncated.                                                                                     |
| `r1-18m35s.jpg`, `r1-33m40s.jpg`, `r1-38m20s.jpg`, `r1-55m00s.jpg`, `r1-58m30s.jpg`, `r1-62m30s.jpg`, `r1-66m20s.jpg`, `r1-67m30s.jpg` | Analysis is currently report-like: summary metrics, source empty-state, groups/scatterplot, exports; these repeated frames support the context-confusion discussion, not proof filters already work.             |
| `r1-19m40s.jpg`, `r1-21m45s.jpg`, `r1-26m45s.jpg`, `r1-68m35s.jpg`                                                                     | Reports: inline create form, internal note, visibility, verbose report card, raw URL, expandable analysis configuration, inline note save/privacy/delete.                                                        |
| `r1-30m30s.jpg`                                                                                                                        | Public report bottom, all opinions with agree/disagree/skip bars; anonymous-report footer; no special-card section at this sampled bottom.                                                                       |
| `r1-44m00s.jpg`                                                                                                                        | Canonical answer detail: 18 responses, 78% reach, 17 answered, 1 no-answer; option bars and participant/answer/time table.                                                                                       |
| `r1-60m10s.jpg`                                                                                                                        | Internal analysis lower report tables with per-group statement vote distributions.                                                                                                                               |
| `r1-65m08s.jpg`                                                                                                                        | Statements list table: AI moderation status text visibly runs toward/into date column; tabs/filters and Add statement. Supports reported overflow, does not establish mobile scope.                              |
| `r1-65m20s.jpg`                                                                                                                        | Statement detail #21: content, vote counts, submitter, moderation/AI records, placement; no actionable moderation buttons in visible panel.                                                                      |

## Candidate work inventory

### R1-01 — Surface organizations on Account Overview

**Status:** Confirmed request; reported discoverability issue.

**Problem:** People struggle to find organizations through the existing switcher/navigation; Account landing is otherwise acceptable.

**Evidence:** 02:35–03:02, cues **31–37**: c32 “ľudia straľujú s tými organizáciami”; c35–36 “slash account ... ďalších sección ... organizácia.” Context 01:50–02:35, c13–30 explains default account landing and participant history.

**Direction / candidate AC:** Add an organizations section directly on `/account` when the person has organizations; retain discussion history. Give a clear route into each accessible organization (**Inference:** individual linked entries, since no exact layout is specified). Do not replace the account landing with platform admin.

**Ambiguities/dependencies:** Empty-state behavior and organization ownership vs membership listing not specified; derive access from memberships. Depends on R1-06 role scope. **Frames:** 02m10s, 02m55s, 03m25s.

### R1-02 — Finish platform-chrome localization on Account and organization screens

**Status:** Observed bug / confirmed audit need.

**Problem:** Slovak-selected UI contains English create/list/account chrome.

**Evidence:** 03:19–03:34, **41–44**: c41 “není všechny prožené”; c43 “Create Conversation SEO Conversations here”; c44 “platí aj pre ten okund”. 16:27–16:33, **309–311** flags other-language terminology not yet addressed.

**Direction / AC:** Translate English platform controls/headings on Account and organization Overview in Slovak; include the terminology change in R1-11. **Inference:** audit configured UI locales before handoff rather than fixing only two visible buttons. Do not translate organization-authored conversation text as chrome.

**Ambiguities/dependencies:** No new supported locales requested. **Frames:** 02m10s shows Account/Overview/Settings/Edit profile; 03m25s shows Create conversation and See all conversations.

### R1-03 — Make organization overview totals useful navigation

**Status:** Confirmed, repeated after initial explanation difficulty.

**Problem:** Totals look like destinations but users must use sidebar; desired dual entry paths.

**Evidence:** 03:41–04:20, **45–58**, c46 “spraví duálny prístup”; c47–48 “klikneš ... konverzácie ... členov”; c52–53 references total conversations/members. Reaffirmed 09:16–09:25, **160–162**, c161 “na konverzace ... na členo”.

**Direction / AC:** Preserve sidebar and make conversation/member overview cards navigate to their corresponding sections. Open/draft counts are mentioned c160: **Inference / clarify** whether these should prefilter the conversation list. Do not silently treat a status-filter requirement as settled.

**Ambiguities/dependencies:** Permission-sensitive member destination (R1-06). **Frames:** 03m25s, 04m10s, 09m40s verify the four count cards, not their event handlers.

### R1-04 — Add organization-member invitation lifecycle

**Status:** Confirmed core capability, currently reported unavailable even to owners.

**Problem:** Organization owners cannot add colleagues, a practical blocker. Existing table manages roles only.

**Evidence:** 04:34–05:18, **62–76**; c63–65 “pošle e-mail ... pridáva do organizácie ... iba ako adminto organizácie”; c68 “pending prihlásenia”; c70 “platné len určitú dobu”; c71 “znovu poslaten e-mail alebo poslať tú linku”. 05:20–05:50, **79–89**, c79 “vôbec nevedia vlastníci organizácie pridávať človek”; c89 “si ho vytvorí a potom ho tam automaticky šupně”. Final summary 05:54–06:39, **91–104**, c95–96 “e-mail ... skopirova linku”; c100 “separat na page”; c101–103 “pozvaní ... čakajú ... odmět ... príjali ... delitnúť ... poslať znovu.”

**Direction / AC:** Authorized organization admin/owner can invite by email, send invitation email and copy invitation URL; list pending invitations and accepted/declined state; invitation expires after a defined period; resend and remove/revoke invitations. Existing account signs in, new account registers, then confirms joining on a dedicated acceptance page before membership is granted. Preserve the invitation through authentication/registration (**Inference:** technical requirement implicit in described flow).

**Ambiguities/dependencies:** Exact expiry duration; default role/role selection; owner vs admin vocabulary; declined status persistence; whether copying link is an alternative to sending or always available. Not an approved requirement to auto-sign a user in merely from an invitation token: c98 is noisy and the subsequent confirmation/login flow matters. Depends on identity/email/membership authorization. **Frames:** 06m05s; no invitation success flow was demonstrated, so do not claim reproduced end-to-end.

### R1-05 — Decide organization invitation/member limits

**Status:** Open question, not a confirmed cap implementation.

**Problem:** Adding members introduces potential unlimited seats/invitations.

**Evidence:** 04:50–05:18, **66–76**: c66 “nejaké limity”; c74–76 asks whether unlimited adding is OK. Reply 05:20–05:42, **78–85** distinguishes inability to add anyone from future policy and says it was not yet considered (noisy).

**Direction / AC:** Resolve whether initial invitation capability is unlimited or constrained; document policy before imposing any UI cap. **Inference:** if limits exist, enforcement belongs with invitation/membership changes, not just a disabled button.

**Ambiguities/dependencies:** No numeric limit, plan model or pricing decision. Do not block the confirmed invitation need on an invented paid-seat design. **Frames:** 06m05s context only; no visible limit control.

### R1-06 — Clarify shared organization workspace and role-scoped visibility

**Status:** Requested direction with unresolved role matrix, not a proven security exploit.

**Problem:** `/admin` naming/sidebar suggests all entrants are admins, while conversation-scoped moderators/viewers/ambassadors need restricted access.

**Evidence:** 07:32–09:10, **122–159**: c123 “nemajú ľudia, pokud oni sú admin”; c127–130 “moderátor ... konkrétnych ... nevidí všechny”; c139–148 discusses ambassador, route `/admin` vs `/overview`, c147–148 “neb[o]š ... vidieť členov ... konverzácie ... len tie, ku ktorým máš pristúpiť”. c150–158 exposes confusion between ambassador and participant role. Revisited 52:58–53:16, **1001–1005**: c1001 “iné, keď si ... Viver”; c1002–1003 “pozvaný ... iné ... ďalšia komplikácia”.

**Direction / AC:** Organization admins see all authorized organization management; limited roles see only accessible conversations; hide member-management area from non-admins as discussed. Role differences apply to content and actions, not only tab labels. **Inference:** server authorization must match visibility. Consider shared “Overview” naming rather than hard-coded “Admin,” but exact URL rename is not approved.

**Ambiguities/dependencies:** Can an organization moderator see all conversations or only explicitly assigned ones? Ambassador may not be an organization role at all. Participant membership in this table is questioned, not settled. Need trusted role matrix before implementation. **Frames:** 06m05s roles; 08m10s organization workspace; 14m10s conversation tabs. No non-admin session sampled.

### R1-07 — Improve organization conversation-list overview (small polish/filter ideas)

**Status:** Proposal, low-confidence scope.

**Problem:** Overview list/status presentation could be nicer; a filter might help.

**Evidence:** 06:55–07:28, **106–119**: c114 “tento listyk by mal byť krajšie”; c117 “filter mať, možno”; c118–119 “zatiaľ ... dobre funguje ako overview”.

**Direction / AC:** If revisited, improve list/status readability without changing its overview purpose. Filtering is optional, not a committed new feature. The idea of listing pending statements directly on organization Overview (c107–112) is not endorsed: c112 “Nie, ale to je podkategória.”

**Ambiguities/dependencies:** No filter fields/order specified. **Frames:** 03m25s, 08m10s. Keep separate from confirmed clickable counts.

### R1-08 — Make voting and public-report links dominant conversation actions

**Status:** Confirmed; exact component treatment partly proposed.

**Problem:** Two primary destinations are easy to miss amid header/tabs/lifecycle blocks.

**Evidence:** 10:30–10:38, **190–192**, “dve nejposadnější věci ... Diskusia zprávu”; 11:14–12:47, **201–234**, c201–204 “dva velká butony ... správa”; c218–219 “hlasovanie ... verejná správa”; c232–233 “dva batony ... dominantné”. 14:39–14:54, **274–280**, c276–280 “baton ... hlasovanie ... kopírovanie ... otvorí ... skopírovalinku.”

**Direction / AC:** Put clearly prominent Voting/Preview and Public report actions near top of conversation Overview/quick actions; offer convenient opening and copying of voting link. Suggested split/adjacent copy control is a concrete proposal compatible with final overview direction.

**Ambiguities/dependencies:** Whether action bar lives only in Overview or also persistent header remains under discussion; voting vs preview naming needs clarification. Public-report copy control is not explicitly specified as strongly as voting copy. **Frames:** 14m10s and 50m40s show current small top-right report/preview buttons and competing large blocks.

### R1-09 — Replace large inline distribution form with a dialog entry point

**Status:** Confirmed and repeated.

**Problem:** Rare link-generation configuration consumes a large part of Overview.

**Evidence:** 12:02–12:12, **220–222**, c220 “Distribučný odkaz ... klikneš ... dialog”; 14:19–14:57, **263–281**, c263–264 “distribučný odkaz ... dialog”; c268–273 “Toto bude link ... získáš odkaz ... To nerobíš často”.

**Direction / AC:** Compact “Get/Create distribution link” action opens a dialog containing link-generation controls. Retain ability to select source/channel and copy generated link (**Inference:** preserve visible existing capability rather than remove it). Do not remove Distribution tab based solely on this overview request.

**Ambiguities/dependencies:** Dialog naming and placement, relationship to direct voting copy, and whether QR/social shortcuts move unchanged. **Frames:** 14m10s, 50m40s verify source/channel/shortcuts/link form.

### R1-10 — Simplify conversation Overview and lifecycle presentation

**Status:** Confirmed simplification; broader redesign deferred; several subproposals.

**Problem:** Lifecycle panel and repeated/oversized blocks bury useful operations and review work.

**Evidence:** 10:47–12:20, **195–224**, c196–197 “veľa zbytočne ... hore ... statement in review”; c217–219 quick actions. 12:58–13:57, **237–258**, c238 “strašne nepáči”; c240–242 defer broader design, consult designer; c246–251 possible state in Settings / show close if open; c253–258 compact actions and dialogs. 15:23–16:14, **284–302**, c291–292 “len jedno ... menšie ... strašně velké”; c301–302 settings summary may remain.

**Direction / AC:** Emphasize actionable links, compact lifecycle actions (close / return to draft as applicable), preserve existing confirmation dialogs; reduce card bulk. Keep useful opinion/vote/participant counts; exact ordering not fully fixed. Existing settings summary explicitly can stay. Larger lifecycle/edit-conversation redesign is not prerequisite.

**Ambiguities/dependencies:** Final choice to move lifecycle into Settings was not made. Charts/source activity are mentioned while scrolling but not clearly removed. Need designer for broader layout. **Frames:** 14m10s, 15m50s, 50m40s.

### R1-11 — Rename “výroky” to “názory” consistently

**Status:** Explicit agreement; flag potentially confusing recap.

**Problem:** Product wording should call contributions opinions rather than statements in Slovak.

**Evidence:** 16:15–16:33, **303–313**, c303 “Výrok by som prevenoval na názory”; c306 “kde sú prosté výroky a to je názor”; c310–311 “výrok je názor” / “Ano.” c309 “Nerešili jsme tě preklady v ostatních jazykoch.”

**Direction / AC:** Audit interface occurrences of the Slovak statement term and use opinion terminology consistently, including tab/detail/add/moderation labels. Review equivalents in other UI languages (**Inference:** consistency criterion; no exact non-Slovak replacements agreed). Do not rename authored content.

**Ambiguities/dependencies:** At 1:05:01, c1236 “výroky zostávajú výrokmi” most naturally preserves existing feature area during structural recap, but could be misread as wording reversal. Confirm with synthesis/recording 2 rather than treating as unambiguous cancellation. **Frames:** 14m10s, 65m08s, 65m20s show current terminology. Depends on R1-02 localization audit.

### R1-12 — Remove duplicate pending-review list on conversation Overview

**Status:** Observed duplication / confirmed removal request.

**Problem:** The same pending item is displayed in a one-at-a-time moderation card and a second full pending list.

**Evidence:** 15:44–16:09, **289–300**, c289 “Toto je dvakrát”; c291 “čakáce na kontrolu budu jen jedno”; c294–295 asks to remove the list; c298–300 explains one-at-a-time vs all, all accessible in statements, “to je tu zbytočné”.

**Direction / AC:** Keep the interactive one-at-a-time moderation queue on Overview, remove redundant pending-list block; all-item view remains in opinions/statements area. Consider reducing queue size (c292).

**Ambiguities/dependencies:** Priority placement high on Overview initially suggested but not a final pixel layout. **Frames:** 11m05s and 15m50s directly show duplicate #24.

### R1-13 — Refine conversation navigation / remove redundant chrome

**Status:** Mixed: tabs broadly accepted; breadcrumb/settings/icons ideas proposed.

**Problem:** Redundant top breadcrumb/back/header navigation and dense tab row; settings position feels arbitrary.

**Evidence:** 09:49–10:29, **175–188**: c175 “toto je tu zbytočné”; c176 dislikes top “Bretcram”; c182–184 tabs “za mně ok”; c186–188 secondary sidebar suggestion not pursued. 17:22–17:32, **329–332**: Settings “mali byť asi posledné”; “Možni ... ikonky ... minimalist.”

**Direction / AC:** Preserve usable tab navigation while considering removal of redundant breadcrumb/header clutter; consider Settings last and minimalist icons. These are design candidates, not an approved full sidebar replacement.

**Ambiguities/dependencies:** Which “toto” header element c175 points to is not fully established by sample at 09m40s (still organization view); do not assert breadcrumb deletion was definitively agreed. Settings-last proposal conflicts with later phase-oriented settings-second proposal; final recap does not resolve order. **Frames:** 14m10s, 17m20s show long tab row.

### R1-14 — Build Analysis as configurable live playground, keep Reports separate

**Status:** Confirmed, central reporting direction; earlier opposite approach superseded.

**Problem:** Current Analysis largely repeats canonical/public report; analysis configuration is buried in saved-report management, requiring users to create before experimenting.

**Evidence:** 21:03–22:43, **384–418**, c396 “mixing board”; c398–399 “váhy ... datasety ... vizualizáciu”; c407–411 “poenta ... hraj sa ... Hneď vidíš”. 24:38–25:29, **453–474**, c454–456 “Jedna část je analýza ... Druhá část ... reporty ... live”; c468–474 “freezam ... uložím ... zoznam ... generovaných timestampov”. 26:27–26:41, **497–503**, “run report ... vidím výsledky ... uložiť report ... meno ... druhom tábe”. Final 1:06:09–1:06:54, **1264–1280**, config/run/result and modifiers-first.

**Direction / AC:** Separate live experimental Analysis from saved Reports. Put configuration/modifiers first (sources, weights, opinion/statement selection and special-card filters); run analysis and render results for that configuration beneath. No-filter default shows whole eligible dataset. Permit experimentation before saving a report; use explicit run control (despite “instant feedback” language). Preserve useful existing export capabilities unless product chooses otherwise (**Inference:** exports were acknowledged, not explicitly removed).

**Ambiguities/dependencies:** Automatic recalculation vs manual run: final recap clearly says “spustiť analýzu,” so do not require every keystroke to trigger backend work. c479–490 notes existing automatic per-discussion report, separate report service, and simultaneous analysts; exact isolation/caching algorithm not decided. **Frames:** 18m35s, 33m40s, 55m00s, 66m20s, 67m30s show current report-like Analysis.

### R1-15 — Add special-card answers as analysis cohort filters

**Status:** Confirmed, distinct from card output selection.

**Problem:** Need to analyze opinions for cohorts defined by answers (e.g., active members, education, gender), alongside source/ambassador selection.

**Evidence:** 31:52–32:23, **601–611** separates cards unseen in reports from using answers to create reports. 33:54–34:30, **640–650**, c643 “ľudí, čo odpovedali takto, alebo neodpovedali”; 35:16–36:45, **669–697**, c670–673 “na základe odpovědí ... Filtrujeme”; c685–687 sources/ambassadors + school + men; c694–697 input filters then analysis. 1:07:19–1:07:31, **1290–1293** special-card modifier section alongside sources.

**Direction / AC:** Expose special-card answer criteria in Analysis modifiers; use them to select input participant cohort before running analysis. Combine with configured sources/weights/opinion selections. Include answer/nonanswer conditions as discussed; **clarify** exact operators before defining implementation tests. All generated result statistics use selected cohort (R1-16).

**Ambiguities/dependencies:** AND/OR semantics across cards/options, “not answered” meaning skipped vs not reached, historical answers and card types not specified. Examples demonstrate needs, not a complete query language. **Frames:** 17m20s and 44m00s show answer types/distributions; 67m30s current sources section. Depends on Analysis configuration model.

### R1-16 — Keep filtered results coherent; do not mix all-data summaries with cohort results

**Status:** Confirmed after long disagreement.

**Problem:** Showing unfiltered special-card summaries next to filtered analysis produces confusing parallel numbers, especially in identical-looking detail pages.

**Evidence:** 34:49–35:15, **656–668**, graduates filter → 100% example accepted c667 “Áno”. 37:11–38:15, **705–732**, c707–714 ambassador report only includes that ambassador's data; c729–731 analyst owns input/output usefulness. 47:11–48:18, **904–914**, c909–910 “Nekomplikovať ... aj bez ... aj s ... konfiguráciou”; c913–914 acknowledges point. 54:34–54:45, **1034–1038**, no all+filtered summaries. Final 1:06:28–1:06:54, **1268–1279**, special cards above groups, c1273–1274 “už analyzované ... jasné ... odfiltrované”; c1275 modifiers first, overview after.

**Direction / AC:** After run, overview metrics, group/opinion results, special-card answer distributions and analytic detail all derive from same selected input cohort. Do not display duplicate overall and filtered result blocks as if interchangeable. Mark filtered context clearly. Special-card result block goes before groups per final c1271–1272, superseding “at bottom” in c1269. Analyst can choose to show a redundant 100% card; do not silently substitute global denominator.

**Ambiguities/dependencies:** Exact labels/visual context marker need design. No statistical privacy threshold requested; corporate example motivates control, not unrestricted individual disclosure. **Frames:** 38m20s, 44m00s, 60m10s, 66m20s show distinct current results, not an implemented filtered comparison.

### R1-17 — Persist/share Analysis configuration in URL and preserve drill-down state

**Status:** Confirmed explicit technical request, plus earlier navigation concern.

**Problem:** Losing an experiment after opening a detail/back navigation is unacceptable; analysts need to share same setup.

**Evidence:** 40:59–41:25, **790–799**, c795–799 “držať tú konfiguráciu ... naspäť ... klikniem někam ... zahodí”. Final 1:07:59–1:08:18, **1306–1311**, c1307–1308 “vždy keď niečo zmeníme ... ukladáme v URLke ... váha ... výstup ... filter”; c1310–1311 “skopirova tú URLku ... otvoríš ... automaticky ... filtrá.”

**Direction / AC:** Reflect selected weights/filters/output configuration in shareable Analysis URL; opening URL restores configuration; preserve it when visiting analytic details and returning. **Inference:** refresh and browser back should restore same setup because URL is the stated persistence mechanism. Server must still authorize data independently (**Inference**, not an access bypass request).

**Ambiguities/dependencies:** Which output choices exist in live URL vs save dialog, unsaved config vs executed result distinction, URL length/versioning and confidential filter values unspecified. URL share does not necessarily freeze results; saved report semantics are separate. **Frames:** 55m00s, 58m30s, 62m30s are contextual screenshots; no share-state behavior independently tested.

### R1-18 — Save current analysis as named report in a focused dialog

**Status:** Confirmed final flow, replaces early create-first configuration design.

**Problem:** Existing Reports create form then separate configuration duplicates effort and obscures exploratory workflow.

**Evidence:** Early 19:44–20:07, **363–368** create+configure dialog; revised 26:33–26:41, **500–503** save after result; definitive 1:07:31–1:07:59, **1294–1305**, c1295–1296 “medzi ... výsledkom ... uložiť analýzu ako report”; c1298–1299 “už nebude moc tým konfigurovať ... Zoberím tú konfiguraciu, čo mám”; c1301 name, c1303 public/private, c1305 output special cards.

**Direction / AC:** Between analysis controls/run area and results provide Save Analysis as Report. Dialog inherits already-built analysis config; no second dataset reconfiguration required. Choose report name, public/private visibility, and which special-card answers appear in output; save into Reports list.

**Ambiguities/dependencies:** Whether report auto-opens on save was suggested early c367 but not repeated in final flow. Name required/default/validation unspecified. Report freshness/revision handling needs R1-23 clarification. **Frames:** 19m40s, 21m45s, 26m45s demonstrate current create-first form and inline configuration burden.

### R1-19 — Per-report special-card output visibility, default off

**Status:** Confirmed; original global public/private card proposal superseded.

**Problem:** Demographics/special answers contextualize client reports but can reveal information an organization does not want in general public output.

**Evidence:** 28:39–29:57, **539–564**, public report as primary reporting source, c564 “informáciu o demografii”. 32:48–33:44, **624–638**, corporate employee/privacy example and chosen cards in custom report. 35:29–38:35, **674–742**, c674–675 “kontrolu ... zobrazí ... custom reporte”; c730–731 control input and output separately; c737 “defotní nie ... nezobrazuje”; c739–742 new card must be added to each report, “To je fair”. Final **1303–1305**, 1:07:54–1:07:59 repeats visibility + selected output cards.

**Direction / AC:** Independently select special cards displayed in each saved report; default none; adding new conversation card does not auto-expose it in existing reports. Cohort filtering remains separate and output uses filtered data. Public/private report access setting remains independent from card selection.

**Ambiguities/dependencies:** Default none applies to saved/public output; live Analysis may show all special-card results by default (c1045–1047). Avoid conflating. No consent text or individual-level public respondent table approved. **Frames:** 30m30s public report bottom, 44m00s internal respondent detail; protect distinction. Depends on R1-15/16/18.

### R1-20 — Design special-card visualization and drill-down in analysis/saved reports

**Status:** Confirmed need; final saved-report visualization still open.

**Problem:** Special-card answers absent from existing report context and per-card detail interaction differs between canonical admin, analytic and public report surfaces.

**Evidence:** 30:08–30:44, **567–579** initial inclusion idea; 38:38–39:04, **743–757** response cards/detail discussed. 58:08–58:41, **1109–1116**, filter one source, click card, c1114–1115 “špeci scrinu ... s tím filtrom aplikovaným”; 59:47–1:00:12, **1139–1149**, when same card included in public report, c1149 “dialog ... detail”. 1:01:46–1:02:03, **1168–1171** analytical subpage allowed. 1:04:09–1:04:44, **1216–1231** dialog to avoid mismatched counts. 1:07:10–1:07:16, **1286–1287** explicitly “samostatná otázka ... vizualizovať ... stampovanom reporte.”

**Direction / AC:** Analysis response cards support meaningful detail under current filters, not a jump to unfiltered canonical answer page. Included saved/public report cards need a report-context detail experience if drill-down is supported; dialog is repeatedly suggested. Keep analyzed result context obvious. Do not claim final chart design agreed.

**Ambiguities/dependencies:** Modal vs subpage not fully settled; canonical admin respondent table cannot automatically be reused in public report. c1177–1188 suggests analytic filtered detail might be omitted to simplify, but final recap still includes special cards and leaves stamped visualization open. Clarify whether first iteration includes drill-down or summary only. **Frames:** 44m00s canonical detail, 58m30s/60m10s analysis, 30m30s public report. Depends on R1-16/17/19.

### R1-21 — Compact saved Reports list with names and explicit actions

**Status:** Confirmed, reinforced in last recap.

**Problem:** Verbose report cards contain raw URLs, inline notes/configuration and repeated explanatory copy; reports lack useful names.

**Evidence:** 19:32–20:55, **360–382**, c360–361 calls for simpler Reports heading/text; c372 “reporty nemajú názov”; c375 “premenovať ... poznámku na názov”; c376 “žiadnu poznámku nemajú”; c377–381 status/revision accepted, “kopirovať ... otvoriť ... editovať”. 22:51–23:08, **423–426** list/name/open/copy/edit. Final 1:08:19–1:08:48, **1312–1319**, c1314–1317 list, name not internal note, “odvorit ... skopirova ... odstranit”; c1319 opens dialog (referent unclear).

**Direction / AC:** Reports tab centers compact named saved-report list; replace internal note with report name rather than maintaining two redundant fields; retain useful visibility/type/readiness/revision identifiers; clearly offer open, copy link, delete, and (earlier explicit agreement) edit dialog. Remove inline create-first and expanded per-report editor bulk; preserve actual copy/open behavior.

**Ambiguities/dependencies:** Migration of existing internal notes to name, truncation, blank names, exact metadata and delete confirmation not specified. Last recap mentions remove not edit; it does not explicitly cancel earlier edit. c1318–1319 final “histórii ... dialog” unclear; do not invent a new report-history feature from it. **Frames:** 19m40s, 21m45s, 26m45s, 68m35s.

### R1-22 — Quick report edit without delete/recreate or losing link identity

**Status:** Confirmed earlier agreement, exact editable parameters need reconciling with final save model.

**Problem:** Small changes should not require rebuilding a report and distributing a new URL.

**Evidence:** 20:42–20:55, **380–382** edit settings dialog; 26:51–27:28, **510–522**, c513–515 “dialog ... narýchlo zmeniť ... meno alebo ambasádorov”; c520–521 objects to delete/recreate because “linky sú tam iné”. 42:05–42:23, **817–820** per-report modification selects output special answers.

**Direction / AC:** Edit a saved report in focused dialog; support naming and selected output-card changes; source/ambassador parameter changes explicitly desired in earlier discussion. Retain same share link when editing (**Inference:** directly addresses rejected recreate workaround). State if analysis regeneration is needed rather than silently displaying stale result (**Inference**).

**Ambiguities/dependencies:** What can change on a “stamped” report, effect on revisions and frozen data, edit permissions vs view permissions. Full report-edit subpage with regenerate/preview/save was floated c426–434 but later simplified to dialog c513; not a second mandatory editor workflow. **Frames:** 21m45s, 26m45s, 68m35s current inline edit. Depends on R1-18/21/23.

### R1-23 — Resolve report snapshot/update semantics and concurrent Analysis isolation

**Status:** Engineering/design clarification needed, not a fully specified implementation task.

**Problem:** Live Analysis vs saved/stamped report distinction is agreed, but automatic report service and multiple analysts create ownership/freshness questions.

**Evidence:** 25:34–26:16, **478–490**, c479 automatic per-discussion report; c485 “Separátní servis ... report”; c486–490 two analysts changing shared config concern. 1:03:58–1:04:08, **1211–1215**, c1213 “analýza a report je už vytvořený, zapečatený, update ...”; c1215 Analysis “hrajka se tým.”

**Direction / AC:** Document whether save freezes data, configuration, a generated revision, or some combination, and how edit/regenerate updates it. Analysis experiments must not unexpectedly overwrite another analyst's settings/results (**Inference:** concern described, not a prescribed architecture). Distinguish live Analysis from saved report in UI and data model.

**Ambiguities/dependencies:** They do not agree that saved reports are immutable forever; current revision badges were accepted. Do not translate “freeze/stamped” into destructive prohibition on all edits. Concurrent URL configs and backend generation lifecycle need engineering design. **Frames:** 18m35s generated timestamp; 19m40s revision badge; 66m20s Analysis. Cross-cutting dependency for R1-14/18/22.

### R1-24 — Special cards: clickable canonical detail with results and edit/delete

**Status:** Confirmed final recap; replaces direct edit/delete-only list behavior and separate Answers area.

**Problem:** Special-card setup and results live in different places; clicking a card should reveal its canonical detail, not force navigating to Answers to inspect distribution.

**Evidence:** 43:40–44:48, **843–861**, c845 click is not merely edit; c859–861 detail with remove/edit and full result. 45:49–46:10, **879–886**, parity with opinion detail. 46:45–47:03, **898–902** cards then detail, opinions remain analogous. Final 1:05:48–1:06:09, **1257–1262**, c1259 “otvoriť detail tej karty”; c1260–1261 “pekný grát ... kto ... odpovedal ... editovať a odstrániť”.

**Direction / AC:** Special-card list entries open canonical per-card detail; show response distribution and available respondent/answer information; expose edit and remove from detail. Preserve convenient list setup/ordering controls as appropriate; no new ordering system approved. Canonical card details show whole conversation's authorized data, not an arbitrary analysis filter.

**Ambiguities/dependencies:** Existing card ordering discoverability questioned at 44:33 c857, but no exact ordering change agreed. Which respondent identities visible depends on roles/anonymity, not unrestricted disclosure. Empty-card detail must remain reachable even with zero answers (**Inference** based on question c1079–1083, not fully decided). **Frames:** 17m20s/46m40s Answers overview, 44m00s detail provides intended results presentation reference. No sampled Special cards setup frame, so list's current exact controls rely on verbal description.

### R1-25 — Remove standalone Answers tab; avoid splitting setup and results unnecessarily

**Status:** Confirmed in final recap, after repeated proposals and reconsideration.

**Problem:** “Answers” is misleadingly generic when it contains special-card answers only; requires hopping between setup/results/analysis.

**Evidence:** 27:44–28:18, **525–538**, c535–538 special cards with their responses; “odpovede je zlé meno”. 39:05–39:10, **758–759**, “Spojím špecialé karty do odpovědí” (intermediate merge wording). 46:45–47:03, **898–902** remove Answers, special-card detail; 52:42–52:52, **996–998** merge things that make sense. Definitive 1:05:59–1:06:09, **1259–1262**, card detail contains results/edit/delete; c1261–1262 “odpoveď do PT”.

**Direction / AC:** Eliminate separate Answers tab by moving canonical per-card results/detail into Special cards and contextual result summaries into Analysis. Retain all useful details rather than simply deleting access to response data. **Inference:** redirect/bookmark continuity advisable, not expressly requested.

**Ambiguities/dependencies:** Tab may remain named Special cards or Cards; 43:40 c843 uses “karty,” no explicit final rename. Do not move all results exclusively to Analysis; canonical direct card details remain. **Frames:** 17m20s, 44m00s, 46m40s establish currently separated results surfaces. Depends R1-20/24.

### R1-26 — Fix statement-table status overflow / general visual defect

**Status:** Observed bug and confirmed final recap request.

**Problem:** Long moderation/AI status text overflows its table space, colliding toward submitted dates; reviewer explicitly calls out overflow.

**Evidence:** 1:05:01–1:05:13, **1236–1239**, c1237 “fixnú toto”; c1238 “Pre tečenie ... vyzerá katastrofálne ... tabulka”. Earlier 15:23–15:42 **285–288** general excessively prominent tabs/components critique, not evidence for a separate layout bug.

**Direction / AC:** Keep long status/AI evaluation text contained/readable in statements list; preserve columns and readable dates. **Inference:** test long localized labels at available widths. Do not infer a recorded mobile/iPhone reproduction from startup chatter.

**Ambiguities/dependencies:** Exact truncation/wrapping treatment and responsive breakpoints unspecified; distinguish systemic component work from this confirmed bug. **Frames:** 65m08s directly shows table with AI status text encroaching on date column; 65m20s is detail, not same defect.

### R1-27 — Allow moderation from opinions list AND canonical opinion detail

**Status:** Confirmed explicit resolution.

**Problem:** Moderation is available in overview queue but users also need it where they inspect existing opinions; detail shows moderation records without action controls.

**Evidence:** 1:05:14–1:05:38, **1240–1249**, c1240–1241 detail “viem ... moderovať”; c1242–1245 insists list also; c1246–1248 “moderácia bude aj ... vo výrokoch ... Ale aj keď som vo výroku ... moderovať”; c1249 “môže byť”. Context 55:30–55:46, **1060–1066**, analytical detail may also moderate/comment discussed; comments not finalized.

**Direction / AC:** Reuse existing moderation capability in opinions list and opinion detail, in addition to overview queue. Preserve final human moderation authority. **Inference:** reflect changed status consistently across entry points; permissions must remain role-scoped. “pridávať” in c1241 is unclear, not evidence to let users append arbitrary content inside any opinion.

**Ambiguities/dependencies:** Which transitions/actions are available per state not specified; use existing moderation semantics. Adding comments in c1064 is proposal only, not a confirmed separate comment system. **Frames:** 11m05s queue approve/reject/skip; 65m08s list; 65m20s detail records without visible controls.

### R1-28 — Phase-aware Overview and consistent feature navigation

**Status:** Proposal with competing framing, not a complete approved IA rewrite.

**Problem:** Too many tabs and setup/evaluation mixes; activist, curator, viewer need different entry points at different stages.

**Evidence:** 48:25–52:33, **916–993**, preparation/discussion/evaluation framework, c927 one key tab per phase; c957 Settings second; c959–962 dedicated moderation; c973–975 separate setup vs evaluation mindset. Response 52:42–54:10, **996–1025**, keep stable tabs, merge duplicates, c1012–1018 phase-sensitive Overview for draft/active/finished; c1025 dislike one feature changing unpredictably. 54:13–54:28, **1027–1033**, Speaker 2 says phase switching is a new topic they were not ready to pursue.

**Direction / AC:** Candidate design study: make Overview prioritize relevant actions per draft/live/finished state while feature destinations stay predictable and role-appropriate. Do not auto-hide all analysis/reports during preparation: c1010 explicitly needs advance report setup. Dedicated Moderation tab is suggested, not final commitment; moderation addition in R1-27 is definite.

**Ambiguities/dependencies:** Whether phase-aware Overview itself is accepted vs merely proposed; tab order and phase schema. Final overview recap c1236 references earlier discussion but does not approve a full redesign. **Frames:** 14m10s, 50m40s current Overview; 17m20s dense tabs. Depends R1-06/10/13/25.

### R1-29 — Clarify analytical edge cases: zero responses / unclustered opinions / deeper card data

**Status:** Questions and deferred detail, not silently dropped requirements.

**Problem:** If Analysis becomes the main investigative workspace, not every card or opinion may appear in analyzed output; direct canonical access remains needed.

**Evidence:** 56:34–57:03, **1077–1087**, c1079–1080 “špečná karta ... nesu žádný odpovědně”; c1081–1083 asks show it / eventually “dajmy tomu”; c1086 references opinions not clustered. 1:02:50–1:03:14, **1184–1191**, filtered detailed card result may be dispensable for initial version; c1190–1191 more information “teraz neriešme”.

**Direction / AC:** Clarify inclusion of zero-response cards, unclustered opinions, and what analytic detail contains before treating Analysis as sole access path. Keep canonical details independently available (R1-24/27). **Inference:** distinguish empty input, no filtered answers, and missing analyzed output to avoid misleading totals.

**Ambiguities/dependencies:** Transcript c1086 noisy; no agreement on algorithmic eligibility or empty-state copy. More participant information explicitly not current scope. **Frames:** 44m00s has answered vs no-answer counts; 55m00s Analysis; no zero-answer reproduction sampled.

## Deferred / superseded / non-task discussion register

These entries prevent exploratory remarks being silently converted into final implementation work.

| ID  | Status and source                                                                                                                               | What to retain for synthesis                                                                                                                                                                                                                   |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Future idea, 02:24–02:35, **28–30**, “údaje ... demografie ... sťahovat ... budoucné”                                                           | Account could later expose own demographics/downloads. Not an immediate personal-data export implementation request; current participant history accepted. Frames 02m10s/02m55s are context. Depends identity/privacy data model if revisited. |
| D2  | Explicitly outside immediate review, 01:54–02:03, **15–19**, “admin ... čisto iba naše ... ľudia nebudú vidieť”                                 | Platform-admin area not reviewed for customer-facing changes here. Do not create a platform-admin redesign ticket from this recording.                                                                                                         |
| D3  | Deferred startup fragment, 00:07–00:10, **2**, “ambasadorov ... zatiaľ nevyšimy”; 00:01–00:05 **1** “iPhone testował”                           | Insufficient coherent direction for ambassador feature or iPhone bug. Later ambassador cohort/report examples are captured in R1-06/15/22; no independent ambassador workflow request here.                                                    |
| D4  | Not endorsed, 06:58–07:09, **107–112**                                                                                                          | Put pending statements on organization Overview floated, answered as subcategory; preserve as rejected/unsettled rather than implementing another global moderation dashboard. See R1-07.                                                      |
| D5  | Superseded, 18:16–18:47, **340–353**, c351 “analýza preč ... do reportov”                                                                       | Initial remove Analysis/merge into Reports reversed by c453–474, final c1264–1305. Do not use this as final direction. Frames 18m35s/19m40s explain apparent duplication.                                                                      |
| D6  | Superseded flow, 19:44–20:07 **363–368**, 22:10–22:16 **404–405**                                                                               | Create report first and configure in same dialog was interim. Final flow analyzes first then save inherited configuration. Auto-open after save is an early possibility, not final certainty.                                                  |
| D7  | Superseded complexity, 23:03–23:37, **425–434**                                                                                                 | Full report edit subpage with regenerate/preview/save considered; later c513–515 prefers focused dialog for quick edits. Need editing semantics, not mandatory parallel editor screens.                                                        |
| D8  | Superseded, 30:08–30:44, **567–579**, c573–574 “verejná ... v reportoch ... není verejná ... v žiadnom”                                         | Global public/private card inclusion rejected in favor of independent per-report output choice/default none by c733–742 and c1305.                                                                                                             |
| D9  | Proposed/rejected duplication, 42:29–43:04 **823–831**, 47:25–48:18 **909–914**                                                                 | Showing whole-conversation card distributions in modifier region plus filtered ones below recognized as confusing; final modifiers first, filtered results only.                                                                               |
| D10 | Deferred broader public report redesign, 28:39–29:28 **539–551**, c544 “rozširiť paletu diznu verejnej správy”; c549–551 caution generic report | Need special-card visualization (R1-20), but not agreement to redesign whole report or make every public report individually personalized.                                                                                                     |
| D11 | Proposal only, 55:40–55:46 **1064–1066**                                                                                                        | Opinion detail may support comments as well as moderation; no comment schema/UX agreed. Keep question, not confirmed standalone commenting project.                                                                                            |
| D12 | Explicitly later, 1:05:38–1:05:48 **1250–1256**, c1250 “statement ... needitujeme”; c1251 “to až post”; c1256 “necháme tak”                     | Statement text editing not in current request; moderation is. Do not conflate special-card edit support with opinion text editing.                                                                                                             |
| D13 | Unaccepted alternative, 1:03:27–1:03:43 **1194–1203**, “analýza ... všechny výsledky ... OG report”; c1202 “Ne, spravidě tak ... bavili”        | Separate all-results report proposed to simplify context; not selected as final replacement of canonical card/details+Analysis design.                                                                                                         |
| D14 | Ambiguous final reference, 1:08:41–1:08:48 **1318–1319**                                                                                        | “histórii ... dialog” is noisy and deictic while Reports card visible; insufficient to assert a new report-history UI. Could refer to edit/delete dialog. Ask if synthesis needs that precision.                                               |
| D15 | Non-product/logistics, **3–12**, **38–40**, **60**, **163–169**, **259–262**, **357–359**, **438–440**, **1172**                                | Fragmentary speech, recording setup, window/scroll management, browser frustration, filler. No distinct task reliably recoverable. Terminal content visible behind browser relates to another project; not requests to Juno.                   |

## Observed/reported defect ledger (do not overstate runtime verification)

- **Missing localization:** directly visible Account and org English chrome mixed with Slovak; R1-02.
- **Organization discoverability:** reviewer reports real users struggling, not independently user-tested here; R1-01.
- **Owner unable to invite colleagues:** explicit reported capability gap; members table consistent with it, but not a demonstrated failed invite submission; R1-04.
- **Duplicate pending moderation:** same #24 visible twice; R1-12.
- **Statements table overflow:** stated explicitly, sampled frame corroborates AI status/date collision; R1-26.
- **Analysis/report UI confusion:** existing Analysis looks like report, while discussion argues about desired behavior. **Do not report a reproduced numeric inconsistency bug:** hypothetical “16 vs 18” and two tabs in c1221–1231 illustrate design risk rather than an independently measured defect.
- **Empty source activity:** existing selected conversation shows empty source activity in Analysis (18m35s etc.). 15:15–15:23 c282–284 notes absence; nobody proves source attribution loss or asks for a specific fix. Treat as empty example/data limitation, not confirmed ingestion bug.
- **No demonstrated auth bypass, mobile failure, translation generation failure or report-service crash** in this review. Those would require evidence beyond noisy remarks or background terminal text.

## Cross-cutting dependencies / synthesis questions

1. Resolve organization vs conversation role matrix (owner/admin/moderator/viewer/ambassador/participant). Invitation eligibility and limited-workspace access depend on it; visual hiding alone is not authorization.
2. Keep three reporting layers explicit: **canonical data** (opinions/cards and unfiltered authorized detail), **live Analysis** (URL-configured experimental cohort and filtered results), **saved report** (named generated result/config with public/private access and chosen output cards). Do not accidentally substitute one for another just because they reuse charts.
3. Decide freeze/regeneration/revision behavior before promising report-edit invariants. A stable share link and named saved report are requested; lifetime immutable data is not fully agreed.
4. Input filters ≠ selected output cards ≠ public/private link visibility. Model separately; default output cards none in saved reports. Later-added cards should not leak automatically.
5. Need visual design decision for contextual analytic drill-down and saved/public card visualization. Dialog is favored in several remarks, subpage also permitted. Clear filter context and preserved experiment are the non-negotiable intent.
6. Confirm terminology (`názory`) and reconcile Settings tab order (last vs second) across recording 2. No fixed complete tab order can be safely inferred from recording 1.
7. Phase-sensitive Overview and pure moderation tab are design proposals; do not let them obscure the small confirmed fixes (org links, invite, translations, duplicate queue, table overflow, moderation entry points).
8. Translation scope covers final platform UI copy, not organization-authored opinion/card/report content. This analysis made no application or localization edits, so no translate workflow was run.

## Completion / evidence audit

- All transcript cues 1–1321 covered in contiguous reading and timeline; no omitted tail.
- 30 readable selected JPEG evidence frames plus one broad two-minute contact sheet (35 snapshots) all examined; sampling disclosed. Relevant frames attached by timestamp to each candidate; lack of direct visual proof explicitly noted where appropriate.
- Only review artifacts written: this analysis and `../evidence/r1-*.jpg`. No application edits, final tickets, or recording-2 analysis performed.
