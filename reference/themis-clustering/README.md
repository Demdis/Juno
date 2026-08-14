# Themis clustering reference

This folder preserves the relevant vote-processing code from the sibling Themis repository because
online development environments will not have access to that local checkout. It is reference code,
not a runnable service or a finished Juno implementation.

`algorithm.py` contains the filtering, matrix imputation, PCA, K-means selection, participant
clustering, cluster-level statement statistics, and conversation statement metrics. `contracts.py`
shows the proposed plain input and output records needed to detach that logic from Themis models.
The reference uses NumPy, pandas, scikit-learn, and Pydantic.

The original Themis worker also handled Celery scheduling, Redis debounce state, SQLAlchemy queries,
and PostgreSQL persistence. Those pieces were deliberately not copied because Juno will replace
them rather than port them:

- Celery and Redis → Durable Objects and Cloudflare Workflows;
- PostgreSQL and SQLAlchemy → D1 accessed through Juno's TypeScript data layer;
- mutable database input/output → immutable R2 vote snapshots and clustering results;
- direct publication by the Python process → version-checked publication by the Workflow.

When clustering is implemented, use this code as a behavioral starting point rather than importing
it directly. Add representative fixtures, settle the JSON/NDJSON contract, and regression-test the
new implementation against Themis before changing the algorithm.

The target flow and object names remain documented in
[`ARCHITECTURE.md`](../../ARCHITECTURE.md#14-clustering-pipeline).
