from collections.abc import Mapping
from dataclasses import dataclass

import numpy as np
import numpy.typing as npt
import pandas as pd
from sklearn.decomposition import PCA

RANDOM_STATE = 0


@dataclass(frozen=True)
class ProjectedParticipants:
    """Participant identities and their numeric two-dimensional coordinates."""

    participant_ids: npt.NDArray[np.object_]
    coordinates: npt.NDArray[np.float64]


def project_2d(
    imputed_matrix: pd.DataFrame,
    user_scaling: npt.NDArray[np.float64],
    statement_weights: Mapping[str, float] | None = None,
) -> ProjectedParticipants:
    """Project votes with legacy Themis post-fit component weighting.

    PCA is fitted to the raw imputed matrix. Statement weights then scale the
    corresponding columns in both fitted components before the centered input
    is projected. Unspecified statements retain a weight of one.
    """

    pca = PCA(n_components=2, random_state=RANDOM_STATE)
    components = pca.fit(imputed_matrix).components_.copy()
    weights = statement_weights or {}
    component_weights = np.array(
        [
            weights.get(str(statement_id), 1.0)
            for statement_id in imputed_matrix.columns
        ],
        dtype=float,
    )
    components *= component_weights[np.newaxis, :]

    centered_matrix = imputed_matrix.to_numpy(dtype=float) - pca.mean_
    unscaled_coordinates = centered_matrix @ components.T
    coordinates = unscaled_coordinates * user_scaling[:, np.newaxis]

    return ProjectedParticipants(
        participant_ids=np.asarray(imputed_matrix.index, dtype=object),
        coordinates=np.asarray(coordinates, dtype=float),
    )
