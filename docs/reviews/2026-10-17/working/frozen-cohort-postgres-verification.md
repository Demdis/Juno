# Frozen-cohort real-Postgres verification

## Outcome — original pre-fix run

**Latest status: FIX CONFIRMED in independent post-fix verification appended below.**

**Test implementation/execution only. No production fixes or commits.**

Final opt-in run: **10 passed, 2 failed in 16.15s** (12 collected).
The two intentionally unmasked regression failures expose a real publisher transaction gap:
a **Python exception after card-projection insertion but before ready commits one staging
result and four projections**, for **both exploratory and saved-report execution**.
Do not report rollback as generally verified. A PostgreSQL error at the same boundary
does roll back the writes, but is surfaced as `InFailedSqlTransaction` by failure bookkeeping.

New test: `services/analysis-worker/tests/test_card_output_postgres.py`.

## Safety boundary and disposal

- Requires `JUNO_COHORT_POSTGRES_TEST=CREATE_OWNED_LOCAL_DATABASE` and an explicit
  `JUNO_COHORT_POSTGRES_ADMIN_DSN`. No application target fallback, no .dev.vars read/write.
- Admin URI accepts only loopback hosts and the maintenance database `postgres`;
  rejects query/service routing overrides and existing organization/control targets.
  Explicit loopback `hostaddr` prevents libpq environment/service routing overrides.
- Fixture generates `juno_cohort_test_<32 hex UUID>`; no target-name override.
  CREATE must succeed before ownership is recorded. Every worker/test connection is
  reconstructed with that owned name and checks `current_database()`.
- Only the generated DB receives organization SQL, fixture rows, test trigger/function,
  snapshot reads and worker writes. Admin only creates/drops its owned DB and checks its
  exact name in pg_database. All tracked connections close before DROP in finally.
- No seed/import/reset, existing organization/control data, auth/browser, staging or
  production operations. No URLs/credentials are printed in evidence.
- Ran against the local Compose Postgres listener. Organization migration SQL 0000–0022
  was applied in journal order, split at Drizzle statement breakpoints, with a matching
  local migration ledger. This is a small Python test migration runner, not invocation
  of Drizzle's JS migrator. Reviewed 0022 SHA256 asserted:
  `7d0edacf41da176edbf1d2cc4c685bb3b86681594f6da54eb33f3364da7dec12`.
- Each real run's finally printed DROP confirmation **and queried exact-name
  pg_database count=0**. All three created DB names and disposal proofs are preserved
  verbatim in the transcripts below, including failed runs.

## Checks and coverage

| Check | Evidence |
| --- | --- |
| Source AND answer intersection | Real snapshot SQL: source-only {a,sparse,source-only}; answer-only {a,sparse,answer-only}; intersection {a,sparse}; aliases resolve once. |
| No-filter policy unchanged | No-filter SQL stays voter-seeded: {a,source-only,answer-only}; sparse nonvoter is not silently added. |
| Sparse selected cohort denominator | Snapshot contains a and sparse, algorithm output assigns only a; persisted aggregate participantCount=2 and participant assignment count=1. |
| Four supported kinds frozen | Single-select, multiple-select, rating, agreement persisted through both real process functions; exact frozen descriptors/answers compared with DB output. |
| Concurrent live edits | A second real connection changes prompts/rating endpoint labels/answers and adds a card after snapshot loading; old persisted outputs remain byte-meaning equivalent JSON, new live read differs and includes the new card. |
| Actual PG snapshot, not memory copying | Reader establishes repeatable-read snapshot before any card loading; writer edits education filter answers/config and commits; reader then loads old cohort/descriptor; after reader commit, next snapshot is empty under the changed answer filter. |
| Optional-card isolation | Malformed and merged-alias conflicting education answers omit only education; three valid neighbors persist with denominator 2. No winning-answer policy invented. |
| Scoped FK enforcement | Both different-tenant and same-tenant/different-conversation result/card references reject with exact composite FK constraint names. |
| Retention | Real exploratory transient/report standard retention metadata; isolated answer-free card proves projection RESTRICT; deleting result CASCADEs aggregate, then card deletion succeeds. |
| Missing/old projection | Simulated old result with projection rows removed remains absent on direct result-scoped DB reads despite live evidence. No aggregate recomputation in those reads. |
| SQL failure rollback | Scoped test BEFORE UPDATE trigger verifies projection exists then raises P0001 before ready; actual process context rolls back artifacts/result/projections/job for both purposes. |
| Python failure rollback | **FAIL, both purposes:** staging result plus four projections committed. Regression assertions remain red, not xfailed or hidden. |
| Default safety | Without both test env vars: **1 passed, 11 skipped in 5.95s**, no DB fixture created. |
| Focused lint/format | New file only: Ruff check passed; Ruff format --check: 1 file already formatted. |

