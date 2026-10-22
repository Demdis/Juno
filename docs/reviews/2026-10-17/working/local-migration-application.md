# Local migration 0022 application — APPLIED, SCHEMA_READY

## Definitive authorized execution result — 2026-10-18

**SCHEMA_READY: YES, for the existing LOCAL `juno_organization` only.** Reviewed 0022 was applied
successfully using the normal pinned organization-only command:

```sh
pnpm exec drizzle-kit migrate --config drizzle.organization.config.ts
```

The exact approved SHA-256 remained
`7d0edacf41da176edbf1d2cc4c685bb3b86681594f6da54eb33f3364da7dec12` before and after execution.
No historical migration/ledger hash was repaired or replayed. Unknown 0006 provenance remains
unresolved; its precise one-time exception below was durably recorded **before** migration.

### Execution and quiescence proof

- Fresh prestate captured `2026-10-18T12:46:13.885Z`; final postchecks completed
  `2026-10-18T12:46:25.512Z`, all before resuming the owned Vite listener.
- Verified loopback-configured target was `juno_organization`, Docker server `172.19.0.2/32:5432`,
  PostgreSQL 18.6. No other primary DB backends or prepared transactions existed. Rechecked
  quiescence and named-object/data guards immediately before the migrator and after verification.
- Only verified cwd-owned **5184** listener PID **57796** received SIGSTOP, from
  `12:46:07.418Z` to `12:46:27.156Z` (**19.738 seconds**, within 150-second bound).
  Outer `finally` sent SIGCONT; subsequent process inspection confirmed normal `S` state and
  the same listening port. No 5173/5183 process or other owner was touched.
- Child environment was allowlisted, organization URL explicitly pinned with connection options
  `lock_timeout=5000`, `statement_timeout=60000`, and a migration-specific application name;
  control URL was an unreachable sentinel. Subprocess returned 0. No credentials/raw child output
  were printed or retained. No global/both-database migration alias was used.

### Preservation, ledger, defaults and catalogs — PASS

- **All 1,914,673 old rows across all 50 pre-existing public tables preserved exactly.** Every old
  column participates in its row hash. Each table has identical count and sorted fingerprint;
  existing PK-indexed hashes also match, and non-PK tables preserve full-row duplicate multiplicity.
  Only the three explicitly added report/placement columns are excluded from old-row comparison.
- **All 22 old ledger rows' canonical JSONB byte representations unchanged**, including 0006:
  ID 7, timestamp `1787389977477`, hash
  `fb94c073ddb14274430d4216e4ca56d51e239b83524a6b2d859ea2d80ff61940`.
- Exactly one correct **23rd ledger row**, ID **25**, timestamp **1792324623459**, approved hash
  `7d0edacf41da176edbf1d2cc4c685bb3b86681594f6da54eb33f3364da7dec12`.
- Both old reports retain every old value, including private notes, locators and configuration;
  both have `name IS NULL` and `output_card_ids = []`. No note-to-name mapping.
- All three old placements have `authorization_mode = 'legacy'`; all old restrictions, sources,
  locators, security generations, names and host assignments are covered by exact old-row equality.
- New aggregate PK, validated composite result/card FKs (CASCADE/RESTRICT), SQL-NULL-safe numeric
  version/card-ID guard, optional trimmed placement name, mode/conversation-shape guards, report
  name/output checks, new event allowlist, and actor-scoped active-run index verified. Old placement
  uniqueness and conversation-wide active-run index are absent.
- All **81 relevant constraint definitions** and **6 run-index definitions** match the successful
  reviewed clone, allowing only the two documented unchanged associative-AND deparser alternatives.
  All other old constraints/index definitions remain exact. All old column definitions, **53 public
  functions**, **16 noninternal triggers**, and event-trigger catalog remain unchanged; zero event
  triggers before and after. Definitions/FK targets were captured, not merely counted.
- Read-only report/placement/aggregate shape queries and numeric-version/missing-ID predicates pass;
  their intentional read-only transaction rollback was observed. No mutation probes/test fixtures
  were run on this original database. Prior real constraint/atomic-failure tests remain clone evidence.
- All **47 historical/control artifacts** still match Git HEAD; old organization journal entries
  remain unchanged with only 0022 appended. Approved SQL hash rechecked after postchecks.

### Retained audit artifacts and limits

