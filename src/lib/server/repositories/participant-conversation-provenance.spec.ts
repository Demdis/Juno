import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('$app/server', () => ({
	getRequestEvent: () => ({ platform: { env: {}, ctx: undefined } })
}));
vi.mock('$lib/server/analysis/dispatch', () => ({
	finalizeConversationAnalysisRequest: vi.fn().mockResolvedValue(undefined)
}));
vi.mock('$lib/server/organization-events', () => ({
	createOrganizationEventInsert: (database: {
		select: () => { from: (table: unknown) => { limit: (limit: number) => unknown } };
	}) => database.select().from(organizationState).limit(0)
}));

import { createOrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationAnalysisRequests,
	conversationCardSubmissions,
	conversationFlowCards,
	conversationParticipantActivity,
	conversationParticipantAttributions,
	conversations,
	metadataAnswers,
	organizationSources,
	organizationState,
	participants,
	statements,
	votes
} from '$lib/server/db/organization/schema';
import { createParticipantConversationRepository } from './participant-conversation';

const connectionStringFromDevVars = () => {
	try {
		for (const line of readFileSync('.dev.vars', 'utf8').split('\n')) {
			const match = line.match(/^ORGANIZATION_DATABASE_URL\s*=\s*(.*)$/);
			if (match) return match[1].trim().replace(/^['"]|['"]$/g, '');
		}
	} catch {
		return undefined;
	}
	return undefined;
};

const connectionString = process.env.ORGANIZATION_DATABASE_URL ?? connectionStringFromDevVars();
const database = connectionString ? createOrganizationDb(connectionString) : undefined;
const suffix = crypto.randomUUID();
const organizationId = `org_submission_provenance_${suffix}`;
const sourceId = `source_submission_provenance_${suffix}`;
const sourceSlug = `newsletter-${suffix}`;
const channel = 'email-newsletter';
const voteConversationId = `conversation_vote_provenance_${suffix}`;
const flowConversationId = `conversation_flow_provenance_${suffix}`;
const statementConversationId = `conversation_statement_provenance_${suffix}`;
const voteParticipantId = `participant_vote_provenance_${suffix}`;
const flowParticipantId = `participant_flow_provenance_${suffix}`;
const statementParticipantId = `participant_statement_provenance_${suffix}`;
const publishedStatementId = `statement_vote_target_${suffix}`;
const flowCardId = `flow_card_provenance_${suffix}`;

const clean = async () => {
	if (!database) return;
	await database.delete(metadataAnswers).where(eq(metadataAnswers.organizationId, organizationId));
	await database.delete(votes).where(eq(votes.organizationId, organizationId));
	await database
		.delete(conversationCardSubmissions)
		.where(eq(conversationCardSubmissions.organizationId, organizationId));
	await database
		.delete(conversationParticipantActivity)
		.where(eq(conversationParticipantActivity.organizationId, organizationId));
	await database
		.delete(conversationAnalysisRequests)
		.where(eq(conversationAnalysisRequests.organizationId, organizationId));
	await database.delete(statements).where(eq(statements.organizationId, organizationId));
	await database
		.delete(conversationFlowCards)
		.where(eq(conversationFlowCards.organizationId, organizationId));
	await database
		.delete(conversationParticipantAttributions)
		.where(eq(conversationParticipantAttributions.organizationId, organizationId));
	await database.delete(conversations).where(eq(conversations.organizationId, organizationId));
	await database
		.delete(organizationSources)
		.where(eq(organizationSources.organizationId, organizationId));
	await database.delete(participants).where(eq(participants.organizationId, organizationId));
	await database
		.delete(organizationState)
		.where(eq(organizationState.organizationId, organizationId));
};

beforeAll(async () => {
	if (!database) return;
	await clean();
	await database.insert(organizationState).values({ organizationId });
	await database.insert(participants).values(
		[voteParticipantId, flowParticipantId, statementParticipantId].map((id) => ({
			id,
			organizationId,
			status: 'anonymous' as const
		}))
	);
	await database.insert(conversations).values([
		{
			id: voteConversationId,
			organizationId,
			slug: `vote-provenance-${suffix}`,
			title: 'Vote provenance',
			status: 'open'
		},
		{
			id: flowConversationId,
			organizationId,
			slug: `flow-provenance-${suffix}`,
			title: 'Flow provenance',
			status: 'open'
		},
		{
			id: statementConversationId,
			organizationId,
			slug: `statement-provenance-${suffix}`,
			title: 'Statement provenance',
			status: 'open',
			participantStatementsEnabled: true
		}
	]);
	await database.insert(organizationSources).values({
		id: sourceId,
		organizationId,
		name: 'Newsletter',
		slug: sourceSlug
	});
	await database.insert(statements).values({
		id: publishedStatementId,
		organizationId,
		conversationId: voteConversationId,
		body: 'Public transport should be free.',
		originalLanguage: 'en',
		status: 'published',
		position: 0
	});
	await database.insert(conversationFlowCards).values({
		id: flowCardId,
		organizationId,
		conversationId: flowConversationId,
		kind: 'agreement',
		status: 'active',
		position: 0,
		config: { prompt: 'Do you agree?' }
	});

	const repository = createParticipantConversationRepository(database);
	await Promise.all([
		repository.ensureConversationAttribution(
			organizationId,
			voteConversationId,
			voteParticipantId,
			{
				sourceSlug,
				channel
			}
		),
		repository.ensureConversationAttribution(
			organizationId,
			flowConversationId,
			flowParticipantId,
			{
				sourceSlug,
				channel
			}
		),
		repository.ensureConversationAttribution(
			organizationId,
			statementConversationId,
			statementParticipantId,
			{ sourceSlug, channel }
		)
	]);
	await database
		.update(organizationSources)
		.set({ status: 'disabled' })
		.where(eq(organizationSources.id, sourceId));
});

afterAll(clean);

describe.skipIf(!database)('participant submission provenance', () => {
	const repository = database
		? createParticipantConversationRepository(database, {
				detectLanguage: vi.fn().mockResolvedValue('en'),
				translateText: vi.fn().mockImplementation(async ({ text }) => text),
				prepareText: vi.fn().mockResolvedValue({ originalLanguage: 'en', translations: [] })
			})
		: undefined;

	it('snapshots the immutable first touch on statement votes after the source is disabled', async () => {
		if (!repository || !database) return;
		const conversation = await repository.findConversation(
			organizationId,
			`vote-provenance-${suffix}`
		);
		expect(conversation).toBeDefined();
		const result = await repository.submit(conversation!, voteParticipantId, {
			submissionId: `vote_submission_${suffix}`,
			cardInstanceId: publishedStatementId,
			answer: { kind: 'statement', value: 'agree' }
		});
		expect(result.disposition).toBe('accepted');
		const [receipt] = await database
			.select({
				sourceId: conversationCardSubmissions.sourceId,
				channel: conversationCardSubmissions.channel
			})
			.from(conversationCardSubmissions)
			.where(eq(conversationCardSubmissions.id, `vote_submission_${suffix}`));
		expect(receipt).toEqual({ sourceId, channel });
	});

	it('snapshots flow-card provenance and preserves it on an idempotent replay', async () => {
		if (!repository || !database) return;
		const conversation = await repository.findConversation(
			organizationId,
			`flow-provenance-${suffix}`
		);
		expect(conversation).toBeDefined();
		const submission = {
			submissionId: `flow_submission_${suffix}`,
			cardInstanceId: flowCardId,
			answer: { kind: 'agreement' as const, value: 'agree' as const }
		};
		const results = await Promise.all([
			repository.submit(conversation!, flowParticipantId, submission),
			repository.submit(conversation!, flowParticipantId, submission)
		]);
		expect(results.map(({ disposition }) => disposition).sort()).toEqual(['accepted', 'replayed']);
		const [receipt] = await database
			.select({
				sourceId: conversationCardSubmissions.sourceId,
				channel: conversationCardSubmissions.channel
			})
			.from(conversationCardSubmissions)
			.where(eq(conversationCardSubmissions.id, submission.submissionId));
		expect(receipt).toEqual({ sourceId, channel });
	});

	it('snapshots provenance on participant-created statements after the source is disabled', async () => {
		if (!repository || !database) return;
		const conversation = await repository.findConversation(
			organizationId,
			`statement-provenance-${suffix}`
		);
		expect(conversation).toBeDefined();
		const created = await repository.createParticipantStatement(
			conversation!,
			statementParticipantId,
			'A participant statement'
		);
		expect(created).toBeDefined();
		const [statement] = await database
			.select({ sourceId: statements.sourceId, channel: statements.channel })
			.from(statements)
			.where(eq(statements.id, created!.id));
		expect(statement).toEqual({ sourceId, channel });
	});
});