## Precise production failure reproduction (not fixed)

1. Create only this test's fresh organization DB and migrate through reviewed 0022.
2. Insert test-only conversation, source, participants (including merged alias and sparse
   source/answer-selected nonvoter), cards, answers, run or saved-report request.
3. Call real `persist.process_exploratory_run` or `persist.process_report_window`
   with real psycopg connections; only numerical `run_clustering` is deterministic.
4. At `_publish_result` (`persist.py:1357–1374`), all four real
   `insert into cluster_result_card_output (... aggregate) values (...)` statements
   have executed. Test clock injection queries that same real transaction, requires
   four rows, then raises RuntimeError at the next `_now_ms()`, before
   `update analysis_result set status='ready' ...`.
5. Outer handlers (`process_report_window` around lines 737–750;
   `process_exploratory_run` around 1038–1048) perform failure bookkeeping and
   **conn.commit() without rolling back the publisher's partial writes**.
6. Independent observer connection executes:
   `select status from analysis_result where conversation_id=%s` -> one
   `{'status': 'staging'}`; `select count(*) ... from cluster_result_card_output
   where conversation_id=%s` -> **4**, expected zero. Process returns status failed.
   These are committed rows, not merely visible on the writer's connection.
7. SQL-trigger variant instead aborts the PostgreSQL transaction; failure bookkeeping
   raises SQLSTATE 25P02 chained from the injected P0001. Context exit rolls back.
   The test verifies the originating error includes `owned-test-ready-failure`
   and all four scoped table counts are zero.

The observed gap is partial staging persistence, **not evidence that ready/public pointers
advance on this error**. No production change was made.

## Limits / nonclaims

- Deterministic, valid typed minimal ClusteringResult replaces live Themis solely to
  isolate snapshot, flattening, publisher, artifacts, projections, ready/publication SQL.
  Actual DB operations, process functions, query execution, commits and rollbacks are real.
- No Hatchet worker/task scheduling, queue delivery, HTTP/API authentication, browser,
  public presentation opt-in access, live notifier delivery, or full E2E proof.
- Missing-projection check is database-level, not execution of the TypeScript
  repository/public route; it simulates an old result by deleting projection rows.
- Result deletion cascade/restrict is tested; full time-based artifact/run cleanup and
  broader retention lifecycle are not claimed.
- Two-connection snapshot proof is direct invocation of real snapshot loader under
  repeatable read; concurrency inside the actual process is additionally exercised
  at the numerical-call boundary after its snapshot loader.
- No threshold/privacy policy, no skipped/not-reached semantics, no new population
  eligibility policy; cohort authority remains Snapshot.participant_ids.
- Normal full worker/browser/E2E suites were not expanded or rerun here.
- Shared-worktree pre-existing production/schema/message changes were left alone.
  Only the new test and this report were authored.

## Re-run (from repository root)

Provide a local maintenance-only admin URI securely in the environment; do not print it:

```sh
JUNO_COHORT_POSTGRES_TEST=CREATE_OWNED_LOCAL_DATABASE \
  services/analysis-worker/.venv/bin/pytest \
  services/analysis-worker/tests/test_card_output_postgres.py -v -s --tb=short
services/analysis-worker/.venv/bin/ruff check services/analysis-worker/tests/test_card_output_postgres.py
services/analysis-worker/.venv/bin/ruff format --check services/analysis-worker/tests/test_card_output_postgres.py
```

`JUNO_COHORT_POSTGRES_ADMIN_DSN` must already be set to the explicitly authorized
loopback /postgres URI. No target database can be supplied; fixture creates its own.

## Exact execution transcripts

