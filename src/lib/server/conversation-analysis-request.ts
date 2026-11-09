import type { AnalysisEnvironment } from '$lib/server/analysis/config';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import { conversationAnalysisRequests, conversations } from '$lib/server/db/organization/schema';
import { and, eq, sql, type SQL } from 'drizzle-orm';
import { useLogger } from 'evlog/sveltekit';

const logAnalysis = (fields: Record<string, unknown>) => {
	try {
		useLogger().set({ analysis: fields });
	} catch {
		// Scripts and repository tests have no request-scoped evlog context.
	}
};

export const ANALYSIS_WINDOW_MS = 5_000;

export type ConversationAnalysisReason =
	'vote-window' | 'manual' | 'closure' | 'algorithm-upgrade' | 'reconcile';

export interface ConversationAnalysisRequestInput {
	organizationId: string;
	conversationId: string;
	targetInputVersion: number | SQL;
	targetVoteVersion: number | SQL;
	reason: ConversationAnalysisReason;
	desiredAlgorithmVersionId?: string;
	publicationGeneration?: number;
	requestedAt?: Date;
}

/**
 * Locks the conversation row against other counter writers so a batch's
 * `(select vote_version + 1 ...)` and `analysis_input_version + 1` subqueries see the latest
 * committed counters. Put it first in the batch. `FOR NO KEY UPDATE` does not conflict with the
 * key-share lock every vote insert takes through its foreign key, so voters never wait on it.
 */
export const lockConversationVersions = (
	database: Pick<OrganizationDb, 'select'>,
	organizationId: string,
	conversationId: string
) =>
	database
		.select({
			voteVersion: conversations.voteVersion,
			analysisInputVersion: conversations.analysisInputVersion
		})
		.from(conversations)
		.where(
			and(eq(conversations.organizationId, organizationId), eq(conversations.id, conversationId))
		)
		.for('no key update');

/**
 * Builds the one durable clustering request mutation for any analysis-relevant domain change.
 *
 * Include `mutation` in the same PostgreSQL transaction as the vote, invalidation, merge, or configuration write.
 * The conversation primary key serializes competing upserts: an idle row opens one fixed window;
 * pending/running rows retain that window and only advance their target versions. `logCommitted`
 * attaches the committed coalescing state to the request-wide evlog event. Callers then best-effort
 * schedule the new window with Hatchet when credentials are configured.
 */
export function requestConversationAnalysis(
	database: OrganizationDb,
	input: ConversationAnalysisRequestInput
) {
	const requestedAt = input.requestedAt ?? new Date();
	const candidateWindowId = crypto.randomUUID();
	const eligibleAt = new Date(requestedAt.getTime() + ANALYSIS_WINDOW_MS);

	const mutation = database
		.insert(conversationAnalysisRequests)
		.values({
			organizationId: input.organizationId,
			conversationId: input.conversationId,
			windowId: candidateWindowId,
			requestRevision: 1,
			status: 'pending',
			reason: input.reason,
			targetInputVersion: input.targetInputVersion,
			targetVoteVersion: input.targetVoteVersion,
			desiredAlgorithmVersionId: input.desiredAlgorithmVersionId ?? null,
			publicationGeneration: input.publicationGeneration ?? 0,
			eligibleAt,
			dispatchedAt: null,
			hatchetRunId: null,
			updatedAt: requestedAt
		})
		.onConflictDoUpdate({
			target: [
				conversationAnalysisRequests.organizationId,
				conversationAnalysisRequests.conversationId
			],
			set: {
				windowId: sql`case
					when ${conversationAnalysisRequests.status} = 'idle' then excluded.window_id
					else ${conversationAnalysisRequests.windowId}
				end`,
				requestRevision: sql`${conversationAnalysisRequests.requestRevision} + 1`,
				status: sql`case
					when ${conversationAnalysisRequests.status} = 'idle' then 'pending'
					else ${conversationAnalysisRequests.status}
				end`,
				reason: sql`case
					when ${conversationAnalysisRequests.status} = 'idle' then excluded.reason
					else ${conversationAnalysisRequests.reason}
				end`,
				targetInputVersion: sql`greatest(
					${conversationAnalysisRequests.targetInputVersion},
					excluded.target_input_version
				)`,
				targetVoteVersion: sql`greatest(
					${conversationAnalysisRequests.targetVoteVersion},
					excluded.target_vote_version
				)`,
				desiredAlgorithmVersionId: sql`coalesce(
					excluded.desired_algorithm_version_id,
					${conversationAnalysisRequests.desiredAlgorithmVersionId}
				)`,
				publicationGeneration: sql`greatest(
					${conversationAnalysisRequests.publicationGeneration},
					excluded.publication_generation
				)`,
				eligibleAt: sql`case
					when ${conversationAnalysisRequests.status} = 'idle' then excluded.eligible_at
					else ${conversationAnalysisRequests.eligibleAt}
				end`,
				dispatchedAt: sql`case
					when ${conversationAnalysisRequests.status} = 'idle' then null
					else ${conversationAnalysisRequests.dispatchedAt}
				end`,
				hatchetRunId: sql`case
					when ${conversationAnalysisRequests.status} = 'idle' then null
					else ${conversationAnalysisRequests.hatchetRunId}
				end`,
				updatedAt: requestedAt
			}
		});

	return {
		mutation,
		candidateWindowId,
		async logCommitted(env?: AnalysisEnvironment) {
			let request:
				| {
						windowId: string | null;
						requestRevision: number;
						status: 'idle' | 'pending' | 'dispatched' | 'processing';
						reason: ConversationAnalysisReason | null;
						targetInputVersion: number;
						targetVoteVersion: number;
						eligibleAt: Date | null;
						hatchetRunId: string | null;
				  }
				| undefined;

			try {
				[request] = await database
					.select({
						windowId: conversationAnalysisRequests.windowId,
						requestRevision: conversationAnalysisRequests.requestRevision,
						status: conversationAnalysisRequests.status,
						reason: conversationAnalysisRequests.reason,
						targetInputVersion: conversationAnalysisRequests.targetInputVersion,
						targetVoteVersion: conversationAnalysisRequests.targetVoteVersion,
						eligibleAt: conversationAnalysisRequests.eligibleAt,
						hatchetRunId: conversationAnalysisRequests.hatchetRunId
					})
					.from(conversationAnalysisRequests)
					.where(
						and(
							eq(conversationAnalysisRequests.organizationId, input.organizationId),
							eq(conversationAnalysisRequests.conversationId, input.conversationId)
						)
					)
					.limit(1);
			} catch {
				const hatchetDispatchConfigured = Boolean(env?.HATCHET_CLIENT_TOKEN);
				logAnalysis({
					action: 'clustering_requested',
					triggerReason: input.reason,
					status: 'state_read_failed',
					hatchetDispatchConfigured
				});
				return null;
			}

			const hatchetDispatchConfigured = Boolean(env?.HATCHET_CLIENT_TOKEN);
			logAnalysis({
				action: 'clustering_requested',
				triggerReason: input.reason,
				status: request?.status ?? 'state_missing',
				windowId: request?.windowId ?? null,
				requestRevision: request?.requestRevision ?? null,
				targetInputVersion: request?.targetInputVersion ?? null,
				targetVoteVersion: request?.targetVoteVersion ?? null,
				eligibleAt: request?.eligibleAt?.toISOString() ?? null,
				hatchetDispatchConfigured,
				hatchetRunId: request?.hatchetRunId ?? null
			});

			return request ?? null;
		}
	};
}
