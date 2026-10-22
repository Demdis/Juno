# Current task ledger

This is the single current status record for the 23 review tickets. Ticket files, `working/`, and
`ORCHESTRATION.md` are preserved historical evidence; their "PASS"/"accepted" statements are not
current acceptance. Requirements are the **Problem and final direction** and **Acceptance checks**
sections of each ticket, read with [DECISIONS.md](./DECISIONS.md).

Statuses: NOT ASSESSED · PARTIAL · IMPLEMENTED-UNVERIFIED · BLOCKED · VERIFIED-PENDING-COMMIT · DONE.
Implemented, verified, committed, pushed, and deployed are tracked as separate facts.

## Environment baseline (2026-10-22)

| Item               | State                                                                                                                                                                                                                                                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source             | Branch `tickets/review-2026-10-17` from `origin/main` `ac3cbd5`, worktree `.dev/wt-tickets`. Original dirty main worktree (`835ad79`) untouched. The second dirty tree under `/private/var/.../candidate` no longer exists; its full patch and changed files survive in the recovery backup named in `.dev/reconciliation-backup-path.txt`. |
| Toolchain          | Node 24.22.1, pnpm 11.21.0 (pinned), `pnpm install --frozen-lockfile`.                                                                                                                                                                                                                                                                      |
| Postgres / Hatchet | Existing `juno-postgres-1` (Postgres 18, :5432) and `juno-hatchet-1` (:8888/:7077) restarted, no reset. Shared `juno_control`/`juno_organization` are not used by this task.                                                                                                                                                                |
| Owned databases    | `juno_tickets_control`, `juno_tickets_organization`, freshly migrated; organization ledger has 23 entries and 0022 hash `7d0edacf…dec12`, identical to source, the main tree copy, the shared dev ledger, and the 0.1.21 release evidence.                                                                                                  |
| App                | `http://localhost:5190`. **Hyperdrive caveat:** in dev, the app connects through `wrangler.jsonc` `localConnectionString` (shared DBs) regardless of `.dev.vars`; the task server is started with `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_{CONTROL,ORGANIZATION}_HYPERDRIVE` pointing at the owned DBs.                              |
| Fixtures           | `pnpm db:seed:local:conversation`, `db:seed:local:analysis`; users `{owner,admin,moderator,viewer,member,ambassador,outsider}@juno.test` (sign-up API + membership rows in the owned control DB).                                                                                                                                           |
| CPU practice       | Iterate with focused vitest files (`--maxWorkers=2`) and cached ESLint; full `pnpm check`/`pnpm test` once per commit. A full-suite run under heavy machine load produced one timeout-only failure (`settings/embeds/page.server.spec.ts`) that passed alone.                                                                               |
| Tooling            | `./dev-cli auth login`, `browser`, and `logs` verified. Python worker registered with Hatchet; a fresh analysis window ran end to end (`succeeded`).                                                                                                                                                                                        |
| Dev caveat         | Running `pnpm i18n:compile` while Vite is serving left SSR responses with a literal `lang="%lang%"` until the hooks module reloaded; the code is correct. Compile before starting the server, or restart it.                                                                                                                                |
| Test fixtures      | DB-backed unit tests write their own fixture organizations (`org_analysis_spec`, `org_moderation_spec`, …) into the configured `ORGANIZATION_DATABASE_URL`, here the owned DB.                                                                                                                                                              |
| Platform admin     | `platform@juno.test` was bootstrapped through the real sign-up page so later sign-ups behave like a configured environment.                                                                                                                                                                                                                 |
| Incident           | Before the Hyperdrive override was found, 7 fixture sign-ups and 1 anonymous page-view participant reached the shared dev DBs. The 7 users (and their accounts) were deleted; the participant row was left as harmless.                                                                                                                     |

## Reconciliation sources

- `origin/main` contains the released 0.1.21 work (15, 16, 17, 22, 23 fixes, Markdown cards, schema 0022).
- Candidate backup (base `b865449`, edits 19–21 Oct): newest invitation/access/discovery work. All 52
  files that diverge from main are newer here.
- Main dirty tree (base `835ad79`): analysis/report workflow, card output, provenance, plus an older
  copy of access work.