Initial fixture-calibration run: the final card deletion hit an unrelated
`metadata_answer_flow_card_fk` because that card still had answer evidence.
The test was corrected to use an answer-free card and assert the exact projection
RESTRICT constraint. This was a test-fixture correction, not a production fix.

### Initial real DB run (exit 1)

```text
============================= test session starts ==============================
platform darwin -- Python 3.12.10, pytest-9.1.1, pluggy-1.6.0 -- /Users/beowulf/code/demdis/juno/services/analysis-worker/.venv/bin/python3
cachedir: .pytest_cache
rootdir: /Users/beowulf/code/demdis/juno/services/analysis-worker
configfile: pyproject.toml
collecting ... collected 10 items

services/analysis-worker/tests/test_card_output_postgres.py::test_admin_guard_rejects_existing_or_remote_targets PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_source_answer_intersection_and_voter_seed 
CREATED owned local database juno_cohort_test_8cf2ac9ead1e49a586742651c99ac724
MIGRATED organization 0000–0022; reviewed 0022 SHA256 verified
PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_publisher_frozen_descriptors_answers_and_sparse_denominator[exploratory] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_publisher_frozen_descriptors_answers_and_sparse_denominator[report] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_optional_bad_card_omits_only_it_real_persistence[malformed] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_optional_bad_card_omits_only_it_real_persistence[conflicting] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_two_real_connections_repeatable_read_between_snapshot_queries PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_scoped_foreign_keys_retention_and_missing_projection FAILED
services/analysis-worker/tests/test_card_output_postgres.py::test_sql_failure_between_projection_and_ready_rolls_back[exploratory] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_sql_failure_between_projection_and_ready_rolls_back[report] PASSED
DISPOSED juno_cohort_test_8cf2ac9ead1e49a586742651c99ac724; pg_database count=0


=================================== FAILURES ===================================
________ test_real_scoped_foreign_keys_retention_and_missing_projection ________
services/analysis-worker/tests/test_card_output_postgres.py:436: in test_real_scoped_foreign_keys_retention_and_missing_projection
    conn.execute("delete from conversation_flow_card where id=%s", (cohort.id("education"),))
services/analysis-worker/.venv/lib/python3.12/site-packages/psycopg/connection.py:300: in execute
    raise ex.with_traceback(None)
E   psycopg.errors.RestrictViolation: update or delete on table "conversation_flow_card" violates RESTRICT setting of foreign key constraint "metadata_answer_flow_card_fk" on table "metadata_answer"
E   DETAIL:  Key (organization_id, conversation_id, id)=(a235bef7b20a4605afaa087530090329_org, a235bef7b20a4605afaa087530090329_conv, a235bef7b20a4605afaa087530090329_education) is referenced from table "metadata_answer".
=========================== short test summary info ============================
FAILED services/analysis-worker/tests/test_card_output_postgres.py::test_real_scoped_foreign_keys_retention_and_missing_projection
========================= 1 failed, 9 passed in 3.96s ==========================
```

### Second real DB run, regressions retained (exit 1)

