from math import copysign

import numpy as np
import numpy.typing as npt
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score

from analysis_worker.contracts import (
    ClusteredStatement,
    ClusteringCenter,
    ClusteringInput,
    ClusteringParticipant,
    ClusteringResult,
    ReferenceCenter,
    StatementMetric,
    Vote,
    VoteValue,
)

NA_PERCENTAGE_CUTOFF = 0.85
MINIMUM_PARTICIPANT_VOTES = 6
VOTE_IMPUTATION_COEFFICIENT = 1.0
MINIMUM_CLUSTER_COUNT = 2
MAXIMUM_CLUSTER_COUNT = 4
RANDOM_STATE = 0


class NotEnoughVotesError(ValueError):
    pass


def run_clustering(request: ClusteringInput) -> ClusteringResult:
    votes = _convert_votes_to_dataframe(request.votes)
    votes = _remove_sparse_statements(votes)
    votes = _remove_sparse_participants(votes)

    if votes.empty:
        raise NotEnoughVotesError("Not enough votes to determine clusters")

    vote_matrix = votes.pivot(
        index="participant_id", columns="statement_id", values="vote"
    )
    if len(vote_matrix.index) < 3 or len(vote_matrix.columns) < 2:
        raise NotEnoughVotesError(
            "Clustering requires at least three eligible participants and two statements"
        )

    user_scaling = _user_scaling_coefficients(vote_matrix)
    imputed_matrix = vote_matrix.fillna(
        vote_matrix.mean(skipna=True) * VOTE_IMPUTATION_COEFFICIENT
    )
    pca_points = _pca_2d(user_scaling, imputed_matrix)
    labels, center_points = _cluster_points(
        pca_points[:, :2], request.reference_centers, request.specific_cluster_count
    )

    participants = pd.DataFrame(
        np.column_stack((pca_points, labels)),
        columns=["x", "y", "participant_id", "cluster"],
    )
    participants["participant_id"] = participants["participant_id"].astype(str)
    participants["cluster"] = participants["cluster"].astype(int)

    votes_with_clusters = votes.merge(
        participants[["participant_id", "cluster"]],
        on="participant_id",
        how="left",
    )
    statement_rows = _statement_cluster_statistics(votes_with_clusters)
    statement_rows = _calculate_group_coefficients(statement_rows)
    metric_rows = _calculate_statement_metrics(statement_rows)

    participant_results = [
        ClusteringParticipant(
            participant_id=row.participant_id,
            cluster_name=_cluster_name(row.cluster),
            x=float(row.x),
            y=float(row.y),
        )
        for row in participants.itertuples(index=False)
    ]
    statement_results = [
        ClusteredStatement(
            statement_id=str(row.statement_id),
            cluster_name=_cluster_name(row.cluster),
            agreement_count=int(row.n_agrees),
            disagreement_count=int(row.n_disagrees),
            skip_count=int(row.n_skipped),
            unseen_count=int(row.n_unseen),
            agreement_percentage=float(row.agreement_percentage),
            cluster_defining_pos_coefficient=float(
                row.cluster_defining_pos_coefficient
            ),
            cluster_defining_neg_coefficient=float(
                row.cluster_defining_neg_coefficient
            ),
            cluster_defining_skip_coefficient=float(
                row.cluster_defining_skip_coefficient
            ),
        )
        for row in statement_rows.itertuples(index=False)
    ]
    centers = [
        ClusteringCenter(
            name=_cluster_name(index),
            x=float(point[0]),
            y=float(point[1]),
            participant_count=sum(
                participant.cluster_name == _cluster_name(index)
                for participant in participant_results
            ),
            participants=[
                participant
                for participant in participant_results
                if participant.cluster_name == _cluster_name(index)
            ],
            statements=[
                statement
                for statement in statement_results
                if statement.cluster_name == _cluster_name(index)
            ],
        )
        for index, point in enumerate(center_points)
    ]
    metrics = [
        StatementMetric(
            statement_id=str(row.statement_id),
            mean_agreement_percentage=float(row.mean_agreement_percentage),
            consensus_points=int(row.points),
            polarization_measurement=float(row.polarity_coefficient),
        )
        for row in metric_rows.itertuples(index=False)
    ]

    return ClusteringResult(
        job_id=request.job_id,
        organization_id=request.organization_id,
        conversation_id=request.conversation_id,
        vote_version=request.vote_version,
        algorithm_version=request.algorithm_version,
        participant_count=int(votes["participant_id"].nunique()),
        participants_clustered=len(participant_results),
        vote_count=len(votes),
        statement_count=len(metrics),
        last_vote_at=votes["cast_at"].max(),
        statement_metrics=metrics,
        centers=centers,
    )


