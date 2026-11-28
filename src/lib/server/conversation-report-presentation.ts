import { cardAnswerFilterOptions } from '$lib/conversation-flow/card-answer-filter';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import { conversationFlowCards } from '$lib/server/db/organization/schema';
import { and, eq, inArray } from 'drizzle-orm';

export class ConversationReportPresentationError extends Error {}

/** Presentation eligibility is independent of cohort selection and configuration hashes. */
export const normalizeReportOutputCardIds = (value: unknown): string[] => {
	if (value === undefined) return [];
	if (
		!Array.isArray(value) ||
		value.length > 500 ||
		value.some((id) => typeof id !== 'string' || !id.trim() || id.length > 200)
	) {
		throw new ConversationReportPresentationError('output-cards-invalid');
	}
	return [...new Set(value as string[])].sort();
};

export const validateReportOutputCardIds = async (
	database: OrganizationDb,
	organizationId: string,
	conversationId: string,
	value: unknown
): Promise<string[]> => {
	const ids = normalizeReportOutputCardIds(value);
	if (!ids.length) return ids;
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
				inArray(conversationFlowCards.id, ids),
				inArray(conversationFlowCards.status, ['active', 'archived'])
			)
		);
	if (cards.length !== ids.length || cards.some((card) => !cardAnswerFilterOptions(card))) {
		throw new ConversationReportPresentationError('output-cards-invalid');
	}
	return ids;
};

export const normalizeReportName = (value: string | null | undefined): string | null => {
	const name = value?.trim() || null;
	if (name && Array.from(name).length > 200)
		throw new ConversationReportPresentationError('name-too-long');
	return name;
};