```text
============================= test session starts ==============================
platform darwin -- Python 3.12.10, pytest-9.1.1, pluggy-1.6.0 -- /Users/beowulf/code/demdis/juno/services/analysis-worker/.venv/bin/python3
cachedir: .pytest_cache
rootdir: /Users/beowulf/code/demdis/juno/services/analysis-worker
configfile: pyproject.toml
collecting ... collected 12 items

services/analysis-worker/tests/test_card_output_postgres.py::test_admin_guard_rejects_existing_or_remote_targets PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_source_answer_intersection_and_voter_seed 
CREATED owned local database juno_cohort_test_6544b8e7ec924d5db120b41a209b0b6a
MIGRATED organization 0000–0022; reviewed 0022 SHA256 verified
PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_publisher_frozen_descriptors_answers_and_sparse_denominator[exploratory] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_publisher_frozen_descriptors_answers_and_sparse_denominator[report] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_optional_bad_card_omits_only_it_real_persistence[malformed] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_optional_bad_card_omits_only_it_real_persistence[conflicting] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_two_real_connections_repeatable_read_between_snapshot_queries PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_scoped_foreign_keys_retention_and_missing_projection PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_python_failure_between_projection_and_ready_rolls_back[exploratory] FAILED
services/analysis-worker/tests/test_card_output_postgres.py::test_python_failure_between_projection_and_ready_rolls_back[report] FAILED
services/analysis-worker/tests/test_card_output_postgres.py::test_sql_failure_between_projection_and_ready_rolls_back[exploratory] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_sql_failure_between_projection_and_ready_rolls_back[report] PASSED
DISPOSED juno_cohort_test_6544b8e7ec924d5db120b41a209b0b6a; pg_database count=0


=================================== FAILURES ===================================
___ test_python_failure_between_projection_and_ready_rolls_back[exploratory] ___
services/analysis-worker/tests/test_card_output_postgres.py:722: in test_python_failure_between_projection_and_ready_rolls_back
    assert (rows, count) == ([], 0), (
E   AssertionError: Partial transaction committed: rows=[{'status': 'staging'}], projections=4
E   assert ([{'status': 'staging'}], 4) == ([], 0)
E     
E     At index 0 diff: [{'status': 'staging'}] != []
E     
E     Full diff:
E       (
E     +     [
E     +         {...
E     
E     ...Full output truncated (10 lines hidden), use '-vv' to show
_____ test_python_failure_between_projection_and_ready_rolls_back[report] ______
services/analysis-worker/tests/test_card_output_postgres.py:722: in test_python_failure_between_projection_and_ready_rolls_back
    assert (rows, count) == ([], 0), (
E   AssertionError: Partial transaction committed: rows=[{'status': 'staging'}], projections=4
E   assert ([{'status': 'staging'}], 4) == ([], 0)
E     
E     At index 0 diff: [{'status': 'staging'}] != []
E     
E     Full diff:
E       (
E     +     [
E     +         {...
E     
E     ...Full output truncated (10 lines hidden), use '-vv' to show
=========================== short test summary info ============================
FAILED services/analysis-worker/tests/test_card_output_postgres.py::test_python_failure_between_projection_and_ready_rolls_back[exploratory]
FAILED services/analysis-worker/tests/test_card_output_postgres.py::test_python_failure_between_projection_and_ready_rolls_back[report]
========================= 2 failed, 10 passed in 3.58s =========================
```

### Final real DB run (exit 1)

```text
============================= test session starts ==============================
platform darwin -- Python 3.12.10, pytest-9.1.1, pluggy-1.6.0 -- /Users/beowulf/code/demdis/juno/services/analysis-worker/.venv/bin/python3
cachedir: .pytest_cache
rootdir: /Users/beowulf/code/demdis/juno/services/analysis-worker
configfile: pyproject.toml
collecting ... collected 12 items

services/analysis-worker/tests/test_card_output_postgres.py::test_admin_guard_rejects_existing_or_remote_targets PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_source_answer_intersection_and_voter_seed 
CREATED owned local database juno_cohort_test_4269d193b2fb48f1970d9ca160c5287f
MIGRATED organization 0000–0022; reviewed 0022 SHA256 verified
PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_publisher_frozen_descriptors_answers_and_sparse_denominator[exploratory] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_publisher_frozen_descriptors_answers_and_sparse_denominator[report] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_optional_bad_card_omits_only_it_real_persistence[malformed] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_optional_bad_card_omits_only_it_real_persistence[conflicting] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_two_real_connections_repeatable_read_between_snapshot_queries PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_scoped_foreign_keys_retention_and_missing_projection PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_python_failure_between_projection_and_ready_rolls_back[exploratory] FAILED
services/analysis-worker/tests/test_card_output_postgres.py::test_python_failure_between_projection_and_ready_rolls_back[report] FAILED
services/analysis-worker/tests/test_card_output_postgres.py::test_sql_failure_between_projection_and_ready_rolls_back[exploratory] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_sql_failure_between_projection_and_ready_rolls_back[report] PASSED
DISPOSED juno_cohort_test_4269d193b2fb48f1970d9ca160c5287f; pg_database count=0


=================================== FAILURES ===================================
___ test_python_failure_between_projection_and_ready_rolls_back[exploratory] ___
services/analysis-worker/tests/test_card_output_postgres.py:762: in test_python_failure_between_projection_and_ready_rolls_back
    assert (rows, count) == ([], 0), (
E   AssertionError: Partial transaction committed: rows=[{'status': 'staging'}], projections=4
E   assert ([{'status': 'staging'}], 4) == ([], 0)
E     
E     At index 0 diff: [{'status': 'staging'}] != []
E     
E     Full diff:
E       (
E     +     [
E     +         {...
E     
E     ...Full output truncated (10 lines hidden), use '-vv' to show
_____ test_python_failure_between_projection_and_ready_rolls_back[report] ______
services/analysis-worker/tests/test_card_output_postgres.py:762: in test_python_failure_between_projection_and_ready_rolls_back
    assert (rows, count) == ([], 0), (
E   AssertionError: Partial transaction committed: rows=[{'status': 'staging'}], projections=4
E   assert ([{'status': 'staging'}], 4) == ([], 0)
E     
E     At index 0 diff: [{'status': 'staging'}] != []
E     
E     Full diff:
E       (
E     +     [
E     +         {...
E     
E     ...Full output truncated (10 lines hidden), use '-vv' to show
=========================== short test summary info ============================
FAILED services/analysis-worker/tests/test_card_output_postgres.py::test_python_failure_between_projection_and_ready_rolls_back[exploratory]
FAILED services/analysis-worker/tests/test_card_output_postgres.py::test_python_failure_between_projection_and_ready_rolls_back[report]
======================== 2 failed, 10 passed in 16.15s =========================
```

