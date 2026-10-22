# Recording 2 — exhaustive working task inventory

This is research input for synthesis, **not final tickets and not an implementation plan**. Recording 1 belongs to the other analyst. IDs below are local discussion references only.

## Method, coverage, and confidence

- Read **every line of `sources/recording-2.srt`**, sequentially in four `read` calls: lines 1–800, 801–1600, 1601–2400, 2401–2964; **all 741 cues**. No transcript sampling.
- Video metadata checked with ffprobe: 2593.926833 seconds (43:13.927), 4096×2304, 60 fps. Last spoken transcript cue ends 43:00.480; the remaining approximately 13 seconds have no transcript.
- **Visual inspection was sampled, not continuous video viewing.** Examined three contact sheets with 43 frames, one per minute at **00:30, 01:30, …, 42:30**. Also extracted and examined 15 larger readable browser crops at **01:20, 02:30, 04:30, 07:30, 10:30, 21:30, 24:30, 26:30, 32:30, 33:30, 34:30, 38:30, 40:30, 42:30, 42:50**. Screenshots are compressed JPEG, approximately 75–192 KB for individual frames; contact sheets approximately 3200×1800. All retained under `evidence/r2-*.jpg`.
- Transcript is noisy Slovak/Czech ASR, occasionally spurious English/Polish/Russian. Quotes below are **verbatim transcript**, including errors; explanatory English is interpretation, not a corrected quotation. A garbled cue is not treated as an unambiguous specification.
- “Confirmed” means the conversation ends with a reasonably explicit direction, not that it is implemented or technically safe. “Proposal,” “deferred,” and “observed” must not be converted into commitments by synthesis. Acceptance criteria marked **[inference]** are testable elaborations rather than spoken requirements.
- Screenshots establish visible UI, not successful persistence, permissions, root cause, or complete runtime behavior. No app code was changed or runtime tested by this analyst.

### Navigation conventions

