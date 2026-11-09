import { readFileSync } from 'node:fs';
import { eq, inArray } from 'drizzle-orm';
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
import { sequenceConversationVotes } from '$lib/server/vote-sequencer';
import { lockConversationVersions } from '$lib/server/conversation-analysis-request';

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
const nextFlowCardId = `next_flow_card_provenance_${suffix}`;
const replayParticipantId = `participant_replay_${suffix}`;
const otherParticipantId = `participant_other_${suffix}`;
const otherOrganizationId = `org_other_provenance_${suffix}`;
const otherConversationId = `conversation_other_provenance_${suffix}`;
const otherTenantParticipantId = `participant_other_tenant_${suffix}`;
const otherFlowCardId = `flow_card_other_provenance_${suffix}`;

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
	await database
		.delete(metadataAnswers)
		.where(eq(metadataAnswers.organizationId, otherOrganizationId));
	await database
		.delete(conversationCardSubmissions)
		.where(eq(conversationCardSubmissions.organizationId, otherOrganizationId));
	await database
		.delete(conversationFlowCards)
		.where(eq(conversationFlowCards.organizationId, otherOrganizationId));
	await database.delete(conversations).where(eq(conversations.organizationId, otherOrganizationId));
	await database.delete(participants).where(eq(participants.organizationId, otherOrganizationId));
	await database
		.delete(organizationState)
		.where(eq(organizationState.organizationId, otherOrganizationId));
};

