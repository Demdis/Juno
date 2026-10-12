import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ControlDb } from '$lib/server/db/control/client';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationCardSubmissions,
	conversationFlowCards,
	conversations,
	metadataAnswers,
	organizationState,
	participants,
	statements,
	votes
} from '$lib/server/db/organization/schema';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import { createOrganizationsRepository } from './organizations';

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
const organizationId = `org_flow_answer_summary_${suffix}`;
const conversationId = `conversation_flow_answer_summary_${suffix}`;
const participantId = (index: number) => `participant_flow_answer_summary_${index}_${suffix}`;
const cardId = (name: string) => `card_flow_answer_summary_${name}_${suffix}`;
const statementId = `statement_flow_answer_summary_${suffix}`;
const baseTime = new Date('2026-09-01T10:00:00.000Z').getTime();

type CardKind = typeof conversationFlowCards.$inferInsert.kind;
const cards: Array<{
	name: string;
	kind: CardKind;
	status?: 'draft' | 'active' | 'archived';
	config: Record<string, unknown>;
}> = [
	{
		name: 'single',
		kind: 'single-select',
		config: {
			prompt: 'Where do you live?',
			options: [
				{ value: 'north', label: 'North' },
				{ value: 'south', label: 'South' }
			],
			other: { label: 'Somewhere else', maxLength: 100 },
			required: false
		}
	},
	{
		name: 'multiple',
		kind: 'multiple-select',
		config: {
			prompt: 'Topics?',
			options: [
				{ value: 'x', label: 'Housing' },
				{ value: 'y', label: 'Transport' },
				{ value: 'z', label: 'Parks' }
			],
			required: false,
			maxSelections: 3
		}
	},
	{
		name: 'rating',
		kind: 'rating',
		config: { prompt: 'Rate it', ratingType: 'stars', min: 1, max: 5, required: false }
	},
	{
		name: 'short',
		kind: 'short-text',
		config: { prompt: 'One phrase', label: 'Phrase', maxLength: 120, required: false }
	},
	{
		name: 'email',
		kind: 'email',
		config: { prompt: 'Email?', required: false }
	},
	{ name: 'text', kind: 'text', config: { title: 'Welcome', body: 'Hello' } },
	{
		name: 'agreement',
		kind: 'agreement',
		config: { prompt: 'Agree?' }
	},
	{
		name: 'draft',
		kind: 'single-select',
		status: 'draft',
		config: { prompt: 'Unused', options: [{ value: 'a', label: 'A' }], required: false }
	}
];

/** [card, participant, answer | null for informational submissions] */
const responses: Array<[string, number, Record<string, unknown> | null]> = [
	['single', 1, { value: 'north' }],
	['single', 2, { value: 'retired-option' }],
	['single', 3, { value: null, otherText: 'Lakeside' }],
	['single', 4, { value: null }],
	['multiple', 1, { values: ['x', 'y'] }],
	['multiple', 2, { values: ['x'] }],
	['multiple', 3, { values: [] }],
	['rating', 1, { value: 2 }],
	['rating', 2, { value: 4 }],
	['rating', 3, { value: 5 }],
	['rating', 4, { value: null }],
	['short', 1, { value: 'First phrase' }],
	['short', 2, { value: null }],
	['short', 3, { value: 'Second phrase' }],
	['short', 4, { value: 'Third phrase' }],
	['short', 5, { value: 'Latest phrase' }],
	['email', 1, { value: 'person@example.test' }],
	['text', 1, null],
	['text', 2, null],
	['agreement', 1, { value: 'agree' }],
	['agreement', 2, { value: 'skip' }]
];

const clean = async () => {
	if (!database) return;
	await database.delete(metadataAnswers).where(eq(metadataAnswers.organizationId, organizationId));
	await database
		.delete(conversationCardSubmissions)
		.where(eq(conversationCardSubmissions.organizationId, organizationId));
	await database.delete(votes).where(eq(votes.organizationId, organizationId));
	await database.delete(statements).where(eq(statements.organizationId, organizationId));
	await database
		.delete(conversationFlowCards)
		.where(eq(conversationFlowCards.organizationId, organizationId));
	await database.delete(conversations).where(eq(conversations.organizationId, organizationId));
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
		[1, 2, 3, 4, 5, 6].map((index) => ({
			id: participantId(index),
			organizationId,
			status: 'anonymous' as const
		}))
	);
	await database.insert(conversations).values({
		id: conversationId,
		organizationId,
		slug: `flow-answer-summary-${suffix}`,
		title: 'Flow answer summary',
		status: 'open'
	});
	await database.insert(conversationFlowCards).values(
		cards.map((card, index) => ({
			id: cardId(card.name),
			organizationId,
			conversationId,
			kind: card.kind,
			status: card.status ?? 'active',
			position: index,
			config: card.config
		}))
	);
	// Participant 6 only votes: they count as reached but submit no special card.
	await database.insert(statements).values({
		id: statementId,
		organizationId,
		conversationId,
		participantId: participantId(6),
		body: 'A statement',
		status: 'published'
	});
	await database.insert(votes).values({
		id: `vote_flow_answer_summary_${suffix}`,
		organizationId,
		conversationId,
		participantId: participantId(6),
		statementId,
		value: 'agree',
		voteVersion: 1,
		idempotencyKey: `vote_flow_answer_summary_${suffix}`
	});
	await database.insert(conversationCardSubmissions).values(
		responses.map(([card, participant], index) => ({
			id: `submission_${card}_${participant}_${suffix}`,
			organizationId,
			conversationId,
			participantId: participantId(participant),
			subjectType: 'flow-card' as const,
			subjectId: cardId(card),
			answerFingerprint: `fingerprint_${index}`,
			submittedAt: new Date(baseTime + participant * 60_000)
		}))
	);
	await database.insert(metadataAnswers).values(
		responses.flatMap(([card, participant, answer]) =>
			answer === null
				? []
				: [
						{
							id: `answer_${card}_${participant}_${suffix}`,
							organizationId,
							conversationId,
							participantId: participantId(participant),
							flowCardId: cardId(card),
							submissionId: `submission_${card}_${participant}_${suffix}`,
							kind: cards.find((candidate) => candidate.name === card)!.kind as Exclude<
								CardKind,
								'text' | 'sign-in' | 'cluster-result'
							>,
							answer,
							answeredAt: new Date(baseTime + participant * 60_000)
						}
					]
		)
	);
});

