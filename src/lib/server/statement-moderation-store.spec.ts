import { readFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { afterEach, describe, expect, it } from 'vitest';
import {
	assessAndStoreStatementModeration,
	createStatementModerationService,
	mockStatementModerationProvider
} from './statement-moderation';
import { createOrganizationDb } from './db/organization/client';
import {
	conversations,
	organizationEvents,
	organizationState,
	statementModerationAssessments,
	statements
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
const organizationId = 'org_moderation_spec';
const conversationId = 'conversation_moderation_spec';

const createDatabase = async () => {
	if (!connectionString) {
		throw new Error(
			'ORGANIZATION_DATABASE_URL is required for moderation assessment tests. Start Postgres with `pnpm db:up`.'
		);
	}
	const database = createOrganizationDb(connectionString);
	await database.insert(organizationState).values({ organizationId }).onConflictDoNothing();
	await database
		.insert(conversations)
		.values({ id: conversationId, organizationId, slug: 'moderation-spec', title: 'Spec' })
		.onConflictDoNothing();
	return database;
};

const createStatement = async (database: ReturnType<typeof createOrganizationDb>, id: string) => {
	createdStatementIds.push(id);
	await database.insert(statements).values({
		id,
		organizationId,
		conversationId,
		body: 'Should we fund public transport?',
		originalLanguage: 'en',
		status: 'draft'
	});
};

// Organization events are append-only, so each run uses fresh statement ids and
// only the deletable rows are cleaned up. Event assertions filter by subject.
const createdStatementIds: string[] = [];

const resetStatements = async (database: ReturnType<typeof createOrganizationDb>) => {
	for (const id of createdStatementIds.splice(0)) {
		await database
			.delete(statementModerationAssessments)
			.where(eq(statementModerationAssessments.statementId, id));
		await database.delete(statements).where(eq(statements.id, id));
	}
};

afterEach(async () => {
	if (!connectionString) return;
	await resetStatements(createOrganizationDb(connectionString));
});

describe.skipIf(!connectionString)('assessAndStoreStatementModeration', () => {
	it('stores a complete row and assessment event on success', async () => {
		const database = await createDatabase();
		const okId = `stmt-ok-${crypto.randomUUID()}`;
		await createStatement(database, okId);
		const service = createStatementModerationService(mockStatementModerationProvider);
		await assessAndStoreStatementModeration(database, service, {
			organizationId,
			conversationId,
			statementId: okId,
			text: 'Should we fund public transport?',
			language: 'en'
		});

		const [row] = await database
			.select()
			.from(statementModerationAssessments)
			.where(eq(statementModerationAssessments.statementId, okId));
		expect(row).toMatchObject({ status: 'complete', error: null });
		expect(['ok', 'needs-review', 'flagged']).toContain(row.verdict);

		const events = await database
			.select({ eventType: organizationEvents.eventType })
			.from(organizationEvents)
			.where(eq(organizationEvents.subjectId, okId));
		expect(events.map((event) => event.eventType)).toContain('statement.moderation.assessed');
	});

	it('stores a failed row and failure event when the provider throws', async () => {
		const database = await createDatabase();
		const failedId = `stmt-failed-${crypto.randomUUID()}`;
		await createStatement(database, failedId);
		const service = createStatementModerationService({
			async assessStatement() {
				throw new Error('Typesafe request failed (429): busy');
			}
		});
		await assessAndStoreStatementModeration(database, service, {
			organizationId,
			conversationId,
			statementId: failedId,
			text: 'Should we fund public transport?',
			language: 'en'
		});

		const [row] = await database
			.select()
			.from(statementModerationAssessments)
			.where(eq(statementModerationAssessments.statementId, failedId));
		expect(row).toMatchObject({
			status: 'failed',
			verdict: null,
			model: 'unknown',
			error: 'Typesafe request failed (429): busy'
		});

		const events = await database
			.select({ eventType: organizationEvents.eventType })
			.from(organizationEvents)
			.where(eq(organizationEvents.subjectId, failedId));
		expect(events.map((event) => event.eventType)).toContain(
			'statement.moderation.assessment-failed'
		);
	});

	it('writes nothing when no provider is configured', async () => {
		const database = await createDatabase();
		const noneId = `stmt-none-${crypto.randomUUID()}`;
		await createStatement(database, noneId);
		await assessAndStoreStatementModeration(database, createStatementModerationService(), {
			organizationId,
			conversationId,
			statementId: noneId,
			text: 'Should we fund public transport?',
			language: 'en'
		});
		const rows = await database
			.select()
			.from(statementModerationAssessments)
			.where(eq(statementModerationAssessments.statementId, noneId));
		expect(rows).toHaveLength(0);
	});
});
