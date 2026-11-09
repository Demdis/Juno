import {
	lockConversationVersions,
	requestConversationAnalysis
} from '$lib/server/conversation-analysis-request';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import { conversations, votes } from '$lib/server/db/organization/schema';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { log } from 'evlog';

type ConversationIds = { organizationId: string; conversationId: string };

/** Bounds how long one run holds the conversation lock, e.g. after an outage. */
export const VOTE_SEQUENCING_BATCH = 5_000;

const logFailure = (operation: string, ids: ConversationIds, error: unknown) =>
	log.error({
		voteSequencing: { operation, ...ids },
		error: error instanceof Error ? error.message : String(error)
	});

/**
 * Numbers up to `VOTE_SEQUENCING_BATCH` of a conversation's committed, unnumbered votes with
 * consecutive `vote_version`s, advances the conversation counters once and requests analysis once.
 * Votes insert without touching the conversation row, and the `FOR NO KEY UPDATE` lock taken here
 * does not block those inserts, so voters never wait on sequencing. The lock only serializes this
 * run (about once per second per conversation) with the rarer writers that bump the counters.
 * Returns the number of votes numbered.
 */
export async function sequenceConversationVotes(
	database: OrganizationDb,
	ids: ConversationIds
): Promise<number> {
	const { organizationId, conversationId } = ids;
	const requestedAt = new Date();
	return database.transaction(async (tx) => {
		const [conversation] = await lockConversationVersions(tx, organizationId, conversationId);
		if (!conversation) return 0;

		// Start after the highest stored version as well as the counter, so a counter that ever falls
		// behind the ledger cannot make every later run collide on the unique version index.
		const numbered = await tx.execute<{ count: number; max: number | null }>(sql`
			with base as (
				select greatest(
					${conversation.voteVersion}::int,
					coalesce(max(${votes.voteVersion}), 0)
				) as version
				from ${votes}
				where ${and(eq(votes.organizationId, organizationId), eq(votes.conversationId, conversationId))}
			),
			pending as (
				select ${votes.id} as id, row_number() over (order by ${votes.castAt}, ${votes.id}) as position
				from ${votes}
				where ${and(
					eq(votes.organizationId, organizationId),
					eq(votes.conversationId, conversationId),
					isNull(votes.voteVersion)
				)}
				order by ${votes.castAt}, ${votes.id}
				limit ${VOTE_SEQUENCING_BATCH}
			),
			numbered as (
				update ${votes}
				set vote_version = base.version + pending.position
				from pending, base
				where ${votes.organizationId} = ${organizationId}
					and ${votes.conversationId} = ${conversationId}
					and ${votes.id} = pending.id
				returning ${votes.voteVersion} as vote_version
			)
			select count(*)::int as count, max(vote_version)::int as max from numbered
		`);
		const { count, max } = numbered[0] ?? { count: 0, max: null };
		if (!count || max === null) return 0;

		// Each vote is one analysis input, as when votes bumped the counters themselves; the input
		// version never trails the vote version (analysis request check constraint).
		const analysisInputVersion = Math.max(conversation.analysisInputVersion + count, max);
		await tx
			.update(conversations)
			.set({ voteVersion: max, analysisInputVersion })
			.where(
				and(eq(conversations.organizationId, organizationId), eq(conversations.id, conversationId))
			);
		await tx.execute(
			requestConversationAnalysis(database, {
				organizationId,
				conversationId,
				targetInputVersion: analysisInputVersion,
				targetVoteVersion: max,
				reason: 'vote-window',
				requestedAt
			}).mutation.getSQL()
		);
		return count;
	});
}

/** Runs batches until the conversation has no unnumbered votes left. */
const sequenceAll = async (database: OrganizationDb, ids: ConversationIds) => {
	while ((await sequenceConversationVotes(database, ids)) === VOTE_SEQUENCING_BATCH);
};

/** Process-local trailing scheduler; a periodic sweep covers votes left by a crash or redeploy. */
export class VoteSequencer {
	#delayMs: number;
	#scheduled = new Map<string, Promise<void>>();

	constructor(delayMs = 1_000) {
		this.#delayMs = delayMs;
	}

	/** Returns the scheduled run so short-lived runtimes can pass it to `waitUntil`. */
	schedule(database: OrganizationDb, ids: ConversationIds) {
		const key = `${ids.organizationId}:${ids.conversationId}`;
		const existing = this.#scheduled.get(key);
		if (existing) return existing;
		const run = new Promise<void>((resolve) => {
			const timer = setTimeout(resolve, this.#delayMs);
			timer.unref?.();
		})
			.then(() => {
				// Votes accepted while this run is in flight schedule the next one.
				this.#scheduled.delete(key);
				return sequenceAll(database, ids);
			})
			.catch((error) => logFailure('schedule', ids, error));
		this.#scheduled.set(key, run);
		return run;
	}

	/** Sequences every conversation that still has unnumbered votes; logs failures, never throws. */
	async sweep(database: OrganizationDb) {
		let pending: ConversationIds[];
		try {
			pending = await database
				.selectDistinct({
					organizationId: votes.organizationId,
					conversationId: votes.conversationId
				})
				.from(votes)
				.where(isNull(votes.voteVersion));
		} catch (error) {
			return logFailure('sweep', { organizationId: '', conversationId: '' }, error);
		}
		for (const ids of pending) {
			await sequenceAll(database, ids).catch((error) => logFailure('sweep', ids, error));
		}
	}
}