afterAll(clean);

const createRepository = () => {
	if (!database) throw new Error('Database unavailable');
	const authorization = {
		user: { id: 'answers-admin', isAnonymous: false },
		require: vi.fn().mockResolvedValue(undefined),
		requireConversationPermission: vi.fn().mockResolvedValue(undefined)
	} as unknown as OrganizationAuthorization;
	return {
		authorization,
		repository: createOrganizationsRepository({} as ControlDb, database, authorization)
	};
};

describe.skipIf(!database)('conversation flow-card answer summaries', () => {
	it('aggregates every card kind in the database without exposing participants', async () => {
		const { repository, authorization } = createRepository();
		const result = await repository.listConversationFlowCardAnswerSummaries(
			organizationId,
			conversationId
		);
		expect(authorization.requireConversationPermission).toHaveBeenCalledWith(
			organizationId,
			conversationId,
			{ participantData: ['read'] }
		);
		expect(result.participantCount).toBe(6);
		const summary = (name: string) => {
			const card = result.cards.find((candidate) => candidate.id === cardId(name));
			if (!card) throw new Error(`Missing ${name}`);
			return card.summary;
		};

		expect(result.cards.at(-1)?.id).toBe(cardId('draft'));
		expect(summary('draft')).toMatchObject({
			responseCount: 0,
			answeredCount: 0,
			lastResponseAt: null
		});

		expect(summary('single')).toMatchObject({
			presentation: 'options',
			responseCount: 4,
			answeredCount: 3,
			blankCount: 1,
			lastResponseAt: new Date(baseTime + 4 * 60_000)
		});
		expect(
			summary('single').distribution.map(({ key, label, unlisted, count }) => ({
				key,
				label,
				unlisted,
				count
			}))
		).toEqual([
			{ key: 'option:north', label: 'North', unlisted: false, count: 1 },
			{ key: 'option:south', label: 'South', unlisted: false, count: 0 },
			{ key: 'option:retired-option', label: 'retired-option', unlisted: true, count: 1 },
			{ key: 'other', label: 'Somewhere else', unlisted: false, count: 1 }
		]);
		expect(summary('single').distribution[0].share).toBeCloseTo(1 / 3);
		expect(summary('single').samples.map((sample) => sample.text)).toEqual(['Lakeside']);

		expect(summary('multiple')).toMatchObject({
			responseCount: 3,
			answeredCount: 2,
			multipleSelection: true
		});
		expect(
			summary('multiple').distribution.map(({ key, count, share }) => [key, count, share])
		).toEqual([
			['option:x', 2, 1],
			['option:y', 1, 0.5],
			['option:z', 0, 0]
		]);

		const rating = summary('rating');
		expect(rating).toMatchObject({ responseCount: 4, answeredCount: 3, blankCount: 1 });
		expect(rating.rating?.min).toBe(1);
		expect(rating.rating?.max).toBe(5);
		expect(rating.rating?.mean).toBeCloseTo(11 / 3);
		expect(rating.rating?.median).toBe(4);
		expect(rating.distribution.map(({ key, count }) => [key, count])).toEqual([
			['1', 0],
			['2', 1],
			['3', 0],
			['4', 1],
			['5', 1]
		]);

		expect(summary('short')).toMatchObject({
			presentation: 'text',
			responseCount: 5,
			answeredCount: 4,
			blankCount: 1
		});
		expect(summary('short').samples.map((sample) => sample.text)).toEqual([
			'Latest phrase',
			'Third phrase',
			'Second phrase'
		]);

		expect(summary('email')).toMatchObject({
			presentation: 'email',
			answeredCount: 1,
			samples: []
		});
		expect(summary('text')).toMatchObject({
			presentation: 'acknowledgement',
			responseCount: 2,
			answeredCount: 2,
			blankCount: 0
		});
		expect(summary('agreement').distribution.map(({ key, count }) => [key, count])).toEqual([
			['agree', 1],
			['disagree', 0],
			['skip', 1]
		]);
	});

	it('scopes a summary to one card while keeping conversation-wide reach', async () => {
		const { repository } = createRepository();
		const result = await repository.listConversationFlowCardAnswerSummaries(
			organizationId,
			conversationId,
			{ flowCardId: cardId('rating') }
		);
		expect(result.participantCount).toBe(6);
		expect(result.cards.map((card) => card.id)).toEqual([cardId('rating')]);
		expect(result.cards[0].summary.responseCount).toBe(4);
	});

	it('returns no cards for a card from another conversation', async () => {
		const { repository } = createRepository();
		const result = await repository.listConversationFlowCardAnswerSummaries(
			organizationId,
			`other_${conversationId}`,
			{ flowCardId: cardId('rating') }
		);
		expect(result.cards).toEqual([]);
		expect(result.participantCount).toBe(0);
	});
});
