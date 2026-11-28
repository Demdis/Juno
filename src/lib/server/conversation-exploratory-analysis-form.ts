import {
	CARD_ANSWER_FIELD_PREFIX,
	CARD_ANSWER_OTHER_FIELD_PREFIX
} from '$lib/conversation-flow/card-answer-filter';
import type {
	ConversationReportCardAnswerFilter,
	ConversationReportConfigurationV1
} from '$lib/server/conversation-report-configuration';

import { normalizeConversationReportConfiguration } from '$lib/server/conversation-report-configuration';
import type { FilterableFlowCard } from '$lib/conversation-flow/card-answer-filter';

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
 * weight of 1. Selected channels arrive as repeated `channel` entries. Card conditions arrive as `cardAnswer:<flowCardId>` checkboxes (one entry per
 * selected value) and `cardAnswerOther:<flowCardId>`; the repository validates them against the
 * conversation's cards before anything is persisted.
 */
export const parseExploratoryAnalysisForm = (
	formData: FormData
): ConversationReportConfigurationV1 => {
	const cardAnswerFilters = parseCardAnswerFilters(formData);
	const channels = formData
		.getAll('channel')
		.filter((value): value is string => typeof value === 'string');
	return {
		sourceIds: formData
			.getAll('sourceId')
			.filter((value): value is string => typeof value === 'string'),
		...(channels.length > 0 ? { channels } : {}),
		statementWeights: Array.from(formData.entries()).flatMap(([key, value]) => {
			if (!key.startsWith('weight:') || typeof value !== 'string' || value.trim() === '') return [];
			return [{ statementId: key.slice('weight:'.length), weight: Number(value) }];
		}),
		...(cardAnswerFilters.length > 0 ? { cardAnswerFilters } : {})
	};
};

/** Validate URL and presentation state against options loaded through authorized repositories.
 * Invalid/obsolete selections are rejected, never silently broadened to the whole conversation.
 */
export const validateExploratoryWorkspace = (
	form: FormData,
	options: {
		sources: { id: string }[];
		channels: { channel: string }[];
		statements: { id: string }[];
		flowCards: FilterableFlowCard[];
	}
) => {
	const submitted = parseExploratoryAnalysisForm(form);
	const configuration = normalizeConversationReportConfiguration(submitted);
	const outputCardIds = [...new Set(form.getAll('outputCardId').map(String))].sort();
	if (
		(submitted.sourceIds ?? []).some((id) => !options.sources.some((s) => s.id === id)) ||
		(submitted.channels ?? []).some(
			(channel) => !options.channels.some((c) => c.channel === channel)
		) ||
		(submitted.statementWeights ?? []).some(
			({ statementId }) => !options.statements.some((s) => s.id === statementId)
		) ||
		outputCardIds.some((id) => !options.flowCards.some((card) => card.id === id))
	) {
		throw new Error('configuration-invalid');
	}
	for (const filter of submitted.cardAnswerFilters ?? []) {
		const card = options.flowCards.find((card) => card.id === filter.flowCardId);
		if (
			!card ||
			(filter.values ?? []).some((value) => !card.values.some((v) => v.value === value)) ||
			(filter.includeOther && !card.allowsOther)
		)
			throw new Error('configuration-invalid');
	}
	return { configuration, outputCardIds };
};
