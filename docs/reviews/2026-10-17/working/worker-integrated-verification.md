# Analysis-worker integrated verification

## Scope and safety

Tester-only verification of the current shared worktree; no application/test edits, fixes, autofix,
reformat, auth/browser actions, commits, migrations, seeds, ingest, resets, or worker/provider jobs.
Read `AGENTS.md`, `docs/development.md`, root `README.md`, `docs/analysis-clustering.md`, worker
`pyproject.toml`, and all seven worker test modules before execution. There is no worker README or
separate pytest configuration/conftest in this checkout: pytest uses worker `pyproject.toml`.
The established root script is `analysis:test` (pytest over the entire worker tests directory).

Side-effect inspection: algorithm/projection/contracts tests use in-memory inputs; snapshot/card
loaders receive fake connections; process tests monkeypatch `_connect`; publication tests record SQL
on fake connections. The cleanup test's DELETE is recorded by `ExploratoryConnection`, not sent to
Postgres. Report success notification is mocked; report failure paths do not notify; exploratory
paths do not notify. No test starts Hatchet or loads development credentials. Ordinary pytest/Ruff
caches may be updated. The populated local DB was not accessed.

## Exact commands and results

All commands ran from `/Users/beowulf/code/demdis/juno`. `--offline --frozen` preserves the uv
lockfile and avoids dependency network access; it successfully used the existing worker environment.

| Command | Exit | Result |
| --- | --- | --- |
| `uv --version` | 0 | `uv 0.7.3 (3c413f74b 2025-05-07)` |
| `services/analysis-worker/.venv/bin/python --version` | 0 | `Python 3.12.10` |
| `services/analysis-worker/.venv/bin/ruff --version` | 0 | `ruff 0.16.4` |
| `uv run --offline --frozen --project services/analysis-worker pytest services/analysis-worker/tests -vv` | 0 | **92 collected; 92 passed in 9.21s**; no skips/xfails/failures reported |
| `uv run --offline --frozen --project services/analysis-worker ruff check services/analysis-worker` | 0 | `All checks passed!` |
| `uv run --offline --frozen --project services/analysis-worker ruff format --check services/analysis-worker` | 1 | **4 files would be reformatted, 14 files already formatted**; read-only supplemental check, no changes applied |

Pytest reported Python 3.12.10, pytest 9.1.1, pluggy 1.6.0, executable
`services/analysis-worker/.venv/bin/python3`; pytest 9.1.1 and Ruff 0.16.4 match `uv.lock`.
This is one complete worker-suite result, not a sum of the earlier overlapping 62/39 focused runs.
No existing Python type-check command/tool configuration was found in the worker `pyproject.toml`
or root scripts (dev tools are pytest and Ruff); no mypy/pyright installation or invented typing
success is claimed. Root Svelte/TypeScript checks are outside this worker-only assignment.

### Failure evidence for coordinator

Supplemental Ruff format check reported `unformatted: File would be reformatted` for:

- `services/analysis-worker/src/analysis_worker/algorithm.py` (first diagnostic `177:26`, multiline pivot; additional wrapping differences).
- `services/analysis-worker/src/analysis_worker/flatten.py` (first diagnostic `7:22`, long `sorted` expression; additional wrapping differences).
- `services/analysis-worker/tests/test_exploratory_execution.py` (`82:27`, cleanup fake's long `return Result(...)`).
- `services/analysis-worker/tests/test_snapshot.py` (first diagnostic `81:23`, participant list; additional long parametrized inputs/lists).

These are formatting discrepancies, not failing functional tests or Ruff lint violations. The first
two files were clean in the initial Git status; the exploratory test already had shared-worktree
changes. No formatting fixes were attempted. Delegate only if formatting cleanup is desired; this
supplemental command is not currently in the root `analysis:test` script.

## What actually ran and what it proves

| Requirement | Passing evidence / qualification |
| --- | --- |
| Actual snapshot/cohort/source-answer intersection | `test_snapshot.py` exercises real `build_snapshot`, merge roots, vote/input cutoffs, source union, OR within a card / AND across cards, and source/filter intersection. `test_source_answer_intersection_includes_selected_unclustered_and_aliases` builds a real snapshot, selects exactly `('a', 'sparse')`, retains only `a`'s vote, then passes that exact cohort to real aggregation; both participants count, outsiders do not. This is in-memory execution, not SQL execution. |
| Alias/sparse/unclustered behavior | Same intersection test plus canonical all-participant behavior, duplicate-vote/merge integrity tests, conflicting merged-answer omission, aggregate-meaning deduplication, and reverse-alias loader test. Sparse/no-vote selected members remain in aggregate denominator; reverse aliases do not increase membership. Actual numerical sparse filtering is not joined end-to-end to those aggregate tests. |
| Frozen descriptors/labels | `test_frozen_descriptor_and_old_result_cannot_gain_new_card_or_answer` mutates source config/cards/answers after aggregation; old output retains its original choice label and card set. `test_rating_endpoint_labels_are_frozen_without_copying_private_config` retains old endpoint labels and excludes private config. These prove detached in-memory output, not a persisted historical reread. |
| Optional fault isolation/privacy | Malformed evidence/descriptor parametrizations and conflicting aliases omit only the bad card while preserving a valid neighbor. Identity-integrity and DB exceptions propagate rather than masquerading as optional unavailability. Private free text/config and unsupported email output are excluded. |
| Report / exploratory / canonical purposes | All three publication-purpose cases pass; report process forwards frozen sources/weights/cutoffs and includes card outputs; exploratory forwards sources/answer filters/weights/cutoffs, claims the run and uses transient attachment/expiry without publication pointers. Report failure/insufficient data preserve existing pointers; stale request is rejected; follow-up scheduling distinguishes votes/config changes. Unknown purpose fails before SQL. Canonical end-to-end `process_window` is not covered by an existing process test. |
| Publication ordering/transaction intent | `test_projection_is_inserted_before_ready_and_publication_for_every_purpose` runs real `_publish_result` with real aggregate output and a fake connection: aggregate insert precedes ready, final call is commit, correct result/card/scopes/payload are bound, malformed neighboring output is absent, and each purpose reaches its intended branch. Report pointer and exploratory nonpublication tests independently assert SQL intent. The shared ordering test mocks flatten/artifacts/publication helpers; it checks publication presence, not an explicit `ready < publish` assertion. Code inspection shows `_publish_result` inserts aggregate rows, marks ready, advances the appropriate pointer/attachment, then commits; process entries request repeatable-read. |
| Numerical regression | Real clustering deterministic weighted execution, changed weighted coordinates, unchanged raw metrics under uniform weights, all-one equivalence, and legacy post-fit PCA formula tests pass. No imported-dataset overlap/assignment count was measured here. |

## Remaining gaps / handoff

- **No real PostgreSQL concurrency or atomic rollback proof.** Fake connections do not execute SQL,
  enforce schema/FKs, implement MVCC/isolation/locks, simulate crash visibility, or roll back partial
  writes. No failure-injected projection-insert rollback test or competing publisher/reader test ran.
  SQL ordering and a recorded commit are not evidence of database transaction atomicity.
- Snapshot SQL scoping/query-shape tests use canned rows. Existing process tests mock snapshot and
  clustering; none executes the entire real `load_snapshot(include_card_outputs=True)` -> clustering
  -> publication chain against Postgres. Persisted frozen-history rereads remain unverified here.
- Known local pending migration/missing-column state remains unchanged. The separate
  `migration-integration.md` reports isolated throwaway-DB schema verification and explicitly says
  the populated local DB migration is awaiting authorization. This run neither repeats that work nor
  treats those results as worker-runtime success. Coordinator must authorize migration application
  before populated-DB runtime integration/concurrency verification; no missing-column pass is claimed.
- **Functional worker regression: PASS (92/92). Ruff lint: PASS. Supplemental formatting: FAIL
  (four named files).** No production fixes were made; remaining DB integration/concurrency and
  optional formatting work belong to coordinator-delegated follow-up.
