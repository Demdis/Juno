import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { requestConversationAnalysis } from './conversation-analysis-request';
import { createOrganizationDb } from './db/organization/client';

const databases: DatabaseSync[] = [];

const createDatabase = () => {
	const sqlite = new DatabaseSync(':memory:');
	databases.push(sqlite);
	sqlite.exec(`
		create table conversation_analysis_request (
			organization_id text not null,
			conversation_id text not null,
			window_id text,
			request_revision integer not null,
			status text not null,
			reason text,
			target_input_version integer not null,
			target_vote_version integer not null,
			desired_algorithm_version_id text,
			publication_generation integer not null,
			eligible_at integer,
			dispatched_at integer,
			hatchet_run_id text,
			last_completed_input_version integer,
			last_completed_at integer,
			last_error_code text,
			last_error_message text,
			updated_at integer not null,
			primary key (organization_id, conversation_id)
		)
	`);
	return sqlite;
};

const executeMutation = (
	sqlite: DatabaseSync,
	request: ReturnType<typeof requestConversationAnalysis>
) => {
	const query = request.mutation.toSQL();
	sqlite.prepare(query.sql).run(...(query.params as SQLInputValue[]));
};

const readRequest = (sqlite: DatabaseSync) =>
	sqlite
		.prepare(
			`select window_id, request_revision, status, reason, target_input_version,
				target_vote_version, eligible_at, dispatched_at, hatchet_run_id
			from conversation_analysis_request`
		)
		.get() as {
		window_id: string;
		request_revision: number;
		status: string;
		reason: string;
		target_input_version: number;
		target_vote_version: number;
		eligible_at: number;
		dispatched_at: number | null;
		hatchet_run_id: string | null;
	};

afterEach(() => {
	for (const database of databases.splice(0)) database.close();
});

describe('requestConversationAnalysis', () => {
	it('opens one fixed window and coalesces newer target versions into it', () => {
		const sqlite = createDatabase();
		const drizzle = createOrganizationDb({} as D1Database);
		const first = requestConversationAnalysis(drizzle, {
			organizationId: 'org_1',
			conversationId: 'conversation_1',
			targetInputVersion: 11,
			targetVoteVersion: 10,
			reason: 'vote-window',
			requestedAt: new Date(1_000)
		});
		executeMutation(sqlite, first);
		const opened = readRequest(sqlite);

		expect(opened).toMatchObject({
			request_revision: 1,
			status: 'pending',
			reason: 'vote-window',
			target_input_version: 11,
			target_vote_version: 10,
			eligible_at: 6_000,
			dispatched_at: null,
			hatchet_run_id: null
		});

		const second = requestConversationAnalysis(drizzle, {
			organizationId: 'org_1',
			conversationId: 'conversation_1',
			targetInputVersion: 13,
			targetVoteVersion: 12,
			reason: 'manual',
			requestedAt: new Date(4_000)
		});
		executeMutation(sqlite, second);
		const coalesced = readRequest(sqlite);

		expect(coalesced).toMatchObject({
			window_id: opened.window_id,
			request_revision: 2,
			status: 'pending',
			reason: 'vote-window',
			target_input_version: 13,
			target_vote_version: 12,
			eligible_at: 6_000
		});
		expect(coalesced.window_id).not.toBe(second.candidateWindowId);
	});

	it('does not create another window while a dispatched request is active', () => {
		const sqlite = createDatabase();
		const drizzle = createOrganizationDb({} as D1Database);
		const first = requestConversationAnalysis(drizzle, {
			organizationId: 'org_1',
			conversationId: 'conversation_1',
			targetInputVersion: 3,
			targetVoteVersion: 3,
			reason: 'vote-window',
			requestedAt: new Date(1_000)
		});
		executeMutation(sqlite, first);
		sqlite.exec(`
			update conversation_analysis_request
			set status = 'dispatched', dispatched_at = 7000, hatchet_run_id = 'run_1'
		`);

		const newer = requestConversationAnalysis(drizzle, {
			organizationId: 'org_1',
			conversationId: 'conversation_1',
			targetInputVersion: 5,
			targetVoteVersion: 4,
			reason: 'vote-window',
			requestedAt: new Date(8_000)
		});
		executeMutation(sqlite, newer);

		expect(readRequest(sqlite)).toMatchObject({
			window_id: first.candidateWindowId,
			request_revision: 2,
			status: 'dispatched',
			target_input_version: 5,
			target_vote_version: 4,
			eligible_at: 6_000,
			dispatched_at: 7_000,
			hatchet_run_id: 'run_1'
		});
	});
});
