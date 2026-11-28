import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { afterEach, describe, expect, it } from 'vitest';
import { requestConversationAnalysis } from './conversation-analysis-request';
import { createOrganizationDb } from './db/organization/client';
import {
	conversationAnalysisRequests,
	conversations,
	organizationState
} from './db/organization/schema';

const connectionStringFromDevVars = () => {
	try {
		for (const line of readFileSync('.dev.vars', 'utf8').split('\n')) {
			const match = line.match(/^ORGANIZATION_DATABASE_URL\s*=\s*(.*)$/);
			if (!match) continue;
			return match[1].trim().replace(/^['"]|['"]$/g, '');
		}
	} catch {
		return undefined;
	}
	return undefined;
};

const connectionString = process.env.ORGANIZATION_DATABASE_URL ?? connectionStringFromDevVars();
const organizationId = 'org_analysis_spec';
const conversationId = 'conversation_analysis_spec';

const createDatabase = async () => {
	if (!connectionString) {
		throw new Error(
			'ORGANIZATION_DATABASE_URL is required for conversation analysis request tests. Start Postgres with `pnpm db:up`.'
		);
	}

	const database = createOrganizationDb(connectionString);
	await database.insert(organizationState).values({ organizationId }).onConflictDoNothing();
	await database
		.insert(conversations)
		.values({
			id: conversationId,
			organizationId,
			slug: 'analysis-spec',
			title: 'Analysis spec',
			status: 'open'
		})
		.onConflictDoNothing();
	return database;
};

const resetRequest = async (database: ReturnType<typeof createOrganizationDb>) => {
	await database
		.delete(conversationAnalysisRequests)
		.where(eq(conversationAnalysisRequests.conversationId, conversationId));
};

afterEach(async () => {
	if (!connectionString) return;
	await resetRequest(createOrganizationDb(connectionString));
});

describe.skipIf(!connectionString)('requestConversationAnalysis', () => {
	it('opens one fixed window and coalesces newer target versions into it', async () => {
		const database = await createDatabase();
		await resetRequest(database);
		const first = requestConversationAnalysis(database, {
			organizationId,
			conversationId,
			targetInputVersion: 11,
			targetVoteVersion: 10,
			reason: 'vote-window',
			requestedAt: new Date(1_000)
		});
		await first.mutation;
		const [opened] = await database
			.select()
			.from(conversationAnalysisRequests)
			.where(eq(conversationAnalysisRequests.conversationId, conversationId));

		expect(opened).toMatchObject({
			requestRevision: 1,
			status: 'pending',
			reason: 'vote-window',
			targetInputVersion: 11,
			targetVoteVersion: 10,
			eligibleAt: new Date(6_000),
			dispatchedAt: null,
			hatchetRunId: null
		});

		const second = requestConversationAnalysis(database, {
			organizationId,
			conversationId,
			targetInputVersion: 13,
			targetVoteVersion: 12,
			reason: 'manual',
			requestedAt: new Date(4_000)
		});
		await second.mutation;
		const [coalesced] = await database
			.select()
			.from(conversationAnalysisRequests)
			.where(eq(conversationAnalysisRequests.conversationId, conversationId));

		expect(coalesced).toMatchObject({
			windowId: opened.windowId,
			requestRevision: 2,
			status: 'pending',
			reason: 'vote-window',
			targetInputVersion: 13,
			targetVoteVersion: 12,
			eligibleAt: new Date(6_000)
		});
		expect(coalesced.windowId).not.toBe(second.candidateWindowId);
	});

	it('does not create another window while a dispatched request is active', async () => {
		const database = await createDatabase();
		await resetRequest(database);
		const first = requestConversationAnalysis(database, {
			organizationId,
			conversationId,
			targetInputVersion: 3,
			targetVoteVersion: 3,
			reason: 'vote-window',
			requestedAt: new Date(1_000)
		});
		await first.mutation;
		await database
			.update(conversationAnalysisRequests)
			.set({
				status: 'dispatched',
				dispatchedAt: new Date(7_000),
				hatchetRunId: 'run_1'
			})
			.where(eq(conversationAnalysisRequests.conversationId, conversationId));

		const newer = requestConversationAnalysis(database, {
			organizationId,
			conversationId,
			targetInputVersion: 5,
			targetVoteVersion: 4,
			reason: 'vote-window',
			requestedAt: new Date(8_000)
		});
		await newer.mutation;
		const [current] = await database
			.select()
			.from(conversationAnalysisRequests)
			.where(eq(conversationAnalysisRequests.conversationId, conversationId));

		expect(current).toMatchObject({
			windowId: first.candidateWindowId,
			requestRevision: 2,
			status: 'dispatched',
			targetInputVersion: 5,
			targetVoteVersion: 4,
			eligibleAt: new Date(6_000),
			dispatchedAt: new Date(7_000),
			hatchetRunId: 'run_1'
		});
	});
});
