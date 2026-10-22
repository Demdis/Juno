# Organization migration integration — generated, awaiting coordinator review

## Authorization and scope

Generated an additive organization migration and verified it only in newly created, uniquely named
loopback-local throwaway databases. **No migration was applied to the intended populated local
organization database. Coordinator SQL review and explicit application authorization are still required.**
No control migration, schema source, application code, historical baseline, seed, ingest, reset,
browser/auth session, full suite, or commit was performed by this integration task. Other owners'
existing changes were left untouched.

Read `AGENTS.md`, `docs/development.md`, and `schema-integration-plan.md` first. Actual history is
`drizzle/organization/0000`–`0021`, not the stale replaceable-baseline workflow in development docs.
Pre-generation `git status --short` showed no modified/untracked migration files or competing
migration owner. The assigned schema-owner changes were present.

## Generated artifacts

Command: `pnpm db:generate:organization` (normal pinned Drizzle Kit 0.31.10).

- SQL: `drizzle/organization/0022_tired_rocket_raccoon.sql`
- Snapshot: `drizzle/organization/meta/0022_snapshot.json`
- Journal: `drizzle/organization/meta/_journal.json` — exactly one appended entry, index 22.
- Standalone verifier: `scripts/verify-organization-migration-0022.ts`

SQL SHA-256: `7d0edacf41da176edbf1d2cc4c685bb3b86681594f6da54eb33f3364da7dec12`.

### Full SQL review

The complete generated SQL was inspected, without editing generated SQL or rewriting history:

1. Create `cluster_result_card_output`, its composite PK, composite result FK (`ON DELETE CASCADE`),
   composite card FK (`ON DELETE RESTRICT`), and version/card-identity check.
2. Drop the named placement description uniqueness constraint, replace its named description check
   with trimmed length <= 200 (empty/nonunique allowed), add default-legacy authorization mode and
   mode/conversation-shape checks.
3. Add nullable report `name`, default-empty non-null JSONB `output_card_ids`, and their checks.
   Preserve `internal_note`; no note-to-name mapping.
4. Replace the named active exploratory-run partial unique index with the actor-scoped index on
   `(organization_id, conversation_id, requested_by_user_id)` for pending/dispatched/processing.
5. Replace the named organization-event allowlist check, adding
   `conversation.report.presentation-updated`.

The aggregate check includes the coordinator's current SQL-NULL fix:
`aggregate @> '{"schemaVersion": 1}'::jsonb` and
`coalesce(aggregate->'card'->>'id' = flow_card_id, false)`, plus object-type validation.
It does not use a text/string version comparison or permit absent card IDs through SQL NULL.

Only expected named constraint/index removals occur. There are no `DROP TABLE`, truncations,
destructive data statements, explicit data backfills, or unrelated generated drift. The snapshot
changes exactly five tables: the new aggregate table and the four existing tables above.
Snapshot `prevId` matches `0021`'s ID; all non-table metadata is unchanged.

## Isolated verification

Command: `pnpm exec tsx scripts/verify-organization-migration-0022.ts`.

The verifier internally loads environment configuration without printing credentials; rejects
non-loopback hosts; always creates a UUID-named database itself; cannot accept an existing target;
and closes connections/drops only the database whose creation it successfully owned. It connects
to the local maintenance database solely to create/drop that new database. It never invokes the
normal combined control/organization migration command.

Final successful database: `juno_verify_0022_2d7ea1674dff4530ad38bcf2fde4cbaa`.
It was created, tested, and **dropped successfully**. PostgreSQL migrations run through the normal
Drizzle Postgres migrator: first all 22 historical migrations through `0021`, then a few synthetic
legacy rows, then `0022` through the complete organization journal. All 23 applied migration ledger
SHA-256 values and timestamps matched the SQL files and journal exactly.

**Result: 37/37 verification checks passed.**

- Existing placement retains description and locator and receives `legacy` mode.
- Existing report retains its private internal note, has NULL name, and receives `[]` output cards.
- Two new blank placement descriptions coexist; omitted mode defaults to legacy.
- Untrimmed/over-200 descriptions and unknown mode are rejected.
- Conversation mode rejects missing source, NULL/empty origins, and host-bound shape; accepts
  source + nonempty origins + no host.
- New reports default to NULL name and `[]`; nonarray output and overlength name are rejected.
- Different actors insert active runs concurrently in one conversation; same-actor concurrent
  inserts yield exactly one success and one actor-index unique violation.
- All three active statuses block another active run for that actor. Other conversation/organization
  scopes are independent; a completed run releases the slot.
- Aggregate rejects `{}`, string `schemaVersion`, missing/null/mismatched card ID, and array JSON.
  Numeric version 1 with matching card ID succeeds.
- Result/card composite FKs reject cross-conversation and cross-organization references; duplicate
  composite PK is rejected.
- Referenced card deletion is restricted (local PostgreSQL reports SQLSTATE `23001`); result deletion
  cascades its aggregate, after which the formerly referenced card can be deleted.
- New presentation event is accepted with user actor/report subject/private visibility/permanent
  retention; an unknown event type is rejected.

Earlier disposable runs were also cleaned up: one exposed a verifier-only epoch-millisecond binding
mistake (corrected to integer milliseconds); two established the local PostgreSQL RESTRICT error
code (`23001`, not assumed `23503`). They did not reveal schema failures or touch existing data.

### Verification boundaries

These are direct SQL schema tests, not application authorization or typed-event payload tests.
The schema checks conversation-mode source presence/nonempty origin-array/no-host shape; source
active status, exact normalized origin semantics, and legacy runtime behavior remain application
repository/authorization responsibilities. Similarly, the event schema allows private/permanent
values but does not itself enforce event-specific typed payload/visibility/retention policy.
No claim of full application/runtime verification is made.

## History integrity and focused checks

Captured SHA-256s before generation and compared afterwards:

- All **47 historical/control files** (all existing SQL, snapshots, and control journal) byte-identical.
- Organization journal header and original **22 entries** deep-equal to pre-generation state.
- Exactly one new journal entry; no historical entry/checksum rewritten.
- `git diff --check -- drizzle/organization scripts/verify-organization-migration-0022.ts` passed.
- `pnpm exec eslint scripts/verify-organization-migration-0022.ts` passed.
- Standalone script formatted using pinned Prettier; generated SQL/snapshot left as emitted.

## Handoff

**Awaiting coordinator SQL review/authorization. Do not apply to the populated local database yet.**
The intended populated database has not been inspected or mutated by this task. Post-authorization
legacy counts/locators and application/runtime verification remain separate coordinator-owned work.
