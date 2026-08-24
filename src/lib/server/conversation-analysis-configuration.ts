import {
	CONVERSATION_REPORT_CONFIGURATION_SCHEMA_VERSION,
	hashConversationReportConfiguration,
	normalizeConversationReportConfiguration,
	type ConversationReportConfigurationV1
} from '$lib/server/conversation-report-configuration';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import { organizationSources, statements } from '$lib/server/db/organization/schema';
import { and, eq, inArray } from 'drizzle-orm';

export type ConversationAnalysisConfigurationErrorCode =
	'configuration-invalid' | 'source-not-found' | 'statement-not-found';

export class ConversationAnalysisConfigurationError extends Error {
	constructor(readonly code: ConversationAnalysisConfigurationErrorCode) {
		super(code);
	}
}

export const validateConversationAnalysisConfigurationOwnership = async (
	database: OrganizationDb,
	organizationId: string,
	conversationId: string,
	configuration: ConversationReportConfigurationV1
) => {
	const sourceIds = configuration.sourceIds ?? [];
	if (sourceIds.length > 0) {
		const rows = await database
			.select({ id: organizationSources.id })
			.from(organizationSources)
			.where(
				and(
					eq(organizationSources.organizationId, organizationId),
					inArray(organizationSources.id, sourceIds)
				)
			);
		if (rows.length !== sourceIds.length) {
			throw new ConversationAnalysisConfigurationError('source-not-found');
		}
	}

	const statementIds = (configuration.statementWeights ?? []).map(({ statementId }) => statementId);
	if (statementIds.length > 0) {
		const rows = await database
			.select({ id: statements.id })
			.from(statements)
			.where(
				and(
					eq(statements.organizationId, organizationId),
					eq(statements.conversationId, conversationId),
					inArray(statements.id, statementIds)
				)
			);
		if (rows.length !== statementIds.length) {
			throw new ConversationAnalysisConfigurationError('statement-not-found');
		}
	}
};

export const normalizeAndValidateConversationAnalysisConfiguration = async (
	database: OrganizationDb,
	organizationId: string,
	conversationId: string,
	input: unknown
) => {
	let configuration: ConversationReportConfigurationV1;
	try {
		configuration = normalizeConversationReportConfiguration(input);
	} catch {
		throw new ConversationAnalysisConfigurationError('configuration-invalid');
	}
	await validateConversationAnalysisConfigurationOwnership(
		database,
		organizationId,
		conversationId,
		configuration
	);
	return {
		configuration,
		configurationSchemaVersion: CONVERSATION_REPORT_CONFIGURATION_SCHEMA_VERSION,
		configurationSha256: await hashConversationReportConfiguration(configuration)
	};
};
