import {
	CARD_ANSWER_FIELD_PREFIX,
	CARD_ANSWER_OTHER_FIELD_PREFIX
} from '$lib/conversation-flow/card-answer-filter';
import type {
	ConversationReportCardAnswerFilter,
	ConversationReportConfigurationV1
} from '$lib/server/conversation-report-configuration';

const parseCardAnswerFilters = (formData: FormData): ConversationReportCardAnswerFilter[] => {
	const filters = new Map<string, { values: string[]; includeOther: boolean }>();
	const filterFor = (flowCardId: string) => {
		const existing = filters.get(flowCardId);
		if (existing) return existing;
		const created = { values: [] as string[], includeOther: false };
		filters.set(flowCardId, created);
		return created;
	};
	for (const [key, value] of formData.entries()) {
		if (typeof value !== 'string') continue;
		if (key.startsWith(CARD_ANSWER_OTHER_FIELD_PREFIX)) {
			const flowCardId = key.slice(CARD_ANSWER_OTHER_FIELD_PREFIX.length);
			if (flowCardId) filterFor(flowCardId).includeOther = true;
		} else if (key.startsWith(CARD_ANSWER_FIELD_PREFIX)) {
			const flowCardId = key.slice(CARD_ANSWER_FIELD_PREFIX.length);
			if (flowCardId && value) filterFor(flowCardId).values.push(value);
		}
	}
	return Array.from(filters, ([flowCardId, { values, includeOther }]) => ({
		flowCardId,
		...(values.length > 0 ? { values } : {}),
		...(includeOther ? { includeOther: true as const } : {})
	}));
};

/**
 * Parses the report and exploratory configuration controls. Empty weight inputs mean the canonical
 * weight of 1. Card conditions arrive as `cardAnswer:<flowCardId>` checkboxes (one entry per
 * selected value) and `cardAnswerOther:<flowCardId>`; the repository validates them against the
 * conversation's cards before anything is persisted.
 */
export const parseExploratoryAnalysisForm = (
	formData: FormData
): ConversationReportConfigurationV1 => {
	const cardAnswerFilters = parseCardAnswerFilters(formData);
	return {
		sourceIds: formData
			.getAll('sourceId')
			.filter((value): value is string => typeof value === 'string'),
		statementWeights: Array.from(formData.entries()).flatMap(([key, value]) => {
			if (!key.startsWith('weight:') || typeof value !== 'string' || value.trim() === '') return [];
			return [{ statementId: key.slice('weight:'.length), weight: Number(value) }];
		}),
		...(cardAnswerFilters.length > 0 ? { cardAnswerFilters } : {})
	};
};
