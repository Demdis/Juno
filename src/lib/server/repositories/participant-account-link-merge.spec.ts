import { readFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationAnalysisRequests,
	conversations,
	organizationState,
	participantMerges,
	participants,
	statements,
	voteInvalidations,
	votes
} from '$lib/server/db/organization/schema';
import { createParticipantAccountLinkRepository } from './participant-account-link';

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
const organizationId = `org_merge_votes_${suffix}`;
const otherOrganizationId = `org_merge_votes_other_${suffix}`;
const conversationId = `conversation_merge_votes_${suffix}`;
const anonymousParticipantId = `participant_merge_votes_anon_${suffix}`;
const accountParticipantId = `participant_merge_votes_account_${suffix}`;
const attachParticipantId = `participant_merge_votes_attach_${suffix}`;
const memberId = `member_merge_votes_${suffix}`;
const attachMemberId = `member_merge_votes_attach_${suffix}`;
const statementIds = [
	`statement_merge_votes_conflict_${suffix}`,
	`statement_merge_votes_anon_only_${suffix}`,
	`statement_merge_votes_account_only_${suffix}`
];

const clean = async () => {
	if (!database) return;
	await database
		.delete(voteInvalidations)
		.where(eq(voteInvalidations.organizationId, organizationId));
	await database.delete(votes).where(eq(votes.organizationId, organizationId));
	await database
		.delete(conversationAnalysisRequests)
		.where(eq(conversationAnalysisRequests.organizationId, organizationId));
	await database.delete(statements).where(eq(statements.organizationId, organizationId));
	await database
		.delete(participantMerges)
		.where(eq(participantMerges.organizationId, organizationId));
	await database.delete(conversations).where(eq(conversations.organizationId, organizationId));
	await database.delete(participants).where(eq(participants.organizationId, organizationId));
	await database
		.delete(organizationState)
		.where(eq(organizationState.organizationId, organizationId));
	await database
		.delete(organizationState)
		.where(eq(organizationState.organizationId, otherOrganizationId));
};

beforeAll(async () => {
	if (!database) return;
	await clean();
	await database
		.insert(organizationState)
		.values([{ organizationId }, { organizationId: otherOrganizationId }]);
	await database.insert(participants).values([
		{ id: anonymousParticipantId, organizationId, status: 'anonymous' },
		{ id: accountParticipantId, organizationId, memberId, status: 'active' },
		{ id: attachParticipantId, organizationId, status: 'anonymous' }
	]);
	await database.insert(conversations).values({
		id: conversationId,
		organizationId,
		slug: `merge-votes-${suffix}`,
		title: 'Merge votes',
		status: 'open',
		voteVersion: 4,
		analysisInputVersion: 4
	});
	await database.insert(statements).values(
		statementIds.map((id, index) => ({
			id,
			organizationId,
			conversationId,
			body: `Merge statement ${index + 1}`,
			status: 'published' as const
		}))
	);
	await database.insert(votes).values([
		{
			id: `vote_anon_conflict_${suffix}`,
			organizationId,
			conversationId,
			participantId: anonymousParticipantId,
			statementId: statementIds[0],
			value: 'agree',
			voteVersion: 1,
			idempotencyKey: `vote_anon_conflict_${suffix}`
		},
		{
			id: `vote_anon_only_${suffix}`,
			organizationId,
			conversationId,
			participantId: anonymousParticipantId,
			statementId: statementIds[1],
			value: 'disagree',
			voteVersion: 2,
			idempotencyKey: `vote_anon_only_${suffix}`
		},
		{
			id: `vote_account_conflict_${suffix}`,
			organizationId,
			conversationId,
			participantId: accountParticipantId,
			statementId: statementIds[0],
			value: 'skip',
			voteVersion: 3,
			idempotencyKey: `vote_account_conflict_${suffix}`
		},
		{
			id: `vote_account_only_${suffix}`,
			organizationId,
			conversationId,
			participantId: accountParticipantId,
			statementId: statementIds[2],
			value: 'agree',
			voteVersion: 4,
			idempotencyKey: `vote_account_only_${suffix}`
		}
	]);
});

afterAll(clean);

