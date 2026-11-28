import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { and, eq, sql } from 'drizzle-orm';
import { createOrganizationDb } from '../src/lib/server/db/organization/client';
import { requestConversationAnalysis } from '../src/lib/server/conversation-analysis-request';
import { scheduleConversationAnalysisIfNeeded } from '../src/lib/server/analysis/dispatch';
import {
	analysisJobs,
	conversationAnalysisPublications,
	conversationAnalysisRequests,
	conversations,
	participants,
	votes
} from '../src/lib/server/db/organization/schema';

const root = resolve(import.meta.dirname, '..');
const parseEnvFile = (path: string) => {
	const values: Record<string, string> = {};
	for (const line of readFileSync(path, 'utf8').split('\n')) {
		const match = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
		if (!match) continue;
		values[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
	}
	return values;
};

const env = { ...process.env, ...parseEnvFile(resolve(root, '.dev.vars')) };
if (!env.ORGANIZATION_DATABASE_URL) throw new Error('ORGANIZATION_DATABASE_URL is required');

const organizationId = 'org_demo';
const conversationId = 'conversation_demo_media';
const database = createOrganizationDb(env.ORGANIZATION_DATABASE_URL);

const [conversation] = await database
	.select({
		voteVersion: conversations.voteVersion,
		analysisInputVersion: conversations.analysisInputVersion
	})
	.from(conversations)
	.where(eq(conversations.id, conversationId))
	.limit(1);
const [existingVote] = await database
	.select({ statementId: votes.statementId, value: votes.value })
	.from(votes)
	.where(
		and(
			eq(votes.organizationId, organizationId),
			eq(votes.conversationId, conversationId),
			eq(votes.participantId, 'analysis_seed_p1')
		)
	)
	.limit(1);
if (conversation && existingVote) {
	const participantId = `analysis_live_p_${conversation.voteVersion + 1}`;
	await database
		.insert(participants)
		.values({
			id: participantId,
			organizationId,
			status: 'anonymous'
		})
		.onConflictDoNothing();
	const voteVersion = conversation.voteVersion + 1;
	const analysisInputVersion = conversation.analysisInputVersion + 1;
	await database.insert(votes).values({
		id: `analysis_live_vote_${voteVersion}`,
		organizationId,
		conversationId,
		participantId,
		statementId: existingVote.statementId,
		value: existingVote.value === 'agree' ? 'disagree' : 'agree',
		voteVersion,
		idempotencyKey: `analysis_live_${voteVersion}`
	});
	await database
		.update(conversations)
		.set({ voteVersion, analysisInputVersion })
		.where(eq(conversations.id, conversationId));
}

const [before] = await database
	.select({
		activeResultId: conversationAnalysisPublications.activeResultId,
		revision: conversationAnalysisPublications.revision
	})
	.from(conversationAnalysisPublications)
	.where(
		and(
			eq(conversationAnalysisPublications.organizationId, organizationId),
			eq(conversationAnalysisPublications.conversationId, conversationId)
		)
	)
	.limit(1);

const requestedAt = new Date(Date.now() - 6_000);
const analysisRequest = requestConversationAnalysis(database, {
	organizationId,
	conversationId,
	targetInputVersion: sql`(select ${conversations.analysisInputVersion} from ${conversations} where ${conversations.id} = ${conversationId})`,
	targetVoteVersion: sql`(select ${conversations.voteVersion} from ${conversations} where ${conversations.id} = ${conversationId})`,
	reason: 'manual',
	requestedAt
});
await analysisRequest.mutation;
const [request] = await database
	.select()
	.from(conversationAnalysisRequests)
	.where(
		and(
			eq(conversationAnalysisRequests.organizationId, organizationId),
			eq(conversationAnalysisRequests.conversationId, conversationId)
		)
	)
	.limit(1);

const dispatched = await scheduleConversationAnalysisIfNeeded(database, env, {
	organizationId,
	conversationId,
	candidateWindowId: analysisRequest.candidateWindowId,
	request: request
		? {
				windowId: request.windowId,
				requestRevision: request.requestRevision,
				status: request.status,
				reason: request.reason,
				targetInputVersion: request.targetInputVersion,
				targetVoteVersion: request.targetVoteVersion,
				eligibleAt: request.eligibleAt,
				hatchetRunId: request.hatchetRunId
			}
		: null
});

console.log(
	JSON.stringify(
		{
			before,
			windowId: dispatched?.windowId ?? request?.windowId,
			status: dispatched?.status ?? request?.status,
			hatchetRunId: dispatched?.hatchetRunId ?? request?.hatchetRunId
		},
		null,
		2
	)
);

for (let attempt = 0; attempt < 20; attempt += 1) {
	await new Promise((resolveWait) => setTimeout(resolveWait, 1_000));
	const [publication] = await database
		.select({
			activeResultId: conversationAnalysisPublications.activeResultId,
			revision: conversationAnalysisPublications.revision
		})
		.from(conversationAnalysisPublications)
		.where(
			and(
				eq(conversationAnalysisPublications.organizationId, organizationId),
				eq(conversationAnalysisPublications.conversationId, conversationId)
			)
		)
		.limit(1);
	const [job] = await database
		.select({
			id: analysisJobs.id,
			status: analysisJobs.status,
			hatchetRunId: analysisJobs.hatchetRunId,
			errorMessage: analysisJobs.errorMessage
		})
		.from(analysisJobs)
		.where(
			and(
				eq(analysisJobs.organizationId, organizationId),
				eq(analysisJobs.conversationId, conversationId)
			)
		)
		.orderBy(sql`${analysisJobs.createdAt} desc`)
		.limit(1);
	if (publication && publication.activeResultId !== before?.activeResultId) {
		const [{ count }] = await database
			.select({ count: sql<number>`count(*)` })
			.from(votes)
			.where(
				and(eq(votes.organizationId, organizationId), eq(votes.conversationId, conversationId))
			);
		console.log(JSON.stringify({ after: publication, job, voteCount: count }, null, 2));
		process.exit(0);
	}
	if (job?.status === 'failed' || job?.status === 'insufficient-data') {
		console.log(JSON.stringify({ job }, null, 2));
		process.exit(1);
	}
}

console.error('Timed out waiting for Hatchet to publish a new analysis result');
process.exit(1);
