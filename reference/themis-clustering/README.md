# Themis clustering reference

This folder preserves the original Themis vote-processing algorithm. The runnable Juno worker lives
under `services/analysis-worker/` and copies `algorithm.py` / `contracts.py` as its clustering core.

`algorithm.py` contains the filtering, matrix imputation, PCA, K-means selection, participant
clustering, cluster-level statement statistics, and conversation statement metrics. It requires
NumPy, pandas, scikit-learn, and Pydantic.

Scheduling and persistence were not copied from Themis. Juno replaces those pieces:

- Celery and Redis → self-hosted Hatchet Lite on the same Postgres instance (`juno_hatchet`);
- the Themis worker process → `services/analysis-worker` (Python Hatchet worker);
- live SQLAlchemy queries of current votes → a vote-version cutoff loaded from organization Postgres;
- nested SQLAlchemy result tables → `analysis_artifact.content` documents plus `cluster_result_*`
  projections and `conversation_analysis_publication`.

The worker also emits Juno selection ranks on top of the Themis coefficients. Regression tests
against representative Themis fixtures are still outstanding.

Orchestration is in [`ARCHITECTURE.md`](../../ARCHITECTURE.md#8-analysis-and-clustering). Tables and
document shapes are in [`docs/analysis-clustering.md`](../../docs/analysis-clustering.md).
