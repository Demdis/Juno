import { readFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationCardSubmissions,
	conversationParticipantAttributions,
	conversations,
	organizationSources,
	organizationState,
	participantMerges,
	participants,
	statements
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
const organizationId = `org_merge_attribution_${suffix}`;
const conflictConversationId = `conversation_merge_conflict_${suffix}`;
const fillConversationId = `conversation_merge_fill_${suffix}`;
const anonymousParticipantId = `participant_merge_anonymous_${suffix}`;
const accountParticipantId = `participant_merge_account_${suffix}`;
const memberId = `member_merge_account_${suffix}`;
const anonymousSourceId = `source_merge_anonymous_${suffix}`;
const accountSourceId = `source_merge_account_${suffix}`;
const snapshotStatementId = `statement_merge_snapshot_${suffix}`;
const snapshotSubmissionId = `submission_merge_snapshot_${suffix}`;

const clean = async () => {
	if (!database) return;
	await database
		.delete(conversationCardSubmissions)
		.where(eq(conversationCardSubmissions.organizationId, organizationId));
	await database.delete(statements).where(eq(statements.organizationId, organizationId));
	await database
		.delete(conversationParticipantAttributions)
		.where(eq(conversationParticipantAttributions.organizationId, organizationId));
	await database
		.delete(participantMerges)
		.where(eq(participantMerges.organizationId, organizationId));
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
	await database.insert(participants).values([
		{ id: anonymousParticipantId, organizationId, status: 'anonymous' },
		{ id: accountParticipantId, organizationId, memberId, status: 'active' }
	]);
	await database.insert(conversations).values([
		{
			id: conflictConversationId,
			organizationId,
			slug: `merge-conflict-${suffix}`,
			title: 'Merge conflict',
			status: 'open'
		},
		{
			id: fillConversationId,
			organizationId,
			slug: `merge-fill-${suffix}`,
			title: 'Merge fill',
			status: 'open'
		}
	]);
	await database.insert(organizationSources).values([
		{
			id: anonymousSourceId,
			organizationId,
			name: 'Anonymous source',
			slug: `anonymous-source-${suffix}`
		},
		{
			id: accountSourceId,
			organizationId,
			name: 'Account source',
			slug: `account-source-${suffix}`
		}
	]);
	await database.insert(conversationParticipantAttributions).values([
		{
			organizationId,
			conversationId: conflictConversationId,
			participantId: anonymousParticipantId,
			sourceId: anonymousSourceId,
			channel: 'anonymous-conflict'
		},
		{
			organizationId,
			conversationId: conflictConversationId,
			participantId: accountParticipantId,
			sourceId: accountSourceId,
			channel: 'account-conflict'
		},
		{
			organizationId,
			conversationId: fillConversationId,
			participantId: anonymousParticipantId,
			sourceId: anonymousSourceId,
			channel: 'anonymous-fill'
		}
	]);
	await database.insert(statements).values({
		id: snapshotStatementId,
		organizationId,
		conversationId: fillConversationId,
		participantId: anonymousParticipantId,
		sourceId: anonymousSourceId,
		channel: 'anonymous-fill',
		body: 'Historical participant statement',
		status: 'draft'
	});
	await database.insert(conversationCardSubmissions).values({
		id: snapshotSubmissionId,
		organizationId,
		conversationId: fillConversationId,
		participantId: anonymousParticipantId,
		subjectType: 'statement',
		subjectId: snapshotStatementId,
		answerFingerprint: 'historical-fingerprint',
		sourceId: anonymousSourceId,
		channel: 'anonymous-fill'
	});
});

afterAll(clean);

describe.skipIf(!database)('account merge attribution', () => {
	it('keeps account first touch, fills missing conversations, and retains immutable history', async () => {
		if (!database) return;
		const repository = createParticipantAccountLinkRepository(database);
		await expect(
			repository.linkAnonymousParticipant({
				organizationId,
				anonymousParticipantId,
				memberId
			})
		).resolves.toMatchObject({ status: 'merged', participantId: accountParticipantId });

		const attributions = await database
			.select({
				conversationId: conversationParticipantAttributions.conversationId,
				participantId: conversationParticipantAttributions.participantId,
				sourceId: conversationParticipantAttributions.sourceId,
				channel: conversationParticipantAttributions.channel
			})
			.from(conversationParticipantAttributions)
			.where(eq(conversationParticipantAttributions.organizationId, organizationId));
		expect(attributions).toEqual(
			expect.arrayContaining([
				{
					conversationId: conflictConversationId,
					participantId: accountParticipantId,
					sourceId: accountSourceId,
					channel: 'account-conflict'
				},
				{
					conversationId: conflictConversationId,
					participantId: anonymousParticipantId,
					sourceId: anonymousSourceId,
					channel: 'anonymous-conflict'
				},
				{
					conversationId: fillConversationId,
					participantId: accountParticipantId,
					sourceId: anonymousSourceId,
					channel: 'anonymous-fill'
				},
				{
					conversationId: fillConversationId,
					participantId: anonymousParticipantId,
					sourceId: anonymousSourceId,
					channel: 'anonymous-fill'
				}
			])
		);

		const [statement] = await database
			.select({
				participantId: statements.participantId,
				sourceId: statements.sourceId,
				channel: statements.channel
			})
			.from(statements)
			.where(eq(statements.id, snapshotStatementId));
		const [submission] = await database
			.select({
				participantId: conversationCardSubmissions.participantId,
				sourceId: conversationCardSubmissions.sourceId,
				channel: conversationCardSubmissions.channel
			})
			.from(conversationCardSubmissions)
			.where(eq(conversationCardSubmissions.id, snapshotSubmissionId));
		expect(statement).toEqual({
			participantId: anonymousParticipantId,
			sourceId: anonymousSourceId,
			channel: 'anonymous-fill'
		});
		expect(submission).toEqual(statement);
	});

	it('is idempotent and does not change the winning destination associations', async () => {
		if (!database) return;
		const repository = createParticipantAccountLinkRepository(database);
		await expect(
			repository.linkAnonymousParticipant({
				organizationId,
				anonymousParticipantId,
				memberId
			})
		).resolves.toEqual({ status: 'already-linked', participantId: accountParticipantId });
		const targetRows = await database
			.select({
				conversationId: conversationParticipantAttributions.conversationId,
				sourceId: conversationParticipantAttributions.sourceId,
				channel: conversationParticipantAttributions.channel
			})
			.from(conversationParticipantAttributions)
			.where(
				and(
					eq(conversationParticipantAttributions.organizationId, organizationId),
					eq(conversationParticipantAttributions.participantId, accountParticipantId)
				)
			);
		expect(targetRows).toHaveLength(2);
		expect(targetRows).toEqual(
			expect.arrayContaining([
				{
					conversationId: conflictConversationId,
					sourceId: accountSourceId,
					channel: 'account-conflict'
				},
				{
					conversationId: fillConversationId,
					sourceId: anonymousSourceId,
					channel: 'anonymous-fill'
				}
			])
		);
	});
});
