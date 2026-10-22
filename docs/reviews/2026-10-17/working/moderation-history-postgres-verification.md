# Human statement moderation history — AUTHORED / NOT EXECUTED

## Scope and status

New real-PostgreSQL regression file:

`src/lib/server/repositories/statement-moderation-history.spec.ts`

**AUTHORED / NOT EXECUTED.** No database connection, SQL execution, migration, database creation/drop, provider, queue, browser, auth service, application server, production build, package-manager command, installation, or commit was performed for this task. No application sources or existing tests/assertions were changed. In particular, `src/lib/server/statement-moderation-store.spec.ts` retains its three AI assessment cases; these new tests cover the separate human moderation transition/history path.

The full-suite executor must register this as the **NEW 21st PostgreSQL-backed file**, retain **all 20 previous PG files**, and require **zero skips/pending/todo**. The configured server include glob already discovers this filename; no configuration changes are needed here. Ordinary unit runs conditionally skip the 18 SQL cases unless `RUN_STATEMENT_MODERATION_HISTORY_TESTS=1`; the 10 pure validation cases always remain active. Once opted in, missing/invalid targets or ownership fail closed. The authorized complete private executor MUST set the flag to `1`, supply all required targets, register all 21 PG files, and require zero skipped assertions; an ordinary no-opt-in run is NOT evidence of full PostgreSQL coverage.

## Required explicit environment

Supply all four variables in the executor's sanitized environment:

```text
RUN_STATEMENT_MODERATION_HISTORY_TESTS=1
JUNO_UNIT_RUN_ID=<canonical lowercase UUID>
CONTROL_DATABASE_URL=postgresql://<test credentials>@127.0.0.1:<port>/juno_unit_<runIdWithoutDashes>_control
ORGANIZATION_DATABASE_URL=postgresql://<test credentials>@127.0.0.1:<port>/juno_unit_<runIdWithoutDashes>_organization
```

Both explicit URLs must use `postgres:` or `postgresql:`, an exact loopback hostname (`127.0.0.1`, `localhost`, or `[::1]`), the exact corresponding run-owned name, and no query/hash/options. The UUID is validated before deriving the names. Both targets and opt-in are validated **before either database client is constructed**. The tests never read `.dev.vars`, use a fallback URL, or connect to a populated/default database.

Before **any fixture writes or test DDL**, both connections must independently return the expected `current_database()` and the exact database comment:

```text
juno-unit-owner:<JUNO_UNIT_RUN_ID>
```

The external executor must supply freshly owned databases, the current migrations, and the existing development fixtures (`fixtures/control/development-conversation.sql`, `fixtures/organization/development-conversation.sql`). This spec does not execute those files or mutate their records. It adds uniquely named schema-typed fixtures with plain inserts, preserving existing rows; the executor owns eventual database disposal. No history/vote cleanup is performed. The rollback cases require the owned test role to add/drop a narrowly scoped temporary CHECK constraint on `statement`; only this new test's statement can violate it.

A future focused invocation, **not run here**, is the existing Vitest CLI with the variables above supplied externally:

```sh
node_modules/.bin/vitest run --project server src/lib/server/repositories/statement-moderation-history.spec.ts
```

The final acceptance run must still be the integrated complete suite, not only this focused invocation.

## Authored cases

18 bounded opt-in real-PG cases plus 10 always-active pure validation cases (28 total; SQL cases skipped only when not explicitly opted in):

