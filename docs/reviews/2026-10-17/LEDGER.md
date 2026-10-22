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

| #   | Ticket                            | Status       | Notes / evidence | Commit |
| --- | --------------------------------- | ------------ | ---------------- | ------ |
| 01  | Account organization discovery    | NOT ASSESSED |                  |        |
| 02  | Organization member invitations   | NOT ASSESSED |                  |        |
| 03  | Role-aware organization overview  | NOT ASSESSED |                  |        |
| 04  | Interface localization            | NOT ASSESSED |                  |        |
| 05  | Overview action hierarchy         | NOT ASSESSED |                  |        |
| 06  | Slovak opinion terminology        | NOT ASSESSED |                  |        |
| 07  | Analysis configure → run → save   | NOT ASSESSED |                  |        |
| 08  | Shareable isolated analysis state | NOT ASSESSED |                  |        |
| 09  | Named report management           | NOT ASSESSED |                  |        |
| 10  | Opt-in report card output         | NOT ASSESSED |                  |        |
| 11  | Cohort-consistent card results    | NOT ASSESSED |                  |        |
| 12  | Context-preserving drilldowns     | NOT ASSESSED |                  |        |
| 13  | Special-card inventory/results    | NOT ASSESSED |                  |        |
| 14  | Opinion list layout/moderation    | NOT ASSESSED |                  |        |
| 15  | Repeated settings saves           | NOT ASSESSED |                  |        |
| 16  | Iframe domain security            | NOT ASSESSED |                  |        |
| 17  | Iframe source and description     | NOT ASSESSED |                  |        |
| 18  | Distribution provenance           | NOT ASSESSED |                  |        |
| 19  | Conversation observer access      | NOT ASSESSED |                  |        |
| 20  | Ambassador channel management     | NOT ASSESSED |                  |        |
| 21  | Ambassador own-source report      | NOT ASSESSED |                  |        |
| 22  | Retire org-wide embed setup       | NOT ASSESSED |                  |        |
| 23  | External iframe mounting          | NOT ASSESSED |                  |        |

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
