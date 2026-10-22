# Migration 0022 — populated local clone verification PASS

## Result and authorization boundary

**Empirical compatibility on a whole-database clone: PASS. Original application remains HALTED.**
This is test-only evidence, not disposition of migration 0006, approval to rewrite history, or
permission to apply 0022 to the original database, control, staging, or production.

Final run: **2026-10-18 12:26:11.914Z–12:27:18.751Z**, PostgreSQL **18.6** in local
`juno-postgres-1`. Source was explicitly guarded as loopback-local `juno_organization`;
server identity was `172.19.0.2/32:5432`.

Owned fresh clone: `juno_clone_0022_1c446ca3f39b4470a56cd432c054904c`.
**Dropped successfully; absence independently checked in `pg_database`.**

Approved SQL remained byte-identical throughout:

- `drizzle/organization/0022_tired_rocket_raccoon.sql`
- SHA-256: `7d0edacf41da176edbf1d2cc4c685bb3b86681594f6da54eb33f3364da7dec12`
- All **47 old tracked migration/control artifacts**, excluding the already-appended organization
  journal, matched their hashes captured at this task's start. No historical files were edited.

Read `AGENTS.md`, `docs/development.md`, `local-migration-application.md`, and
`migration-integration.md`. No application, schema, migration, existing test harness, browser/auth,
fixture command, full suite, or commit changes were made by this task.

## Dump, restore, and target safeguards

Executor: ignored `.dev/migration-clone-verification.mjs`, run with
`node .dev/migration-clone-verification.mjs`. It loads only the organization connection from private
configuration without printing it. Credentials are not passed in command arguments or logs.

1. Open the source with `default_transaction_read_only=on`. Inside a repeatable-read, read-only
   transaction, export its snapshot and keep that transaction open until `pg_dump` completes.
2. Run Docker's PostgreSQL 18 `pg_dump --format=custom --snapshot=…` against **only** the source,
   with `PGOPTIONS=-c default_transaction_read_only=on`. Capture the whole database, not a
   reconstruction from current historical SQL. No schema/data filters or fresh-chain replay.
3. Store the dump in a unique ignored `.dev/migration-clone-private-*` directory, mode 0700,
   with the dump mode 0600. Only counts/hashes are retained for handoff, not raw dump contents.
4. Generate a UUID target, require `^juno_clone_0022_[a-f0-9]{32}$`, and explicitly abort if that
   name already exists. Execute plain `CREATE DATABASE` (no source template). Mark ownership
   only after successful creation.
5. Restore **only** to that fresh owned name with `pg_restore --exit-on-error --single-transaction`.
   The dump includes actual schema, data, sequences, triggers, and the migration ledger, retaining
   unknown historical effects rather than assuming HEAD's 0006 was executed.
6. Apply through the normal `drizzle-orm/postgres-js` migrator with the existing full organization
   journal/folder. No SQL changes, hand-applied DDL replacement, checksum repair, or ledger override.
   The engine skips the 22 already-applied entries by migration timestamp and applies only 0022.
7. In `finally`, close clone clients, drop **only** the successfully created owned clone without
   FORCE or terminating connections, verify its absence, and remove the private dump/temp directory.

The maintenance `postgres` connection performs target-existence checks and clone CREATE/DROP only.
No control database connection was needed. No live users were disconnected; the source remained
available to the separate 5184 browser session. Ordinary concurrent application writes were allowed.

## Preservation proof, captured before repository test mutations

The restored clone had **50 existing public tables / 1,914,673 rows**. For every row of every old
public table, compute SHA-256 of PostgreSQL's canonical JSONB text of **all old columns**, sort
those hashes retaining duplicates, and hash the resulting JSON array. Compare exact counts and
fingerprints before/after migration. The private result also retains individual row hashes for all
report/placement/run/event tables, including empty tables when applicable. Full row representations
include identities, notes, configurations, origin restrictions, generations, and locators without
exporting those values.

Post-migration normalization subtracts **only** `conversation_report.name`,
`conversation_report.output_card_ids`, and `conversation_embed_placement.authorization_mode`.
All other columns are included. **Every one of the 50 old tables matched exactly.**
The same comparisons also passed after rolled-back constraint probes and after the focused tests.

Selected matching before/after fingerprints:

| Table | Rows | SHA-256 of sorted row-hash array |
| --- | ---: | --- |
| conversation_report | 2 | `dac3019c2199f47a7734f4b8a3f72125bf00fa1ab2a1d4fa99bdbc96b44e4c5b` |
| conversation_report_revision | 6 | `01188516154bf70c1374e0b910ab38650847d01077fea6824f1176862fdcf8ea` |
| conversation_report_publication | 2 | `1b02a1acddb6c35970ca281c6593dd5b8869092bf43b6eecd407e43a78a957b0` |
| conversation_report_analysis_request | 2 | `f6446d058f8fef9ed2de47d81f3396629350a05a30e213f7de1e1847dc5a61d1` |
| conversation_embed_placement | 3 | `4f86861793b5bfbd01a8e5f70c6ae1df455d35ea46f8e1f5b27699ad96b2ce37` |
| conversation_exploratory_analysis_run | 2 | `f1cf12499c990ce9249da164103874dc6e0225b393ff29411a0e939bb1d9f53f` |
| conversation_exploratory_analysis_run_result | 2 | `d3b8ba8c558dcfe88872d52d84004d515679d950b719f1dad2a84d6d30df9f3c` |
| organization_event | 146 | `af7bde0893259b6f16fadb54bcd843c2d98fbb846fcde2451edc07d17012339f` |

These fingerprints use this helper's canonicalization, not the earlier application's primary-key
indexed fingerprint algorithm; do not compare their strings directly. Counts can also legitimately
change between snapshots because the live application was not frozen.

All **2 existing reports** gained `name IS NULL` and `output_card_ids = []`. All **3 existing
placements** gained `authorization_mode = 'legacy'`. Old report private notes were not mapped to
names; all old placement restrictions, security generations, descriptions, and locators survived.

### Ledger

All 22 old rows' `to_jsonb(row)::text` byte representations were identical, including IDs, hashes,
and timestamps. SHA-256 of that ordered array:
`63c9e570380fd8b31484a127d07ceeb0ce4af3d1ede38e4cf687cdfa94b83557`.

Exactly one 23rd row was appended:

- Hash: `7d0edacf41da176edbf1d2cc4c685bb3b86681594f6da54eb33f3364da7dec12`
- Timestamp: `1792324623459`, matching journal entry 22.

The old 0006 hash remains
`fb94c073ddb14274430d4216e4ca56d51e239b83524a6b2d859ea2d80ff61940`, **not** HEAD's
`f3014030a87ccc5e2eec11eb1b2ec4d34e736fc5e0aebec012477cab89129a20`.

## Real PostgreSQL constraints and atomic failure rollback

Verified every new/replaced named check, aggregate PK, and composite FK is validated in
`pg_constraint`; verified the old active-run index is absent and the actor-scoped partial unique
index is installed. Existing-row, rolled-back probes rejected:

- Nonarray report outputs and overlength report names.
- Unknown placement mode, conversation mode with missing source, and untrimmed description.
- An inserted organization event with an unknown event type.

An inserted `conversation.report.presentation-updated` event was accepted and rolled back.
The broader aggregate/FK/concurrency synthetic matrix remains documented separately in
`migration-integration.md`; this task does not claim to have repeated that entire matrix.

**Atomic engine failure test:** on the owned clone only, create a temporary index with the new
actor-index name before running the **unchanged** approved migration. The normal migrator fails
with real SQLSTATE **42P07** at its later CREATE INDEX, after earlier table/constraint/column DDL
would have executed. Afterwards, assert exact column-schema, constraint-definition, index-definition,
old-row-hash, and old-ledger equality to the pre-attempt state; assert the new aggregate table is
absent. All passed. Remove only that clone-only conflict index, then run the successful migration.
This exercises real transactional migration failure, not an edited SQL file or a simulated error.

## Focused repository PostgreSQL tests — 34 passed, 0 failed, 0 skipped

The user's additional test authorization arrived after the first successful clone had already been
dropped. A fresh uniquely named clone was therefore recreated using the same guarded dump/restore
and migration/preservation workflow. The final evidence above was collected **before** test fixture
writes, then checked again afterwards.

Inspected both complete spec files, their connection factory, PostgreSQL client, imported repository
boundaries, and test configuration before execution:

