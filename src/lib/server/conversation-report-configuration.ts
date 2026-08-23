import { z } from 'zod';

export const CONVERSATION_REPORT_CONFIGURATION_SCHEMA_VERSION = 1;

export type ConversationReportStatementWeight = {
	statementId: string;
	weight: number;
};

export type ConversationReportConfigurationV1 = {
	sourceIds?: string[];
	statementWeights?: ConversationReportStatementWeight[];
};

const statementWeightSchema = z
	.object({
		statementId: z.string().min(1),
		weight: z.number().finite().gt(0).lte(10)
	})
	.strict();

export const conversationReportConfigurationV1Schema = z
	.object({
		sourceIds: z.array(z.string().min(1)).optional(),
		statementWeights: z.array(statementWeightSchema).optional()
	})
	.strict()
	.superRefine((configuration, context) => {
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
	const statementWeights = (parsed.statementWeights ?? [])
		.filter(({ weight }) => weight !== 1)
		.toSorted((left, right) =>
			left.statementId < right.statementId ? -1 : left.statementId > right.statementId ? 1 : 0
		)
		.map(({ statementId, weight }) => ({ statementId, weight }));

	return {
		...(sourceIds.length > 0 ? { sourceIds } : {}),
		...(statementWeights.length > 0 ? { statementWeights } : {})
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
