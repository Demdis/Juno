# Themis clustering reference

This folder preserves the relevant vote-processing code from the sibling Themis repository because
online development environments will not have access to that local checkout. It is reference code,
not a runnable service or a finished Juno implementation.

`algorithm.py` contains the filtering, matrix imputation, PCA, K-means selection, participant
clustering, cluster-level statement statistics, and conversation statement metrics. `contracts.py`
shows the proposed algorithm-level input and output records materialized after a worker reads the
snapshot; it is not the Hatchet workflow envelope, which contains only job and object references.
The reference uses NumPy, pandas, scikit-learn, and Pydantic.

The original Themis worker also handled Celery scheduling, Redis debounce state, SQLAlchemy queries,
and PostgreSQL persistence. Those pieces were deliberately not copied because Juno will replace
them rather than port them:

- Celery and Redis → self-hosted Hatchet Lite backed by dedicated PostgreSQL;
- the Themis worker process → a long-running Python Hatchet worker;
- PostgreSQL and SQLAlchemy product-data access → Juno's authenticated internal API and D1 data layer;
- mutable database input/output → immutable R2 vote snapshots and clustering results;
- direct publication by Python → version-checked publication through Juno's internal API.

When clustering is implemented, use this code as a behavioral starting point rather than importing
it directly. Add representative fixtures, settle the JSON/NDJSON contract, and regression-test the
new implementation against Themis before changing the algorithm.

The target orchestration is documented in
[`ARCHITECTURE.md`](../../ARCHITECTURE.md#14-clustering-pipeline). The concrete D1 tables, final flat
R2 contracts, retention model, and field-by-field differences to account for during the port are in
[`docs/analysis-clustering.md`](../../docs/analysis-clustering.md).
