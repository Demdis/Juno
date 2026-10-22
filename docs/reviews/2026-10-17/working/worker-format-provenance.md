# Worker Ruff format provenance

## Scope / result

Read-only worker verification against HEAD `15daacbb5e973af9bec81a4814aba90e7c93c474`.
Only this requested report was added in the shared worktree; no application/test edits,
formatter writes, dependency installs, DB connections/fixtures, browser/build/JS suites,
resets, regeneration or commits. Existing worker Ruff 0.16.4 used directly.
Read AGENTS, development and the integrated/frozen-cohort verification reports.
No worker pytest rerun was needed; the prior 98 default passes / 15 opt-in skips and
independent 16 real-PG passes are previous evidence, not new execution claims.

**Whole lint PASS. Whole format FAIL: five files (14 already formatted).**
The previous four-file formatting failure is entirely **PREEXISTING against HEAD**.
One additional, genuinely **INTRODUCED** formatting hunk now exists in
`tests/test_report_execution.py`; do not call the four baseline files new regressions.

## Exact commands / results

Working directory: `/Users/beowulf/code/demdis/juno`.

| Command | Exit | Result |
| --- | --- | --- |
| `git rev-parse HEAD` | 0 | HEAD above |
| `git status --short -- services/analysis-worker` | 0 | persist.py, snapshot.py, exploratory/report execution tests modified; card_output.py and card-output tests untracked |
| `services/analysis-worker/.venv/bin/ruff --version` | 0 | ruff 0.16.4 |
| `services/analysis-worker/.venv/bin/ruff check services/analysis-worker` | 0 | All checks passed! |
| `services/analysis-worker/.venv/bin/ruff check services/analysis-worker --no-cache` | 0 | All checks passed! (independent uncached confirmation) |
| `services/analysis-worker/.venv/bin/ruff format --check services/analysis-worker` | 1 | 5 files would be reformatted, 14 files already formatted |
| `services/analysis-worker/.venv/bin/python /tmp/juno-worker-format-provenance-check.py > /tmp/juno-worker-format-provenance-output.txt` | 0 | Per-file HEAD/current checks, exact diffs and source-unchanged assertions completed |

Comparison helper used `git show HEAD:<path>`, captured the working bytes, saved
each to its **own** temporary directory:
`/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-worker-format-provenance-t1a0c0y6`.
For each version of each failing file, from repository root:
```sh
services/analysis-worker/.venv/bin/ruff check --stdin-filename <original-path> -
services/analysis-worker/.venv/bin/ruff format --check --stdin-filename <original-path> -
services/analysis-worker/.venv/bin/ruff format --stdin-filename <original-path> -
```
Input was supplied as subprocess stdin from captured HEAD/current bytes (never edited
shared files). Last command formats **stdin to stdout only**, used with Python
`difflib.unified_diff` to obtain the exact hunks below. Full helper/transcript retained
under the /tmp paths above. Each source was asserted unchanged after its comparison.

## Provenance

All paths below are relative to `services/analysis-worker/`.

| File | HEAD format exit | Current format exit | Classification |
| --- | --- | --- | --- |
| src/analysis_worker/algorithm.py | 1 | 1 | PREEXISTING; byte-identical to HEAD, identical full format diff |
| src/analysis_worker/flatten.py | 1 | 1 | PREEXISTING; byte-identical to HEAD, identical full format diff |
| tests/test_exploratory_execution.py | 1 | 1 | PREEXISTING; file has new test changes, but sole format hunk at original lines 79–85 is identical to HEAD's |
| tests/test_snapshot.py | 1 | 1 | PREEXISTING; byte-identical to HEAD, identical full format diff |
| tests/test_report_execution.py | 0 | 1 | INTRODUCED; sole format hunk at current lines 316–322 is inside newly added publication-failure test |

Supplemental stdin lint returned 0 for both versions of the first, second,
exploratory and report files. For snapshot it returned 1 for **both identical
versions**, with UP017 at lines 23 and 272. This stdin/config-discovery-mode result
does not supersede the actual whole-directory lint PASS (including uncached PASS);
it is not a new source regression. No lint autofix was run.
A diagnostic `ruff check services/analysis-worker/tests/test_snapshot.py --show-settings`
also exited 0; no configuration files were changed.

## Minimal new fix required (not applied)

