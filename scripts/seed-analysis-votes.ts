import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { and, eq, sql } from 'drizzle-orm';
import { createOrganizationDb } from '../src/lib/server/db/organization/client';
import { requestConversationAnalysis } from '../src/lib/server/conversation-analysis-request';
import {
	conversations,
	participants,
	statements,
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
const organizationUrl = env.ORGANIZATION_DATABASE_URL;
if (!organizationUrl) throw new Error('ORGANIZATION_DATABASE_URL is required');

const organizationId = 'org_demo';
const conversationId = 'conversation_demo_media';
const patterns: Array<Array<'agree' | 'disagree' | 'skip'>> = [
	['agree', 'agree', 'agree', 'agree', 'disagree', 'disagree', 'skip', 'agree'],
	['agree', 'agree', 'agree', 'agree', 'disagree', 'disagree', 'agree', 'agree'],
	['agree', 'agree', 'skip', 'agree', 'disagree', 'disagree', 'agree', 'agree'],
	['disagree', 'disagree', 'disagree', 'disagree', 'agree', 'agree', 'agree', 'skip'],
	['disagree', 'disagree', 'disagree', 'disagree', 'agree', 'agree', 'skip', 'disagree']
];

const database = createOrganizationDb(organizationUrl);

const published = await database
	.select({ id: statements.id })
	.from(statements)
	.where(
		and(
			eq(statements.organizationId, organizationId),
			eq(statements.conversationId, conversationId),
			eq(statements.status, 'published')
		)
	)
	.orderBy(statements.position, statements.id);
if (published.length < 8) {
	throw new Error('Expected at least eight published statements on the demo conversation.');
}

const [conversation] = await database
	.select({
		voteVersion: conversations.voteVersion,
		analysisInputVersion: conversations.analysisInputVersion
	})
	.from(conversations)
	.where(
		and(eq(conversations.organizationId, organizationId), eq(conversations.id, conversationId))
	)
	.limit(1);
if (!conversation)
	throw new Error('Demo conversation is missing. Run pnpm db:seed:local:conversation.');

let voteVersion = conversation.voteVersion;
let analysisInputVersion = conversation.analysisInputVersion;
const now = new Date();

for (const [index, pattern] of patterns.entries()) {
	const participantId = `analysis_seed_p${index + 1}`;
	await database
		.insert(participants)
		.values({
			id: participantId,
			organizationId,
			status: 'anonymous'
		})
		.onConflictDoNothing();

	for (const [statementIndex, value] of pattern.entries()) {
		const statementId = published[statementIndex].id;
		const [existing] = await database
			.select({ id: votes.id })
			.from(votes)
			.where(
				and(
					eq(votes.organizationId, organizationId),
					eq(votes.conversationId, conversationId),
					eq(votes.participantId, participantId),
					eq(votes.statementId, statementId)
				)
			)
			.limit(1);
		if (existing) continue;
		voteVersion += 1;
		analysisInputVersion += 1;
		await database.insert(votes).values({
			id: `analysis_seed_vote_${participantId}_${statementId}`,
			organizationId,
			conversationId,
			participantId,
			statementId,
			value,
			voteVersion,
			idempotencyKey: `analysis_seed_${participantId}_${statementId}`,
			castAt: new Date(now.getTime() + voteVersion)
		});
	}
}

await database
	.update(conversations)
	.set({ voteVersion, analysisInputVersion })
	.where(
		and(eq(conversations.organizationId, organizationId), eq(conversations.id, conversationId))
	);

const analysisRequest = requestConversationAnalysis(database, {
	organizationId,
	conversationId,
	targetInputVersion: analysisInputVersion,
	targetVoteVersion: voteVersion,
	reason: 'vote-window',
	requestedAt: new Date(now.getTime() - 6_000)
});
await analysisRequest.mutation;

const [{ count }] = await database
	.select({ count: sql<number>`count(*)` })
	.from(votes)
	.where(and(eq(votes.organizationId, organizationId), eq(votes.conversationId, conversationId)));

console.log(
	`Seeded analysis votes for ${conversationId}: voteVersion=${voteVersion} votes=${count}`
);
