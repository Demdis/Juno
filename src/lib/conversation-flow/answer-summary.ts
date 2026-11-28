/**
 * Aggregated, participant-free view of how a conversation flow card was answered. The repository
 * computes the raw counts in Postgres; this module turns them into an ordered, display-ready shape
 * from the card's organization-authored configuration so the client never receives raw answers.
 */

export type FlowCardAnswerPresentation =
	'options' | 'agreement' | 'rating' | 'text' | 'email' | 'consent' | 'acknowledgement';

/** One aggregated answer value as counted by the database. */
export type FlowCardAnswerBucket = {
	/** Selected option value, agreement value, or rating value; `null` for an "Other" entry. */
	value: string | null;
	other: boolean;
	count: number;
};

export type FlowCardAnswerDistributionItem = {
	/** Stable key: `option:<value>`, `other`, `agree` / `disagree` / `skip`, or the rating value. */
	key: string;
	/**
	 * Organization-authored label from the card configuration. `null` means the label is platform
	 * chrome (agreement values, the default "Other" label) and is chosen by the interface.
	 */
	label: string | null;
	/** True when the value is no longer one of the card's configured options. */
	unlisted: boolean;
	count: number;
	/** Share of participants who answered the card (0–1). Multiple-select shares can sum above 1. */
	share: number;
};

export type FlowCardAnswerSample = {
	id: string;
	text: string;
	answeredAt: Date;
};

export type FlowCardAnswerSummary = {
	presentation: FlowCardAnswerPresentation;
	/** Participants who submitted the card, including those who left an optional card blank. */
	responseCount: number;
	/** Participants who gave a non-empty answer. Equals `responseCount` for informational cards. */
	answeredCount: number;
	/** Participants who submitted an optional card without answering it. */
	blankCount: number;
	lastResponseAt: Date | null;
	multipleSelection: boolean;
	distribution: FlowCardAnswerDistributionItem[];
	rating: { min: number; max: number; mean: number | null; median: number | null } | null;
	/** Latest free-text answers (text cards and "Other" entries). Never includes email addresses. */
	samples: FlowCardAnswerSample[];
};

export type FlowCardAnswerAggregate = {
	responseCount: number;
	answeredCount: number;
	lastResponseAt: Date | null;
	ratingMean: number | null;
	ratingMedian: number | null;
	buckets: FlowCardAnswerBucket[];
	samples: FlowCardAnswerSample[];
};

const presentationByKind: Record<string, FlowCardAnswerPresentation> = {
	agreement: 'agreement',
	'single-select': 'options',
	'multiple-select': 'options',
	'short-text': 'text',
	'long-text': 'text',
	email: 'email',
	consent: 'consent',
	rating: 'rating',
	text: 'acknowledgement',
	'sign-in': 'acknowledgement',
	'cluster-result': 'acknowledgement'
};

const nonEmptyString = (value: unknown) =>
	typeof value === 'string' && value.trim() ? value.trim() : null;

const configuredOptions = (config: Record<string, unknown>) =>
	(Array.isArray(config.options) ? config.options : []).flatMap((option) => {
		if (!option || typeof option !== 'object') return [];
		const { value, label } = option as { value?: unknown; label?: unknown };
		if (typeof value !== 'string' || !value) return [];
		return [{ value, label: nonEmptyString(label) ?? value }];
	});

const otherLabel = (config: Record<string, unknown>) => {
	const other = config.other;
	return other && typeof other === 'object'
		? nonEmptyString((other as { label?: unknown }).label)
		: null;
};

const integerOr = (value: unknown, fallback: number) =>
	typeof value === 'number' && Number.isInteger(value) ? value : fallback;

export const flowCardAnswerPresentation = (kind: string): FlowCardAnswerPresentation =>
	presentationByKind[kind] ?? 'acknowledgement';

export function summarizeFlowCardAnswers(
	card: { kind: string; config: Record<string, unknown> },
	aggregate: FlowCardAnswerAggregate
): FlowCardAnswerSummary {
	const presentation = flowCardAnswerPresentation(card.kind);
	const informational = presentation === 'acknowledgement';
	const answeredCount = informational ? aggregate.responseCount : aggregate.answeredCount;
	const share = (count: number) => (answeredCount > 0 ? count / answeredCount : 0);
	const valueCounts = new Map<string, number>();
	let otherCount = 0;
	for (const bucket of aggregate.buckets) {
		if (bucket.other) otherCount += bucket.count;
		else if (bucket.value !== null) {
			valueCounts.set(bucket.value, (valueCounts.get(bucket.value) ?? 0) + bucket.count);
		}
	}

	let distribution: FlowCardAnswerDistributionItem[] = [];
	let rating: FlowCardAnswerSummary['rating'] = null;

	if (presentation === 'options') {
		const options = configuredOptions(card.config);
		const known = new Set(options.map((option) => option.value));
		distribution = [
			...options.map((option) => ({
				key: `option:${option.value}`,
				label: option.label,
				unlisted: false,
				count: valueCounts.get(option.value) ?? 0,
				share: share(valueCounts.get(option.value) ?? 0)
			})),
			...[...valueCounts.entries()]
				.filter(([value]) => !known.has(value))
				.sort(([left], [right]) => left.localeCompare(right))
				.map(([value, count]) => ({
					key: `option:${value}`,
					label: value,
					unlisted: true,
					count,
					share: share(count)
				}))
		];
		if (card.config.other || otherCount > 0) {
			distribution.push({
				key: 'other',
				label: otherLabel(card.config),
				unlisted: false,
				count: otherCount,
				share: share(otherCount)
			});
		}
	} else if (presentation === 'agreement') {
		distribution = (['agree', 'disagree', 'skip'] as const).map((value) => ({
			key: value,
			label: null,
			unlisted: false,
			count: valueCounts.get(value) ?? 0,
			share: share(valueCounts.get(value) ?? 0)
		}));
	} else if (presentation === 'rating') {
		const min = integerOr(card.config.min, 0);
		const max = Math.max(min, integerOr(card.config.max, 5));
		const scale = Array.from({ length: Math.min(max - min + 1, 101) }, (_, index) => min + index);
		const scaled = new Set(scale.map(String));
		distribution = [
			...scale.map((value) => ({ value: String(value), unlisted: false })),
			...[...valueCounts.keys()]
				.filter((value) => !scaled.has(value))
				.sort((left, right) => Number(left) - Number(right))
				.map((value) => ({ value, unlisted: true }))
		].map(({ value, unlisted }) => ({
			key: value,
			label: value,
			unlisted,
			count: valueCounts.get(value) ?? 0,
			share: share(valueCounts.get(value) ?? 0)
		}));
		rating = { min, max, mean: aggregate.ratingMean, median: aggregate.ratingMedian };
	}

	return {
		presentation,
		responseCount: aggregate.responseCount,
		answeredCount,
		blankCount: Math.max(0, aggregate.responseCount - answeredCount),
		lastResponseAt: aggregate.lastResponseAt,
		multipleSelection: card.kind === 'multiple-select',
		distribution,
		rating,
		samples: presentation === 'email' ? [] : aggregate.samples
	};
}
