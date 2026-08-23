import pytest
from analysis_worker.contracts import ClusteringInput
from pydantic import ValidationError


def _input(**overrides: object) -> dict[str, object]:
    values: dict[str, object] = {
        "jobId": "job-1",
        "organizationId": "org-1",
        "conversationId": "conversation-1",
        "voteVersion": 1,
        "algorithmVersion": "test",
        "votes": [],
    }
    values.update(overrides)
    return values


def test_statement_weights_default_to_empty() -> None:
    request = ClusteringInput.model_validate(_input())

    assert request.statement_weights == []


def test_multiple_unique_statement_weights_are_accepted() -> None:
    request = ClusteringInput.model_validate(
        _input(
            statementWeights=[
                {"statementId": "statement-1", "weight": 0.25},
                {"statementId": "statement-2", "weight": 3.0},
            ]
        )
    )

    assert [(item.statement_id, item.weight) for item in request.statement_weights] == [
        ("statement-1", 0.25),
        ("statement-2", 3.0),
    ]


def test_duplicate_statement_weights_are_rejected() -> None:
    with pytest.raises(ValidationError, match="unique statement IDs"):
        ClusteringInput.model_validate(
            _input(
                statementWeights=[
                    {"statementId": "statement-1", "weight": 1.0},
                    {"statementId": "statement-1", "weight": 2.0},
                ]
            )
        )


@pytest.mark.parametrize("weight", [float("nan"), float("inf"), float("-inf")])
def test_nonfinite_statement_weights_are_rejected(weight: float) -> None:
    with pytest.raises(ValidationError):
        ClusteringInput.model_validate(
            _input(statementWeights=[{"statementId": "statement-1", "weight": weight}])
        )


@pytest.mark.parametrize("weight", [0.0, -0.01, 10.01])
def test_out_of_range_statement_weights_are_rejected(weight: float) -> None:
    with pytest.raises(ValidationError):
        ClusteringInput.model_validate(
            _input(statementWeights=[{"statementId": "statement-1", "weight": weight}])
        )


def test_empty_statement_id_is_rejected() -> None:
    with pytest.raises(ValidationError):
        ClusteringInput.model_validate(
            _input(statementWeights=[{"statementId": "", "weight": 2.0}])
        )
