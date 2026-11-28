import { readFileSync } from 'node:fs';
import { and, asc, eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createOrganizationDb } from './client';
import { conversationFlowCards } from './conversation-flow.schema';
import { conversationNumberSequences, conversations, statements } from './conversations.schema';
import { organizationState } from './tenancy.schema';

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
const organizationId = `org_numbering_${suffix}`;
const conversationA = `conversation_numbering_a_${suffix}`;
const conversationB = `conversation_numbering_b_${suffix}`;
const conversationC = `conversation_numbering_c_${suffix}`;
const conversationIds = [conversationA, conversationB, conversationC];

const db = () => {
	if (!database) throw new Error('Organization database is not configured.');
	return database;
};

const clean = async () => {
	if (!database) return;
	await database.delete(statements).where(eq(statements.organizationId, organizationId));
	await database
		.delete(conversationFlowCards)
		.where(eq(conversationFlowCards.organizationId, organizationId));
	await database.delete(conversations).where(eq(conversations.organizationId, organizationId));
	await database
		.delete(organizationState)
		.where(eq(organizationState.organizationId, organizationId));
};

const insertStatement = async (conversationId: string, id = crypto.randomUUID()) => {
	const [row] = await db()
		.insert(statements)
		.values({ id, organizationId, conversationId, body: `Statement ${id}` })
		.returning({ id: statements.id, number: statements.number });
	return row!;
};

const insertFlowCard = async (conversationId: string, id = crypto.randomUUID()) => {
	const [row] = await db()
		.insert(conversationFlowCards)
		.values({ id, organizationId, conversationId, kind: 'text', status: 'active', config: {} })
		.returning({ id: conversationFlowCards.id, number: conversationFlowCards.number });
	return row!;
};

const statementNumbers = async (conversationId: string) =>
	(
		await db()
			.select({ id: statements.id, number: statements.number })
			.from(statements)
			.where(
				and(
					eq(statements.organizationId, organizationId),
					eq(statements.conversationId, conversationId)
				)
			)
			.orderBy(asc(statements.number))
	).map((row) => row.number);

/** Extract the statement backfill from the migration so the test exercises the shipped SQL. */
const statementBackfillSql = () => {
	const migration = readFileSync('drizzle/organization/0021_clear_jubilee.sql', 'utf8');
	const statement = migration
		.split('--> statement-breakpoint')
		.map((part) => part.trim())
		.find((part) => part.startsWith('UPDATE "statement" AS target'));
	if (!statement) throw new Error('Statement number backfill not found in migration.');
	return statement;
};

beforeAll(async () => {
	if (!database) return;
	await clean();
	await database.insert(organizationState).values({ organizationId });
	await database.insert(conversations).values(
		conversationIds.map((id, index) => ({
			id,
			organizationId,
			slug: `numbering-${index}-${suffix}`,
			title: `Numbering ${index}`
		}))
	);
});

afterAll(clean);