- Both specs explicitly use
  `process.env.ORGANIZATION_DATABASE_URL ?? connectionStringFromDevVars()`; the child receives the
  **owned clone's** URL through its environment, never a credential-bearing argument.
- Both create only `createOrganizationDb(connectionString)`. The factory and client preserve that
  explicit URL. Repositories receive the transaction; authorization objects are mocks. No existing
  control client or request/auth context is instantiated.
- DB fixture setup and repository calls are inside the specs' rollback transactions; nested
  savepoints stay on the supplied clone transaction. No ingestion/seed/reset or network fixture.
- Child environment is restricted: no inherited database URLs or application secrets. Control URL
  is explicitly an invalid loopback port-1 sentinel as defense in depth; no control DB was required.
- To avoid app-plugin/generated-file side effects and any uninspected inherited setup, the helper
  creates a private temporary Vitest config containing only the `$lib` alias, Node environment,
  the **two exact spec paths**, required assertions, serial files, and empty setup/globalSetup.
  No project test harness/config was edited; no Vite/Svelte/Paraglide/Sentry build plugins ran.
- Run: Node executes the pinned Vitest 4.1.10 CLI with `run --config <private-config>
  --reporter=json --outputFile <private-result>`. Raw subprocess output stays private and is
  deleted with the temporary directory; only safe counts/status summaries are retained.

| File / group | Passed |
| --- | ---: |
| conversation-embeds.spec.ts — database-backed `conversation embed repositories` | **14** |
| Same file — authorization boundary | 1 |
| Same file — mocked legacy revocation guards | 7 |
| conversation-reports.spec.ts — database-backed repository group | **11** |
| Same file — authorization boundary | 1 |
| **Total** | **34** |

The 14 DB embed cases include the three `revokes a working legacy iframe without changing
configuration` variants: missing source, missing per-placement origins, and inherited wildcard
origins. They verify resolution **before** disable, attacker-origin denial, stale/foreign/unauthorized
disablement rejection, resolution denial **after** disable, immutable old configuration, no
reactivation broadening, and exactly one status event (including idempotent repeated disable).
The full report file's **12 tests** now pass against actual PostgreSQL with the new columns,
including presentation persistence, legacy-note/locator/revision/sibling preservation, saved-run
configuration, and transactional report/revision/event rollback. None were skipped for missing DB.

## Cleanup, original unchanged evidence, and limits

Private retained artifacts (ignored and owner-only):

- `.dev/migration-clone-verification.mjs` — new test-only helper.
- `.dev/migration-clone-result.json` — safe final counts, per-row hashes, table fingerprints,
  catalog definitions, test counts, and cleanup assertions. No raw notes/tokens/locators.

Dump, temporary test config, and raw test logs/results were deleted in `finally`. Final flags:
`cloneDropped = true`, `cloneAbsent = true`, `privateDumpRemoved = true`.
Earlier runs' owned clones were also dropped. One initial helper attempt used UPDATE for an event
allowlist probe; existing event immutability prevents that operation. The helper was corrected to
probe INSERT in a rolled-back transaction instead. No approved SQL or event trigger was changed.

Source access was SELECT/read-only snapshot dump only. Its complete old migration ledger and
column-schema fingerprint were checked unchanged before/after migration and again after tests.
Source column-schema fingerprint:
`d243d451b44860490e2fdd2f1b416028bd8adc3e7b13fc9bbf42966129360c5f`.
This fingerprint covers column types/nullability/defaults, not a complete source catalog digest.
No source row immutability claim is made while other authorized browser writes continue; isolation
of this task follows from its read-only source connection/dump and clone-only mutation paths.
`git diff --check` passed; all 47 historical/control files and approved SQL hashes still match.

**What this proves:** the captured actual populated schema/data/history, including unknown 0006's
surviving effects, accepts unmodified 0022 with preserved old rows/ledger, correct defaults, real
constraint enforcement, atomic migration rollback, and passing focused repository PostgreSQL tests.

**What this does not prove:** the text, provenance, intent, or complete historical behavior of the
unknown 0006 SQL; compatibility with every other historical database or future concurrent state;
full browser/application authorization or full-suite correctness. It does not reconcile the checksum
mismatch. **Do not apply to the original on this evidence alone; its prior halt remains in force.**
