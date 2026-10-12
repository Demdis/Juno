import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ControlDb } from '$lib/server/db/control/client';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationParticipantAttributions,
	conversations,
	organizationSources,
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
const organizationId = `org_source_summary_${suffix}`;
const conversationId = `conversation_source_summary_${suffix}`;
const sourceId = `source_summary_${suffix}`;
const secondarySourceId = `source_summary_secondary_${suffix}`;
const inactiveSourceId = `source_summary_inactive_${suffix}`;
const newParticipantId = `participant_source_summary_new_${suffix}`;
const existingParticipantId = `participant_source_summary_existing_${suffix}`;
const secondaryParticipantId = `participant_source_summary_secondary_${suffix}`;
const inactiveParticipantId = `participant_source_summary_inactive_${suffix}`;
const statementIds = [
	`statement_source_summary_1_${suffix}`,
	`statement_source_summary_2_${suffix}`
];

const clean = async () => {
	if (!database) return;
	await database.delete(votes).where(eq(votes.organizationId, organizationId));
	await database.delete(statements).where(eq(statements.organizationId, organizationId));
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
	await database.insert(participants).values([
		{ id: newParticipantId, organizationId, status: 'anonymous' },
		{ id: existingParticipantId, organizationId, status: 'anonymous' },
		{ id: secondaryParticipantId, organizationId, status: 'anonymous' },
		{ id: inactiveParticipantId, organizationId, status: 'anonymous' }
	]);
	await database.insert(conversations).values({
		id: conversationId,
		organizationId,
		slug: `source-summary-${suffix}`,
		title: 'Source summary',
		status: 'open'
	});
	await database.insert(organizationSources).values([
		{
			id: sourceId,
			organizationId,
			name: 'Existing publication',
			slug: `existing-publication-${suffix}`
		},
		{
			id: secondarySourceId,
			organizationId,
			name: 'Secondary publication',
			slug: `secondary-publication-${suffix}`
		},
		{
			id: inactiveSourceId,
			organizationId,
			name: 'No votes',
			slug: `no-votes-${suffix}`
		}
	]);
	await database.insert(conversationParticipantAttributions).values([
		{
			organizationId,
			conversationId,
			participantId: newParticipantId,
			sourceId,
			participantCreated: true
		},
		{
			organizationId,
			conversationId,
			participantId: existingParticipantId,
			sourceId,
			participantCreated: false
		},
		{
			organizationId,
			conversationId,
			participantId: secondaryParticipantId,
			sourceId: secondarySourceId,
			participantCreated: true
		},
		{
			organizationId,
			conversationId,
			participantId: inactiveParticipantId,
			sourceId: inactiveSourceId,
			participantCreated: true
		}
	]);
	await database.insert(statements).values(
		statementIds.map((id, index) => ({
			id,
			organizationId,
			conversationId,
			participantId: index === 0 ? newParticipantId : existingParticipantId,
			sourceId,
			body: `Summary statement ${index + 1}`,
			status: 'published' as const
		}))
	);
	await database.insert(votes).values([
		{
			id: `vote_source_summary_new_${suffix}`,
			organizationId,
			conversationId,
			participantId: newParticipantId,
			statementId: statementIds[0],
			value: 'agree',
			voteVersion: 1,
			idempotencyKey: `vote_source_summary_new_${suffix}`
		},
		{
			id: `vote_source_summary_existing_${suffix}`,
			organizationId,
			conversationId,
			participantId: existingParticipantId,
			statementId: statementIds[1],
			value: 'disagree',
			voteVersion: 2,
			idempotencyKey: `vote_source_summary_existing_${suffix}`
		},
		{
			id: `vote_source_summary_secondary_${suffix}`,
			organizationId,
			conversationId,
			participantId: secondaryParticipantId,
			statementId: statementIds[0],
			value: 'skip',
			voteVersion: 3,
			idempotencyKey: `vote_source_summary_secondary_${suffix}`
		}
	]);
});

afterAll(clean);

describe.skipIf(!database)('conversation source summary', () => {
	it('orders active source rows by votes and omits sources without votes', async () => {
		if (!database) return;
		const authorization = {
			user: { id: 'summary-admin', isAnonymous: false },
			require: vi.fn().mockResolvedValue(undefined),
			requireConversationPermission: vi.fn().mockResolvedValue(undefined)
		} as unknown as OrganizationAuthorization;
		const repository = createOrganizationsRepository({} as ControlDb, database, authorization);

		await expect(
			repository.listConversationSourceSummary(organizationId, conversationId)
		).resolves.toEqual([
			{
				sourceId,
				name: 'Existing publication',
				slug: `existing-publication-${suffix}`,
				status: 'active',
				arrivedParticipants: 2,
				newParticipants: 1,
				votingParticipants: 2,
				validVotes: 2,
				submittedStatements: 2
			},
			{
				sourceId: secondarySourceId,
				name: 'Secondary publication',
				slug: `secondary-publication-${suffix}`,
				status: 'active',
				arrivedParticipants: 1,
				newParticipants: 1,
				votingParticipants: 1,
				validVotes: 1,
				submittedStatements: 0
			}
		]);
		await expect(
			repository.listConversationSourceClusterSummary(organizationId, conversationId)
		).resolves.toEqual([]);
		expect(authorization.require).toHaveBeenCalledWith(organizationId, { source: ['read'] });
		expect(authorization.requireConversationPermission).toHaveBeenCalledWith(
			organizationId,
			conversationId,
			{ analysis: ['read'] }
		);
	});

	it('marks all activity as unclustered when no analysis is published', async () => {
		if (!database) return;
		const authorization = {
			user: { id: 'summary-admin', isAnonymous: false },
			require: vi.fn().mockResolvedValue(undefined),
			requireConversationPermission: vi.fn().mockResolvedValue(undefined)
		} as unknown as OrganizationAuthorization;
		const repository = createOrganizationsRepository({} as ControlDb, database, authorization);

		const activity = await repository.listConversationActivity(organizationId, conversationId);
		expect(activity.clusteringPublished).toBe(false);
		expect(activity.statementCreatedAt).toHaveLength(2);
		expect(activity.votes).toHaveLength(3);
		expect(activity.votes.every((vote) => !vote.clustered)).toBe(true);
		expect(activity.participants).toHaveLength(3);
		expect(activity.participants.every((participant) => !participant.clustered)).toBe(true);
		expect(authorization.requireConversationPermission).toHaveBeenCalledWith(
			organizationId,
			conversationId,
			{ analysis: ['read'] }
		);
	});
});
