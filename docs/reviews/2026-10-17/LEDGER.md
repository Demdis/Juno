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
| Tooling            | `./dev-cli auth login`, `browser`, and `logs` verified. Python worker registered with Hatchet; a fresh analysis window ran end to end (`succeeded`).                                                                                                                                                                                        |
| Dev caveat         | Running `pnpm i18n:compile` while Vite is serving left SSR responses with a literal `lang="%lang%"` until the hooks module reloaded; the code is correct. Compile before starting the server, or restart it.                                                                                                                                |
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

| #   | Ticket                            | Status       | Notes / evidence                                                                                                      | Commit               |
| --- | --------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------- | -------------------- |
| 01  | Account organization discovery    | NOT ASSESSED |                                                                                                                       |                      |
| 02  | Organization member invitations   | NOT ASSESSED |                                                                                                                       |                      |
| 03  | Role-aware organization overview  | NOT ASSESSED |                                                                                                                       |                      |
| 04  | Interface localization            | NOT ASSESSED |                                                                                                                       |                      |
| 05  | Overview action hierarchy         | NOT ASSESSED |                                                                                                                       |                      |
| 06  | Slovak opinion terminology        | NOT ASSESSED |                                                                                                                       |                      |
| 07  | Analysis configure → run → save   | NOT ASSESSED |                                                                                                                       |                      |
| 08  | Shareable isolated analysis state | NOT ASSESSED |                                                                                                                       |                      |
| 09  | Named report management           | NOT ASSESSED |                                                                                                                       |                      |
| 10  | Opt-in report card output         | NOT ASSESSED |                                                                                                                       |                      |
| 11  | Cohort-consistent card results    | NOT ASSESSED |                                                                                                                       |                      |
| 12  | Context-preserving drilldowns     | NOT ASSESSED |                                                                                                                       |                      |
| 13  | Special-card inventory/results    | NOT ASSESSED |                                                                                                                       |                      |
| 14  | Opinion list layout/moderation    | NOT ASSESSED |                                                                                                                       |                      |
| 15  | Repeated settings saves           | DONE         | Already implemented (0.1.21); verified, no code change. See [15](#15)                                                 | `b865449`            |
| 16  | Iframe domain security            | DONE         | Implemented (0.1.21); iframe wording and wildcard error copy fixed. See [16](#16)                                     | `79fa450`, `e23cd13` |
| 17  | Iframe source and description     | DONE         | Implemented (0.1.21); verified; blank-description label fixed. See [17](#17)                                          | `79fa450`, `e23cd13` |
| 18  | Distribution provenance           | NOT ASSESSED |                                                                                                                       |                      |
| 19  | Conversation observer access      | NOT ASSESSED |                                                                                                                       |                      |
| 20  | Ambassador channel management     | NOT ASSESSED |                                                                                                                       |                      |
| 21  | Ambassador own-source report      | NOT ASSESSED |                                                                                                                       |                      |
| 22  | Retire org-wide embed setup       | DONE         | Already implemented (0.1.21); verified, no code change. See [22](#22)                                                 | `79fa450`            |
| 23  | External iframe mounting          | DONE         | Mounting verified on a local HTTPS publisher; repeated-snippet identity and fallback attribution fixed. See [23](#23) | `10f3ab4`            |

## Ticket details

Verification environment for every entry below: branch `tickets/review-2026-10-17`, local dev
server on :5190 against the owned databases, `./dev-cli` browser (Chromium), English unless noted.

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
  `publisher-daily`. Loader unit tests cover the queue; 139 focused embed/distribution tests pass.
- **Gaps:** not exercised on the real Ghost article or production (requires deployment). Visitors with
  a cached v2 loader keep the old repeated-snippet behavior until cache expiry (documented).

## Follow-ups outside the 23 tickets

| Item                                                  | Status       |
| ----------------------------------------------------- | ------------ |
| Safe special-card Markdown regression coverage        | NOT ASSESSED |
| Optional-question Skip/Continue view-transition error | NOT ASSESSED |
| Analysis snapshot-failure recording gap (investigate) | NOT ASSESSED |
| Scheduled production database backups                 | NOT ASSESSED |
| Docker log-reader CPU bug / permanent fix             | NOT ASSESSED |
| Unhealthy n8n runner                                  | NOT ASSESSED |
| Retire/align old dirty worktrees after reconciliation | NOT ASSESSED |

Push state: nothing pushed from this branch. Deployment: production 0.1.21 per handoff (not
rechecked); staging stopped; nothing deployed by this task.