### Default non-opt-in run (exit 0)

```text
.sssssssssss                                                             [100%]
1 passed, 11 skipped in 5.95s
```

### Final focused Ruff output (exit 0 each)

```text
All checks passed!
1 file already formatted
```

## Independent post-fix verification — FIX CONFIRMED (bounded scope)

This section supersedes the pre-fix outcome above without removing its red evidence.
The original 10-pass/2-fail result and causal reproduction remain intact.

**Independent re-execution, not reliance on the fix owner's summary:**

- Same released 12-test file before further test edits: **12 passed in 3.23s**.
- Whole default worker at that point: **98 passed, 11 skipped in 1.21s**.
- Added canonical Python/SQL publication-failure cases in this test file only:
  **14 passed in 3.03s**; whole default **98 passed, 13 skipped in 1.18s**.
- Added two real-SQL newer-target/generation-preservation reconciliation checks:
  final **16 passed in 3.30s**; whole default worker **98 passed, 15 skipped in 1.19s**.
- Focused new-test-only Ruff lint and format check both passed.
- No production files, other test files, schema, auth/browser state or .dev.vars were
  edited by this independent verification pass. No commits.
- Root `working/frozen-cohort-postgres-verification.md` is absent, as expected after
  docs-owner relocation. This is the only report copy updated.

### Actual diff and assertion review

Reviewed the released `persist.py`, `test_report_execution.py`,
`test_exploratory_execution.py`, and actual real-PG test assertions.

- The original independent observer assertion `(rows, count) == ([], 0)` is
  **still present unchanged in meaning**, with the same exception injected after
  four real projection inserts. No xfail, skip-on-failure, weakened expected count,
  replacement fake connection, or monkeypatched publisher was introduced.
- Additional observer assertions strengthen the fix-owner test: all result/artifact/
  cluster/card/participant/statement projection tables, exploratory attachments and
  both publication pointer tables must have zero scoped rows.
- Exactly one durable failed job and one failed attempt must remain, each with
  completed_at, processing-failed and the original injected message.
- Exploratory run must be terminal failed with original error; report/canonical
  requests must finish idle with their completed input version and original error.
- SQL trigger tests now expect a healthy returned failed status and original
  `owned-test-ready-failure`, rather than the prior 25P02 failure-bookkeeping crash.
  They use the same independent-observer zero-write/durable-failure assertions.
- Expanded these **same Python and SQL failure tests to canonical**, with a real
  canonical request and voter-seeded input. No inference from report/exploratory
  results is needed for canonical's tested failure boundary.

### Savepoint, snapshot, success and reconciliation review

- Actual savepoint locations: canonical `persist.py:286`, report `:633`,
  exploratory `:982`; after claimed request/run and job/attempt insertion but
  before snapshot/input artifacts. Each publication exception performs
  `ROLLBACK TO SAVEPOINT analysis_publication` before original-error bookkeeping.
- Real PG tests prove this boundary removes all new publisher/input artifacts while
  retaining job/attempt and claim state needed for durable failed bookkeeping.
