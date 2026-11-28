"""Proposed database-independent records for a future Juno port."""

from datetime import datetime
from enum import Enum
from typing import Self

from pydantic import BaseModel, ConfigDict, Field, model_validator


def _to_camel(name: str) -> str:
    head, *tail = name.split("_")
    return head + "".join(part.capitalize() for part in tail)


class ContractModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=_to_camel,
        populate_by_name=True,
    )


class VoteValue(str, Enum):
    AGREE = "agree"
    DISAGREE = "disagree"
    SKIP = "skip"


class Vote(ContractModel):
    participant_id: str
    statement_id: str
    value: VoteValue
    cast_at: datetime


class ReferenceCenter(ContractModel):
    name: str
    x: float
    y: float


class StatementWeight(ContractModel):
    statement_id: str = Field(min_length=1)
    weight: float = Field(gt=0, le=10, allow_inf_nan=False)


class ClusteringInput(ContractModel):
    job_id: str
    organization_id: str
    conversation_id: str
    vote_version: int = Field(ge=1)
    algorithm_version: str
    votes: list[Vote]
    statement_weights: list[StatementWeight] = Field(default_factory=list)
    reference_centers: list[ReferenceCenter] | None = None
    specific_cluster_count: int | None = Field(default=None, ge=2, le=4)

    @model_validator(mode="after")
    def statement_weights_are_unique(self) -> Self:
        statement_ids = [item.statement_id for item in self.statement_weights]
        if len(statement_ids) != len(set(statement_ids)):
            raise ValueError("statement weights must have unique statement IDs")
        return self


class ClusteringParticipant(ContractModel):
    participant_id: str
    cluster_name: str
    x: float
    y: float


class ClusteredStatement(ContractModel):
    statement_id: str
    cluster_name: str
    agreement_count: int
    disagreement_count: int
    skip_count: int
    unseen_count: int
    agreement_percentage: float
    cluster_defining_pos_coefficient: float
    cluster_defining_neg_coefficient: float
    cluster_defining_skip_coefficient: float


class ClusteringCenter(ContractModel):
    name: str
    x: float
    y: float
    participant_count: int
    participants: list[ClusteringParticipant]
    statements: list[ClusteredStatement]


class StatementMetric(ContractModel):
    statement_id: str
    mean_agreement_percentage: float
    consensus_points: int
    polarization_measurement: float


class ClusteringResult(ContractModel):
    job_id: str
    organization_id: str
    conversation_id: str
    vote_version: int
    algorithm_version: str
    participant_count: int
    participants_clustered: int
    vote_count: int
    statement_count: int
    last_vote_at: datetime
    statement_metrics: list[StatementMetric]
    centers: list[ClusteringCenter]