- Draft → published and draft → rejected (product-facing Deny): verify committed canonical state, moderator ID/time, unchanged submitted wording/language/number/provenance, and exactly one new typed human organization event. Verify full event payload, subject, trusted actor, scope, before/after values, matching moderation timestamp, permanent retention, and public/participant visibility. Publication clears supplied rejection fields; denial retains the custom `other` reason. One success uses the conversation-moderator grant fallback.
- Preserve every earlier submission/AI-assessment event row verbatim and all original votes, vote-invalidations, translations, advisory assessment, and participant rows. The AI assessment is a local fixture, not a provider call.
- After each successful decision, retry both decisions: no mutation/event, including no changed original denial reason or timestamp.
- Four missing/empty denial-type/comment combinations: no mutation/event.
- Archived statement: neither decision mutates or appends history. This reflects the existing draft-only moderation method; no published → denied or reversal policy is added.
- Missing statement, sibling conversation, and foreign-organization/conversation tuple: no mutation/event even when the requested scope is authorized, independently exercising repository SQL scoping.
- Organization viewer, nonmember, scoped viewer, outside-grant conversation, and foreign-organization grant: production ACL denies with 403 and unchanged snapshots.
- Both decisions with a real PostgreSQL update constraint failure (`23514`, exact test constraint name): event insert and canonical update must roll back together. Verify unchanged full snapshot after rejection; remove the test constraint in `finally`; verify a subsequent real call succeeds. This tests the repository's actual `batch`/Postgres transaction implementation, not a mocked SQL executor or an enclosing rollback pretending to prove repository atomicity.
- After successful moderation, attempt UPDATE and DELETE on every prior/new event: the migration-installed append-only guard must reject each with `organization_event is append-only`; snapshots must remain unchanged.
- Pure target validation: valid explicit target, each absent required variable, malformed/noncanonical run IDs, and unsafe control/organization URLs (remote host, wrong protocol/database/run/kind, query/hash, trailing path). These cases contain no database work.

## Trust boundary / limitations

The tests use the real `createOrganizationsRepository`, `createOrganizationAuthorization`, database client factories, typed schema, and shared typed event fixture builder. As in existing authorization specs, upstream role/grant providers and a permanent user identity are **fake trusted test authorization inputs**; they do not prove genuine Better Auth cookies/sessions, HTTP authentication, request slug resolution, route validation, or browser behavior. Those remain independently tested elsewhere. Repository SQL and its transaction executor are not mocked.

The stale cases are deterministic post-commit retries, not simultaneous-request race tests. Request-level rejection-category validation remains owned by the existing server-handler tests. The new cases assert current draft-only repository policy, not proposed future transitions. No runtime application bug has been proved because SQL tests have deliberately not been executed; failures must be reported to the owning actor rather than repaired in application sources here.

## Static verification only

- Direct installed Prettier CLI on the new spec: passed.
- Direct installed ESLint CLI on the new spec: passed.
- Scoped TypeScript compiler API syntax/semantic diagnostics for the new spec with existing tsconfig and ambient declaration files: **0 diagnostics**. This does not typecheck or execute the whole application.
- Initial scoped typing without ambient declarations reported missing `App.Locals.user`; rerunning with the existing declaration files resolved that setup issue without application changes.

These static checks are not PostgreSQL execution evidence. Real SQL, commit visibility, rollback, and append-only behavior remain **NOT EXECUTED** pending the owned full-suite executor.

## Bounded revision / source release

The initial authored version made missing opt-in fail the SQL suite and specified a 15-second `beforeAll` timeout. Parent review requested the established optional real-PG convention instead. The revision changes only suite selection/comments and removes that timeout override: all 18 SQL cases and their assertions, both strict target validations, and both database ownership attestations are preserved. Project default timeouts apply. No process-wide cached Postgres pool is closed by this spec; the runner owns process/session cleanup because the other 20 specs share those caches.

The original report was authored at `working/moderation-history-postgres-verification.md`. It was moved, not recreated, to `docs/reviews/2026-10-17/working/moderation-history-postgres-verification.md`; only that mistaken root report was removed, with no other root `working` files touched. The earlier static-verification history above is retained. This revision remains **AUTHORED / NOT EXECUTED** for all 18 SQL cases and all 10 pure cases: only direct static checks were rerun, with no Vitest invocation or SQL execution. Revision static results: Prettier passed, ESLint passed, scoped TypeScript syntax/semantic checks with existing ambient declarations returned **0 diagnostics**. This is a source release for the external integrated executor, not runtime acceptance or permission to execute databases.