- There is no added transaction-wide rollback/reconnect/cohort reload in the
  publication failure handlers. `SET TRANSACTION ... REPEATABLE READ` remains
  before initial reads, and rollback-to-savepoint does not establish a new snapshot.
  Existing two-real-connection repeatable-read test still passes.
- `_publish_result` success commit remains at the same success exit; report and
  canonical notification remains after successful publication return/commit.
  Exploratory still does not notify. This ordering was code-reviewed; network
  delivery was not tested.
- Newer-request reconciliation re-reads current target input (and report revision),
  schedules a fresh pending window when the target has advanced, increments
  request_revision and does not overwrite target input/publication_generation.
- Added direct **real SQL** checks for canonical/report reconciliation with an
  original target 3/generation 0 and current target 4/generation 7/revision 8:
  independent observer sees pending, target 4, generation 7, revision 9, new window,
  original completed input 3 and original error. Thus preservation is executable
  evidence, not only inspection of fake-query tests.
- Report publication's existing stale request checks (processing/window/revision/
  input/config revision plus configuration hash) remain unchanged. Failure handlers
  are not newly generation-CAS-fenced: their generation safety here is preservation
  (no assignment to generation), not a new compare-and-swap check. **Do not claim
  arbitrary stale-worker/generation-race coverage** from these serial handler tests.

### Independent disposal proofs / unchanged limitations

All independent DB runs used the exact UUID-only, explicitly opted-in local owned-DB
guard, migrated fresh 0000–0022 with the reviewed hash, and dropped in finally with
exact-name pg_database count=0:

- `juno_cohort_test_3c2f909039eb412a8f7c02b8dcc3cb5e` — original 12.
- `juno_cohort_test_ac5e42abf8b441a9a8c7f037a251bb98` — canonical 14.
- `juno_cohort_test_afc5c21d7f1a463ab58e8fd2d2f57b24` — final 16.

No existing organization/control/staging/production DB writes or live fixtures.
Claims remain bounded to real-DB snapshot/publisher/ready-failure behavior. Numerical
algorithm is deterministic typed output, notifier mocked; no Hatchet delivery,
live Themis, authenticated UI, public route or queue/full-E2E verification.
The tested error injection is before ready; post-pointer/pre-commit exceptions
and arbitrary concurrency races are not newly injected in this pass.

### Exact independent execution outputs

#### Original 12-test real PG rerun (exit 0)

```text
============================= test session starts ==============================
platform darwin -- Python 3.12.10, pytest-9.1.1, pluggy-1.6.0 -- /Users/beowulf/code/demdis/juno/services/analysis-worker/.venv/bin/python3
cachedir: .pytest_cache
rootdir: /Users/beowulf/code/demdis/juno/services/analysis-worker
configfile: pyproject.toml
collecting ... collected 12 items

services/analysis-worker/tests/test_card_output_postgres.py::test_admin_guard_rejects_existing_or_remote_targets PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_source_answer_intersection_and_voter_seed 
CREATED owned local database juno_cohort_test_3c2f909039eb412a8f7c02b8dcc3cb5e
MIGRATED organization 0000–0022; reviewed 0022 SHA256 verified
PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_publisher_frozen_descriptors_answers_and_sparse_denominator[exploratory] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_publisher_frozen_descriptors_answers_and_sparse_denominator[report] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_optional_bad_card_omits_only_it_real_persistence[malformed] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_optional_bad_card_omits_only_it_real_persistence[conflicting] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_two_real_connections_repeatable_read_between_snapshot_queries PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_scoped_foreign_keys_retention_and_missing_projection PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_python_failure_between_projection_and_ready_rolls_back[exploratory] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_python_failure_between_projection_and_ready_rolls_back[report] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_sql_failure_between_projection_and_ready_rolls_back[exploratory] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_sql_failure_between_projection_and_ready_rolls_back[report] PASSED
DISPOSED juno_cohort_test_3c2f909039eb412a8f7c02b8dcc3cb5e; pg_database count=0


============================== 12 passed in 3.23s ==============================
```

#### Original whole default worker rerun (exit 0)

```text
...........................................sssssssssss.................. [ 66%]
.....................................                                    [100%]
98 passed, 11 skipped in 1.21s
```

#### Canonical-expanded real PG rerun (exit 0)