Transcript anchors: [`../sources/recording-2.md#cue-121`](../sources/recording-2.md#cue-121). Viewer: [`../watch.html?recording=2&t=410`](../watch.html?recording=2&t=410). Each item gives exact cue ranges and playback times. Evidence links are relative to this working file.

## Evidence redaction register

Historical evidence-hygiene pass: reviewed retained R2 screenshots/contact sheets and initially applied solid black boxes to the regions listed below. **Current state: all three listed files have since been restored to their original unredacted visual content**, using the original crop/contact-sheet method; `file` verifies actual JPEG encoding for each. Restoration was completed before the instruction to stop further restoration. The rectangles below document the former masks only; no masks remain in these three files. No source video/transcript, tickets, application code, or unrelated evidence changed.

| File (under `evidence/`) | Timestamp / region redacted                                                                                          | Pixel rectangles (inclusive x,y; original retained image dimensions)                |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `r2-24m30s.jpg`          | 24:30, newly generated ambassador invitation URL, including wrapped token line                                       | (445,591)–(1128,632), 1700×1014 image                                               |
| `r2-overview-02.jpg`     | 24:30 cell (row 3, column 1) and 31:30 cell (row 4, column 4), generated ambassador invitation URL/token text        | (270,1137)–(502,1157); (2670,1577)–(2900,1595), 3200×1800 sheet                     |
| `r2-overview-03.jpg`     | 37:30 cell (row 2, column 2), Ghost authentication code in message subject, message body, and selected inbox preview | (1020,497)–(1355,514); (1120,604)–(1255,624); (940,497)–(1017,526), 3200×1800 sheet |

Other retained R2 evidence was unchanged. No invitation or verification strings are transcribed in this register.

## Executive decision ledger

1. **Do not reorganize/hide tabs dynamically by lifecycle.** A smaller lifecycle-aware Overview improvement is floated, not firmly committed (R2-01).
2. **Settings save bug and feedback:** show current saved canonical data after save and a confirmation toast; replace the in-page saved banner (R2-02/03).
3. **Embed simplification is a major explicit request**, not just default changes: call it iframe, require precise allowed domains at creation, assume HTTPS, remove layered organization/trusted-host/narrowing configuration and later the organization-level embed settings UI (R2-05–08, R2-18).
4. **Each iframe must have a source; source is not synonymous with iframe.** One source can serve an iframe and direct hosted conversation links. Channels remain a separate attribution dimension; iframe-specific channel input is judged unnecessary (R2-09–12).
5. **Access is for observers/moderators, not voting participants.** Rename misleading copy. Conversation moderator is not an organization-wide moderator. Observer is read-only. Direct outsider invite is desirable but the short-term organization-membership prerequisite is explicitly retained (R2-13–15).
6. **Ambassador report direction converges:** Report tab, read-only live discussion report with own source selected/locked, optional public shareable report, at most one, no arbitrary other sources/filters; generate on demand rather than automatically for every source (R2-17).
7. **Cross-discussion/global scoreboard expressly deferred** (R2-20).
8. **Real-site embed test fails and remains unresolved at end.** One intermediate frame shows a voting card, so avoid “never renders at all”; no proven root cause or successful resolution (R2-21).

## Candidate tasks and bounded requirements

### R2-01 — Make Overview relevant to the discussion stage (proposal; tab reordering rejected)

- **Problem:** early discussion Overview can announce irrelevant facts such as no statements awaiting review; tabs are relevant to different input/analysis/output intentions.
- **Direction / decision history:** 00:00–00:39, cues **1–13**. Explicit resistance to changing displayed tabs according to state, followed by a tentative narrower Overview adjustment. Do **not** infer a commitment to lifecycle-driven navigation or automatic tab hiding.
- **Evidence:** cue **5**, “tá by sa budú inak zobrazovať podľa toho, jak si stava.”; cue **9**, “Možno ten overroviu by som keď tak upravil potom.”; cues **10–11**, “keď si na začiatku diskúcia” / “žiadne statementy na review”. Cue **12** backs off: “tak to nemusíme radí.”
- **Candidate acceptance scope:** if pursued, early-stage Overview avoids irrelevant review-empty-state noise while later-stage relevant information remains available **[inference]**. Keep tabs stable; no approved complete information architecture redesign here.
- **Ambiguity:** suggestion is optional; stage boundaries and exact suppressed cards not specified. Opening refers back to recording 1; merge only after comparing it.
- **Dependencies:** Overview lifecycle/context decisions in recording 1.
- **Visuals:** overview sheet 01 at 00:30 shows report UI, not the alleged early Overview. This specific issue is transcript-supported, not independently demonstrated by the sampled frame.
- [Transcript](../sources/recording-2.md#cue-1) · [Play](../watch.html?recording=2&t=1)

### R2-02 — Fix repeat-saving settings reverting/resetting values (confirmed observed bug)

- **Problem:** first save looks saved, but there is no perceived feedback; saving again resets the form to defaults/old values.
- **Evidence / time:** **00:55–01:40, cues 20–33**. Cue **26**: “Keď uloží niečo tam druhý krát”; cues **29–30**: “nic mi nepově, že je to uložené” / “znovu uložit, tak to celé resetne.” Final cues **32–33**: “refreshnie tu pageu na tom ako” / “aktuálne dáta a zobrazíme confirmačný toast to je všetko.”
- **Final direction:** refresh/reconcile page with current saved data after a settings mutation; display a confirmation toast.
- **Scoped acceptance:** change a setting, save, see persisted current data; saving again must not reset it; success toast visible. Verify after navigation/reload **[inference]**. “Refresh” need not mean a hard browser reload: implementation mechanism was not settled.
- **Ambiguity:** precise field changed is not reliably recoverable from text; whether data is actually overwritten or stale form merely displayed requires reproduction.
- **Dependencies:** settings state/form persistence; R2-03 for presentation.
- **Visuals:** [01:20](../evidence/r2-01m20s.jpg) shows language/access and participant settings plus Save; [02:30](../evidence/r2-02m30s.jpg) shows resulting saved banner, but still images cannot prove repeat-save reset.
- [Transcript](../sources/recording-2.md#cue-20) · [Play](../watch.html?recording=2&t=55)

### R2-03 — Replace inline “settings saved” banner with toast (confirmed small UI request)

- **Problem:** saved notice is a full-width in-content green banner rather than the requested transient toast; users initially did not perceive confirmation.
- **Evidence / time:** **02:24–02:33, cues 50–53**, plus **32–33** at 01:31–01:39. Cue **50**: “toto to nemá být.”; cue **51**: “Nastavení uložení.”; cues **52–53**: “pěkný toast” / “zobrazí ok.”
- **Final direction / acceptance:** replace the in-page success banner with a toast following successful save. Do not equate this with fixing persistence itself (R2-02). Toast failure behavior/accessibility specifics **[inference]**, not discussed.
- **Ambiguity:** no exact duration, location, design, or mandate for every mutation across the application.
- **Dependencies:** R2-02; existing toast convention if any.
- **Visuals:** [02:30](../evidence/r2-02m30s.jpg) clearly reads “Nastavenia boli uložené.” in a green banner.
- [Transcript](../sources/recording-2.md#cue-50) · [Play](../watch.html?recording=2&t=144)

### R2-04 — Clarify public listed vs unlisted visibility / possible organization public listing (question answered; future proposal only)

- **Problem / question:** meaning of public-unlisted is unclear to reviewer.
- **Evidence / time:** **01:40–02:23, cues 34–49**. Cue **35**: “čo znamená verej na neuvedené ešte raz?”; cue **39**: “mohli byť nejaké momentálne live diskusia.”; cues **42–43**: “verejné ne uvedená” / “keď máš tu linku, že tam není vylistovaná”.
- **Direction:** explanation: listed public discussions could appear on the organization’s public surface; unlisted accessible by link but not listed. Private is mentioned but not explained fully. This is not an agreed request to build a directory now.
- **Candidate acceptance if clarification is needed:** user-facing terms distinguish discovery/listing from link access **[inference]**. Building an organization page with live discussions remains a proposal, not approved scope.
- **Ambiguity:** exact public landing URL and current existence of directory; private access rules not settled in this segment. Do not infer unlisted means authorization-free for all content.
- **Dependencies:** visibility model and organization public surface.
- **Visuals:** [01:20](../evidence/r2-01m20s.jpg) shows selected “Verejná, neuvedená” with generic explanatory text. No directory visually demonstrated.
- [Transcript](../sources/recording-2.md#cue-34) · [Play](../watch.html?recording=2&t=100)

### R2-05 — Rename Distribution/placements to iframe terminology (confirmed)

- **Problem:** “Distribúcia,” “umiestnenie,” and technical embed language are confusing for the actual iframe feature.
- **Evidence / time:** **06:43–07:24, cues 117–133**. Cues **119–121**: “volovať, že i frame” / “Distribúcia bude i frame, žiadne umiestnenie”. Later **32:54–33:24, cues 618–629** revisits/removes the layered settings.
- **Final direction:** call the distribution embed area iframe; eliminate “placement” terminology in that workflow.
- **Acceptance:** iframe label for the relevant embed area and its create/edit flow; no placement terminology there **[inference for consistency across all text]**.
- **Ambiguity:** ordinary source/channel link generator also exists on Overview. Do not indiscriminately rename every use of “distribution” throughout the product or remove direct-link distribution.
- **Dependencies:** R2-06–12, R2-18; recording 1 navigation decisions.
- **Visuals:** [02:30](../evidence/r2-02m30s.jpg) tab “Distribúcia”; [04:30](../evidence/r2-04m30s.jpg) “Umiestnenia”, “Upraviť umiestnenie”, “Vytvoriť umiestnenie”; [42:30](../evidence/r2-42m30s.jpg) also shows separate ordinary distribution-link card.
- [Transcript](../sources/recording-2.md#cue-117) · [Play](../watch.html?recording=2&t=403)

### R2-06 — Replace layered embed policy controls with a simple required domain list (confirmed; discussion reverses initial ideas)

- **Problem:** current iframe form exposes trusted-host selection, organization/host origin narrowing, optional rules and technical origin summaries. Users should not have to reason about these layers.
- **Evidence / time:** **03:32–07:24, cues 60–133**, revisited **32:47–33:24, cues 617–629**. Early **60–64**: host should be automatic; **89–94** says remove controls, not merely collapse them. Cue **91**: “Vždycky je to HTTPS, toto mají neriešiť”. Settled **121–123**: “pri vytvorení musí zadať domény, z ktorých to je dostupné” / “a ty domény sú presné.” Cue **131**: “každý tam musí zadať.”
- **Reversal:** initial “narrowed by default” proposal (**93, 96, 115**) is not the final UI specification; response **94** says there should be no such control. Final required exact-domain entry supersedes the optional narrowing mechanism.
- **Final direction / acceptance:** creation requires allowed domains; HTTPS assumed; no exposed trusted-host/narrowing/organization origin layering. Existing embeds should be editable with equivalent clear domain configuration **[inference; migration/edit handling not specified]**.
- **Ambiguity:** whether trusted-host machinery is removed internally or only hidden is not decided; no authorization/security architecture is specified. Do not use simplifying UI language as authority to remove security validation.
- **Dependencies:** R2-07/08 for matching and validation; R2-18 organization-level UI removal; R2-21 runtime fix.
- **Visuals:** [04:30](../evidence/r2-04m30s.jpg), [07:30](../evidence/r2-07m30s.jpg), [32:30](../evidence/r2-32m30s.jpg), [42:50](../evidence/r2-42m50s.jpg) verify the rejected complexity and raw origin/status summaries.
- [Transcript](../sources/recording-2.md#cue-60) · [Play](../watch.html?recording=2&t=212)

### R2-07 — Enforce exact allowed embedding domains; list subdomains separately (confirmed)

- **Problem:** someone could copy the iframe code/link from a publisher and embed it on an unauthorized site; uncertain whether a base domain covers subdomains.
- **Evidence / time:** **04:41–05:13, cues 76–86** and **06:13–07:09, cues 103–126**. Cues **79–80**: “iFrame sa vie načítať len na stránke pravdy”; **104–107** compare pravda.sk and noviny.pravda.sk; **123**: “domény sú presné”; **125–126**: “noviny podka pravda” / “obitve tam musíš dať.”
- **Final direction:** explicitly entered precise domains only. Parent and subdomain are not interchangeable; include both if both are desired.
- **Acceptance:** iframe works on configured domain; copied embed fails on an unconfigured unrelated domain; parent-only configuration does not automatically admit a subdomain (and converse); both explicit entries work **[test formulation inference]**.
- **Ambiguity:** ports, www equivalence, paths, wildcard input handling, multiple nested frames, HTTP/local dev exceptions not specified. Exact-domain direction is clear; protocol-level implementation is not.
- **Dependencies:** required domain UI R2-06; normalization R2-08; functioning embed R2-21.
- **Visuals:** [04:30](../evidence/r2-04m30s.jpg) empty origin rules; [32:30](../evidence/r2-32m30s.jpg) documents current wildcard-capable organization rules. The recording explicitly chooses a simpler precise-domain approach, not those wildcard controls.
- [Transcript](../sources/recording-2.md#cue-76) · [Play](../watch.html?recording=2&t=281)

### R2-08 — Normalize domain input with or without HTTPS (confirmed small validation request)

- **Problem:** nontechnical users may paste either bare domain or full HTTPS origin; should not fail because of format.
- **Evidence / time:** **07:08–07:24, cues 127–133**. Cue **127**: “musí byť nejakú validáciu.”; **128–129**: “pravdopodcajska alebo HTTPS” / “tak nech to obitve hieno je”. Earlier **91**: always HTTPS.
- **Final direction / acceptance:** accept bare domain and HTTPS-prefixed equivalent; normalize both to same allowed HTTPS domain **[normalization wording inference]**. Still require an entry (131–132).
- **Ambiguity:** no specification for trailing slash, article URL, whitespace, malformed schemes, HTTP conversion, duplicate entries, or validation error copy; these need design rather than claimed recording requirements.
- **Dependencies:** R2-06/07.
- **Visuals:** [04:30](../evidence/r2-04m30s.jpg) current raw technical origin text; desired normalized UI not yet shown.
- [Transcript](../sources/recording-2.md#cue-127) · [Play](../watch.html?recording=2&t=428)

### R2-09 — Require an existing source for every iframe (confirmed)

- **Problem:** iframe creation currently permits “Bez zdroja” (no source), undermining attribution; concern about inconsistent duplicate names for the same source.
- **Evidence / time:** **08:28–10:32, cues 158–194**. **160** proposes “select z existujúcich zdrojov”; **162–165** use Pravda as example and avoiding different names for same thing. Final **185–190**: “nebude tu môcť byť Be zdroja” / “každý iFrame musí mať zdroj” / “každý ifreme musí mať zdroj.”
- **Final direction / acceptance:** source required on iframe creation, selected from organization sources; source assignment survives save and copied embed use **[persistence test inference]**. Reuse same source rather than retyping a name for each embed.
- **Ambiguity:** whether to support inline creation of new source is not discussed; handling existing source-less embeds and inactive sources unresolved. Do not extend iframe source requirement to all ordinary participant links.
- **Dependencies:** organization sources; R2-11 conceptual boundary; R2-12 selector UX.
- **Visuals:** [07:30](../evidence/r2-07m30s.jpg) shows “Pevný zdroj (voliteľné)” and “Bez zdroja”; [10:30](../evidence/r2-10m30s.jpg) menu contains existing sources plus no-source option.
- [Transcript](../sources/recording-2.md#cue-158) · [Play](../watch.html?recording=2&t=508)

### R2-10 — Replace iframe required name with optional description (confirmed small request, repeated)

- **Problem:** iframe name is internal, not used in script or attribution, and adds pointless required input; source supplies meaningful identity.
- **Evidence / time:** **09:19–10:32, cues 174–194**, reaffirmed **17:15–17:22, cues 341–344**. **178–182**: name only for administrator, “To jméno tam nefiguruje vůbec nako.”; **192–193**: “voliteľný popis” / “Keď si tam chce niečo napísať”; **343–344**: “ide tam popis” / “Názoven pitočný”.
- **Final direction / acceptance:** optional free-text description in place of required iframe name; allow creation without it; do not use it as source identity **[last two test statements inference]**.
- **Ambiguity:** exact label, description display in list, length and migration of old names not specified. Not a request to remove names from actual source entities.
- **Dependencies:** R2-09 required source, R2-05 terminology.
- **Visuals:** [04:30](../evidence/r2-04m30s.jpg), [07:30](../evidence/r2-07m30s.jpg), [10:30](../evidence/r2-10m30s.jpg) show current “Názov” input and internal name above script.
- [Transcript](../sources/recording-2.md#cue-174) · [Play](../watch.html?recording=2&t=559)

### R2-11 — Preserve source independently of iframe transport and keep channel separate (agreed model; regression/clarification candidate)

- **Problem:** extended disagreement treats iframe as a source or a separate class of source. That conflates attribution partner/person with transport, and would split a publisher’s activity between embedded and hosted journeys.
- **Evidence / time:** **10:55–17:22, cues 200–344**. Initial proposal **208**: “každý ambasador je zdroj, ale nie každý zdroj je ambasador.” **214–215** calls iframe conceptually a source. Rebuttal **226**: “iframe není zdroj”; **230–244** one publisher has iframe and social link with same source; **249–252** source means where the voter came from. Repeated journey **257–276**, **300–310**: article → full report on Juno → back to discussion → vote retains Pravda as source. **285–295**: ambassador/Pravda can both be sources, vote through iframe or Juno, channels separate. **320–325**: channels allow ambassador to compare Instagram/Facebook performance.
- **Final direction:** source is reusable provenance entity (person, media partner, etc.), not a rendering mechanism. An iframe references a source. Same source can attribute hosted-link traffic too. Channels are an additional dimension, not source replacements.
- **Acceptance / scope:** one source usable in iframe and hosted conversation link; publisher-source attribution retained through report/back-to-discussion journey; reporting can filter by source regardless of transport; optional per-link channel distinguishes Instagram/Facebook **[testable elaboration inference]**.
- **Ambiguity:** speakers explicitly note source-assignment conditions are a **separate** topic (**278–282**). First/last-touch rules, conflicting existing attribution, attribution to participant vs vote vs statement, and duration must not be invented from this recording. **314–318** acknowledges several attribution levels, without defining them.
- **Rejected/not settled:** do not implement “iframe is itself source”; no accepted new separate media-source vs ambassador-source taxonomy (**334–340** is recollection/question, not a migration decision).
- **Dependencies:** shared source entities, link/report/back navigation, participant attribution. May be existing behavior explained, not necessarily a new feature; verify before ticketing.
- **Visuals:** sheet 01 11:30–15:30 stays on embed form during conceptual discussion; sheet 02 16:30 shows voting page; [26:30](../evidence/r2-26m30s.jpg) explicitly shows ambassador source included automatically and channel optional; [34:30](../evidence/r2-34m30s.jpg) organization source list.
- [Transcript](../sources/recording-2.md#cue-200) · [Play](../watch.html?recording=2&t=655)

### R2-12 — Simplify redundant iframe channel field; improve source selector search (two small requests, different confidence)

**A. Iframe channel: redundancy agreed; removal is a strong interpretation, not an explicit final delete command**

- **Problem:** iframe-specific channel setting is redundant; channel belongs on shared direct links, not fixed code for a page.
- **Evidence / time:** **07:30–08:29, cues 137–158**. Initially **141–146** considers channel in iframe as in links. **147**: “To je zbytočné.”; **149–152** points out channel written in code, “to je zbytečné užit.”; **154–157** publisher’s social shares point to publisher page, then agreement.
- **Candidate acceptance:** omit fixed-channel field in iframe create/edit UI **[inference from redundancy discussion; confirm before making mandatory]**, while retaining channel control on ordinary source-bearing links and ambassador links. Retaining these elsewhere follows later explanation **320–325** and **492–494**. Neither a blanket removal of channels nor a fully explicit field-deletion instruction is supported.
- **Ambiguity:** exact automatic channel attribution for embedded visits is not settled. Do not invent referrer or UTM behavior.

**B. Searchable source selection: strong request, implementation unspecified**

- **Problem:** native select is awkward; typing starts native/OS selection behavior rather than clearly searching sources.
- **Evidence / time:** **10:42–10:55, cues 195–198**. **195**: “Toto se bude muset změnit.”; **196–197** references starting to type / Mac behavior; **198**: “miesto tam vyhľadáš.”
- **Acceptance:** allow finding a source by typing in the selection workflow **[inference of intended searchable selector]**. Specific combobox design, filtering and keyboard semantics not spoken.
- **Ambiguity:** deictic “toto” plus garbled ASR makes exact control less certain, though visible native source menu strongly supports interpretation.
- **Dependencies (both):** R2-09 required reusable source; R2-11 separate source/channel model.
- **Visuals:** [07:30](../evidence/r2-07m30s.jpg) shows both fields; [10:30](../evidence/r2-10m30s.jpg) native source menu; sheet 01 11:30 still native menu.
- [Transcript A](../sources/recording-2.md#cue-137) · [Play A](../watch.html?recording=2&t=453) · [Transcript B](../sources/recording-2.md#cue-195) · [Play B](../watch.html?recording=2&t=642)

### R2-13 — Relabel conversation access as observer access, not participant invitation (confirmed copy request)

- **Problem:** “Pozvať účastníkov” misleadingly describes granting admin-side conversation observer/moderator access to existing organization members, not inviting voting participants.
- **Evidence / time:** **17:28–18:22, cues 346–361**, **20:41–21:49, cues 402–423**, **22:54–23:06, cues 446–449**. **350–356** clarifies organization members assigned moderator/observer for this discussion; **418–420**: “pzvate pozorovateľov” / “Pizvať pozorovateľov.” / “nie sú účastní”; **448–449** distinguishes _prizvať_ from _pozvať_ (ASR noisy).
- **Final direction:** use observer terminology and wording consistent with assigning access; distinguish discussion-scoped moderator from organization moderator.
- **Acceptance:** title/find/current-access/count copy does not mislabel observers as voting participants **[scope inference based on visible related labels]**; moderator choice still available and clearly conversation-scoped. Exact Slovak final verb needs copy review, not blind use of ASR.
- **Ambiguity:** “Prístup” tab itself not explicitly renamed; do not infer every participant noun throughout app should change. Is heading “Prizvať pozorovateľov” or “Pozvať pozorovateľov”? Audio/transcript verification may be needed.
- **Dependencies:** R2-14 permissions, R2-15 membership/invite distinction.
- **Visuals:** [21:30](../evidence/r2-21m30s.jpg) heading “Pozvať účastníkov”, subheading “Nájsť účastníka”, current count “1 účastník s prístupom ku konverzácii”; explanatory text already mentions observer/moderator.
- [Transcript](../sources/recording-2.md#cue-346) · [Play](../watch.html?recording=2&t=1048)

### R2-14 — Document/enforce read-only observer versus discussion moderator scope (confirmed principle; detailed visibility partly tentative)

- **Problem:** reviewer asks where rights are documented and what observers can access/change; one-off outsiders/ambassadors should not need broad organization powers.
- **Evidence / time:** **20:41–22:49, cues 402–445**. **406–408** moderator “pre túto diskusiu”, not organization. **424–425** asks about written permissions. **426–429**: moderator moderates statements; observer “iba vidět”, “viver”. **431–437** tentatively permits seeing summaries but not creating/editing or managing sources: “Nie je ju vytvárať, editovať” / “riešiť zdroje” / “môžu len klikať”. **439–444** considers sensitive information/screenshots but does not settle export policy.
- **Final direction / acceptance:** observer read-only; no creation, edits, source management; discussion moderator can moderate statements only within authorized conversation. Make role distinction understandable **[explicit permission documentation request is a question, documentation UI is inference]**.
- **Ambiguity:** exact screen visibility, raw votes/participants, summaries/reports, downloads and export are not fully settled. The “maybe they should see summaries” wording is tentative. Screenshots cannot realistically prevent disclosure, but no screenshot-blocking feature was requested.
- **Dependencies:** access repository/role model; R2-13 labels; do not treat parent org access as implicit permission for everything.
- **Visuals:** [21:30](../evidence/r2-21m30s.jpg), sheet 02 22:30 show role dropdown/access assignment; no observer-mode permission testing performed in sampled frames.
- [Transcript](../sources/recording-2.md#cue-402) · [Play](../watch.html?recording=2&t=1241)

### R2-15 — Invite nonmembers from access search and assign conversation role (proposal; short-term two-step flow retained)

- **Problem:** to give an external person discussion-specific access, admin currently must invite them to organization, wait for acceptance, return to discussion access, find and add them. Reviewer wants invite affordance here.
- **Evidence / time:** **18:16–20:34, cues 360–401** and **22:54–23:23, cues 446–454**. **360**: “dalby jsem tu možnost pozvy.”; **369–373** lays out missing org invitation then acceptance then assignment. **379–401** rationale: consent avoids attaching arbitrary users to unwanted organizations. Final interim **446–447**: “Možno zatiaľ nechá tak” / invite to organization then assign. Immediately **450–454** future desired search-email flow: **452–453**, “zajbeš ten e-mail” / “pošlem e-mail, aby som 3 pridal do organizácie a zároveň”.
- **Final direction:** preserve acceptance/consent. Integrated invite is a desired future flow, **not an unconditional instruction to bypass organization membership**. Interim leave org-invite-first then assign flow. The statement that org inviting “momentálne to nemáme” (**370**) is evidence of a missing prerequisite, not a complete specification of new organization onboarding.
- **Candidate future acceptance:** when an email is not a selectable existing member, offer invite that, when accepted, joins organization and grants selected conversation access **[completion of truncated “a zároveň” is inference]**. No unconsented automatic organization addition. Interim labels should describe assignment accurately.
- **Ambiguity:** whether the future combined flow was accepted for immediate delivery; role of pending invitations; invitation emails, expiry, re-invite, membership role and rejection behavior unspecified. These require clarification before ticket creation.
- **Dependencies:** organization invitations, consent acceptance, conversation grants; R2-13/14. Distinct from already existing ambassador invite mechanism R2-16.
- **Visuals:** sheet 02 17:30–23:30, [21:30](../evidence/r2-21m30s.jpg) existing-member results and assignment only. No unknown-email invite shown.
- [Transcript](../sources/recording-2.md#cue-360) · [Play](../watch.html?recording=2&t=1096)

### R2-16 — Ambassador onboarding, visibility and localization checks (existing flow explained; two observed issues)

**Existing behavior to preserve, not a new task by itself**

- **23:33–25:33, cues 456–493:** multi-use seven-day invite; recipient signs in/creates account; joins organization and this discussion as ambassador; source automatically created/linked. **458**: “7 nový odkaz, ktorý môže prijať viacero ľudí”; **466–468**: sign in → organization and discussion; **480–488** combines creating user/source instead of manually creating sources and sending links. **492–493:** ambassador manages own channels. No request to change invite expiry or multi-use behavior.

**A. Localize ambassador UI (observed explicit defect)**

- **25:33–25:43, cues 494–495:** **495** “Zapravě to není praložené.”
- **Problem / direction:** ambassador interface is untranslated. Localize platform UI rather than organization-authored conversation title.
- **Acceptance:** ambassador interface copy follows chosen supported UI language **[inference]**, including summary, source/link/channel controls; exact locale and language-choice mechanism not specified.
- **Visual:** [26:30](../evidence/r2-26m30s.jpg) shows English chrome (“Share this conversation,” “Overall conversation,” “My source,” “Your invitation link”) after Slovak admin flow. This corroborates observation but alone does not prove locale mismatch, because the incognito user may have an English locale.

**B. Check missing ambassador discussion in conversation listing (observed concern; possible false alarm/context mismatch)**

- **26:12–26:38, cues 497–511:** **501** “mám tu len jednu konverz.”; **502** “som ambasador, nevidím tu konverzaci, ktoré jsem”; **504–507** then notes one assigned and sees Ambassador. Demonstrated current page is a different discussion (“Čo očakávate od Juno?”) from earlier strategy discussion.
- **Candidate acceptance:** accepted ambassador assignments appear in that user’s conversation list and open their ambassador view **[inference]**. Reproduce before declaring a confirmed bug: wrong discussion/invite or just explaining limited permissions is possible.
- **Ambiguity:** transcript could mean “I only see the one discussion I am assigned to,” which would be correct; no decisive resolution. Do not promote as definite lost assignment.
- **Dependencies:** invite acceptance, membership visibility, source creation, localization; compare invite used with current discussion.
- **Visuals (both):** [24:30](../evidence/r2-24m30s.jpg) invitation and zero accepted count; sheet 02 25:30 shows accepted list; [26:30](../evidence/r2-26m30s.jpg) ambassador view, fixed source and optional channels. No legible listing frame establishes the missing item conclusively.
- [Transcript](../sources/recording-2.md#cue-456) · [Play onboarding](../watch.html?recording=2&t=1413) · [Play localization](../watch.html?recording=2&t=1533) · [Play listing](../watch.html?recording=2&t=1579)

### R2-17 — Give ambassadors a constrained own-source live report and shareable public variant (confirmed direction after several alternatives)

- **Problem:** ambassador sees aggregate/source numeric activity and public discussion report link, but wants an actual report about their recruited people, viewable/shareable outside admin. Creating all source-specific reports automatically is expensive and unnecessary.
- **Full discussion:** **26:44–31:26, cues 515–604**. Some early lines are garbled; final agreement is much clearer. **515–525 (26:44–27:19)** may also ask about ambassador access to special cards (cue 515 is transcribed “ambasador by malé prysor jsou krátky”). This possible small request is retained as **unresolved**, not treated as permission to expose special-card answers. The sampled screen stays on ambassador overview, so it does not resolve the spoken referent; original-audio clarification is required if separate card access is proposed.
- **Evolution / important reversals:**
  - **515–528 (26:44–27:30):** asks ambassador access to reports; distinguish viewing from creating and the computation behind a report.
  - **533–542 (27:37–28:13):** automatic report per ambassador source considered; distinguishes live discussion report from separately defined report. **536** “tak sa pre ního vytvorí report OK” is an option explored, **not** final commitment to eager generation.
  - **546–553 (28:19–28:50):** button vs tab, “môj custom report alebo môj report,” generate on click.
  - **555–563 (28:53–29:19):** must be sendable; compute cost of 100 sources supports on-demand generation.
  - **568–570 (29:30–29:44):** proposes “môj report” button.
  - **571–580 (29:44–30:17):** counterproposal accepted: **574** “Bude to nový tabu report.”; **576–578** “live report tej discusie”, cannot edit, “môj zdroj”; **579** public option; **580** “Môže byť, môže byť.”
  - **581–587 (30:17–30:47):** ambassador wants to send to own organization/followers, **not admin interface requiring access**.
  - **588–603 (30:47–31:23):** restrict report creation: **590–591** only one, no repeated creation; **593–597** public, no arbitrary filters, own source only; avoid automatic reporting for everyone and admin individually creating each report; make them visible “tu” (**603**, exact listing destination deictic).
- **Final requested scope / acceptance:**
  1. Report tab in ambassador view exposes live discussion report scoped to own source.
  2. Ambassador cannot freely edit report or choose other sources/arbitrary filters.
  3. Can make/create public report suitable for sharing externally without entering admin interface.
  4. At most one such report per ambassador context; reuse rather than duplicates.
  5. Generate/persist public report when requested, not eagerly for every source; no admin manual per-source setup.
  6. Public report source is locked to ambassador’s source **[read-only enforcement/test formulation inference, direction is explicit]**.
  7. Result appears in appropriate report listing **[inference from 603; exact list unresolved]**.
- **Ambiguities needing synthesis:** Does tab access itself compute a transient report, or does “make public” trigger persistent generation? Is one report keyed by ambassador user, source, or source+discussion? Exact “live” freshness/update schedule, computation trigger, public revoke/visibility, titles, download/export, generation progress/error state not specified. General discussion report vs source-specific live display needs implementation interpretation; do not give broad report builder access.
- **Dependencies:** own-source authorization; reporting/analysis computation; existing live report rendering; public share URLs; R2-16 onboarding. Related observer report visibility R2-14 is not the same role.
- **Visuals:** [26:30](../evidence/r2-26m30s.jpg) actual starting interface: aggregate vs “My source” counts, source-bearing link, public report link; sheet 02 27:30–30:30 remains same ambassador interface while design discussed. New Report tab is **proposed/accepted direction, not shown implemented**. Sheet 02 31:30 returns to admin ambassador list.
- [Transcript](../sources/recording-2.md#cue-515) · [Play](../watch.html?recording=2&t=1604) · [Final convergence](../watch.html?recording=2&t=1784)

### R2-18 — Remove organization-wide embed settings/trusted-host management gate (confirmed; follow-up to iframe simplification)

- **Problem:** separate organization-level embed policy/host settings complicate creation and can block an otherwise created active embed; duplicates per-iframe allowed-domain configuration.
- **Evidence / time:** **32:47–33:24, cues 617–629**. **619–622** strongly rejects current setup; **624–626** create iframe → it works; without creation no iframe exists; **628–629** remove embed/identity/organization-rules settings (ASR coarse). Read with earlier **121–133** required exact-domain decision, **not** as allowing all sites.
- **Final direction / acceptance:** no separate global organization embed-enable/identity/trusted-host setup prerequisite for a created iframe; required per-iframe configuration suffices. Remove redundant org embed settings navigation/page from normal admin flow **[exact route deletion is inference; UI removal explicit in substance]**. Preserve security boundaries using configured exact domains; this is not authorization to ship insecure arbitrary-host embeddings.
- **Ambiguity:** low-level identity integration beyond simple anonymous embed is not discussed enough to delete all backend identity features. Existing host/organization configurations need migration planning, not specified in recording.
- **Dependencies:** R2-06–08, R2-21. Do not retain the rejected organization gate merely “enabled by default” and call request complete.
- **Visuals:** [32:30](../evidence/r2-32m30s.jpg) organization policy currently “Zakázané,” wildcard origin list and reusable trusted host creator; [33:30](../evidence/r2-33m30s.jpg) ordinary org settings still has separate embed nav item; [04:30](../evidence/r2-04m30s.jpg) organization-embedding-disabled warning above an Active placement.
- [Transcript](../sources/recording-2.md#cue-617) · [Play](../watch.html?recording=2&t=1967)

### R2-19 — Organization navigation under profile / organization switcher (prior decision recalled; extra switcher proposal not finalized)

- **Problem / question:** where “my organizations” should live and how to switch once inside an organization.
- **Evidence / time:** **33:42–34:15, cues 632–648**. **633–635** recalls agreed “pod profil” / “mojej organizácie”. **636–641** distinguishes initial view from already in organization. **643–646** suggests organization control could open multiple organizations; **647–648** “Okay”, “Nice.”
- **Direction:** preserve recalled profile access to organizations; contextual organization selection within organization is explained. Optional clickable switcher is mentioned as normal practice; not clearly a new requirement to implement here.
- **Candidate acceptance:** organization list reachable from profile; once inside organization user can discover/switch organizations via appropriate control **[switcher acceptance inference]**.
- **Ambiguity:** deictic pointer targets not recoverable from text alone; exact final placement and whether already implemented must be compared with recording 1. Avoid treating an explanation as mandatory duplicate navigation.
- **Dependencies:** recording 1 navigation decisions, multi-organization memberships.
- **Visuals:** [33:30](../evidence/r2-33m30s.jpg) organization identity at sidebar top and profile at bottom; sheet 03 34:30 shows same context. A multi-org dropdown is not shown in selected frames.
- [Transcript](../sources/recording-2.md#cue-632) · [Play](../watch.html?recording=2&t=2022)

### R2-20 — Cross-discussion/global ambassador scoreboard (explicitly deferred; do not schedule as confirmed work)

- **Problem:** YDF had two discussions; each has its own scoreboard. Historical workaround was a fake discussion aggregating both to support participant drawing/reward by aggregated votes.
- **Evidence / time:** **34:44–36:24, cues 653–688**, core explanation **664–675**. **666**: “každá diskusia má svoj vlastní scorboard”; **670–672** fake discussion aggregating data; **674–675** “UID scorboard” / “Ambasador skorboard.” Final **678–680**: “by jsem to neriešil” / when relevant decide level; **682–685** organization-created scoreboard vs discussion-bound; **687**: “OK, okay, zatiaľ neviešme.”
- **Final direction:** explicitly leave for later. No implementation now.
- **Future candidate acceptance only:** aggregate selected discussions for a campaign/organization scoreboard without fake discussion **[inference, scope not agreed]**. Selection, deduplication, metrics, prizes/drawing, identity key and scope all unresolved.
- **Dependencies:** future campaign/scoreboard product decision, source aggregation and user identity. Not part of R2-17 ambassador report.
- **Visuals:** sheet 03 35:30 shows old yellow DEMDIS scoreboard page; 34:30/36:30 organization source list. [34:30](../evidence/r2-34m30s.jpg) source tags include “YDF ambassador.”
- [Transcript](../sources/recording-2.md#cue-653) · [Play](../watch.html?recording=2&t=2084)

### R2-21 — Repair copied script embed on real Ghost-hosted site (confirmed observed bug, unresolved)

- **Problem:** actual integration into DEMDIS Ghost test article does not reliably render/expand; inspectors examine loader script, frame creation and mount/container selection. Final result still described as broken.
- **Evidence / time:** setup **36:32–38:28, cues 691–706**; investigation **39:07–43:00, cues 707–741**. **691** “zkusme oto když ten iFrame.”; **698–699** publish/Ghost. **707** “Nie ekspandło.”; **709** “niefuguje iframe”; **716–719** create iframe then mount/append; **723–725** container/querySelector; **726** “nie wiem nie funguje to.”; **739–741** “nefunguje to” / “fixné fixní to.” / “máme referenci”.
- **Final direction:** fix based on actual failing reference embedding. No confirmed root cause or proof of final repair in recording.
- **Scoped acceptance:** copy generated code from configured iframe; paste into Ghost HTML article, publish and load real page; render usable Juno voting experience; mount into correct container and expand/size to display content **[specific test formulation inference from symptoms/debugging]**. Verify repeat/reload and domain restriction **[inference]**. Do not limit validation to standalone Juno page or a mocked host.
- **Important nuance:** [38:30](../evidence/r2-38m30s.jpg) host article blank where embed expected; **[40:30](../evidence/r2-40m30s.jpg) visibly contains a voting card** during debugging. Therefore “iframe never appears” is too strong. Initial absence, reported failure to expand, transient rendering, and final unresolved conclusion coexist. May be loader/initialization/height/policy interactions; no speculative diagnosis should become ticket fact.
- **Ambiguities:** exact copied script attributes and full expected sizing not legible in selected screenshots; several experiments may change host markup/configuration. No root-cause claim (CSP, CORS, wrong query selector, Ghost script stripping, etc.) is established. Browser console includes unrelated site/extension 404s; do not label them Juno failures without reproduction.
- **Dependencies:** R2-06–08 and R2-18 simplify config, but runtime bug remains independently actionable; source R2-09; real Ghost host access for reproduction.
- **Visuals:** sheet 03 36:30–42:30 for sequence; [38:30](../evidence/r2-38m30s.jpg) published `demdis.sk/juno-test/` with console; [40:30](../evidence/r2-40m30s.jpg) card plus `v1.js` source under network inspector; [42:50](../evidence/r2-42m50s.jpg) returns to embed configuration. Configuration now says embedding allowed anywhere, unlike earlier disabled policy; **this troubleshooting state is not a reversal of the earlier exact-domain product decision**.
- [Transcript](../sources/recording-2.md#cue-691) · [Play setup](../watch.html?recording=2&t=2192) · [Play failure](../watch.html?recording=2&t=2347) · [Play final](../watch.html?recording=2&t=2544)

### R2-22 — Investigate final “cannot remove” remark (unclear fragment; do not silently omit or invent task)

- **Evidence / time:** **42:16–42:29, cues 732–736**. **733** “vidíš mechanizm vložki?”; **734–735** “Nazi si tu” / “nedá odstranovat”; **736** “ko to dobilo.”
- **Problem / direction:** possible complaint that something cannot be removed in embed mechanics/UI. ASR is too damaged and pointer target too unclear to identify whether name, script, config row, or another element. No confidently recoverable final requested solution.
- **Candidate acceptance:** **not specifiable from transcript**. Revisit original audio/video around this interval with reviewer before creating deletion task. Do not confuse with well-supported required-name → optional-description request R2-10 or infer a hard-delete feature.
- **Dependencies:** clarification and embed bug R2-21.
- **Visuals:** sheet 03 42:30 and [42:30](../evidence/r2-42m30s.jpg) show Overview distribution card after navigation; [42:50](../evidence/r2-42m50s.jpg) shows embed edit section collapsed. Neither proves what was unremovable at 42:22.
- [Transcript](../sources/recording-2.md#cue-732) · [Play](../watch.html?recording=2&t=2536)

## Visual-only follow-ups (not spoken commitments)

These are retained to avoid losing observed clues, but should **not** automatically become review-requested tasks.

- **Relative-looking link previews/invites:** [24:30](../evidence/r2-24m30s.jpg) renders invite beginning `/o/demdis/.../ambassador-invite/...`; [26:30](../evidence/r2-26m30s.jpg) link preview begins `/o/demdis/c/...?...`. External sharing is central to discussion, so verify copied clipboard contains a full absolute URL **[inference]**. Displaying a relative preview does not prove copied link is broken. Relevant cues **458–468, 511–512, 581–586**; no explicit request to fix URL format.
- **Contradictory current embed status:** Active badge alongside organization-disabled notice at [04:30](../evidence/r2-04m30s.jpg), plus technical summaries with `https:` and `'none'`. Supports simplification R2-06/18; not separate proven status bug.
- **Wide/poor-looking source or scoreboard UI:** **36:26–36:31, cues 689–690**, “vyzerá jak shit” but no concrete requested redesign. Sheet 03/source list and old scoreboard context do not justify inventing a visual redesign task.
- **Slug mention:** **34:26–34:33, cues 649–652**, “Slug it and instinguish.” then assent/garbled response. [34:30](../evidence/r2-34m30s.jpg) shows source slugs under source names. No sufficiently intelligible request to rename/remove/expose/copy slugs. Preserve as unresolved non-task remark.
- **Host identity explanation is accepted, not a task:** **42:40–42:53, cues 737–739**, “Identita hostiteľa.” / “Nie je oprávněná ... to je ok, to je dobré.” [42:50](../evidence/r2-42m50s.jpg) says host identity is not authorized and Juno-managed anonymous continuity is used. Do not misclassify that status as the root cause or an explicit identity-repair requirement.

## Entire-transcript coverage timeline

Ranges below collectively cover **cues 1–741** without omitted discussion. Timing gaps often indicate clicking, reading or silence; sampled visuals are not a continuous observation log.

| Cues    | Time        | Discussion / disposition                                                                                                                                                                            |
| ------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1–13    | 00:01–00:39 | Input/analysis/output phase relevance; resist state-changing tabs; tentative Overview relevance improvement. R2-01.                                                                                 |
| 14–19   | 00:40–00:53 | Transition, says settings are otherwise OK. No additional requirement.                                                                                                                              |
| 20–33   | 00:55–01:39 | Reproduce repeated-save reset and missing perceived save feedback; canonical refresh + toast. R2-02/03.                                                                                             |
| 34–49   | 01:40–02:23 | Public-listed/unlisted explanation; possible public org discussion listing. R2-04, future proposal not settled delivery.                                                                            |
| 50–54   | 02:24–02:35 | Inline saved banner rejected, toast requested. R2-03.                                                                                                                                               |
| 55–59   | 02:40–03:09 | Move into distribution; host/source remarks, predefined sources. Garbled English at 55–56; no separate firm requirement.                                                                            |
| 60–75   | 03:32–04:40 | Host/HTTPS automatic, origin setup/security explanation, only intended publisher should host. R2-06/07.                                                                                             |
| 76–88   | 04:41–05:20 | Copied iframe on unrelated site; constrain to publisher origin. R2-07.                                                                                                                              |
| 89–116  | 05:21–06:42 | Remove narrowing/host controls vs narrowed-by-default suggestion; discuss required address, base vs subdomain. Intermediate ideas superseded by next segment. R2-06/07.                             |
| 117–133 | 06:43–07:24 | Final iframe naming, mandatory precise domains, both parent/subdomain listed, normalize HTTPS input. R2-05–08.                                                                                      |
| 134–157 | 07:26–08:28 | Other fields initially OK; channel explanation then fixed iframe channel considered redundant. R2-12A.                                                                                              |
| 158–194 | 08:28–10:32 | Existing-source selection, script/placement ID explanation, name internal/redundant; source mandatory; optional description. R2-09/10.                                                              |
| 195–199 | 10:42–10:55 | Native selection/typing on Mac; change to searchable source control. R2-12B.                                                                                                                        |
| 200–228 | 10:55–12:32 | Conceptual sources vs ambassadors/media/iframe debate. Not finalized new taxonomy. R2-11.                                                                                                           |
| 229–252 | 12:32–13:26 | Same publisher can embed and share hosted links; iframe is not source. R2-11.                                                                                                                       |
| 253–282 | 13:26–15:01 | Source attribution through full-report/back-to-discussion journey; assignment conditions separate topic. R2-11.                                                                                     |
| 283–330 | 15:01–16:55 | Reiterates arbitrary source identity, transport independent, channels for ambassador Instagram/Facebook comparison. R2-11.                                                                          |
| 331–344 | 16:56–17:22 | Recollection of two source types, not accepted model change; optional description reiterated. R2-10/11.                                                                                             |
| 345–361 | 17:28–18:22 | Access search only existing org members; scope to this discussion; request invite here. R2-13/15.                                                                                                   |
| 362–401 | 18:29–20:34 | Existing member assignment vs true invitation; org invite acceptance prerequisite; consent rationale and abuse example. R2-15. Garbled joking example does not imply additional anti-abuse feature. |
| 402–423 | 20:41–21:49 | Observer vs discussion moderator vs organization role; rename participants to observers. R2-13/14.                                                                                                  |
| 424–445 | 21:54–22:49 | Rights question, observer read-only, summary viewing tentative, no creating/editing/source management; sensitive info and screenshots. R2-14; no accepted screenshot prevention.                    |
| 446–455 | 22:54–23:28 | Interim keep org invite first, then assignment; future email-in-search combined invite idea. R2-15, proposal not settled immediate scope.                                                           |
| 456–473 | 23:33–24:49 | Demonstrate existing reusable 7-day ambassador invite, auth, joins org/discussion, asks about list. R2-16 background.                                                                               |
| 474–493 | 24:51–25:33 | Ambassador automatically source; combines user/source creation, manages own channels. Existing behavior explained, not new manual workflow request.                                                 |
| 494–514 | 25:33–26:44 | Untranslated ambassador UI; login/current conversation visibility, overall vs own-source stats and link copying. R2-16A/B.                                                                          |
| 515–543 | 26:44–28:13 | Want reports; viewing vs creating and computation; possible eager source report vs live discussion report. R2-17 alternatives, not final eager-generation decision.                                 |
| 544–570 | 28:13–29:44 | Button/tab, my report, generation when requested, external sharing and cost of many sources. R2-17.                                                                                                 |
| 571–604 | 29:44–31:26 | Final convergence: Report tab, read-only live report locked to own source, public share option, only one public report, no arbitrary filters/sources. R2-17.                                        |
| 605–616 | 31:42–32:26 | Navigation, incidental/garbled remarks, greeting Michael. No recoverable new product request; do not turn stray transcription into tasks.                                                           |
| 617–629 | 32:47–33:24 | Reject entire org embed settings/identity/rules setup; creating properly configured iframe should suffice. R2-18; complements earlier exact-domain rules, not arbitrary-site permission.            |
| 630–648 | 33:37–34:15 | Org settings/navigation discussion; my organizations under profile recalled, contextual switcher explained/proposed. R2-19.                                                                         |
| 649–652 | 34:26–34:33 | Slug remark, unclear/nonactionable; preserved above.                                                                                                                                                |
| 653–677 | 34:44–35:57 | Historical YDF two-discussion aggregated scoreboard/fake discussion workaround; old scoreboard. R2-20 background.                                                                                   |
| 678–688 | 35:57–36:24 | Explicitly defer global/campaign scoreboard, future level undecided. R2-20.                                                                                                                         |
| 689–690 | 36:26–36:31 | Negative appearance remark without concrete redesign; preserved, not ticket scope.                                                                                                                  |
| 691–706 | 36:32–38:28 | Test iframe on real site, fake email/publishing/Ghost conversation. Setup for R2-21, no separate fake-email feature.                                                                                |
| 707–712 | 39:07–39:49 | Does not expand / iframe not functioning, begin inspection of script and container. R2-21.                                                                                                          |
| 713–725 | 40:32–41:48 | Creation/mount/append/query-selector debugging and possible quick fix; no proven root cause or success. R2-21.                                                                                      |
| 726–731 | 41:53–42:09 | Still not working; final feature under review, iframe. R2-21.                                                                                                                                       |
| 732–736 | 42:16–42:29 | Unclear cannot-remove fragment in embed mechanics. R2-22, clarification required.                                                                                                                   |
| 737–741 | 42:40–43:00 | Host identity status accepted as OK; iframe still not working, fix with reference available. R2-21; no separate identity fix requested.                                                             |
| —       | 43:00–43:14 | No transcript cues. Video tail not continuously watched; final retained visual is 42:50. No invented closing decision.                                                                              |

## Synthesis cautions and dependency grouping

- **Settings:** R2-02 persistence and R2-03 toast can share work, but separate regression from notification styling.
- **Iframe epic-sized cluster:** R2-05 labels, R2-06 simplified required config, R2-07 exact-domain enforcement, R2-08 normalization, R2-09 source, R2-10 optional description, R2-12 channel/selector, R2-18 global-settings removal. These are separable acceptance details of one long design decision, not 9 unrelated screens. R2-21 runtime bug remains independently observable.
- **Attribution:** R2-11 is mostly model clarification and regression scope. No new first/last-touch policy was agreed. Source and channel on ordinary links remain supported despite removing iframe channel input.
- **Access:** R2-13 copy is clear; R2-14 principles clear but visibility matrix incomplete; R2-15 direct invitation is not final immediate scope. Do not add outsiders silently to organizations or broaden moderator rights.
- **Ambassadors:** R2-16 localization explicit, missing-list issue uncertain. R2-17 is a constrained own-source report, not a full report builder. Eager generation proposal is superseded by on-demand/public action approach.
- **Do not create committed work from** public discussion directory idea (R2-04), optional Overview suggestion (R2-01), recalled org-navigation detail without recording-1 reconciliation (R2-19), expressly deferred scoreboard (R2-20), unclear removal fragment (R2-22), relative URL previews alone, slug remark, or vague appearance criticism.
- Priority/severity, ownership, architecture, exact translated final wording, migration handling, and delivery order were **not** assigned in this recording. None are fabricated here.
- After completing this analysis, read `working/coverage-audit.md` for independent reconciliation. It broadly corroborates the decision lineage. Two uncertainty safeguards are intentionally explicit here: iframe channel-field deletion is an interpretation of redundancy, not a clean final deletion command; the possible ambassador special-card-access remark at cues 515–525 is preserved without inventing access rights. The audit reads the ambassador missing-list remark more strongly as a defect; this analysis retains that scenario for verification but flags the same segment's possible explanation of legitimately restricted listing. No final tickets or other agents' files were edited.