Only wrap the new assertion in
`services/analysis-worker/tests/test_report_execution.py:319` as shown below.
It is within the newly added
`test_publication_failure_rolls_back_before_recording_claimed_attempt`.
This removes the **new** formatting regression; the four preexisting files would
still keep whole-worker format red. Baseline cleanup requires separate owner approval.

## Exact current-to-formatted unified hunks

These include baseline hunks for auditability, **not** an instruction to reformat
unrelated shared work. Their HEAD counterparts are identical except report, whose
HEAD is already formatted. Hunk positions are difflib original/formatted coordinates,
rather than Ruff's diagnostic positions.

```diff
--- CURRENT/services/analysis-worker/src/analysis_worker/algorithm.py
+++ CURRENT/formatted/services/analysis-worker/src/analysis_worker/algorithm.py
@@ -174,9 +174,7 @@
 def _remove_sparse_statements(votes: pd.DataFrame) -> pd.DataFrame:
     if votes.empty:
         return votes
-    matrix = votes.pivot(
-        index="participant_id", columns="statement_id", values="vote"
-    )
+    matrix = votes.pivot(index="participant_id", columns="statement_id", values="vote")
     sparse = matrix.isna().mean()
     excluded = sparse.index[sparse >= NA_PERCENTAGE_CUTOFF]
     return votes[~votes["statement_id"].isin(excluded)].copy()
@@ -267,8 +265,10 @@
         "n_skipped",
         "n_agrees",
     ]
-    combinations = counts[["statement_id"]].drop_duplicates().merge(
-        counts[["cluster"]].drop_duplicates(), how="cross"
+    combinations = (
+        counts[["statement_id"]]
+        .drop_duplicates()
+        .merge(counts[["cluster"]].drop_duplicates(), how="cross")
     )
     result = combinations.merge(counts, how="left").fillna(0)
     result = result.merge(cluster_totals, on="cluster", how="left")
@@ -303,15 +303,12 @@
     comparison = rows[
         ["statement_id", "cluster", "agreement_percentage", "skip_percentage"]
     ].merge(
-        rows[
-            ["statement_id", "cluster", "agreement_percentage", "skip_percentage"]
-        ],
+        rows[["statement_id", "cluster", "agreement_percentage", "skip_percentage"]],
         on="statement_id",
     )
     comparison = comparison[comparison["cluster_x"] != comparison["cluster_y"]]
     comparison["agreement_difference"] = (
-        comparison["agreement_percentage_x"]
-        - comparison["agreement_percentage_y"]
+        comparison["agreement_percentage_x"] - comparison["agreement_percentage_y"]
     )
     comparison["skip_difference"] = (
         comparison["skip_percentage_x"] - comparison["skip_percentage_y"]
@@ -328,17 +325,21 @@
     )
     rows = rows.merge(differences, on=["statement_id", "cluster"], how="left")
     rows["cluster_defining_pos_coefficient"] = rows.apply(
-        lambda row: row["positive_percentage"]
-        * row["agreement_ratio"]
-        * row["min_diff"] ** 2
-        * copysign(1, row["min_diff"]),
+        lambda row: (
+            row["positive_percentage"]
+            * row["agreement_ratio"]
+            * row["min_diff"] ** 2
+            * copysign(1, row["min_diff"])
+        ),
         axis=1,
     )
     rows["cluster_defining_neg_coefficient"] = rows.apply(
-        lambda row: row["negative_percentage"]
-        * row["disagreement_ratio"]
-        * row["max_diff"] ** 2
-        * -copysign(1, row["max_diff"]),
+        lambda row: (
+            row["negative_percentage"]
+            * row["disagreement_ratio"]
+            * row["max_diff"] ** 2
+            * -copysign(1, row["max_diff"])
+        ),
         axis=1,
     )
     rows["cluster_defining_skip_coefficient"] = (

--- CURRENT/services/analysis-worker/src/analysis_worker/flatten.py
+++ CURRENT/formatted/services/analysis-worker/src/analysis_worker/flatten.py
@@ -4,7 +4,10 @@
 
 
 def _rank(items: list, score, tie_break) -> list[int]:
-    ordered = sorted(range(len(items)), key=lambda index: (-score(items[index]), tie_break(items[index])))
+    ordered = sorted(
+        range(len(items)),
+        key=lambda index: (-score(items[index]), tie_break(items[index])),
+    )
     ranks = [0] * len(items)
     for rank, index in enumerate(ordered, start=1):
         ranks[index] = rank
@@ -67,17 +70,23 @@
 
     for cluster in clusters:
         rows = [row for row in cluster_statements if row["clusterId"] == cluster["id"]]
-        ranks = _rank(rows, lambda row: row["selectionScore"], lambda row: row["statementId"])
+        ranks = _rank(
+            rows, lambda row: row["selectionScore"], lambda row: row["statementId"]
+        )
         for row, rank in zip(rows, ranks, strict=True):
             row["selectionRank"] = rank
 
     statements = []
     for metric in result.statement_metrics:
         related = [
-            row for row in cluster_statements if row["statementId"] == metric.statement_id
+            row
+            for row in cluster_statements
+            if row["statementId"] == metric.statement_id
         ]
         global_selection_score = (
-            sum(row["selectionScore"] for row in related) / len(related) if related else 0.0
+            sum(row["selectionScore"] for row in related) / len(related)
+            if related
+            else 0.0
         )
         statements.append(
             {
@@ -93,7 +102,9 @@
         )
 
     consensus_ranks = _rank(
-        statements, lambda item: item["consensusPoints"], lambda item: item["statementId"]
+        statements,
+        lambda item: item["consensusPoints"],
+        lambda item: item["statementId"],
     )
     polarization_ranks = _rank(
         statements,
@@ -118,7 +129,9 @@
             "participantsClustered": result.participants_clustered,
             "voteCount": result.vote_count,
             "statementCount": result.statement_count,
-            "lastVoteAt": result.last_vote_at.isoformat() if result.last_vote_at else None,
+            "lastVoteAt": result.last_vote_at.isoformat()
+            if result.last_vote_at
+            else None,
         },
         "clusters": clusters,
         "participants": participants,

--- CURRENT/services/analysis-worker/tests/test_exploratory_execution.py
+++ CURRENT/formatted/services/analysis-worker/tests/test_exploratory_execution.py
@@ -79,7 +79,9 @@
         if "max(attempt_number)" in normalized:
             return Result(one={"n": 0})
         if "delete from conversation_exploratory_analysis_run" in normalized:
-            return Result(many=[{"id": f"run-{index}"} for index in range(self.deleted_count)])
+            return Result(
+                many=[{"id": f"run-{index}"} for index in range(self.deleted_count)]
+            )
         return Result()
 
 

--- CURRENT/services/analysis-worker/tests/test_report_execution.py
+++ CURRENT/formatted/services/analysis-worker/tests/test_report_execution.py
@@ -316,7 +316,9 @@
     request_update = next(
         q for q in statements[rollback:] if "last_error_code = %s" in q
     )
-    assert ("status = 'pending'" if newer_input else "status = 'idle'") in request_update
+    assert (
+        "status = 'pending'" if newer_input else "status = 'idle'"
+    ) in request_update
     assert "target_input_version =" not in request_update
     assert not any("_publication" in q for q in statements if "savepoint" not in q)
 

--- CURRENT/services/analysis-worker/tests/test_snapshot.py
+++ CURRENT/formatted/services/analysis-worker/tests/test_snapshot.py
@@ -78,7 +78,11 @@
 
 def test_multiple_selected_sources_form_a_union_of_participants() -> None:
     snapshot = build_snapshot(
-        participants=[Participant("first"), Participant("second"), Participant("other")],
+        participants=[
+            Participant("first"),
+            Participant("second"),
+            Participant("other"),
+        ],
         source_evidence=[
             SourceEvidence("first", "source-a", "participant-attribution"),
             SourceEvidence("second", "source-b", "card-submission"),
@@ -302,9 +306,24 @@
 @pytest.mark.parametrize(
     ("kind", "payload", "condition", "expected"),
     [
-        ("single-select", {"value": "male"}, CardAnswerFilter("c", frozenset({"male"})), True),
-        ("single-select", {"value": "female"}, CardAnswerFilter("c", frozenset({"male"})), False),
-        ("single-select", {"value": None}, CardAnswerFilter("c", frozenset({"male"})), False),
+        (
+            "single-select",
+            {"value": "male"},
+            CardAnswerFilter("c", frozenset({"male"})),
+            True,
+        ),
+        (
+            "single-select",
+            {"value": "female"},
+            CardAnswerFilter("c", frozenset({"male"})),
+            False,
+        ),
+        (
+            "single-select",
+            {"value": None},
+            CardAnswerFilter("c", frozenset({"male"})),
+            False,
+        ),
         (
             "single-select",
             {"value": None, "otherText": "Scooter"},
@@ -338,7 +357,12 @@
         ("rating", {"value": 3}, CardAnswerFilter("c", frozenset({"3", "4"})), True),
         ("rating", {"value": 3.0}, CardAnswerFilter("c", frozenset({"3"})), True),
         ("rating", {"value": None}, CardAnswerFilter("c", frozenset({"0"})), False),
-        ("agreement", {"value": "agree"}, CardAnswerFilter("c", frozenset({"agree"})), True),
+        (
+            "agreement",
+            {"value": "agree"},
+            CardAnswerFilter("c", frozenset({"agree"})),
+            True,
+        ),
         ("consent", {"value": True}, CardAnswerFilter("c", frozenset({"True"})), False),
     ],
 )
@@ -388,7 +412,10 @@
             SourceEvidence("root", "selected", "participant-attribution"),
             SourceEvidence("other", "selected", "participant-attribution"),
         ],
-        votes=[vote("v1", "root", "s1", version=1), vote("v2", "other", "s1", version=2)],
+        votes=[
+            vote("v1", "root", "s1", version=1),
+            vote("v2", "other", "s1", version=2),
+        ],
         source_ids=["selected"],
         card_answers=[
             # The answer was given before the alias merged into the canonical participant.
@@ -484,7 +511,9 @@
 
 
 def test_db_loader_combines_sources_and_card_answers() -> None:
-    conn = FakeConnection([[{"participant_id": "p", "merged_into_id": None}], [], [], []])
+    conn = FakeConnection(
+        [[{"participant_id": "p", "merged_into_id": None}], [], [], []]
+    )
 
     load_snapshot(
         conn,

```