Owner-only ignored directory: `.dev/migration-0022-authorized-application/`:
`before.json`, `after.json`, `catalog-before.json`, `catalog-after.json`, `catalog-proof.json`,
`data-guards.json`, `window.json`. These retain counts, hashes, complete old ledger values and catalog
DDL, not user notes, locators, tokens, raw rows or credentials. Helpers are new ignored files
`.dev/apply-authorized-0022.mjs`, `.dev/reviewed-0022-guards.mjs`, and
`.dev/run-authorized-0022-window.py`. `failure.json`, if inspected, belongs only to the earlier
pre-migration helper-calibration attempt documented below, not this successful execution.

The final retained outcome and all 50 preservation records were independently reread and validated;
normal listener state, historical hashes, and report whitespace check passed after resume.
No app source, auth/browser session, control/staging/production/other existing database, seed/ingest,
reset, historical SQL, or commit was changed. No destructive recovery or restore occurred. This
schema-ready signal authorizes no broader deployment and does not claim application/browser tests.

## Durable coordinator exception acceptance — 2026-10-18

The responsible main coordinator explicitly authorized this executor in its task instruction,
accepting independent reviewer `migration-drift-disposition` / `533f12ea-978f-486`'s
**APPROVE-CONDITIONAL** disposition. Its full completed result was retrieved from the durable
parent-session subagent record before proceeding. This section records authorization, **not application**.

One-time scope: apply only reviewed `drizzle/organization/0022_tired_rocket_raccoon.sql`, SHA-256
`7d0edacf41da176edbf1d2cc4c685bb3b86681594f6da54eb33f3364da7dec12`, to the EXISTING LOCAL Docker
`juno_organization`, configured through loopback and freshly verified against
`172.19.0.2/32:5432`. Sole permitted discrepancy: journal 0006 timestamp `1787389977477`, database
hash `fb94c073ddb14274430d4216e4ca56d51e239b83524a6b2d859ea2d80ff61940` versus SQL hash
`f3014030a87ccc5e2eec11eb1b2ec4d34e736fc5e0aebec012477cab89129a20`.
Historical SQL identity/provenance remains unresolved. No historical SQL, ledger hash, or history
may be rewritten. This is not a general checksum waiver or staging/production authorization.

Basis: `migration-clone-verification.md` and `.dev/migration-clone-result.json` document a whole
actual-database dump/restore preserving 1,914,673 old rows across 50 tables and all 22 old ledger
rows, 34 focused tests passing (14 DB embed tests), genuine atomic late-failure rollback, and owned
clone cleanup. `migration-integration.md` records SQL review and separate fresh-chain verification.
The independent reviewer inspected the full helper/results, installed migrator, and original
read-only catalogs; empirical compatibility does not establish historical 0006 equivalence.

Mandatory conditions: fresh safe quiescence from prechecks through postchecks; only owned port 5184
Vite may be paused after cwd verification, with unconditional bounded resume. Browser must already
be released; test agents must own fresh databases only. Unknown owners/writers, additional checksum
mismatch, pending migration, or unexplained catalog drift means STOP. Recheck 22 exact historical
ledger rows/timestamps, all 47 historical/control artifacts, sole pending 0022, named objects and data
guards; capture fresh privacy-safe old-row and catalog fingerprints (constraints/indexes/FKs/
functions/triggers/event triggers). Use only the pinned organization-only atomic Drizzle migrator
with guarded environment and bounded lock timeout. Before writers resume, prove old rows and all
22 old ledger values unchanged, the correct 23rd row, expected defaults, and intended catalog
changes. No automatic restore after a committed postcheck failure. No source/auth/browser/commit,
control/staging/production/other existing-database writes, forced disconnects, resets, or seed/ingest.

The prior halted executor is not reused as evidence of current safety. Its old observations below
remain historical; a fresh execution result will be added separately.

## Fresh preflight / bounded execution preparation

Fresh read-only inspection independently verified target `juno_organization` at `172.19.0.2/32:5432`,
22 ledger entries ending at timestamp `1791539215027`, and **zero other primary DB backends**.
Port 5184 listener PID `57796` has cwd `/Users/beowulf/code/demdis/juno`. Parent-session completed
`fed7d6f6-ed3f-405` result explicitly releases browser/auth ownership and states browser closed;
completed unit/worker/clone results document exclusively owned fresh DBs and cleanup. Current
coordinator restricts remaining localization writers to source-only work. No other owners are killed.

