import numpy as np
import pandas as pd
from analysis_worker.projection import RANDOM_STATE, project_2d
from sklearn.decomposition import PCA


def _matrix() -> pd.DataFrame:
    return pd.DataFrame(
        [
            [1.0, -1.0, 0.25, 0.5],
            [0.75, -0.5, 0.0, 1.0],
            [-0.5, 0.75, 1.0, -1.0],
            [-1.0, 1.0, 0.5, -0.25],
            [0.25, 0.0, -1.0, 0.75],
        ],
        index=["p1", "p2", "p3", "p4", "p5"],
        columns=["s1", "s2", "s3", "s4"],
    )


def test_all_one_weights_are_identical_to_unweighted_projection() -> None:
    matrix = _matrix()
    scaling = np.array([1.0, 1.2, 0.8, 1.1, 0.9])

    unweighted = project_2d(matrix, scaling)
    all_ones = project_2d(matrix, scaling, {column: 1.0 for column in matrix.columns})

    np.testing.assert_array_equal(all_ones.participant_ids, unweighted.participant_ids)
    np.testing.assert_array_equal(all_ones.coordinates, unweighted.coordinates)


def test_weighted_projection_matches_legacy_post_fit_formula_exactly() -> None:
    matrix = _matrix()
    scaling = np.array([1.0, 1.2, 0.8, 1.1, 0.9])
    weights = {"s1": 2.5, "s3": 0.4}

    result = project_2d(matrix, scaling, weights)

    pca = PCA(n_components=2, random_state=RANDOM_STATE).fit(matrix)
    weighted_components = pca.components_.copy()
    weighted_components[:, 0] *= weights["s1"]
    weighted_components[:, 2] *= weights["s3"]
    expected = (
        (matrix.to_numpy(dtype=float) - pca.mean_) @ weighted_components.T
    ) * scaling[:, np.newaxis]

    np.testing.assert_array_equal(
        result.participant_ids, matrix.index.to_numpy(dtype=object)
    )
    np.testing.assert_allclose(result.coordinates, expected, rtol=0, atol=1e-15)