## Authorized one-hunk format fix — subsequent verification

This section records the later user-authorized fix; the original five-failure state,
HEAD comparison and full baseline diffs above remain historical evidence unchanged.
Applied **only** the following replacement via the edit tool in
`services/analysis-worker/tests/test_report_execution.py:319`:

```diff
-    assert ("status = 'pending'" if newer_input else "status = 'idle'") in request_update
+    assert (
+        "status = 'pending'" if newer_input else "status = 'idle'"
+    ) in request_update
```

Before editing, captured worker source/test SHA256 hashes, target bytes and
`ast.dump(ast.parse(source), include_attributes=False)` into own `/tmp/juno-worker-one-format-before*`
files. After all checks, Python assertions verified:

- **AST identical**, excluding attributes.
- Target content equals **exactly** the single authorized replacement; no other target edits.
- **Every other captured worker source/test file byte-identical**, including all four baseline
  formatting failures. No formatter write command was run.

Actual post-fix commands, from repository root, using the existing worker environment:

| Command | Exit | Actual result |
| --- | --- | --- |
| `services/analysis-worker/.venv/bin/ruff format --check services/analysis-worker/tests/test_report_execution.py` | 0 | 1 file already formatted |
| `services/analysis-worker/.venv/bin/ruff check services/analysis-worker --no-cache` | 0 | All checks passed! |
| `services/analysis-worker/.venv/bin/ruff format --check services/analysis-worker` | 1 | **4 files would be reformatted, 15 files already formatted** |
| `env -u JUNO_COHORT_POSTGRES_TEST -u JUNO_COHORT_POSTGRES_ADMIN_DSN services/analysis-worker/.venv/bin/pytest services/analysis-worker/tests -q -rs` | 0 | **98 passed, 15 skipped in 2.01s** |

Whole-format failures are **only** the exact four HEAD-proven baseline files:
`algorithm.py`, `flatten.py`, `test_exploratory_execution.py`, `test_snapshot.py`.
No new formatting regression remains.

Inspected actual `owned_database` fixture guard in `test_card_output_postgres.py:67–81`:
it skips unless `JUNO_COHORT_POSTGRES_TEST` equals its explicit opt-in token, before
reading the admin DSN or invoking `psycopg.connect`. Both variables were explicitly
unset for the whole default test command above. All 15 skips reported
`real PG requires explicit owned-local-database opt-in` (at tests starting at lines
474, 507, 584, 605, 634, 741, 856 and 912). No database activity/real SQL fixtures,
browser, build, E2E, dependency installs or commits occurred. Apart from this appended
report, the sole shared source edit is the authorized assertion wrapping.
