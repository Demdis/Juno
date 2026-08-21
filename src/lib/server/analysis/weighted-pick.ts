const fallbackWeight = 0.5;

export type WeightedItem = {
	id: string;
	weight: number;
};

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
 * submission agree. Callers must change the seed after each accepted vote so the
 * next card is a new weighted draw among remaining statements, not a frozen order.
 * Higher polarization is more likely.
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
