/**
 * Which flow-card answers a custom report or exploratory analysis can filter participants by.
 *
 * The server validates persisted conditions against these options and the report builder renders
 * them, so both sides agree on the supported card kinds and their selectable values. Values are
 * the raw stored answer values (option values, agreement values, or stringified rating values);
 * "Other" free-text answers are matched as one opaque bucket and never by their text.
 */

export const CARD_ANSWER_FILTER_KINDS = [
	'single-select',
	'multiple-select',
	'rating',
	'agreement'
] as const;

export type CardAnswerFilterKind = (typeof CARD_ANSWER_FILTER_KINDS)[number];

/** Form field names used by the report builder; one `cardAnswer:<id>` entry per selected value. */
export const CARD_ANSWER_FIELD_PREFIX = 'cardAnswer:';
export const CARD_ANSWER_OTHER_FIELD_PREFIX = 'cardAnswerOther:';

/** Hard cap for one report configuration; keeps the analysis snapshot query bounded. */
export const MAX_CARD_ANSWER_FILTERS = 20;
/** Rating scales are capped like the answer summaries to keep option lists usable. */
const MAX_RATING_VALUES = 101;

export type CardAnswerFilterValueOption = {
	value: string;
	/** Organization-authored label; `null` means platform chrome chooses it (agreement values). */
	label: string | null;
};

export type CardAnswerFilterOptions = {
	kind: CardAnswerFilterKind;
	values: CardAnswerFilterValueOption[];
	/** True when the card offers an "Other" free-text answer. */
	allowsOther: boolean;
	/** Organization-authored "Other" label, when configured. */
	otherLabel: string | null;
};

/** A card offered by the report builder, as returned by the organization repository. */
export type FilterableFlowCard = CardAnswerFilterOptions & {
	id: string;
	number: number;
	status: string;
	title: string;
};

const nonEmptyString = (value: unknown) =>
	typeof value === 'string' && value.trim() ? value.trim() : null;

const integerOr = (value: unknown, fallback: number) =>
	typeof value === 'number' && Number.isInteger(value) ? value : fallback;

export const isCardAnswerFilterKind = (kind: string): kind is CardAnswerFilterKind =>
	(CARD_ANSWER_FILTER_KINDS as readonly string[]).includes(kind);

/** Returns the selectable filter values for a card, or `null` when its kind cannot be filtered. */
export function cardAnswerFilterOptions(card: {
	kind: string;
	config: Record<string, unknown>;
}): CardAnswerFilterOptions | null {
	if (!isCardAnswerFilterKind(card.kind)) return null;
	const { config } = card;

	if (card.kind === 'agreement') {
		return {
			kind: card.kind,
			values: ['agree', 'disagree', 'skip'].map((value) => ({ value, label: null })),
			allowsOther: false,
			otherLabel: null
		};
	}

	if (card.kind === 'rating') {
		const min = integerOr(config.min, 0);
		const max = Math.max(min, integerOr(config.max, 5));
		const length = Math.min(max - min + 1, MAX_RATING_VALUES);
		return {
			kind: card.kind,
			values: Array.from({ length }, (_, index) => {
				const value = String(min + index);
				return { value, label: value };
			}),
			allowsOther: false,
			otherLabel: null
		};
	}

	const seen = new Set<string>();
	const values = (Array.isArray(config.options) ? config.options : []).flatMap((option) => {
		if (!option || typeof option !== 'object') return [];
		const { value, label } = option as { value?: unknown; label?: unknown };
		if (typeof value !== 'string' || !value || seen.has(value)) return [];
		seen.add(value);
		return [{ value, label: nonEmptyString(label) ?? value }];
	});
	const other = config.other && typeof config.other === 'object' ? config.other : null;
	return {
		kind: card.kind,
		values,
		allowsOther: Boolean(other),
		otherLabel: other ? nonEmptyString((other as { label?: unknown }).label) : null
	};
}