beforeAll(async () => {
	if (!database) return;
	await clean();
	await database.insert(organizationState).values({ organizationId });
	await database.insert(participants).values(
		[
			voteParticipantId,
			flowParticipantId,
			statementParticipantId,
			replayParticipantId,
			otherParticipantId
		].map((id) => ({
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

	await database.insert(conversationFlowCards).values({
		id: nextFlowCardId,
		organizationId,
		conversationId: flowConversationId,
		kind: 'agreement',
		status: 'active',
		position: 1,
		config: { prompt: 'Another agreement?' }
	});
	await database.insert(organizationState).values({ organizationId: otherOrganizationId });
	await database.insert(participants).values({
		id: otherTenantParticipantId,
		organizationId: otherOrganizationId,
		status: 'anonymous'
	});
	await database.insert(conversations).values({
		id: otherConversationId,
		organizationId: otherOrganizationId,
		slug: `other-provenance-${suffix}`,
		title: 'Other tenant',
		status: 'open'
	});
	await database.insert(conversationFlowCards).values({
		id: otherFlowCardId,
		organizationId: otherOrganizationId,
		conversationId: otherConversationId,
		kind: 'agreement',
		status: 'active',
		position: 0,
		config: { prompt: 'Other tenant agreement?' }
	});

	const repository = createParticipantConversationRepository(database);
	await repository.ensureConversationAttribution(
		organizationId,
		flowConversationId,
		replayParticipantId,
		{ sourceSlug, channel }
	);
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

	const persistedResponses = async () => {
		if (!database) throw new Error('Postgres required');
		const organizations = [organizationId, otherOrganizationId];
		return Promise.all([
			database
				.select()
				.from(conversationCardSubmissions)
				.where(inArray(conversationCardSubmissions.organizationId, organizations))
				.orderBy(conversationCardSubmissions.id),
			database
				.select()
				.from(votes)
				.where(inArray(votes.organizationId, organizations))
				.orderBy(votes.id),
			database
				.select()
				.from(metadataAnswers)
				.where(inArray(metadataAnswers.organizationId, organizations))
				.orderBy(metadataAnswers.id),
			database
				.select()
				.from(conversationParticipantAttributions)
				.where(inArray(conversationParticipantAttributions.organizationId, organizations))
				.orderBy(conversationParticipantAttributions.participantId)
		]);
	};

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
		const persisted = await persistedResponses();
		const replay = await repository.submit(conversation!, voteParticipantId, {
			submissionId: `vote_submission_${suffix}`,
			cardInstanceId: publishedStatementId,
			answer: { kind: 'statement', value: 'agree' }
		});
		expect(replay.disposition).toBe('replayed');
		expect(replay.state).toEqual(await repository.getState(conversation!, voteParticipantId));
		expect(await persistedResponses()).toEqual(persisted);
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

	it('replays a committed flow answer after advancement without changing any ledger or provenance', async () => {
		if (!repository || !database) return;
		const conversation = (await repository.findConversation(
			organizationId,
			`flow-provenance-${suffix}`
		))!;
		const submission = {
			submissionId: `sequential_flow_${suffix}`,
			cardInstanceId: flowCardId,
			answer: { kind: 'agreement' as const, value: 'agree' as const }
		};
		const beforeCommit = await repository.getState(conversation, replayParticipantId);
		const first = await repository.submit(conversation, replayParticipantId, submission);
		expect(first.disposition).toBe('accepted');
		expect(first.state.status).toBe('active');
		if (first.state.status !== 'active') throw new Error('Expected the next card');
		expect(first.state.card.cardInstanceId).toBe(nextFlowCardId);
		const persisted = await persistedResponses();
		const replay = await repository.submit(conversation, replayParticipantId, submission);
		expect(replay.disposition).toBe('replayed');
		expect(replay.state).toEqual(await repository.getState(conversation, replayParticipantId));
		expect(await persistedResponses()).toEqual(persisted);

		// Model a current-state read that raced the first commit. Replay must fetch again.
		const getState = vi.spyOn(repository, 'getState').mockResolvedValueOnce(beforeCommit);
		try {
			const racedReplay = await repository.submit(conversation, replayParticipantId, submission);
			expect(racedReplay.disposition).toBe('replayed');
			expect(racedReplay.state).toEqual(first.state);
			expect(getState).toHaveBeenCalledTimes(2);
		} finally {
			getState.mockRestore();
		}

		// A changed payload follows the existing stale-card path, not receipt replay.
		const changed = await repository.submit(conversation, replayParticipantId, {
			...submission,
			answer: { kind: 'agreement', value: 'disagree' }
		});
		expect(changed.disposition).toBe('recovered');
		const invalidKind = await repository.submit(conversation, replayParticipantId, {
			...submission,
			cardInstanceId: nextFlowCardId,
			answer: { kind: 'statement', value: 'agree' }
		});
		expect(invalidKind.disposition).toBe('recovered');
		expect(invalidKind.validationError?.code).toBe('answer-mismatch');
		// Same answer and ID on a different *current* card reaches the unique-conflict path.
		await expect(
			repository.submit(conversation, replayParticipantId, {
				...submission,
				cardInstanceId: nextFlowCardId
			})
		).rejects.toThrow();
		// Another participant still has the exact same card current; neither matcher may replay it.
		await expect(repository.submit(conversation, otherParticipantId, submission)).rejects.toThrow();
		const otherConversation = (await repository.findConversation(
			organizationId,
			`statement-provenance-${suffix}`
		))!;
		expect(
			(await repository.submit(otherConversation, replayParticipantId, submission)).disposition
		).toBe('recovered');
		const otherTenant = (await repository.findConversation(
			otherOrganizationId,
			`other-provenance-${suffix}`
		))!;
		await expect(
			repository.submit(otherTenant, otherTenantParticipantId, {
				...submission,
				cardInstanceId: otherFlowCardId
			})
		).rejects.toThrow();
		expect(await persistedResponses()).toEqual(persisted);

		// Canonical account linking retains replay ownership through allowed merged aliases.
		const canonicalParticipantId = `participant_canonical_replay_${suffix}`;
		await database.insert(participants).values({
			id: canonicalParticipantId,
			organizationId,
			status: 'anonymous'
		});
		await database
			.update(participants)
			.set({ status: 'merged', mergedIntoId: canonicalParticipantId })
			.where(eq(participants.id, replayParticipantId));
		const aliasReplay = await repository.submit(conversation, canonicalParticipantId, submission);
		expect(aliasReplay.disposition).toBe('replayed');
		expect(aliasReplay.state).toEqual(
			await repository.getState(conversation, canonicalParticipantId)
		);
		expect(await persistedResponses()).toEqual(persisted);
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

	it('commits concurrent votes in one conversation with consecutive distinct vote versions', async () => {
		if (!repository || !database) return;
		const conversation = (await repository.findConversation(
			organizationId,
			`vote-provenance-${suffix}`
		))!;
		const voterIds = Array.from(
			{ length: 8 },
			(_, index) => `participant_concurrent_${index}_${suffix}`
		);
		await database
			.insert(participants)
			.values(voterIds.map((id) => ({ id, organizationId, status: 'anonymous' as const })));
		const versionOf = async () =>
			(
				await database
					.select({ voteVersion: conversations.voteVersion })
					.from(conversations)
					.where(eq(conversations.id, voteConversationId))
			)[0].voteVersion;
		// Earlier tests leave their own votes unnumbered in this conversation.
		await sequenceConversationVotes(database, {
			organizationId,
			conversationId: voteConversationId
		});
		const before = await versionOf();

		const results = await Promise.all(
			voterIds.map((participantId, index) =>
				repository.submit(conversation, participantId, {
					submissionId: crypto.randomUUID(),
					cardInstanceId: publishedStatementId,
					answer: { kind: 'statement', value: index % 2 ? 'agree' : 'disagree' }
				})
			)
		);

		expect(results.map(({ disposition }) => disposition)).toEqual(voterIds.map(() => 'accepted'));
		const storedVersions = async () =>
			(
				await database
					.select({ voteVersion: votes.voteVersion })
					.from(votes)
					.where(inArray(votes.participantId, voterIds))
			).map(({ voteVersion }) => voteVersion);
		// Voting never touches the shared conversation counter; the sequencer numbers votes later.
		expect(await storedVersions()).toEqual(voterIds.map(() => null));
		expect(await versionOf()).toBe(before);

		expect(
			await sequenceConversationVotes(database, {
				organizationId,
				conversationId: voteConversationId
			})
		).toBe(voterIds.length);
		const versions = (await storedVersions()).map(Number).sort((a, b) => a - b);
		expect(versions).toEqual(voterIds.map((_, index) => before + index + 1));
		expect(await versionOf()).toBe(before + voterIds.length);
		const [request] = await database
			.select({ targetVoteVersion: conversationAnalysisRequests.targetVoteVersion })
			.from(conversationAnalysisRequests)
			.where(eq(conversationAnalysisRequests.conversationId, voteConversationId));
		expect(request.targetVoteVersion).toBe(before + voterIds.length);
	});

	const insertParticipantVote = async (participantId: string, voteVersion: number | null) => {
		if (!database) throw new Error('Postgres required');
		await database
			.insert(participants)
			.values({ id: participantId, organizationId, status: 'anonymous' });
		await database.insert(votes).values({
			id: crypto.randomUUID(),
			organizationId,
			conversationId: voteConversationId,
			participantId,
			statementId: publishedStatementId,
			value: 'agree',
			voteVersion,
			idempotencyKey: crypto.randomUUID()
		});
	};

	it('never makes a vote insert wait for the conversation version lock', async () => {
		if (!database) return;
		let releaseLock = () => {};
		let lockHeld = () => {};
		const held = new Promise<void>((resolve) => (lockHeld = resolve));
		const locking = database.transaction(async (tx) => {
			await lockConversationVersions(tx, organizationId, voteConversationId);
			lockHeld();
			await new Promise<void>((resolve) => (releaseLock = resolve));
		});
		await held;
		const insert = insertParticipantVote(`participant_during_lock_${suffix}`, null).then(
			() => 'inserted'
		);
		const timeout = new Promise((resolve) => setTimeout(() => resolve('blocked'), 1_000));
		try {
			expect(await Promise.race([insert, timeout])).toBe('inserted');
		} finally {
			releaseLock();
			await locking;
			await insert;
		}
	});

	it('keeps sequencing when the counter trails a stored vote version', async () => {
		if (!database) return;
		await sequenceConversationVotes(database, {
			organizationId,
			conversationId: voteConversationId
		});
		const [{ voteVersion: counter }] = await database
			.select({ voteVersion: conversations.voteVersion })
			.from(conversations)
			.where(eq(conversations.id, voteConversationId));
		// A direct writer stored counter + 1 without advancing the counter.
		await insertParticipantVote(`participant_ahead_${suffix}`, counter + 1);
		await insertParticipantVote(`participant_after_gap_${suffix}`, null);

		expect(
			await sequenceConversationVotes(database, {
				organizationId,
				conversationId: voteConversationId
			})
		).toBe(1);
		const [numbered] = await database
			.select({ voteVersion: votes.voteVersion })
			.from(votes)
			.where(eq(votes.participantId, `participant_after_gap_${suffix}`));
		expect(numbered.voteVersion).toBe(counter + 2);
	});
});
