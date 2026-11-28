import {
	CONVERSATION_REPORT_CONFIGURATION_SCHEMA_VERSION,
	hashConversationReportConfiguration,
	normalizeConversationReportConfiguration,
	type ConversationReportConfigurationV1
} from '$lib/server/conversation-report-configuration';
import { cardAnswerFilterOptions } from '$lib/conversation-flow/card-answer-filter';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationFlowCards,
	organizationSources,
	statements
} from '$lib/server/db/organization/schema';
import { and, eq, inArray } from 'drizzle-orm';

export type ConversationAnalysisConfigurationErrorCode =
	| 'configuration-invalid'
	| 'source-not-found'
	| 'statement-not-found'
	| 'card-answer-filter-invalid';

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

	const cardAnswerFilters = configuration.cardAnswerFilters ?? [];
	if (cardAnswerFilters.length > 0) {
		const cards = await database
			.select({
				id: conversationFlowCards.id,
				kind: conversationFlowCards.kind,
				config: conversationFlowCards.config
			})
			.from(conversationFlowCards)
			.where(
				and(
					eq(conversationFlowCards.organizationId, organizationId),
					eq(conversationFlowCards.conversationId, conversationId),
					inArray(
						conversationFlowCards.id,
						cardAnswerFilters.map(({ flowCardId }) => flowCardId)
					)
				)
			);
		assertCardAnswerFiltersMatchCards(cardAnswerFilters, cards);
	}
};

/**
 * Checks every card condition against the trusted conversation's own cards: the card must exist,
 * support answer filtering, and offer every selected value (and "Other" when requested).
 */
export const assertCardAnswerFiltersMatchCards = (
	filters: NonNullable<ConversationReportConfigurationV1['cardAnswerFilters']>,
	cards: { id: string; kind: string; config: Record<string, unknown> }[]
) => {
	const cardsById = new Map(cards.map((card) => [card.id, card]));
	for (const filter of filters) {
		const card = cardsById.get(filter.flowCardId);
		const options = card ? cardAnswerFilterOptions(card) : null;
		if (!options) throw new ConversationAnalysisConfigurationError('card-answer-filter-invalid');
		const allowed = new Set(options.values.map(({ value }) => value));
		if (
			(filter.values ?? []).some((value) => !allowed.has(value)) ||
			(filter.includeOther && !options.allowsOther)
		) {
			throw new ConversationAnalysisConfigurationError('card-answer-filter-invalid');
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