describe.skipIf(!database)('account merge votes and retries', () => {
	it('adopts an anonymous participant when the destination has no participant', async () => {
		if (!database) return;
		const repository = createParticipantAccountLinkRepository(database);
		await expect(
			repository.linkAnonymousParticipant({
				organizationId,
				anonymousParticipantId: attachParticipantId,
				memberId: attachMemberId
			})
		).resolves.toEqual({ status: 'attached', participantId: attachParticipantId });
		const [attached] = await database
			.select({
				status: participants.status,
				memberId: participants.memberId
			})
			.from(participants)
			.where(eq(participants.id, attachParticipantId));
		expect(attached).toEqual({ status: 'active', memberId: attachMemberId });
	});

	it('keeps destination votes, invalidates conflicts once, and is retry-safe', async () => {
		if (!database) return;
		const repository = createParticipantAccountLinkRepository(database);
		await expect(
			repository.linkAnonymousParticipant({
				organizationId,
				anonymousParticipantId,
				memberId
			})
		).resolves.toEqual({
			status: 'merged',
			participantId: accountParticipantId,
			affectedConversationIds: [conversationId]
		});

		const invalidations = await database
			.select({
				voteId: voteInvalidations.voteId,
				reason: voteInvalidations.reason,
				supersededByVoteId: voteInvalidations.supersededByVoteId
			})
			.from(voteInvalidations)
			.where(eq(voteInvalidations.organizationId, organizationId));
		expect(invalidations).toEqual([
			{
				voteId: `vote_anon_conflict_${suffix}`,
				reason: 'account_merge',
				supersededByVoteId: `vote_account_conflict_${suffix}`
			}
		]);

		const merges = await database
			.select({
				sourceParticipantId: participantMerges.sourceParticipantId,
				targetParticipantId: participantMerges.targetParticipantId
			})
			.from(participantMerges)
			.where(eq(participantMerges.organizationId, organizationId));
		expect(merges).toEqual([
			{
				sourceParticipantId: anonymousParticipantId,
				targetParticipantId: accountParticipantId
			}
		]);

		const [analysis] = await database
			.select({
				reason: conversationAnalysisRequests.reason,
				requestRevision: conversationAnalysisRequests.requestRevision
			})
			.from(conversationAnalysisRequests)
			.where(
				and(
					eq(conversationAnalysisRequests.organizationId, organizationId),
					eq(conversationAnalysisRequests.conversationId, conversationId)
				)
			);
		expect(analysis.reason).toBe('reconcile');
		const revisionAfterFirstMerge = analysis.requestRevision;

		await expect(
			repository.linkAnonymousParticipant({
				organizationId,
				anonymousParticipantId,
				memberId
			})
		).resolves.toEqual({ status: 'already-linked', participantId: accountParticipantId });

		const [invalidationCount] = await database
			.select({ voteId: voteInvalidations.voteId })
			.from(voteInvalidations)
			.where(eq(voteInvalidations.organizationId, organizationId));
		expect(invalidationCount).toBeDefined();
		const remainingInvalidations = await database
			.select({ voteId: voteInvalidations.voteId })
			.from(voteInvalidations)
			.where(eq(voteInvalidations.organizationId, organizationId));
		expect(remainingInvalidations).toHaveLength(1);
		const remainingMerges = await database
			.select({ id: participantMerges.id })
			.from(participantMerges)
			.where(eq(participantMerges.organizationId, organizationId));
		expect(remainingMerges).toHaveLength(1);
		const [analysisAfterRetry] = await database
			.select({ requestRevision: conversationAnalysisRequests.requestRevision })
			.from(conversationAnalysisRequests)
			.where(
				and(
					eq(conversationAnalysisRequests.organizationId, organizationId),
					eq(conversationAnalysisRequests.conversationId, conversationId)
				)
			);
		expect(analysisAfterRetry.requestRevision).toBe(revisionAfterFirstMerge);

		const [source] = await database
			.select({
				status: participants.status,
				mergedIntoId: participants.mergedIntoId,
				memberId: participants.memberId
			})
			.from(participants)
			.where(eq(participants.id, anonymousParticipantId));
		expect(source).toEqual({
			status: 'merged',
			mergedIntoId: accountParticipantId,
			memberId: null
		});
	});

	it('does not let the client choose another organization or delete anonymous state on failure', async () => {
		if (!database) return;
		const repository = createParticipantAccountLinkRepository(database);
		await expect(
			repository.linkAnonymousParticipant({
				organizationId: otherOrganizationId,
				anonymousParticipantId,
				memberId
			})
		).resolves.toEqual({ status: 'missing' });

		const failingDatabase = new Proxy(database, {
			get(target, property, receiver) {
				if (property === 'batch') {
					return async () => {
						throw new Error('forced merge failure');
					};
				}
				return Reflect.get(target, property, receiver);
			}
		});
		const failingRepository = createParticipantAccountLinkRepository(failingDatabase);
		const isolatedAnonymousId = `participant_merge_votes_fail_${suffix}`;
		const isolatedAccountId = `participant_merge_votes_fail_account_${suffix}`;
		const isolatedMemberId = `member_merge_votes_fail_${suffix}`;
		await database.insert(participants).values([
			{ id: isolatedAnonymousId, organizationId, status: 'anonymous' },
			{ id: isolatedAccountId, organizationId, memberId: isolatedMemberId, status: 'active' }
		]);
		await expect(
			failingRepository.linkAnonymousParticipant({
				organizationId,
				anonymousParticipantId: isolatedAnonymousId,
				memberId: isolatedMemberId
			})
		).rejects.toThrow('forced merge failure');
		const [surviving] = await database
			.select({ status: participants.status, memberId: participants.memberId })
			.from(participants)
			.where(eq(participants.id, isolatedAnonymousId));
		expect(surviving).toEqual({ status: 'anonymous', memberId: null });
	});
});