Fresh guard inspection found 806 public constraints, 176 indexes, 53 functions, 16 noninternal
triggers, and zero event triggers; owners match the connecting local role. All 47 historical/control
files match Git HEAD and the 22 old journal entries are unchanged. Required old named constraints,
active-run index, FK target unique keys, new-object absence and current data guards pass.
Comparison to clone evidence identified only two harmless pg_dump reparse differences in unchanged
placement channel/locator checks: nested `(A AND B) AND C` versus `A AND B AND C`. The helper permits
only these two exact associative-AND deparser alternatives, not generalized expression normalization;
postchecks will still require original live definitions byte-identical. The other differences are
precisely the reviewed name relaxation and presentation-event addition. No unexplained catalog drift
was found. Normal migration and preservation checks have **not yet run** at this preparation point.

A new ignored executor and guard helper will run under an outer 150-second bounded SIGSTOP window
for only the verified 5184 listener, with `finally` SIGCONT even on abort. It uses fresh all-50-table
old-column row hashes, exact old-ledger JSON bytes, and full captured public catalogs. Migration
child environment is allowlisted and supplies explicit organization URL with 5-second lock timeout,
60-second statement timeout and invalid control sentinel. No inherited service credentials are used.

### Authorized executor calibration (before migration)

First bounded attempt stopped in read-only preflight because the expanded all-table snapshot helper
incorrectly assumed every table has a PK (`conversation_surface_content` does not). No migrator
ran and no database write occurred. PID 57796 was resumed in `finally` after 3.38 seconds. This is a
helper assumption, not new catalog drift. The new helper now uses sorted full-row hashes (retaining
duplicate multiplicities) for tables without a PK and requires exact counts/fingerprints across all
50 tables; PK tables additionally retain per-key comparisons. A retry takes entirely fresh snapshots.

## Prior halted execution result (historical, not the current authorized result)

**Schema-ready signal at the prior attempt: NO.** Executor aborted before running any migration because the populated
local database's historical migration 0006 checksum differs from the checked-in SQL. Coordinator
review/explicit disposition of this existing mismatch is required before proceeding. No ledger
rewrite, reset, manual DDL, recovery, or other database modification was attempted. Nothing needed
rollback: only SELECT statements and a committed read-only snapshot transaction ran.

## Authorized scope and verified target

Read root `AGENTS.md`, `docs/development.md`, and this directory's `schema-integration-plan.md` and
`migration-integration.md`. Existing broad worktree changes were left untouched.

First command, before reading other files:

```sh
shasum -a 256 drizzle/organization/0022_tired_rocket_raccoon.sql
```

Approved and observed SHA-256:
`7d0edacf41da176edbf1d2cc4c685bb3b86681594f6da54eb33f3364da7dec12`.

Independently inspected through documented local tooling:

```sh
JUNO_URL=http://localhost:5184 ./dev-cli sql --json 'select current_database() as database, inet_server_addr() as address, inet_server_port() as port; select id, hash, created_at from drizzle.__drizzle_migrations order by created_at'
JUNO_URL=http://localhost:5184 ./dev-cli sql --json "select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by table_name"
```

Then independently connected using **only** `ORGANIZATION_DATABASE_URL` parsed from `.dev.vars`
with the same parsing convention as `scripts/db.ts`; required a loopback configured hostname and
exact `juno_organization` database. No URL, user, password, token, or connection secret was printed.
Live metadata independently matches the coordinator's intended Docker database:

- Database: `juno_organization`
- Server address: `172.19.0.2/32`
- Server port: `5432`
- PostgreSQL: `18.6 (Debian 18.6-1.pgdg13+2)`
- Existing migration ledger: **22 rows**, ending at `0021_clear_jubilee`
- Latest existing ledger row ID: `24` (sequence gaps are not migration-count errors)
- Latest existing timestamp: `1791539215027`
- Latest existing hash: `1eacbb4c48f0cb846b07f22e0f53228dfa0bee2b199fbb9f17477b11bce6d9d4`

No connection to control, maintenance, another database, staging, or production was made.
No browser/auth operation, fixture, full suite, application-code edit, or commit was performed.

## Blocking historical mismatch

Compared all existing ledger hashes/timestamps against the 22 historical SQL files and journal.
Exactly one hash differs; all 22 timestamps match and the other 21 hashes match:

| Field | Value |
| --- | --- |
| Journal index/tag | `6` / `0006_spicy_ravenous` |
| Existing database hash | `fb94c073ddb14274430d4216e4ca56d51e239b83524a6b2d859ea2d80ff61940` |
| Checked-in historical SQL hash | `f3014030a87ccc5e2eec11eb1b2ec4d34e736fc5e0aebec012477cab89129a20` |
| Database and journal timestamp | `1787389977477` |

This is a pre-existing discrepancy, not a change to approved 0022. Fresh-chain success and historical
files remaining unchanged during generation do not explain the checksum already stored in the
populated local database. Executor did not bypass the guard or alter either historical source or
ledger to make it match.

## Privacy-safe prestate capture

Command: `node .dev/apply-reviewed-0022.mjs` (ignored executor helper, not application code).
Initial run detected the checksum mismatch immediately; second read-only run additionally completed
the required prestate capture before returning the same abort. Capture time:
`2026-10-18T12:11:00.397Z`.

Owner-only ignored artifact: `.dev/migration-0022-application/before.json`.
Failure label: `.dev/migration-0022-application/failure.json`.

Captured per-row SHA-256 of the canonical JSONB representation of **all existing columns**, indexed
by SHA-256 of the primary-key tuple, plus sorted-set fingerprints, column lists, metadata, and full
prior migration ledger. No notes, configurations, locators, origin lists, user identifiers, tokens,
credentials, or event payload values are present in these artifacts. Hashes are computed inside
Postgres; raw report/placement/ledger-content rows are not exported.

The capture uses one repeatable-read, read-only transaction. Future verification must compare each
captured existing primary-key hash and row hash, permitting unrelated legitimate new appends rather
than requiring unchanged global counts.

| Table | Captured rows | SHA-256 fingerprint |
| --- | ---: | --- |
| conversation_report | 2 | `2b61c112e1c1440dbc1f1c8f4bac157b5fcb4f48e84bb53177619d42c90c62ca` |
| conversation_embed_placement | 3 | `f188531db705b0a9e2cb918f50376e8fbf2fda5dd58edfd0fb1a76c5ac347981` |
| organization_event | 132 | `3ac20291806b7a960b606bfe4bf6133207ebd76a7052f286d40cdb26c1692c0b` |
| vote | 870315 | `aeedcd4604cfedf12ffd30b1b277339fc084f1b04ac10e0745b4ac215da3ab2a` |
| vote_invalidation | 0 | `4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945` |
| participant_merge | 1 | `663d60e6016b77760d05221a63bb2c8b9daf6e8b49fa1c2d37be83ea0c38306d` |
| conversation_card_submission | 870274 | `60343d8d19f8ec515a1f22ee3ad671bc52919aeb3edc5583daeeae514fec9e59` |
| conversation_report_revision | 6 | `6c79c73e4dad7765f513c69b3a508bc75e5283e0f18c642ff07235ca71e33767` |
| conversation_report_publication | 2 | `909f59f6a9e6fe3569a128fff9fd8832e2afb0f2f8ae4e97f880cc6d7c01848a` |
| conversation_analysis_publication | 88 | `4a5205313ee7e4e8fded16e99af9ccacf6d023e6f9fb8f5cc05dbe374e7929df` |

All 15 old report columns are included: `id`, `organization_id`, `conversation_id`, `locator`,
`visibility`, `internal_note`, `configuration`, `configuration_schema_version`, `created_by_user_id`,
`updated_by_user_id`, `deleted_by_user_id`, `created_at`, `updated_at`, `deleted_at`,
`configuration_revision`.

All 16 old placement columns are included: `id`, `organization_id`, `conversation_id`, `host_id`,
`name`, `locator`, `status`, `origin_rules`, `source_id`, `channel`, `security_generation`,
`created_by_user_id`, `updated_by_user_id`, `created_at`, `updated_at`, `disabled_at`.

## Migration workflow, not executed

The prepared executor would use the exact organization-only pinned workflow from `scripts/db.ts`:

```sh
pnpm exec drizzle-kit migrate --config drizzle.organization.config.ts
```

The subprocess would receive `.dev.vars`' organization connection explicitly in its environment,
without shell interpolation/printing. The combined `db:migrate:local` command and misleading
organization package alias (both databases in current `scripts/db.ts`) were **not** used.

No Drizzle migration subprocess has run. Consequently migration-0022 ledger row, new schema,
post-application preservation/default checks, and rolled-back read-only shape checks remain pending.
The reviewed migration must not be reported as applied or schema-ready.
