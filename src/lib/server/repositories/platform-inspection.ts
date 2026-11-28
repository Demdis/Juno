import type { ControlDb } from '$lib/server/db/control/client';
import { member, organization, user } from '$lib/server/db/control/schema';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversations,
	conversationAmbassadorAssignments,
	conversationAnalysisPublications,
	clusterResultClusters,
	organizationSources
} from '$lib/server/db/organization/schema';
import { and, asc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { conversationParticipationCtes } from './conversation-participation';

export const inspectionInput = z
	.object({
		resource: z.enum([
			'organizations',
			'users',
			'members',
			'conversations',
			'clusters',
			'votes',
			'sources',
			'ambassadors',
			'diagnostics'
		]),
		organizationSlug: z.string().min(1).max(200).optional(),
		conversationSlug: z.string().min(1).max(200).optional(),
		userId: z.string().min(1).max(200).optional(),
		limit: z.number().int().min(1).max(100).default(50),
		offset: z.number().int().min(0).max(10000).default(0)
	})
	.strict()
	.superRefine((input, context) => {
		if (!['organizations', 'users'].includes(input.resource) && !input.organizationSlug) {
			context.addIssue({ code: 'custom', message: 'organizationSlug is required' });
		}
		if (
			['clusters', 'votes', 'ambassadors', 'diagnostics'].includes(input.resource) &&
			!input.conversationSlug
		) {
			context.addIssue({ code: 'custom', message: 'conversationSlug is required' });
		}
	});

/** Platform-only projections. Never return identities linked to answers or credential tables. */
export const createPlatformInspectionRepository = (
	control: ControlDb,
	organizationDatabase: OrganizationDb,
	requireAdministrator: () => void
) => ({
	async inspect(value: unknown) {
		requireAdministrator();
		const input = inspectionInput.parse(value);
		const { resource, limit, offset } = input;
		const page = (rows: unknown[]) => ({
			rows,
			limit,
			offset,
			nextOffset: rows.length === limit && offset + limit <= 10000 ? offset + limit : null
		});
		const resolved = await control.transaction(
			async (db) => {
				await db.execute(sql`set local statement_timeout = '5s'`);
				if (resource === 'organizations') {
					return {
						result: page(
							await db
								.select({
									id: organization.id,
									slug: organization.slug,
									name: sql<string>`left(${organization.name}, 300)`,
									createdAt: organization.createdAt
								})
								.from(organization)
								.where(
									input.organizationSlug ? eq(organization.slug, input.organizationSlug) : undefined
								)
								.orderBy(asc(organization.id))
								.limit(limit)
								.offset(offset)
						)
					};
				}
				if (resource === 'users') {
					return {
						result: page(
							await db
								.select({
									id: user.id,
									role: user.role,
									isAnonymous: user.isAnonymous,
									banned: user.banned,
									emailVerified: user.emailVerified,
									createdAt: user.createdAt
								})
								.from(user)
								.where(input.userId ? eq(user.id, input.userId) : undefined)
								.orderBy(asc(user.id))
								.limit(limit)
								.offset(offset)
						)
					};
				}
				const [tenant] = await db
					.select({ id: organization.id })
					.from(organization)
					.where(eq(organization.slug, input.organizationSlug!))
					.limit(1);
				if (!tenant) return { result: { code: 'organization_not_found' } };
				if (resource === 'members') {
					return {
						result: page(
							await db
								.select({
									id: member.id,
									userId: member.userId,
									role: member.role,
									createdAt: member.createdAt
								})
								.from(member)
								.where(
									and(
										eq(member.organizationId, tenant.id),
										input.userId ? eq(member.userId, input.userId) : undefined
									)
								)
								.orderBy(asc(member.id))
								.limit(limit)
								.offset(offset)
						)
					};
				}
				return { organizationId: tenant.id };
			},
			{ accessMode: 'read only' }
		);
		if ('result' in resolved) return resolved.result;
		const organizationId = resolved.organizationId;
		return organizationDatabase.transaction(
			async (db) => {
				await db.execute(sql`set local statement_timeout = '5s'`);
				if (resource === 'conversations') {
					return page(
						await db
							.select({
								id: conversations.id,
								slug: conversations.slug,
								title: sql<string>`left(${conversations.title}, 300)`,
								status: conversations.status,
								voteVersion: conversations.voteVersion,
								analysisInputVersion: conversations.analysisInputVersion
							})
							.from(conversations)
							.where(
								and(
									eq(conversations.organizationId, organizationId),
									input.conversationSlug
										? eq(conversations.slug, input.conversationSlug)
										: undefined
								)
							)
							.orderBy(asc(conversations.id))
							.limit(limit)
							.offset(offset)
					);
				}
				if (resource === 'sources') {
					return page(
						await db
							.select({
								id: organizationSources.id,
								slug: organizationSources.slug,
								name: sql<string>`left(${organizationSources.name}, 300)`,
								status: organizationSources.status
							})
							.from(organizationSources)
							.where(eq(organizationSources.organizationId, organizationId))
							.orderBy(asc(organizationSources.id))
							.limit(limit)
							.offset(offset)
					);
				}
				const [conversation] = await db
					.select({
						id: conversations.id,
						voteVersion: conversations.voteVersion,
						analysisInputVersion: conversations.analysisInputVersion
					})
					.from(conversations)
					.where(
						and(
							eq(conversations.organizationId, organizationId),
							eq(conversations.slug, input.conversationSlug!)
						)
					)
					.limit(1);
				if (!conversation) return { code: 'conversation_not_found' };
				const conversationId = conversation.id;
				if (resource === 'ambassadors') {
					const a = conversationAmbassadorAssignments;
					return page(
						await db
							.select({
								id: a.id,
								memberId: a.memberId,
								sourceId: a.sourceId,
								status: a.status,
								acceptedAt: a.acceptedAt,
								revokedAt: a.revokedAt
							})
							.from(a)
							.where(
								and(eq(a.organizationId, organizationId), eq(a.conversationId, conversationId))
							)
							.orderBy(asc(a.id))
							.limit(limit)
							.offset(offset)
					);
				}
				if (resource === 'clusters') {
					const c = clusterResultClusters;
					const p = conversationAnalysisPublications;
					return page(
						await db
							.select({
								resultId: c.resultId,
								clusterId: c.clusterId,
								participantCount: c.participantCount,
								publishedAt: p.publishedAt
							})
							.from(c)
							.innerJoin(
								p,
								and(
									eq(p.organizationId, c.organizationId),
									eq(p.conversationId, c.conversationId),
									eq(p.activeResultId, c.resultId)
								)
							)
							.where(
								and(eq(c.organizationId, organizationId), eq(c.conversationId, conversationId))
							)
							.orderBy(asc(c.clusterId))
							.limit(limit)
							.offset(offset)
					);
				}
				if (resource === 'votes') {
					// Counts only: even a platform administrator must not get a person's answers via MCP.
					return page(
						await db.execute(sql`
					select v.statement_id, count(*)::int as ledger_votes,
						count(*) filter (where i.vote_id is null)::int as valid_votes,
						count(*) filter (where i.vote_id is not null)::int as invalidated_votes
					from vote v left join vote_invalidation i on i.vote_id = v.id
					where v.organization_id = ${organizationId} and v.conversation_id = ${conversationId}
					group by v.statement_id order by v.statement_id limit ${limit} offset ${offset}
				`)
					);
				}
				const [publication] = await db.execute(sql`
				select p.active_result_id, p.revision, p.published_at, r.generated_at,
					r.analysis_input_version, r.source_vote_version, r.participant_count,
					r.participants_clustered, r.vote_count, r.cluster_count
				from conversation_analysis_publication p join analysis_result r
					on r.organization_id = p.organization_id and r.conversation_id = p.conversation_id and r.id = p.active_result_id
				where p.organization_id = ${organizationId} and p.conversation_id = ${conversationId}
			`);
				const [current] = await db.execute(sql`
				${conversationParticipationCtes(organizationId, conversationId)}
				select count(*)::int as ledger_votes,
					count(*) filter (where not invalidated)::int as valid_votes,
					count(*) filter (where invalidated)::int as invalidated_votes,
					(select count(distinct canonical_id)::int from valid_votes) as valid_voters,
					max(cast_at) filter (where not invalidated) as last_valid_vote_at
				from conversation_votes
			`);
				const attribution = await db.execute(sql`
				${conversationParticipationCtes(organizationId, conversationId)}
				select a.source_id, (a.participant_id is not null) as has_first_touch,
					count(distinct v.canonical_id)::int as valid_voters,
					count(distinct c.participant_id)::int as published_members,
					count(distinct v.canonical_id) filter (where c.participant_id is not null)::int as currently_clustered_voters,
					count(distinct v.canonical_id) filter (where c.participant_id is null)::int as currently_unclustered_voters
				from conversation_people people
				left join valid_votes v on v.canonical_id = people.canonical_id
				left join published_participants c on c.canonical_id = people.canonical_id
				left join first_touch a on a.canonical_id = people.canonical_id
				where v.id is not null or c.participant_id is not null
				group by a.source_id, (a.participant_id is not null)
				order by a.source_id nulls first, has_first_touch limit ${limit} offset ${offset}
			`);
				const request = await db.execute(sql`
				select target_input_version, target_vote_version, status, eligible_at, updated_at
				from conversation_analysis_request where organization_id = ${organizationId} and conversation_id = ${conversationId}
			`);
				const jobs = await db.execute(sql`
				select id, purpose, status, analysis_input_version, source_vote_version, created_at, completed_at
				from analysis_job where organization_id = ${organizationId} and conversation_id = ${conversationId}
				order by created_at desc, id desc limit 5
			`);
				return {
					conversation,
					current,
					canonicalPublication: publication ?? null,
					request: request[0] ?? null,
					recentJobs: jobs,
					firstTouch: page(attribution),
					notes: [
						'Current voters have at least one non-invalidated vote, including skip. Canonical publication counts describe its frozen input, not current votes.',
						'Current voters resolve full participant merge chains, using the same canonical identities and surviving-account first-touch attribution as administration. Published members retain frozen publication cardinality; currently clustered voters count distinct current canonical identities in that publication.',
						'Cluster membership uses only the active canonical result. Null source with has_first_touch=true means unattributed first entry; false means no attribution row.',
						'First touch is not all source provenance. Saved reports and exploratory analyses have separate publications and cohorts.'
					]
				};
			},
			{ accessMode: 'read only', isolationLevel: 'repeatable read' }
		);
	}
});