describe.skipIf(!database)('conversation statement and flow-card numbering', () => {
	it('assigns independent per-conversation sequences to statements and flow cards', async () => {
		const first = await insertStatement(conversationA);
		const second = await insertStatement(conversationA);
		const otherConversation = await insertStatement(conversationB);
		const firstCard = await insertFlowCard(conversationA);
		const secondCard = await insertFlowCard(conversationA);
		const third = await insertStatement(conversationA);

		expect([first.number, second.number, third.number]).toEqual([1, 2, 3]);
		expect(otherConversation.number).toBe(1);
		expect([firstCard.number, secondCard.number]).toEqual([1, 2]);

		const sequences = await db()
			.select({
				subjectType: conversationNumberSequences.subjectType,
				lastNumber: conversationNumberSequences.lastNumber
			})
			.from(conversationNumberSequences)
			.where(
				and(
					eq(conversationNumberSequences.organizationId, organizationId),
					eq(conversationNumberSequences.conversationId, conversationA)
				)
			)
			.orderBy(asc(conversationNumberSequences.subjectType));
		expect(sequences).toEqual([
			{ subjectType: 'flow-card', lastNumber: 2 },
			{ subjectType: 'statement', lastNumber: 3 }
		]);
	});

	it('never reuses numbers after deletion and keeps numbers immutable', async () => {
		const removed = await insertStatement(conversationB);
		await db().delete(statements).where(eq(statements.id, removed.id));
		const next = await insertStatement(conversationB);
		expect(next.number).toBe(removed.number + 1);

		await expect(
			db().update(statements).set({ number: 99 }).where(eq(statements.id, next.id))
		).rejects.toThrow();
		const card = await insertFlowCard(conversationB);
		await expect(
			db()
				.update(conversationFlowCards)
				.set({ number: 99 })
				.where(eq(conversationFlowCards.id, card.id))
		).rejects.toThrow();
	});

	it('does not consume a number for idempotent upserts of an existing row', async () => {
		const existing = await insertStatement(conversationB);
		await db()
			.insert(statements)
			.values({
				id: existing.id,
				organizationId,
				conversationId: conversationB,
				body: 'Updated body'
			})
			.onConflictDoUpdate({ target: statements.id, set: { body: 'Updated body' } });
		const [reloaded] = await db()
			.select({ number: statements.number })
			.from(statements)
			.where(eq(statements.id, existing.id));
		expect(reloaded?.number).toBe(existing.number);
		expect((await insertStatement(conversationB)).number).toBe(existing.number + 1);
	});

	it('advances the sequence past explicitly numbered imports', async () => {
		await db().insert(statements).values({
			id: crypto.randomUUID(),
			organizationId,
			conversationId: conversationC,
			body: 'Imported',
			number: 40
		});
		expect((await insertStatement(conversationC)).number).toBe(41);
	});

	it('assigns unique gap-free numbers to concurrent inserts', async () => {
		const before = Math.max(0, ...(await statementNumbers(conversationA)));
		const inserted = await Promise.all(
			Array.from({ length: 12 }, () =>
				db().transaction(async (tx) => {
					const [row] = await tx
						.insert(statements)
						.values({
							id: crypto.randomUUID(),
							organizationId,
							conversationId: conversationA,
							body: 'Concurrent'
						})
						.returning({ number: statements.number });
					// Keep the transaction open briefly so inserts overlap.
					await tx.execute(sql`select pg_sleep(0.02)`);
					return row!.number;
				})
			)
		);
		expect(inserted.toSorted((left, right) => left - right)).toEqual(
			Array.from({ length: 12 }, (_, index) => before + index + 1)
		);
	});

	it('backfills existing rows by conversation, creation time, and id', async () => {
		const backfill = statementBackfillSql();
		const rollback = new Error('rollback');

		await expect(
			db().transaction(async (tx) => {
				// A temporary table shadows `statement` for this transaction only, so the shipped
				// migration SQL runs against fixture rows without touching the real table.
				await tx.execute(
					sql.raw(`create temporary table "statement" (
						id text primary key,
						organization_id text not null,
						conversation_id text not null,
						created_at bigint not null,
						number integer
					) on commit drop`)
				);
				await tx.execute(
					sql.raw(`insert into "statement" (id, organization_id, conversation_id, created_at) values
						('b', 'org', 'one', 2000),
						('c', 'org', 'one', 1000),
						('a', 'org', 'one', 1000),
						('x', 'org', 'two', 5000),
						('y', 'other', 'one', 1)`)
				);
				await tx.execute(sql.raw(backfill));
				const rows = await tx.execute(
					sql.raw(
						`select id, number from "statement" order by organization_id, conversation_id, number`
					)
				);
				expect([...rows]).toEqual([
					{ id: 'a', number: 1 },
					{ id: 'c', number: 2 },
					{ id: 'b', number: 3 },
					{ id: 'x', number: 1 },
					{ id: 'y', number: 1 }
				]);
				throw rollback;
			})
		).rejects.toBe(rollback);
	});
});
