const fallbackWeight = 0.5;

export type WeightedItem = {
	id: string;
	weight: number;
};

/** Stable fingerprint of the current unanswered pool so a changed conversation reshuffles. */
export function candidatePoolKey(ids: readonly string[]): string {
	let hash = 0x811c9dc5;
	for (const id of [...ids].sort()) {
		for (let index = 0; index < id.length; index += 1) {
			hash ^= id.charCodeAt(index);
			hash = Math.imul(hash, 0x01000193);
		}
		hash ^= 0x1f;
		hash = Math.imul(hash, 0x01000193);
	}
	return (hash >>> 0).toString(16);
}

/** FNV-1a → (0, 1], never 0 so -ln(u) is finite. */
export function unitInterval(value: string): number {
	let hash = 0x811c9dc5;
	for (let index = 0; index < value.length; index += 1) {
		hash ^= value.charCodeAt(index);
		hash = Math.imul(hash, 0x01000193);
	}
	return ((hash >>> 0) + 1) / 4294967296;
}

export function effectivePolarizationWeight(value: number): number {
	return value > 0 && Number.isFinite(value) ? value : fallbackWeight;
}

/**
 * Themis-style weighted random (exponential race / Gumbel-max) with a stable seed.
 * Same seed and candidate set always return the same id so a page load and its
 * submission agree. The seed should include the current unanswered pool and vote
 * count so new statements and later clustering can win, without reshuffling on a
 * plain refresh. Higher polarization is more likely.
 */
export function pickWeightedRandom(seed: string, items: readonly WeightedItem[]): string | null {
	if (items.length === 0) return null;
	let bestId = items[0]!.id;
	let bestScore = Number.POSITIVE_INFINITY;
	for (const item of items) {
		const weight = effectivePolarizationWeight(item.weight);
		const score = -Math.log(unitInterval(`${seed}:${item.id}`)) / weight;
		if (score < bestScore || (score === bestScore && item.id < bestId)) {
			bestScore = score;
			bestId = item.id;
		}
	}
	return bestId;
}