- The candidate's custom isolated-E2E harness (`scripts/lib/e2e-*`, `scripts/test-e2e.ts`) is not
  being carried forward unless a ticket requires it.

## Tickets

| #   | Ticket                            | Status | Notes / evidence                                                                                                                                       | Commit                                |
| --- | --------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------- |
| 01  | Account organization discovery    | DONE   | Reconciled from candidate; verified for participant, observer, ambassador, non-member. See [01](#01)                                                   | `238aaf9`                             |
| 02  | Organization member invitations   | DONE   | Reconciled from candidate; full local link/registration/accept/decline/resend/revoke journey verified. 48 h expiry confirmed 2026-10-22. See [02](#02) | `238aaf9`                             |
| 03  | Role-aware organization overview  | DONE   | Reconciled; scoped overview verified; Open/Drafts tiles now filter the list. See [03](#03)                                                             | `238aaf9`, `e475daf`                  |
| 04  | Interface localization            | DONE   | Account, overview/ambassador, report surfaces localized; parity audit clean; Slovak browser check. See [04](#04)                                       | `c73081a` (+ per-ticket i18n commits) |
| 05  | Overview action hierarchy         | DONE   | Carried over from main worktree; hierarchy, distribution dialog, queue, confirmations verified. See [05](#05)                                          | `8d8b3fc`                             |
| 06  | Slovak opinion terminology        | DONE   | No "výrok" form left in any Slovak catalog; guard spec added; Slovak admin browser check. See [06](#06)                                                | `7eb537e`                             |
| 07  | Analysis configure → run → save   | DONE   | Fresh configure → worker run → inspect → save verified; saved config = run config. See [07](#07)                                                       | `9cf400f`, `49be528`                  |
| 08  | Shareable isolated analysis state | DONE   | URL restore across analysts, back/forward, shared-history isolation verified. See [08](#08)                                                            | `9cf400f`                             |
| 09  | Named report management           | DONE   | Compact list; rename keeps link; soft delete; multiple reports. See [09](#09)                                                                          | `9cf400f`                             |
| 10  | Opt-in report card output         | DONE   | Per-report opt-in, default off, new card not exposed, public/private checked; default visibility now Private. See [10](#10)                            | `9cf400f`, `49be528`                  |
| 11  | Cohort-consistent card results    | DONE   | Real worker + real-PG Python suite; source/answer/combined cohorts 16/13/8 match fixture. Denominator decided and labelled. See [11](#11)              | `9cf400f`, `49be528`                  |
| 12  | Context-preserving drilldowns     | DONE   | Drilldowns are inline and cohort-scoped; return link keeps full configuration; report pages have no controls. See [12](#12)                            | `9cf400f`                             |
| 13  | Special-card inventory/results    | DONE   | Carried over; inventory → detail with results, Answers retired with redirects, archive preserves answers. See [13](#13)                                | `f3756ec`, `0013265`                  |
| 14  | Opinion list layout/moderation    | DONE   | Carried over; list + detail moderation, published → denied, real-PG history suite 30/30; table fits 1280. See [14](#14)                                | `376aa33`                             |
| 15  | Repeated settings saves           | DONE   | Already implemented (0.1.21); verified, no code change. See [15](#15)                                                                                  | `b865449`                             |
| 16  | Iframe domain security            | DONE   | Implemented (0.1.21); iframe wording and wildcard error copy fixed. See [16](#16)                                                                      | `79fa450`, `e23cd13`                  |
| 17  | Iframe source and description     | DONE   | Implemented (0.1.21); verified; blank-description label fixed. See [17](#17)                                                                           | `79fa450`, `e23cd13`                  |
| 18  | Distribution provenance           | DONE   | Iframe + hosted same source, report round trip, channels, first touch verified. See [18](#18)                                                          | `b84902a` (with `10f3ab4`)            |
| 19  | Conversation observer access      | DONE   | Observer wording added; grant, read-only, moderation, scope and revocation verified. See [19](#19)                                                     | `238aaf9`, `87cdef4`                  |
| 20  | Ambassador channel management     | DONE   | Existing own-source links verified; wording polish carried over; two channels attributed separately. See [20](#20)                                     | `03b88cb`                             |
| 21  | Ambassador own-source report      | DONE   | Implemented (rolling, decided 2026-10-22); one per assignment (DB index, migration 0023); live refresh verified 10 → 14. See [21](#21)                 | `5bab8ce`                             |
| 22  | Retire org-wide embed setup       | DONE   | Already implemented (0.1.21); verified, no code change. See [22](#22)                                                                                  | `79fa450`                             |
| 23  | External iframe mounting          | DONE   | Mounting verified on a local HTTPS publisher; repeated-snippet identity and fallback attribution fixed. See [23](#23)                                  | `10f3ab4`                             |

## Ticket details

Verification environment for every entry below: branch `tickets/review-2026-10-17`, local dev
server on :5190 against the owned databases, `./dev-cli` browser (Chromium), English unless noted.

### 01

- **Requirement:** Account lists the user's organizations with a way into each authorized workspace;
  conditional on membership; no other organizations exposed.
- **State:** reconciled from the candidate tree (`account-organization-discovery.ts`, Account page,
  account layout) in `238aaf9`.
- **Verified (local, real sessions):** participant-only member → "Juno Demo · Member · No workspace
  access", no link; same member with an observer grant → "Open workspace" → scoped conversation list;
  after revocation → back to "No workspace access"; ambassador → "Open workspace"; non-member →
  no organizations section, rest of Account unchanged.
- **Gaps:** none.

### 02

- **Requirement:** admins invite by email or copied link; recipients sign in/register and explicitly
  accept; pending/accepted/declined states; resend/revoke; expiry; permission enforcement; joining
  grants no moderation or conversation access.
- **State:** reconciled in `238aaf9` (Better Auth organization plugin hooks, guarded directory reads,
  audit hooks, recipient accept/decline page, Members invitation panel). Documented in
  [access-control.md](../../access-control.md#organization-invitations).
- **Verified (local captured link, not external email):** owner invited `newcomer@juno.test` (no
  account) and `outsider@juno.test` (existing). Newcomer: link → sign-in → "Create one" (redirect
  kept) → registration → verification link (dev console delivery) → returned to the invitation →
  accepted → `participant` membership. Outsider: link → sign-in → returned → declined → `rejected`, no
  membership. A different signed-in user opening someone else's link → non-disclosing "unavailable".
  Members shows accepted/declined/pending; resend renewed the same link's expiry; revoke →
  `canceled`, link unavailable. Control audit events for created/accepted/declined/resent/revoked.
  Viewer: Members → 403; `list-invitations`, `get-full-organization`, and `invite-member` API calls →
  403, nothing created. New participant member: Overview/list show 0 conversations, statements and
  Members → 403.
- **Gaps / decisions:** actual external email delivery not tested (no Resend locally). **Decision
  (2026-10-22):** keep the 48-hour lifetime (Better Auth default, shown in the UI). Combined org-plus-conversation invitation remains an open product question.

### 03

- **Requirement:** summaries link to authorized lists; admins keep the full overview; scoped users see
  only accessible conversations; ambassador conversation discoverable through the normal path; member
  data withheld without permission, enforced server-side.
- **State:** reconciled in `238aaf9` (`getOverview` scope, scoped conversation list). Changed in
  `e475daf`: Open/Drafts tiles open the list pre-filtered.
- **Verified:** owner tiles → conversations (all / `?status=open` / `?status=draft`) and Members;
  viewer has no Members tile and Members → 403; participant-only → counts 0 and "only conversations
  shared with you"; observer → exactly the one assigned conversation; ambassador (assigned through
  the real invitation link) → conversation listed under "Your ambassador conversations" linking to
  the ambassador overview.
- **Gaps:** none.

### 19

- **Requirement:** observer vs. voting-participant wording; assign existing members as observer or
  conversation moderator; observers read-only; moderators moderate within the conversation; scope
  explained; outsider onboarding not bypassing organization acceptance.
- **State:** grant model existed; scope fixes reconciled in `238aaf9`; observer wording carried over from
  the main worktree in `87cdef4`.
- **Verified:** access page wording ("Conversation observers", "Read-only observer", "Conversation
  moderator", outsiders must accept an organization invitation first). Owner granted Nora observer
  and Mira moderator (events `conversation.access.granted`). Observer: overview/statements readable,
  no Add/moderation controls, submitter shown anonymously; Settings/Distribution/Access/other
  conversation → 403; crafted `close` and `reject` form actions → "You do not have permission",
  DB unchanged. Moderator: approved a real pending participant opinion from Overview
  (`statement.moderation.approved`); Settings/Access/other conversation → 403. Revoking Nora's grant →
  403 and `conversation.access.revoked`.
- **Gaps:** observers can open Analysis and Reports (read). Whether they can start new analysis runs
  is checked under ticket 07. Combined outsider flow is still an open product decision.

### 07–12 (analysis workspace and reports)

Implemented in the main worktree and carried over in `9cf400f` (docs `1dbacdc`); product decisions
applied in `49be528`. Bespoke Node-harness tests and provenance changes (ticket 18) were not part of
that commit.

**Fixture.** A single-select card "Which age group are you in?" was created through the admin UI.
A task-owned SQL fixture (scratchpad `cohort-fixture.sql`, owned DB only) added 30 synthetic voters
with 240 votes and known membership: Publisher Daily p01–p12, Partner Weekly p13–p20, none p21–p30;
"Under 35" p01–p08 and p21–p25, "35 and over" p09–p20, no answer p26–p30. Four earlier real Publisher
Daily participants (iframe/hosted tests, 0–1 votes) also exist.

- **07:** whole dataset + #4 weighted 3× → run executed by the Python worker (job `succeeded`),
  result with deltas vs canonical; "Save Analysis as Report" dialog edits only name, visibility,
  output cards; saved `configuration` = `{statementWeights:[{demo_statement_04:3}]}` (the inspected
  run); report job generated by the worker; entry appears in Reports. Too-small cohorts show "Not
  enough data for this configuration".
- **08:** every input (sources, answer conditions, weights, output cards) is in the URL; a
  hand-built URL restored all checkboxes; the admin opening the owner's workspace and run URLs saw
  the same configuration/result; Back/Forward restored the previous and next setup. Run history is
  shared per conversation; inputs are per URL, so analysts never adopt each other's configuration.
  Viewer: no Run/Save controls, crafted `?/run` → "You do not have permission", no run created.
- **09:** two reports saved via Analysis; list shows name, visibility, readiness, revision,
  configuration summary, Open/Copy link/Edit/Delete. Rename → same locator and configuration
  revision, `conversation.report.presentation-updated`, public URL shows the new name, other report
  unchanged. Delete → confirm, soft delete with `deleted_by`, `conversation.report.deleted`.
- **10:** output cards excluded unless selected; the public report showed only the selected age
  card, scoped to its cohort (8/8); the private report stores `[]`; a card added afterwards did not
  appear in the existing public report; private report → 404 anonymously. Edit dialog offers the new
  card unchecked. **Decision (2026-10-22):** new reports default to Private.
- **11:** source-only (Publisher Daily) → cohort 16, Under 35 8/16, 35+ 4/16; answer-only (Under 35) → 13; combined → 8, Under 35 8/8 = 100 %. All match the fixture. Python suite including the
  opt-in real-PostgreSQL card-output tests: 113 passed, 0 skipped (temporary DB created and dropped).
  **Decision (2026-10-22):** keep the whole-selected-cohort denominator (includes non-answering and
  ungrouped participants) and say so on screen; wording changed in `49be528`.
- **12:** analysis results drill down inline (vote counts and group shares use the cohort, e.g. 4/4
  in Group A of 8); the "Exploratory analyses" back link keeps every parameter; canonical Statements
  and Special cards stay separate whole-conversation views; the public report has no configuration
  controls and no participant identities.
- **Gaps:** no deep per-card filtered detail page exists (the ticket only governs drilldowns that are
  provided). Saved-report freshness for administrator reports still follows the existing refresh
  policy, which remains an open question.

### 18

- **Requirement:** one publisher source through iframe and hosted link keeps its attribution;
  iframe/article → report → return → vote keeps the source; channels stay separate; useful for
  source-filtered reports and ambassador stats; keep the documented assignment policy (first touch).
- **State:** provenance helpers and return links carried over from the main worktree in `b84902a`,
  which also replaced my inline iframe fallback (ticket 23, `10f3ab4`) with main's
  `buildConversationLink` version and a localized message.
- **Verified:** iframe votes and the iframe fallback's hosted vote both attributed to
  `publisher-daily` (ticket 23); fresh visitor on `/report?source=partner-weekly&channel=Facebook` →
  "Back" link kept both → vote attributed Partner Weekly / Facebook; the same visitor later arriving
  via `?source=publisher-daily&channel=Email` and voting stayed Partner Weekly / Facebook (one
  attribution row; vote snapshot unchanged) — first touch preserved. Ambassador channels
  Instagram/Email stayed separate (ticket 20); source cohorts drive analysis (ticket 11).
- **Gaps:** none.

### 21

- **Requirement:** on-demand own-source report for an ambassador, source fixed, no filters, at most
  one per ambassador per conversation, standalone shareable link, no precomputation.
- **Decision (2026-10-22):** the shared report is live (rolling).
- **State:** not implemented in any earlier tree. Implemented in `5bab8ce`: migration
  `0023_ambassador_own_report` (nullable `conversation_report.ambassador_assignment_id`, FK to the
  assignment, partial unique index for live reports); ambassador-boundary `getOwnReport` /
  `createOwnReport` deriving the source from the caller's active assignment and reusing the report
  repository's create path (revision, typed event, analysis queue); a "My report" card on the
  ambassador overview; an "Ambassador report" label in the admin Reports list. Live updates come from
  the existing `request_configured_report_analysis` trigger (migration 0012), which re-queues every
  configured report when the canonical analysis is requested. An extra worker hook I first added was
  redundant and removed before committing.
- **Verified:** 0022 SHA-256 unchanged; 0023 applied to the owned DB only (shared dev DB still 23
  entries). Ambassador clicked "Create my report" → public report with
  `{sourceIds:[abel-ambassador]}`, linked to the assignment, card switched to Open/Copy (no second
  create offered); anonymous visitor opened the standalone link → 10 participants (fixture
  `abel-fixture.sql`, owned DB). Added 4 more Abel voters and ran the canonical analysis → the same
  link showed 14 without any ambassador action. Inserting a second live report for the assignment →
  rejected by `conversation_report_ambassador_assignment_uidx`. Real-Postgres spec
  `ambassador-own-report.spec.ts`: source from assignment, repeat create returns the same report,
  non-assigned admin denied on the ambassador path, request queued, event actor = ambassador. The
  remote command accepts only the two slugs (strict schema).
- **Gaps:** the ambassador's live preview before creation is the existing own-source metrics card,
  not a full analysis preview. Revoking an assignment does not delete or hide an already published
  report (administrators can delete it); no rule was specified.

### 04

- **Requirement:** Account, organization overview/empty states, ambassador channel/report surfaces,
  buttons, errors, and accessibility labels use platform messages in every locale; no
  organization-authored content in catalogs.
- **State / changes:** each ticket above localized its own new copy. `c73081a` carried over the main
  worktree's Account settings/layout/sidebar localization and localized the organization-application
  list and registration pages (new `account-organization-applications` domain; server returns error
  codes that the pages translate), plus "Organization not found" and the platform-admin denial,
  which reach users on SvelteKit's default error page.
- **Verified:** key/placeholder parity across en/cs/sk/pl/hu/uk for every domain (0 issues; the
  dev-only `development` domain is exempt). Markup scan: remaining literals are technical examples
  (`example.org`, slugs, file names) and the product name. Browser in Slovak (`lang="sk"`): Account
  overview, Settings, Applications, Create organization, ambassador overview including "My report",
  iframe distribution page, opinion list. Full suite 1662 passed.
- **Exemptions (developer/infrastructure text):** missing platform bindings (503), binary asset 404s,
  client-log ingest API, internal live API, dev routes, schema validation messages. Participant
  stale-card notices exist in English in the repository but no route displays them.
- **Gaps:** translations were written without native-speaker review.

### 06

- **Requirement:** Slovak "názor/názory" in all participant, admin, moderation, and report copy; no
  identifier renames; no rewriting of authored content.
- **State:** already applied by the released terminology commits plus the reconciled message
  domains; no "výrok" form remains in any Slovak catalog. `7eb537e` adds a guard spec over all
  Slovak catalogs, replacing the candidate's count-pinned specs.
- **Verified:** guard spec (36 tests); Slovak opinion list shows "Názory", "Pridať názor",
  "Skontrolujte zoznam názorov a stav moderovania."; ambassador metrics "Názory".
- **Gaps:** no local conversation is configured with Slovak, so participant-side Slovak copy is covered
  by the catalog guard, not a browser view.

### 05

- **Requirement:** voting and public report prominent with adjacent copy link; distribution link
  behind a trigger; keep the next-item moderation queue and drop its duplicate list; compact
  counters; secondary lifecycle; keep confirmations and tabs.
- **State:** implemented in the main worktree; carried over in `8d8b3fc` (overview page/load and
  `admin-overview` messages).
- **Verified (owner, 1280 px):** "Open voting" + "Copy link" + "Public report" first; "Distribution
  link" opens a dialog (source, channel, preview, copy); lifecycle section with Close/Return to draft,
  Close asks for confirmation (dismissed, status stayed open); four compact counters; activity chart;
  review queue shows one opinion at a time ("1/1") with Reject/Skip/Approve, and "View all opinions"
  links to the list. Tab structure unchanged.
- **Gaps:** layout details were explicitly left to design; none functional.

### 13

- **Requirement:** inventory → card detail with whole-conversation results, authorized answers, and
  edit/delete; remove the Answers tab; keep editing, ordering, translations; no identity leakage.
- **State:** implemented in the main worktree; carried over in `f3756ec`. Plural fixes in `f3756ec`
  (English) and `0013265` (Ukrainian).
- **Verified:** owner: no Answers tab; each inventory card links to its detail; answering
  "Which part of the city do you know best?" as an anonymous participant showed 1 response, 100 %
  reach, the option breakdown, and an anonymous answer row, with Edit card/Remove. `/answers` and
  `/answers/{card}` redirect to `/flow` and `/flow/{card}`. Remove asks for confirmation, archives the
  card (`conversation.flow-card.archived`), keeps its submission, and the archived detail still shows
  the result. Viewer: no Edit/Remove, no answer table, no aggregate results (same as the former
  Answers permission, `participantData:read`), `/answers` → 403.
- **Gaps:** viewers never had special-card results; whether they should see aggregates is a product
  question, not changed here. Remove uses a native confirm dialog.

### 14

- **Requirement:** contained long moderation/AI labels; moderation in list and detail plus the
  overview queue; existing transitions, history kept, no text editing; view-only users cannot
  moderate.
- **State:** implemented in the main worktree; carried over in `376aa33` (shared controls, remote
  command, repository support for denying a published opinion). Changed here: table minimum width
  64rem → 56rem so all columns fit the 934 px content area of a 1280 px window; detail uses the
  same "Denied" label as the list. The old Node-harness test was dropped.
- **Verified:** 1280 px English and Hungarian: status badge, AI label, and actions contained; date
  column visible; 390 px: table scrolls inside its container, no page overflow. Confirmed a pending
  opinion from the list (`statement.moderation.approved`); denied the same, now published, opinion
  from its detail with a reason (`statement.moderation.rejected`, `statusBefore: published`); list
  shows "Denied" with the reason; vote retained. Viewer: 0 moderation buttons on list and detail.
  Real PostgreSQL `statement-moderation-history.spec.ts` (opt-in) run against owned
  `juno_unit_*` databases: 30/30.
- **Gaps:** none.

### 20

- **Requirement:** ambassador manages channels for their own source and gets usable links; clear
  whose source is shared; two channels keep separate attribution; no access to others' channels or
  organization source management.
- **Existing before this work:** own-source link builder with free-form channel and presets, fixed
  source, own/overall stats (verified unchanged). **Changed** (`03b88cb`): wording that names the
  fixed source, explains channels as link labels, disabled-source warning, overall report link.
- **Verified (ambassador assigned through the real invitation link):** Instagram and Email links
  (`?channel=…&source=abel-ambassador`) opened in separate fresh anonymous sessions and voted →
  two participants attributed to `abel-ambassador` with channels Instagram and Email; "My source"
  stats updated to 2. Organization Sources → 403; Ambassadors management and Distribution redirect
  to the ambassador's own overview; another conversation's ambassador page → 403.
- **Gaps:** only one ambassador fixture, so cross-ambassador access is covered by unit tests
  (`own-source-load.spec.ts`), not a second browser identity. Channels are labels, not stored
  records, which matches the ticket's "do not rebuild".

### 15

- **Requirement:** repeated saves must not reset values; canonical data and a toast after saving; a
  failed save shows no success and keeps input.
- **State:** already implemented by the 0.1.21 repeat-save fix (`b865449`). No code change.
- **Verified 2026-10-22 (owner):** changed description to "Description A" and turned off "Show the
  butterfly" → saved (DB updated). Saved again unchanged → values kept, `updated_at` unchanged, toast
  "Settings saved.", no inline duplicate. Reloaded → persisted. Changed to "Description B" → saved,
  toast, persisted. Whitespace-only title → alert "Check the required settings and try again.", no
  toast, typed values kept, DB unchanged.
- **Gaps:** none for the ticket. Upload/outage paths not exercised.

### 16

- **Requirement:** iframe terminology; required explicit exact HTTPS domains; bare/HTTPS
  normalization; apex and subdomain separate; no wildcard or unrestricted default.
- **State:** implemented in 0.1.21 (`79fa450`): `normalizePlacementOrigins`, a DB check constraint
  requiring non-empty origins and a source for `authorization_mode = 'conversation'`, and
  per-placement `frame-ancestors`.
- **Changed:** the invalid-domain error said "…or controlled HTTPS subdomain wildcards", which
  contradicts the requirement; it now says exact domains only and that wildcards are unsupported.
  Remaining "placement"/"embed distribution" wording on the iframe page (page title, empty state,
  save-error title, invalid/stale/not-public/auth-required errors, saved notice) now says iframe.
  All six locales updated. Legacy-only labels for historical placements are unchanged.
- **Verified (owner):** empty domains → Create disabled. `*.example.org` → rejected, nothing stored.
  Input `publisher.localhost:8443`, `https://example.org/`, `WWW.Example.org` → stored and shown as
  `https://example.org`, `https://publisher.localhost:8443`, `https://www.example.org`; response
  header `frame-ancestors` lists exactly those. Slovak UI: page `lang="sk"`, translated error shown.
- **Gaps:** a failed create clears the typed domains/source (minor UX; not a ticket requirement).

### 17

- **Requirement:** searchable existing-source chooser, no source-less path, optional description that
  never changes source/locator.
- **State:** implemented in 0.1.21. No code change except the blank-description accessibility label
  (committed with 16): "Loader markup for " now falls back to "Iframe".
- **Verified (owner):** created sources through Sources UI; the chooser lists active sources and
  filters on typing ("Pub" → Publisher Daily); no "without source" option; Create disabled without a
  source; blank description accepted. Editing description to "Homepage sidebar" left locator, source,
  origins and security generation unchanged. Events `created`/`updated`/`status-updated` recorded,
  none containing the locator.
- **Gaps:** fixed-channel removal for iframes remains an unconfirmed product question (field kept).

### 22

- **Requirement:** no organization-wide embed setup; per-conversation creation without an org switch;
  no iframe by default; legacy data preserved without broadening.
- **State:** implemented in 0.1.21. No code change.
- **Verified (owner):** organization navigation has no embed entry; Organization settings show only
  identity (name/logo); `/admin/settings/embeds` redirects to settings. Creating an iframe needed no
  org policy row. Legacy placements still resolve through their policy/host intersection
  (`participant-conversation-embeds-mode.spec`, `legacy-revocation.ssr.spec` pass).
- **Gaps:** no legacy placement exists in local data, so legacy runtime behavior was verified by tests,
  not by a browser journey.

### 23

- **Requirement:** generated snippet mounts on an authorized external publisher, resizes, supports
  participation and return navigation with provenance; unauthorized origins stay rejected.
- **Environment:** self-signed HTTPS page imitating a Ghost HTML-card article at
  `https://publisher.localhost:8443` (allowed) and `https://denied.localhost:8443` (not allowed),
  two copies of the generated v2 snippet, anonymous visitor browser session.
- **Found and fixed:** (1) two copies of one iframe on a page each created an anonymous participant;
  after reload the visitor resumed as whichever credential was written last, so earlier votes were no
  longer theirs. The loader now holds additional frames for the same placement until the first frame
  is issued a credential (fallback: error, removal, or 15 s). (2) The "Open this conversation on Juno"
  fallback dropped attribution; it now carries the iframe's `source` (and `channel` if set), never the
  locator or credential.
- **Verified:** both frames mount inside their own cards and resize (282 → 521 px desktop, 631 px at
  390 px width); voting from inside the frame stores the vote attributed to the selected source; with
  the fix, a fresh visitor with two frames creates one participant; reload resumes without creating
  participants. Denied origin: browser blocks both frames, no participant created. Disable → embed
  URL 404; re-enable → publisher works again, same participant. Fallback link →
  `/o/demo/c/media-and-democracy?source=publisher-daily`; the hosted vote is attributed to
  `publisher-daily`. (The fallback implementation was later unified with main's helper in `b84902a`.) Loader unit tests cover the queue; 139 focused embed/distribution tests pass.
- **Gaps:** not exercised on the real Ghost article or production (requires deployment). Visitors with
  a cached v2 loader keep the old repeated-snippet behavior until cache expiry (documented).

## Follow-ups outside the 23 tickets

| Item                                                  | Status                                                                                                            |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Safe special-card Markdown regression coverage        | Present on `main` (`markdown-safety.spec.ts`, `special-card-markdown.svelte.spec.ts`); passing in the full suite. |
| Optional-question Skip/Continue view-transition error | NOT ASSESSED in this pass.                                                                                        |
| Analysis snapshot-failure recording gap               | NOT ASSESSED; not observed in the runs above (failures such as "Not enough data" were recorded and shown).        |
| Scheduled production database backups                 | NOT ASSESSED; production not touched.                                                                             |
| Docker log-reader CPU bug / permanent fix             | NOT ASSESSED.                                                                                                     |
| Unhealthy n8n runner                                  | NOT ASSESSED.                                                                                                     |
| Retire/align old dirty worktrees                      | Not done (needs owner approval). See "Not carried over" below; both original trees are untouched.                 |

### Not carried over from the old trees (deliberately)

- Custom isolated-E2E harness (`scripts/lib/e2e-*`, `scripts/test-e2e.ts`, `scripts/*isolated-e2e*`,
  `__dev/e2e-ownership`, related `vite`/Playwright/package changes) and bespoke `*.test.mjs` Node
  harness tests.
- Main tree's local auth-email capture (`development-auth-email.ts`, `/__dev/mail`) and its
  `development.md` paragraph; local invitation testing used the copied link instead.
- Candidate's count-pinned Slovak terminology specs (replaced by a guard spec).
- Historical `working/` reports were copied into this pack unchanged, not reconciled.

## Final checks (branch head, 2026-10-22)

- `pnpm check`: 0 errors, the same 4 baseline warnings.
- Unit suite (servers stopped): 195 files, 1662 passed, 20 skipped; the skipped file is the opt-in
  real-Postgres moderation suite, run separately against owned `juno_unit_*` databases: 30/30.
- Python worker: 113 passed including opt-in real-Postgres card-output tests.
- `pnpm build`: succeeds.
- `pnpm lint`: fails only on pre-existing issues also present on `origin/main` `ac3cbd5` (Prettier on
  drizzle-generated snapshots and `project.inlang` metadata; 8 ESLint errors in files this branch did
  not change).

Push state: nothing pushed from this branch. Deployment: production 0.1.21 per handoff (not
rechecked); staging stopped; nothing deployed by this task.