def _convert_votes_to_dataframe(votes: list[Vote]) -> pd.DataFrame:
    values = {
        VoteValue.AGREE: 1,
        VoteValue.SKIP: 0,
        VoteValue.DISAGREE: -1,
    }
    return pd.DataFrame(
        [
            {
                "participant_id": vote.participant_id,
                "statement_id": vote.statement_id,
                "vote": values[vote.value],
                "cast_at": vote.cast_at,
            }
            for vote in votes
        ]
    )


def _remove_sparse_statements(votes: pd.DataFrame) -> pd.DataFrame:
    if votes.empty:
        return votes
    matrix = votes.pivot(
        index="participant_id", columns="statement_id", values="vote"
    )
    sparse = matrix.isna().mean()
    excluded = sparse.index[sparse >= NA_PERCENTAGE_CUTOFF]
    return votes[~votes["statement_id"].isin(excluded)].copy()


def _remove_sparse_participants(votes: pd.DataFrame) -> pd.DataFrame:
    if votes.empty:
        return votes
    counts = votes.groupby("participant_id").size()
    eligible = counts.index[counts >= MINIMUM_PARTICIPANT_VOTES]
    return votes[votes["participant_id"].isin(eligible)].copy()


def _user_scaling_coefficients(
    vote_matrix: pd.DataFrame,
) -> npt.NDArray[np.float64]:
    vote_counts = (~vote_matrix.isna()).sum(axis=1)
    return np.sqrt(len(vote_matrix.columns) / vote_counts).to_numpy()


def _pca_2d(
    user_scaling: npt.NDArray[np.float64], imputed_matrix: pd.DataFrame
) -> npt.NDArray[np.object_]:
    pca = PCA(n_components=2, random_state=RANDOM_STATE)
    components = pca.fit(imputed_matrix).components_
    centered_matrix = imputed_matrix - np.mean(imputed_matrix, axis=0)
    unscaled_points = np.dot(centered_matrix, np.transpose(components))
    points = np.multiply(unscaled_points, user_scaling[:, np.newaxis])
    participant_ids = np.array(imputed_matrix.index, dtype=object)
    return np.column_stack((points, participant_ids))


def _cluster_points(
    points: npt.NDArray[np.float64],
    reference_centers: list[ReferenceCenter] | None,
    specific_cluster_count: int | None,
) -> tuple[npt.NDArray[np.int32], npt.NDArray[np.float64]]:
    maximum = min(MAXIMUM_CLUSTER_COUNT, len(points) - 1)
    if maximum < MINIMUM_CLUSTER_COUNT:
        raise NotEnoughVotesError("Not enough participants to determine clusters")
    if specific_cluster_count is not None and specific_cluster_count > maximum:
        raise NotEnoughVotesError(
            f"{specific_cluster_count} clusters require at least "
            f"{specific_cluster_count + 1} eligible participants"
        )

    cluster_count = specific_cluster_count
    if cluster_count is None:
        scores = [
            silhouette_score(
                points,
                _new_kmeans(candidate, reference_centers).fit_predict(points),
            )
            for candidate in range(MINIMUM_CLUSTER_COUNT, maximum + 1)
        ]
        cluster_count = int(np.argmax(scores)) + MINIMUM_CLUSTER_COUNT

    model = _new_kmeans(cluster_count, reference_centers).fit(points)
    return model.labels_, model.cluster_centers_


def _new_kmeans(
    cluster_count: int, reference_centers: list[ReferenceCenter] | None
) -> KMeans:
    if reference_centers and len(reference_centers) == cluster_count:
        ordered = sorted(reference_centers, key=lambda center: center.name)
        return KMeans(
            n_clusters=cluster_count,
            init=np.array([(center.x, center.y) for center in ordered]),
            n_init=1,
            random_state=RANDOM_STATE,
        )
    return KMeans(
        n_clusters=cluster_count,
        init="random",
        n_init=10,
        random_state=RANDOM_STATE,
    )