```text
============================= test session starts ==============================
platform darwin -- Python 3.12.10, pytest-9.1.1, pluggy-1.6.0 -- /Users/beowulf/code/demdis/juno/services/analysis-worker/.venv/bin/python3
cachedir: .pytest_cache
rootdir: /Users/beowulf/code/demdis/juno/services/analysis-worker
configfile: pyproject.toml
collecting ... collected 14 items

services/analysis-worker/tests/test_card_output_postgres.py::test_admin_guard_rejects_existing_or_remote_targets PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_source_answer_intersection_and_voter_seed 
CREATED owned local database juno_cohort_test_ac5e42abf8b441a9a8c7f037a251bb98
MIGRATED organization 0000–0022; reviewed 0022 SHA256 verified
PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_publisher_frozen_descriptors_answers_and_sparse_denominator[exploratory] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_publisher_frozen_descriptors_answers_and_sparse_denominator[report] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_optional_bad_card_omits_only_it_real_persistence[malformed] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_optional_bad_card_omits_only_it_real_persistence[conflicting] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_two_real_connections_repeatable_read_between_snapshot_queries PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_scoped_foreign_keys_retention_and_missing_projection PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_python_failure_between_projection_and_ready_rolls_back[exploratory] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_python_failure_between_projection_and_ready_rolls_back[report] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_python_failure_between_projection_and_ready_rolls_back[canonical] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_sql_failure_between_projection_and_ready_rolls_back[exploratory] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_sql_failure_between_projection_and_ready_rolls_back[report] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_sql_failure_between_projection_and_ready_rolls_back[canonical] PASSED
DISPOSED juno_cohort_test_ac5e42abf8b441a9a8c7f037a251bb98; pg_database count=0


============================== 14 passed in 3.03s ==============================
```

#### Canonical-expanded whole default worker (exit 0)

```text
...........................................sssssssssssss................ [ 64%]
.......................................                                  [100%]
98 passed, 13 skipped in 1.18s
```

#### Final 16-test real PG run (exit 0)

```text
============================= test session starts ==============================
platform darwin -- Python 3.12.10, pytest-9.1.1, pluggy-1.6.0 -- /Users/beowulf/code/demdis/juno/services/analysis-worker/.venv/bin/python3
cachedir: .pytest_cache
rootdir: /Users/beowulf/code/demdis/juno/services/analysis-worker
configfile: pyproject.toml
collecting ... collected 16 items

services/analysis-worker/tests/test_card_output_postgres.py::test_admin_guard_rejects_existing_or_remote_targets PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_source_answer_intersection_and_voter_seed 
CREATED owned local database juno_cohort_test_afc5c21d7f1a463ab58e8fd2d2f57b24
MIGRATED organization 0000–0022; reviewed 0022 SHA256 verified
PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_publisher_frozen_descriptors_answers_and_sparse_denominator[exploratory] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_publisher_frozen_descriptors_answers_and_sparse_denominator[report] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_optional_bad_card_omits_only_it_real_persistence[malformed] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_optional_bad_card_omits_only_it_real_persistence[conflicting] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_two_real_connections_repeatable_read_between_snapshot_queries PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_real_scoped_foreign_keys_retention_and_missing_projection PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_failure_reconciliation_preserves_newer_target_and_generation[canonical] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_failure_reconciliation_preserves_newer_target_and_generation[report] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_python_failure_between_projection_and_ready_rolls_back[exploratory] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_python_failure_between_projection_and_ready_rolls_back[report] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_python_failure_between_projection_and_ready_rolls_back[canonical] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_sql_failure_between_projection_and_ready_rolls_back[exploratory] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_sql_failure_between_projection_and_ready_rolls_back[report] PASSED
services/analysis-worker/tests/test_card_output_postgres.py::test_sql_failure_between_projection_and_ready_rolls_back[canonical] PASSED
DISPOSED juno_cohort_test_afc5c21d7f1a463ab58e8fd2d2f57b24; pg_database count=0


============================== 16 passed in 3.30s ==============================
```

#### Final whole default worker (exit 0)

```text
...........................................sssssssssssssss.............. [ 63%]
.........................................                                [100%]
98 passed, 15 skipped in 1.19s
```

#### Focused new-test lint/format and relocation check (exit 0)

```text
Root report copy absent
All checks passed!
1 file already formatted
```
