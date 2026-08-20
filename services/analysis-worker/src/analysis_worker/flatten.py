from __future__ import annotations

from analysis_worker.contracts import ClusteringResult


def _rank(items: list, score, tie_break) -> list[int]:
    ordered = sorted(range(len(items)), key=lambda index: (-score(items[index]), tie_break(items[index])))
    ranks = [0] * len(items)
    for rank, index in enumerate(ordered, start=1):
        ranks[index] = rank
    return ranks


def flatten_clustering_result(result: ClusteringResult) -> dict:
    clusters = []
    participants = []
    cluster_statements = []
    for center in result.centers:
        cluster_id = center.name
        clusters.append(
            {
                "id": cluster_id,
                "label": f"Group {cluster_id}",
                "summary": None,
                "participantCount": center.participant_count,
                "centerX": float(center.x),
                "centerY": float(center.y),
            }
        )
        for participant in center.participants:
            participants.append(
                {
                    "participantId": participant.participant_id,
                    "clusterId": cluster_id,
                    "x": float(participant.x),
                    "y": float(participant.y),
                }
            )
        for statement in center.statements:
            selection_score = (
                abs(statement.cluster_defining_pos_coefficient)
                + abs(statement.cluster_defining_neg_coefficient)
                + 0.25 * abs(statement.cluster_defining_skip_coefficient)
            )
            cluster_statements.append(
                {
                    "clusterId": cluster_id,
                    "statementId": statement.statement_id,
                    "agreementCount": statement.agreement_count,
                    "disagreementCount": statement.disagreement_count,
                    "skipCount": statement.skip_count,
                    "unseenCount": statement.unseen_count,
                    "agreementPercentage": float(statement.agreement_percentage),
                    "clusterDefiningPosCoefficient": float(
                        statement.cluster_defining_pos_coefficient
                    ),
                    "clusterDefiningNegCoefficient": float(
                        statement.cluster_defining_neg_coefficient
                    ),
                    "clusterDefiningSkipCoefficient": float(
                        statement.cluster_defining_skip_coefficient
                    ),
                    "selectionScore": float(selection_score),
                    "selectionRank": 0,
                }
            )

    for cluster in clusters:
        rows = [row for row in cluster_statements if row["clusterId"] == cluster["id"]]
        ranks = _rank(rows, lambda row: row["selectionScore"], lambda row: row["statementId"])
        for row, rank in zip(rows, ranks, strict=True):
            row["selectionRank"] = rank

    statements = []
    for metric in result.statement_metrics:
        related = [
            row for row in cluster_statements if row["statementId"] == metric.statement_id
        ]
        global_selection_score = (
            sum(row["selectionScore"] for row in related) / len(related) if related else 0.0
        )
        statements.append(
            {
                "statementId": metric.statement_id,
                "meanAgreementPercentage": float(metric.mean_agreement_percentage),
                "consensusPoints": int(metric.consensus_points),
                "polarizationMeasurement": float(metric.polarization_measurement),
                "consensusRank": 0,
                "polarizationRank": 0,
                "globalSelectionScore": float(global_selection_score),
                "globalSelectionRank": 0,
            }
        )

    consensus_ranks = _rank(
        statements, lambda item: item["consensusPoints"], lambda item: item["statementId"]
    )
    polarization_ranks = _rank(
        statements,
        lambda item: item["polarizationMeasurement"],
        lambda item: item["statementId"],
    )
    global_ranks = _rank(
        statements,
        lambda item: item["globalSelectionScore"],
        lambda item: item["statementId"],
    )
    for statement, consensus_rank, polarization_rank, global_rank in zip(
        statements, consensus_ranks, polarization_ranks, global_ranks, strict=True
    ):
        statement["consensusRank"] = consensus_rank
        statement["polarizationRank"] = polarization_rank
        statement["globalSelectionRank"] = global_rank

    return {
        "summary": {
            "participantCount": result.participant_count,
            "participantsClustered": result.participants_clustered,
            "voteCount": result.vote_count,
            "statementCount": result.statement_count,
            "lastVoteAt": result.last_vote_at.isoformat() if result.last_vote_at else None,
        },
        "clusters": clusters,
        "participants": participants,
        "statements": statements,
        "clusterStatements": cluster_statements,
    }