def _statement_cluster_statistics(votes: pd.DataFrame) -> pd.DataFrame:
    cluster_totals = (
        votes.drop_duplicates("participant_id")
        .groupby("cluster")["participant_id"]
        .count()
        .rename("n_total")
        .reset_index()
    )
    counts = (
        votes.groupby(["statement_id", "cluster", "vote"])
        .size()
        .unstack(fill_value=0)
        .reindex(columns=[-1, 0, 1], fill_value=0)
        .reset_index()
    )
    counts.columns = [
        "statement_id",
        "cluster",
        "n_disagrees",
        "n_skipped",
        "n_agrees",
    ]
    combinations = counts[["statement_id"]].drop_duplicates().merge(
        counts[["cluster"]].drop_duplicates(), how="cross"
    )
    result = combinations.merge(counts, how="left").fillna(0)
    result = result.merge(cluster_totals, on="cluster", how="left")
    result["n_unseen"] = (
        result["n_total"]
        - result["n_disagrees"]
        - result["n_skipped"]
        - result["n_agrees"]
    )
    denominator = result["n_agrees"] + result["n_disagrees"]
    result["agreement_percentage"] = np.divide(
        result["n_agrees"],
        denominator,
        out=np.zeros(len(result), dtype=float),
        where=denominator != 0,
    )
    result["skip_percentage"] = result["n_skipped"] / result["n_total"]
    return result


def _calculate_group_coefficients(rows: pd.DataFrame) -> pd.DataFrame:
    rows = rows.copy()
    rows["positive_percentage"] = (2 * (rows["agreement_percentage"] - 0.5)).clip(
        lower=0
    )
    rows["negative_percentage"] = (2 * (0.5 - rows["agreement_percentage"])).clip(
        lower=0
    )
    rows["agreement_ratio"] = rows["n_agrees"] / rows["n_total"]
    rows["disagreement_ratio"] = rows["n_disagrees"] / rows["n_total"]

    comparison = rows[
        ["statement_id", "cluster", "agreement_percentage", "skip_percentage"]
    ].merge(
        rows[
            ["statement_id", "cluster", "agreement_percentage", "skip_percentage"]
        ],
        on="statement_id",
    )
    comparison = comparison[comparison["cluster_x"] != comparison["cluster_y"]]
    comparison["agreement_difference"] = (
        comparison["agreement_percentage_x"]
        - comparison["agreement_percentage_y"]
    )
    comparison["skip_difference"] = (
        comparison["skip_percentage_x"] - comparison["skip_percentage_y"]
    )
    differences = (
        comparison.groupby(["statement_id", "cluster_x"])
        .agg(
            min_diff=("agreement_difference", "min"),
            max_diff=("agreement_difference", "max"),
            min_diff_skip=("skip_difference", "min"),
        )
        .reset_index()
        .rename(columns={"cluster_x": "cluster"})
    )
    rows = rows.merge(differences, on=["statement_id", "cluster"], how="left")
    rows["cluster_defining_pos_coefficient"] = rows.apply(
        lambda row: row["positive_percentage"]
        * row["agreement_ratio"]
        * row["min_diff"] ** 2
        * copysign(1, row["min_diff"]),
        axis=1,
    )
    rows["cluster_defining_neg_coefficient"] = rows.apply(
        lambda row: row["negative_percentage"]
        * row["disagreement_ratio"]
        * row["max_diff"] ** 2
        * -copysign(1, row["max_diff"]),
        axis=1,
    )
    rows["cluster_defining_skip_coefficient"] = (
        rows["skip_percentage"] * rows["min_diff_skip"]
    )
    return rows


def _calculate_statement_metrics(rows: pd.DataFrame) -> pd.DataFrame:
    metrics = (
        rows.groupby("statement_id")
        .agg(
            polarity_coefficient=(
                "agreement_percentage",
                lambda percentages: percentages.max() - percentages.min(),
            ),
            mean_agreement_percentage=("agreement_percentage", "mean"),
            agreement_count_total=("n_agrees", "sum"),
        )
        .reset_index()
    )
    metrics["points"] = np.floor(
        metrics["agreement_count_total"]
        * metrics["mean_agreement_percentage"]
        / (4 ** metrics["polarity_coefficient"])
    ).astype(int)
    return metrics.sort_values("points", ascending=False)


def _cluster_name(index: int) -> str:
    return chr(65 + int(index))
