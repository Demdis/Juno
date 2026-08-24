import type { ConversationReportConfigurationV1 } from '$lib/server/conversation-report-configuration';

/** Parses the compact exploratory controls. Empty weight inputs mean the canonical weight of 1. */
export const parseExploratoryAnalysisForm = (
	formData: FormData
): ConversationReportConfigurationV1 => ({
	sourceIds: formData
		.getAll('sourceId')
		.filter((value): value is string => typeof value === 'string'),
	statementWeights: Array.from(formData.entries()).flatMap(([key, value]) => {
		if (!key.startsWith('weight:') || typeof value !== 'string' || value.trim() === '') return [];
		return [{ statementId: key.slice('weight:'.length), weight: Number(value) }];
	})
});
