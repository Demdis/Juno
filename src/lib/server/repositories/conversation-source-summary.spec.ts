import { readFileSync } from 'node:fs';
import { eq, sql } from 'drizzle-orm';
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

	it('reconciles canonical voters, unattributed sources and frozen group membership after merges', async () => {
		if (!database) return;
		const root = `root_${suffix}`;
		const missing = `missing_${suffix}`;
		const algorithm = `algorithm_${suffix}`;
		const job = `job_${suffix}`;
		const attempt = `attempt_${suffix}`;
		const result = `result_${suffix}`;
		const incident = `incident_${suffix}`;
		const generation = Math.floor(Math.random() * 1000000000) + 1000000000;
		const repository = createOrganizationsRepository({} as ControlDb, database, {
			require: vi.fn().mockResolvedValue(undefined),
			requireConversationPermission: vi.fn().mockResolvedValue(undefined)
		} as unknown as OrganizationAuthorization);
		try {
			await database.insert(participants).values([
				{ id: root, organizationId, status: 'anonymous' },
				{ id: missing, organizationId, status: 'anonymous' }
			]);
			await database
				.update(participants)
				.set({ status: 'merged', mergedIntoId: existingParticipantId })
				.where(eq(participants.id, newParticipantId));
			await database
				.update(participants)
				.set({ status: 'merged', mergedIntoId: root })
				.where(eq(participants.id, existingParticipantId));
			// The surviving account's explicit null source must beat named-source aliases.
			await database
				.insert(conversationParticipantAttributions)
				.values({ organizationId, conversationId, participantId: root, sourceId: null });
			await database.insert(votes).values(
				[missing, inactiveParticipantId].map((participantId, index) => ({
					id: `${participantId}_vote`,
					organizationId,
					conversationId,
					participantId,
					statementId: statementIds[0],
					value: 'skip' as const,
					voteVersion: 4 + index,
					idempotencyKey: `${participantId}_vote`
				}))
			);
			await database.execute(
				sql`insert into vote_abuse_incident (id, organization_id, conversation_id, participant_id, kind, detected_at, blocked_until) values (${incident}, ${organizationId}, ${conversationId}, ${secondaryParticipantId}, 'rapid_voting', 1, 2)`
			);
			await database.execute(
				sql`insert into vote_invalidation (vote_id, organization_id, conversation_id, abuse_incident_id, reason, analysis_input_version) values (${`vote_source_summary_secondary_${suffix}`}, ${organizationId}, ${conversationId}, ${incident}, 'rapid_voting', 6)`
			);
			await database.execute(
				sql`insert into analysis_algorithm_version (id, kind, version, publication_generation, input_schema_version, output_schema_version, selection_strategy_version, worker_image_digest, configuration_sha256) values (${algorithm}, 'clustering', ${algorithm}, ${generation}, 1, 1, 'test', 'test', ${'0'.repeat(64)})`
			);
			await database.execute(
				sql`insert into analysis_job (id, organization_id, conversation_id, window_id, request_revision, analysis_input_version, source_vote_version, algorithm_version_id, publication_generation, status) values (${job}, ${organizationId}, ${conversationId}, ${job}, 1, 5, 5, ${algorithm}, ${generation}, 'succeeded')`
			);
			await database.execute(
				sql`insert into analysis_job_attempt (id, organization_id, conversation_id, job_id, attempt_number, status, fencing_token_sha256, lease_expires_at, claimed_at, heartbeat_at) values (${attempt}, ${organizationId}, ${conversationId}, ${job}, 1, 'succeeded', ${'0'.repeat(64)}, 2, 1, 1)`
			);
			for (const kind of ['result-data', 'result-manifest']) {
				await database.execute(
					sql`insert into analysis_artifact (id, organization_id, conversation_id, job_id, attempt_id, kind, object_key, schema_version, media_type, byte_size, sha256) values (${result + kind}, ${organizationId}, ${conversationId}, ${job}, ${attempt}, ${kind}, ${result + kind}, 1, 'application/json', 0, ${'0'.repeat(64)})`
				);
			}
			await database.execute(
				sql`insert into analysis_result (id, organization_id, conversation_id, job_id, attempt_id, status, analysis_input_version, source_vote_version, algorithm_version_id, publication_generation, result_artifact_id, result_manifest_artifact_id, participant_count, participants_clustered, vote_count, statement_count, cluster_count, expected_cluster_projection_count, expected_participant_projection_count, expected_statement_projection_count, expected_cluster_statement_projection_count, generated_at, validated_at, projection_verified_at) values (${result}, ${organizationId}, ${conversationId}, ${job}, ${attempt}, 'ready', 5, 5, ${algorithm}, ${generation}, ${result + 'result-data'}, ${result + 'result-manifest'}, 3, 3, 4, 2, 2, 2, 3, 0, 0, 1, 1, 1)`
			);
			for (const [clusterId, people] of [
				['A', [newParticipantId]],
				['B', [missing, secondaryParticipantId]]
			] as const) {
				await database.execute(
					sql`insert into cluster_result_cluster (organization_id, conversation_id, result_id, cluster_id, label, participant_count, center_x, center_y) values (${organizationId}, ${conversationId}, ${result}, ${clusterId}, ${clusterId}, ${people.length}, 0, 0)`
				);
				for (const person of people) {
					await database.execute(
						sql`insert into cluster_result_participant (organization_id, conversation_id, result_id, participant_id, cluster_id, x, y) values (${organizationId}, ${conversationId}, ${result}, ${person}, ${clusterId}, 0, 0)`
					);
				}
			}
			await database.execute(
				sql`insert into conversation_analysis_publication (organization_id, conversation_id, active_result_id, revision, published_at) values (${organizationId}, ${conversationId}, ${result}, 1, 1)`
			);

			const overview = await repository.findConversationBySlug(
				organizationId,
				`source-summary-${suffix}`
			);
			expect(overview).toMatchObject({ participantCount: 3, voteCount: 4 });
			const sources = await repository.listConversationSourceSummary(
				organizationId,
				conversationId
			);
			expect(sources).toEqual([
				{
					sourceId: null,
					name: null,
					slug: null,
					status: null,
					arrivedParticipants: 2,
					newParticipants: 0,
					votingParticipants: 2,
					validVotes: 3,
					submittedStatements: 0
				},
				{
					sourceId: inactiveSourceId,
					name: 'No votes',
					slug: `no-votes-${suffix}`,
					status: 'active',
					arrivedParticipants: 1,
					newParticipants: 1,
					votingParticipants: 1,
					validVotes: 1,
					submittedStatements: 0
				},
				{
					sourceId: secondarySourceId,
					name: 'Secondary publication',
					slug: `secondary-publication-${suffix}`,
					status: 'active',
					arrivedParticipants: 1,
					newParticipants: 1,
					votingParticipants: 0,
					validVotes: 0,
					submittedStatements: 0
				}
			]);
			expect(sources.reduce((total, source) => total + source.votingParticipants, 0)).toBe(
				overview?.participantCount
			);
			const groups = await repository.listConversationSourceClusterSummary(
				organizationId,
				conversationId
			);
			expect(groups).toEqual([
				{ sourceId: secondarySourceId, clusterId: 'B', participantCount: 1 },
				{ sourceId: null, clusterId: 'A', participantCount: 1 },
				{ sourceId: null, clusterId: 'B', participantCount: 1 }
			]);
			expect(groups.reduce((total, group) => total + group.participantCount, 0)).toBe(3);
			const activity = await repository.listConversationActivity(organizationId, conversationId);
			expect(activity.votes).toHaveLength(4);
			expect(activity.participants).toHaveLength(3);
			expect(activity.participants.filter((person) => person.clustered)).toHaveLength(2);
			expect(activity.votes.filter((vote) => vote.clustered)).toHaveLength(3);
			// A page that already loaded this result must not lose its group breakdown if
			// the publication pointer changes before its source queries execute.
			await database.execute(
				sql`delete from conversation_analysis_publication where organization_id = ${organizationId}`
			);
			expect(
				await repository.listConversationSourceClusterSummary(organizationId, conversationId)
			).toEqual([]);
			expect(
				await repository.listConversationSourceClusterSummary(
					organizationId,
					conversationId,
					result
				)
			).toEqual(groups);
			expect(
				await repository.listConversationSourceSummary(organizationId, conversationId, result)
			).toEqual(sources);
		} finally {
			await database.execute(
				sql`delete from conversation_analysis_publication where organization_id = ${organizationId}`
			);
			await database.execute(
				sql`delete from cluster_result_participant where organization_id = ${organizationId}`
			);
			await database.execute(
				sql`delete from cluster_result_cluster where organization_id = ${organizationId}`
			);
			await database.execute(
				sql`delete from analysis_result where organization_id = ${organizationId}`
			);
			await database.execute(
				sql`delete from analysis_artifact where organization_id = ${organizationId}`
			);
			await database.execute(
				sql`delete from analysis_job_attempt where organization_id = ${organizationId}`
			);
			await database.execute(
				sql`delete from analysis_job where organization_id = ${organizationId}`
			);
			await database.execute(sql`delete from analysis_algorithm_version where id = ${algorithm}`);
			await database.execute(
				sql`delete from vote_invalidation where organization_id = ${organizationId}`
			);
			await database.execute(
				sql`delete from vote_abuse_incident where organization_id = ${organizationId}`
			);
		}
	});
});
