import { MAX_CARD_ANSWER_FILTERS } from '$lib/conversation-flow/card-answer-filter';
import { z } from 'zod';

export const CONVERSATION_REPORT_CONFIGURATION_SCHEMA_VERSION = 1;
/** Keeps the snapshot's `channel = any(...)` parameters bounded. */
export const MAX_CHANNEL_FILTERS = 50;

export type ConversationReportStatementWeight = {
	statementId: string;
	weight: number;
};

/**
 * Participant condition on one flow card. A participant matches when their answer to the card is
 * any of `values` (or an "Other" answer when `includeOther` is set). Conditions on different
 * cards must all match, and the combined condition is intersected with the source filter.
 */
export type ConversationReportCardAnswerFilter = {
	flowCardId: string;
	values?: string[];
	includeOther?: true;
};

export type ConversationReportConfigurationV1 = {
	sourceIds?: string[];
	/**
	 * Distribution channels recorded on participant provenance. A participant matches through one
	 * attribution, card-submission, or statement record whose channel is selected and, when sources
	 * are also selected, whose source is selected on that same record.
	 */
	channels?: string[];
	statementWeights?: ConversationReportStatementWeight[];
	cardAnswerFilters?: ConversationReportCardAnswerFilter[];
};

const statementWeightSchema = z
	.object({
		statementId: z.string().min(1),
		weight: z.number().finite().gt(0).lte(10)
	})
	.strict();

const cardAnswerFilterSchema = z
	.object({
		flowCardId: z.string().min(1),
		values: z.array(z.string().min(1).max(200)).max(200).optional(),
		includeOther: z.boolean().optional()
	})
	.strict();

export const conversationReportConfigurationV1Schema = z
	.object({
		sourceIds: z.array(z.string().min(1)).optional(),
		// Mirrors the stored provenance channel check: trimmed, 1–200 characters.
		channels: z
			.array(
				z
					.string()
					.min(1)
					.max(200)
					.refine((channel) => channel === channel.trim())
			)
			.max(MAX_CHANNEL_FILTERS)
			.optional(),
		statementWeights: z.array(statementWeightSchema).optional(),
		cardAnswerFilters: z.array(cardAnswerFilterSchema).max(MAX_CARD_ANSWER_FILTERS).optional()
	})
	.strict()
	.superRefine((configuration, context) => {
		const flowCardIds = new Set<string>();
		for (const [index, filter] of (configuration.cardAnswerFilters ?? []).entries()) {
			if (flowCardIds.has(filter.flowCardId)) {
				context.addIssue({
					code: 'custom',
					message: 'Card answer filters must have unique flow card IDs.',
					path: ['cardAnswerFilters', index, 'flowCardId']
				});
			}
			flowCardIds.add(filter.flowCardId);
		}
		const statementIds = new Set<string>();
		for (const [index, statementWeight] of (configuration.statementWeights ?? []).entries()) {
			if (statementIds.has(statementWeight.statementId)) {
				context.addIssue({
					code: 'custom',
					message: 'Statement weights must have unique statement IDs.',
					path: ['statementWeights', index, 'statementId']
				});
			}
			statementIds.add(statementWeight.statementId);
		}
	});

/** Validates configuration v1 and returns its canonical representation. */
export const normalizeConversationReportConfiguration = (
	candidate: unknown
): ConversationReportConfigurationV1 => {
	const parsed = conversationReportConfigurationV1Schema.parse(candidate);
	const sourceIds = [...new Set(parsed.sourceIds)].sort();
	const channels = [...new Set(parsed.channels)].sort();
	const statementWeights = (parsed.statementWeights ?? [])
		.filter(({ weight }) => weight !== 1)
		.toSorted((left, right) =>
			left.statementId < right.statementId ? -1 : left.statementId > right.statementId ? 1 : 0
		)
		.map(({ statementId, weight }) => ({ statementId, weight }));
	// A card condition without any selected answer does not constrain anyone, so it is omitted
	// just like an empty source list.
	const cardAnswerFilters = (parsed.cardAnswerFilters ?? [])
		.map(({ flowCardId, values, includeOther }) => {
			const selectedValues = [...new Set(values)].sort();
			return {
				flowCardId,
				...(selectedValues.length > 0 ? { values: selectedValues } : {}),
				...(includeOther ? { includeOther: true as const } : {})
			};
		})
		.filter((filter) => filter.values || filter.includeOther)
		.toSorted((left, right) =>
			left.flowCardId < right.flowCardId ? -1 : left.flowCardId > right.flowCardId ? 1 : 0
		);

	return {
		...(sourceIds.length > 0 ? { sourceIds } : {}),
		...(channels.length > 0 ? { channels } : {}),
		...(statementWeights.length > 0 ? { statementWeights } : {}),
		...(cardAnswerFilters.length > 0 ? { cardAnswerFilters } : {})
	};
};

/** Serializes the canonical representation with stable property and array ordering. */
export const serializeConversationReportConfiguration = (candidate: unknown): string =>
	JSON.stringify(normalizeConversationReportConfiguration(candidate));

/** Returns the lowercase hexadecimal WebCrypto SHA-256 of the canonical UTF-8 JSON. */
export const hashConversationReportConfiguration = async (candidate: unknown): Promise<string> => {
	const bytes = new TextEncoder().encode(serializeConversationReportConfiguration(candidate));
	const digest = await crypto.subtle.digest('SHA-256', bytes);
	return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
};
