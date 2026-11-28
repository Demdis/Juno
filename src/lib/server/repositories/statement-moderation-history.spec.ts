import type { Auth } from '$lib/server/auth';
import { createControlDb } from '$lib/server/db/control/client';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import {
	conversations,
	organizationEvents,
	organizationState,
	participants,
	statementModerationAssessments,
	statements,
	statementTranslations,
	voteInvalidations,
	votes
} from '$lib/server/db/organization/schema';
import { createOrganizationAuthorization } from '$lib/server/organization-authorization';
import { createOrganizationEventRecord } from '$lib/server/organization-events';
import { eq, inArray, sql } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import { createOrganizationsRepository } from './organizations';

// No dotenv/dev-vars reader, default URL, connection, fixture write, or DDL at import time.
// Ordinary unit runs skip SQL unless explicitly opted in; pure guards always run.
// The complete private executor MUST opt in and require all 21 PG files with zero skips.
const validateTargets = (env: Record<string, string | undefined>) => {
	if (env.RUN_STATEMENT_MODERATION_HISTORY_TESTS !== '1') {
		throw new Error('RUN_STATEMENT_MODERATION_HISTORY_TESTS=1 is required');
	}
	const runId = env.JUNO_UNIT_RUN_ID;
	if (
		!runId ||
		!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(runId)
	) {
		throw new Error('JUNO_UNIT_RUN_ID must be a canonical lowercase UUID');
	}
	const target = (kind: 'control' | 'organization') => {
		const key = `${kind.toUpperCase()}_DATABASE_URL`;
		const value = env[key];
		const name = `juno_unit_${runId.replaceAll('-', '')}_${kind}`;
		// Never include credentials/URLs in validation failures.
		if (!value) throw new Error(`${key} must be explicit`);
		let url: URL;
		try {
			url = new URL(value);
		} catch {
			throw new Error(`${key} must be a valid PostgreSQL URL`);
		}
		if (
			!['postgres:', 'postgresql:'].includes(url.protocol) ||
			!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
			url.pathname !== `/${name}` ||
			url.search ||
			url.hash ||
			value.includes('?') ||
			value.includes('#')
		)
			throw new Error(
				`${key} must target exactly the owned loopback ${kind} database without options`
			);
		return { value, name };
	};
	return { runId, control: target('control'), organization: target('organization') };
};

const guardRunId = '12345678-1234-4234-8234-123456789abc';
const guardEnv = () => ({
	RUN_STATEMENT_MODERATION_HISTORY_TESTS: '1',
	JUNO_UNIT_RUN_ID: guardRunId,
	CONTROL_DATABASE_URL: `postgres://unit:unused@127.0.0.1/juno_unit_${guardRunId.replaceAll('-', '')}_control`,
	ORGANIZATION_DATABASE_URL: `postgres://unit:unused@127.0.0.1/juno_unit_${guardRunId.replaceAll('-', '')}_organization`
});

describe('moderation-history target validation (pure; no database)', () => {
	it('accepts only explicit owned loopback names', () => {
		expect(validateTargets(guardEnv()).runId).toBe(guardRunId);
	});
	it.each([
		'RUN_STATEMENT_MODERATION_HISTORY_TESTS',
		'JUNO_UNIT_RUN_ID',
		'CONTROL_DATABASE_URL',
		'ORGANIZATION_DATABASE_URL'
	])('fails closed when %s is absent', (key) => {
		expect(() => validateTargets({ ...guardEnv(), [key]: undefined })).toThrow();
	});
	it.each(['not-a-uuid', '../../postgres', guardRunId.toUpperCase()])(
		'rejects invalid run id %s',
		(id) => {
			expect(() => validateTargets({ ...guardEnv(), JUNO_UNIT_RUN_ID: id })).toThrow();
		}
	);
	it.each(['CONTROL_DATABASE_URL', 'ORGANIZATION_DATABASE_URL'] as const)(
		'rejects unsafe %s before any client exists',
		(key) => {
			const env = guardEnv();
			for (const value of [
				'not a URL',
				env[key].replace('127.0.0.1', 'db.example.test'),
				env[key].replace('postgres:', 'https:'),
				env[key].replace(/juno_unit_.*$/, 'juno_organization'),
				env[key].replace(guardRunId.replaceAll('-', ''), 'aaaaaaaaaaaa4aaa8aaaaaaaaaaaaaaa'),
				`${env[key]}?host=db.example.test`,
				`${env[key]}?`,
				`${env[key]}#unsafe`,
				`${env[key]}/`,
				env[key === 'CONTROL_DATABASE_URL' ? 'ORGANIZATION_DATABASE_URL' : 'CONTROL_DATABASE_URL']
			])
				expect(() => validateTargets({ ...env, [key]: value })).toThrow();
		}
	);
});

let control: ReturnType<typeof createControlDb>;
let database: ReturnType<typeof createOrganizationDb>;
const actorId = 'moderation-history-trusted-test-actor';

// Uses the real authorization and owning repository factories, not a SQL/repository mock.
// ONLY the upstream trusted role/grant identity providers are fake test inputs. This is NOT
// evidence for cookies, Better Auth sessions, request slug resolution, or actual HTTP authentication.
const repositoryFor = (
	organizationId: string,
	conversationId: string,
	role: string | null = 'moderator',
	grant?: 'viewer' | 'moderator'
) =>
	createOrganizationsRepository(
		control,
		database,
		createOrganizationAuthorization(
			{} as Auth,
			{ id: actorId, isAnonymous: false } as NonNullable<App.Locals['user']>,
			new Headers(),
			'/test-only/moderation-history',
			{
				listConversationGrants: async (id) =>
					id === organizationId && grant ? [{ conversationId, accessLevel: grant }] : []
			},
			{ getOrganizationRole: async (id) => (id === organizationId ? role : null) }
		)
	);

// Same schema-typed insert fixture pattern as the existing real-PG repository specs.
// Fresh, uniquely scoped rows in executor-owned migrated databases; never reset existing fixtures,
// never delete history/votes, never create/drop/migrate databases. Executor owns database disposal.
const fixture = async () => {
	const id = crypto.randomUUID();
	const organizationId = `moderation-history-${id}`;
	const otherOrganizationId = `moderation-history-other-${id}`;
	const conversationId = `moderation-history-conversation-${id}`;
	const otherConversationId = `moderation-history-sibling-${id}`;
	const foreignConversationId = `moderation-history-foreign-${id}`;
	const statementId = `moderation-history-statement-${id}`;
	const participantId = `moderation-history-participant-${id}`;
	await database
		.insert(organizationState)
		.values([{ organizationId }, { organizationId: otherOrganizationId }]);
	await database.insert(conversations).values([
		{
			id: conversationId,
			organizationId,
			slug: 'main',
			title: 'History test',
			status: 'open',
			pendingStatementsVisible: true
		},
		{ id: otherConversationId, organizationId, slug: 'sibling', title: 'Sibling', status: 'open' },
		{
			id: foreignConversationId,
			organizationId: otherOrganizationId,
			slug: 'foreign',
			title: 'Foreign',
			status: 'open'
		}
	]);
	await database
		.insert(participants)
		.values({ id: participantId, organizationId, status: 'anonymous' });
	await database.insert(statements).values({
		id: statementId,
		organizationId,
		conversationId,
		participantId,
		body: 'Preserve original human-authored content.',
		originalLanguage: 'en',
		status: 'draft'
	});
	await database.insert(statementTranslations).values({
		id: crypto.randomUUID(),
		organizationId,
		conversationId,
		statementId,
		language: 'cs',
		label: 'Čeština',
		body: 'Zachovat původní obsah.'
	});
	await database.insert(votes).values({
		id: crypto.randomUUID(),
		organizationId,
		conversationId,
		participantId,
		statementId,
		value: 'agree',
		voteVersion: 1,
		idempotencyKey: crypto.randomUUID()
	});
	await database.insert(statementModerationAssessments).values({
		id: crypto.randomUUID(),
		organizationId,
		conversationId,
		statementId,
		status: 'complete',
		verdict: 'flagged',
		reasons: ['test-advisory'],
		model: 'fixture-no-provider',
		confidence: 0.75,
		assessedAt: new Date('2026-01-01T00:00:00Z')
	});
	await database.insert(organizationEvents).values([
		createOrganizationEventRecord({
			organizationId,
			conversationId,
			actorType: 'participant',
			actorId: participantId,
			eventType: 'statement.submitted',
			subjectType: 'statement',
			subjectId: statementId,
			data: {
				statement: {
					body: 'Preserve original human-authored content.',
					originalLanguage: 'en',
					translationLanguages: ['cs'],
					status: 'draft'
				}
			}
		}),
		createOrganizationEventRecord({
			organizationId,
			conversationId,
			actorType: 'system',
			eventType: 'statement.moderation.assessed',
			subjectType: 'statement',
			subjectId: statementId,
			data: {
				moderationAssessment: {
					verdict: 'flagged',
					reasons: ['test-advisory'],
					confidence: 0.75,
					model: 'fixture-no-provider'
				}
			}
		})
	]);
	return {
		organizationId,
		otherOrganizationId,
		conversationId,
		otherConversationId,
		foreignConversationId,
		statementId,
		repository: repositoryFor(organizationId, conversationId),
		input: {
			organizationId,
			conversationId,
			statementId,
			decision: 'published' as const,
			rejectionType: null,
			rejectionComment: null
		}
	};
};
type Fixture = Awaited<ReturnType<typeof fixture>>;
const snapshot = async (f: Fixture) => {
	const ids = [f.organizationId, f.otherOrganizationId];
	return {
		statements: await database
			.select()
			.from(statements)
			.where(inArray(statements.organizationId, ids))
			.orderBy(statements.id),
		events: await database
			.select()
			.from(organizationEvents)
			.where(inArray(organizationEvents.organizationId, ids))
			.orderBy(organizationEvents.id),
		votes: await database
			.select()
			.from(votes)
			.where(inArray(votes.organizationId, ids))
			.orderBy(votes.id),
		invalidations: await database
			.select()
			.from(voteInvalidations)
			.where(inArray(voteInvalidations.organizationId, ids))
			.orderBy(voteInvalidations.voteId),
		translations: await database
			.select()
			.from(statementTranslations)
			.where(inArray(statementTranslations.organizationId, ids))
			.orderBy(statementTranslations.id),
		assessments: await database
			.select()
			.from(statementModerationAssessments)
			.where(inArray(statementModerationAssessments.organizationId, ids))
			.orderBy(statementModerationAssessments.id),
		participants: await database
			.select()
			.from(participants)
			.where(inArray(participants.organizationId, ids))
			.orderBy(participants.id)
	};
};

const rejection = {
	rejectionType: 'other',
	rejectionComment: 'Outside this discussion’s scope.'
};
const decisions = ['published', 'rejected'] as const;
const databaseCause = (cause: unknown): unknown =>
	cause instanceof Error && cause.cause ? databaseCause(cause.cause) : cause;

describe
	.skipIf(process.env.RUN_STATEMENT_MODERATION_HISTORY_TESTS !== '1')
	.sequential('REAL PostgreSQL owning organization repository human moderation history', () => {
		beforeAll(async () => {
			// Validate BOTH URLs and opt-in before constructing either client.
			const targets = validateTargets(process.env);
			control = createControlDb(targets.control.value);
			database = createOrganizationDb(targets.organization.value);
			// Read-only ownership attestation on BOTH connections before any fixture writes or test DDL.
			for (const [db, target] of [
				[control, targets.control],
				[database, targets.organization]
			] as const) {
				const rows = await db.execute(sql`select current_database() as name,
				shobj_description(oid, 'pg_database') as owner_comment
				from pg_database where datname = current_database()`);
				if (
					rows.length !== 1 ||
					rows[0].name !== target.name ||
					rows[0].owner_comment !== `juno-unit-owner:${targets.runId}`
				) {
					throw new Error(
						'Moderation-history database identity/ownership attestation failed; refusing writes'
					);
				}
			}
		});

		it.each(decisions)(
			'commits draft → %s with exactly one typed permanent human event, preserving content/history/votes',
			async (decision) => {
				const f = await fixture();
				const before = await snapshot(f);
				// A conversation moderator grant exercises the production scoped ACL fallback on success too.
				const repository =
					decision === 'rejected'
						? repositoryFor(f.organizationId, f.conversationId, 'participant', 'moderator')
						: f.repository;
				const result = await repository.moderateStatement({ ...f.input, decision, ...rejection });
				expect(result).toMatchObject({ id: f.statementId, eventId: expect.any(String) });
				const after = await snapshot(f); // Fresh real SQL read AFTER repository's transaction has committed.
				const row = after.statements[0];
				expect(row).toEqual({
					...before.statements[0],
					status: decision,
					rejectionType: decision === 'rejected' ? rejection.rejectionType : null,
					rejectionComment: decision === 'rejected' ? rejection.rejectionComment : null,
					moderatedByUserId: actorId,
					moderatedAt: expect.any(Date),
					updatedAt: expect.any(Date)
				});
				const added = after.events.filter(
					(event) => !before.events.some((old) => old.id === event.id)
				);
				expect(added).toHaveLength(1);
				expect(added[0]).toEqual({
					id: result!.eventId,
					organizationId: f.organizationId,
					conversationId: f.conversationId,
					actorType: 'user',
					actorId,
					subjectType: 'statement',
					subjectId: f.statementId,
					eventType:
						decision === 'published'
							? 'statement.moderation.approved'
							: 'statement.moderation.rejected',
					visibility: decision === 'published' ? 'public' : 'participant',
					retentionClass: 'permanent',
					occurredAt: row.moderatedAt,
					data: {
						statement: {
							body: before.statements[0].body,
							statusBefore: 'draft',
							statusAfter: decision,
							rejectionCommentBefore: null,
							rejectionTypeBefore: null,
							rejectionCommentAfter: row.rejectionComment,
							rejectionTypeAfter: row.rejectionType
						}
					}
				});
				expect(after.events.filter((event) => event.id !== result!.eventId)).toEqual(before.events);
				expect({ ...after, statements: before.statements, events: before.events }).toEqual(before);
			}
		);

		it.each(decisions)(
			'rejects stale/repeated decisions after %s without another event or rewrite',
			async (decision) => {
				const f = await fixture();
				await f.repository.moderateStatement({ ...f.input, decision, ...rejection });
				const before = await snapshot(f);
				expect(before.statements[0].status).toBe(decision);
				for (const retry of decisions) {
					expect(
						await f.repository.moderateStatement({ ...f.input, decision: retry, ...rejection })
					).toBeUndefined();
					expect(await snapshot(f)).toEqual(before);
				}
			}
		);

		it('denies an explicitly observed published statement, retaining prior approval/history and votes', async () => {
			const f = await fixture();
			expect(await f.repository.moderateStatement(f.input)).toBeDefined();
			const before = await snapshot(f);
			// Default/explicit draft Deny remains stale even though published Deny is supported.
			for (const expectedStatus of [undefined, 'draft'] as const) {
				expect(
					await f.repository.moderateStatement({
						...f.input,
						decision: 'rejected',
						expectedStatus,
						...rejection
					})
				).toBeUndefined();
				expect(await snapshot(f)).toEqual(before);
			}
			expect(
				await f.repository.moderateStatement({
					...f.input,
					expectedStatus: 'published'
				})
			).toBeUndefined();
			expect(await snapshot(f)).toEqual(before);
			const result = await f.repository.moderateStatement({
				...f.input,
				decision: 'rejected',
				expectedStatus: 'published',
				...rejection
			});
			expect(result).toBeDefined();
			const after = await snapshot(f);
			expect(after.statements[0]).toMatchObject({
				status: 'rejected',
				body: before.statements[0].body,
				...rejection,
				moderatedByUserId: actorId,
				moderatedAt: expect.any(Date)
			});
			const added = after.events.filter((event) => event.id === result!.eventId);
			expect(added).toHaveLength(1);
			expect(added[0]).toMatchObject({
				eventType: 'statement.moderation.rejected',
				actorId,
				organizationId: f.organizationId,
				conversationId: f.conversationId,
				visibility: 'participant',
				retentionClass: 'permanent',
				occurredAt: after.statements[0].moderatedAt,
				data: {
					statement: {
						body: before.statements[0].body,
						statusBefore: 'published',
						statusAfter: 'rejected',
						rejectionTypeBefore: before.statements[0].rejectionType,
						rejectionCommentBefore: before.statements[0].rejectionComment,
						rejectionTypeAfter: rejection.rejectionType,
						rejectionCommentAfter: rejection.rejectionComment
					}
				}
			});
			expect(after.events.filter((event) => event.id !== result!.eventId)).toEqual(before.events);
			expect({ ...after, statements: before.statements, events: before.events }).toEqual(before);
			for (const expectedStatus of ['draft', 'published'] as const) {
				for (const decision of decisions) {
					expect(
						await f.repository.moderateStatement({
							...f.input,
							decision,
							expectedStatus,
							...rejection
						})
					).toBeUndefined();
					expect(await snapshot(f)).toEqual(after);
				}
			}
		});

		it('concurrent published denials commit one event/update, not two event inserts', async () => {
			const f = await fixture();
			expect(await f.repository.moderateStatement(f.input)).toBeDefined();
			const before = await snapshot(f);
			const results = await Promise.all(
				[1, 2].map(() =>
					f.repository.moderateStatement({
						...f.input,
						decision: 'rejected',
						expectedStatus: 'published',
						...rejection
					})
				)
			);
			expect(results.filter(Boolean)).toHaveLength(1);
			const after = await snapshot(f);
			expect(after.statements[0].status).toBe('rejected');
			expect(
				after.events.filter((event) => !before.events.some((old) => old.id === event.id))
			).toHaveLength(1);
			expect(
				after.events.filter((event) => before.events.some((old) => old.id === event.id))
			).toEqual(before.events);
			expect({ ...after, statements: before.statements, events: before.events }).toEqual(before);
		});

		it.each([
			{ rejectionType: null, rejectionComment: 'Reason' },
			{ rejectionType: 'other', rejectionComment: null },
			{ rejectionType: '', rejectionComment: 'Reason' },
			{ rejectionType: 'other', rejectionComment: '' }
		])('rejects invalid denial reason %j without mutation/event', async (reason) => {
			const f = await fixture();
			const before = await snapshot(f);
			expect(
				await f.repository.moderateStatement({ ...f.input, decision: 'rejected', ...reason })
			).toBeUndefined();
			expect(await snapshot(f)).toEqual(before);
		});

		it('does not moderate an archived statement or append an event', async () => {
			const f = await fixture();
			// Setup only: archived is terminal for this method; do not invent a new product transition.
			await database
				.update(statements)
				.set({ status: 'archived' })
				.where(eq(statements.id, f.statementId));
			const before = await snapshot(f);
			for (const expectedStatus of [undefined, 'draft', 'published'] as const) {
				for (const decision of decisions) {
					expect(
						await f.repository.moderateStatement({
							...f.input,
							decision,
							expectedStatus,
							...rejection
						})
					).toBeUndefined();
					expect(await snapshot(f)).toEqual(before);
				}
			}
		});

		it('does not mutate for a missing statement, sibling conversation, or foreign organization/conversation tuple', async () => {
			const f = await fixture();
			const before = await snapshot(f);
			for (const override of [
				{ statementId: 'nonexistent-history-statement' },
				{ conversationId: f.otherConversationId },
				{ organizationId: f.otherOrganizationId, conversationId: f.foreignConversationId }
			]) {
				// Authorize the requested scope deliberately: independently test the repository SQL scoping.
				const input = { ...f.input, ...override };
				const repository = repositoryFor(input.organizationId, input.conversationId);
				expect(await repository.moderateStatement(input)).toBeUndefined();
				expect(await snapshot(f)).toEqual(before);
			}
		});

		it.each([
			'viewer',
			'nonmember',
			'scoped-viewer',
			'outside-grant',
			'foreign-organization'
		] as const)('denies %s through the real ACL without mutation/event', async (kind) => {
			const f = await fixture();
			const before = await snapshot(f);
			const repository = repositoryFor(
				kind === 'foreign-organization' ? f.otherOrganizationId : f.organizationId,
				kind === 'outside-grant' ? f.otherConversationId : f.conversationId,
				kind === 'viewer' ? 'viewer' : kind === 'nonmember' ? null : 'participant',
				kind === 'scoped-viewer'
					? 'viewer'
					: kind === 'outside-grant' || kind === 'foreign-organization'
						? 'moderator'
						: undefined
			);
			await expect(repository.moderateStatement(f.input)).rejects.toMatchObject({ status: 403 });
			expect(await snapshot(f)).toEqual(before);
		});

		it.each(decisions)(
			'rolls back the event insert when the %s statement update fails in PostgreSQL',
			async (decision) => {
				const f = await fixture();
				const before = await snapshot(f);
				const constraint = `history_fail_${crypto.randomUUID().replaceAll('-', '')}`;
				// Test-only constraint targets exactly this new row. No app hooks or mocked SQL.
				// The event insert is the first operation in the real batch; update fails with 23514.
				await database.execute(sql`alter table statement add constraint ${sql.identifier(constraint)}
			check (id <> ${sql.raw(`'${f.statementId}'`)} or status = 'draft')`);
				try {
					await expect(
						f.repository.moderateStatement({ ...f.input, decision, ...rejection })
					).rejects.toSatisfy((cause: unknown) => {
						expect(databaseCause(cause)).toMatchObject({
							code: '23514',
							constraint_name: constraint
						});
						return true;
					});
					expect(await snapshot(f)).toEqual(before);
				} finally {
					await database.execute(
						sql`alter table statement drop constraint ${sql.identifier(constraint)}`
					);
				}
				// Recovery must work: no leaked event, lock, or failed transaction poisons a subsequent call.
				expect(
					await f.repository.moderateStatement({ ...f.input, decision, ...rejection })
				).toBeDefined();
			}
		);

		it('database append-only guards reject update/delete of prior history after human moderation', async () => {
			const f = await fixture();
			expect(await f.repository.moderateStatement(f.input)).toBeDefined();
			const before = await snapshot(f);
			expect(before.events).toHaveLength(3);
			expect(before.events.map((event) => event.eventType)).toContain(
				'statement.moderation.approved'
			);
			for (const event of before.events) {
				for (const mutation of [
					() =>
						database
							.update(organizationEvents)
							.set({ data: { rewritten: true } })
							.where(eq(organizationEvents.id, event.id)),
					() => database.delete(organizationEvents).where(eq(organizationEvents.id, event.id))
				]) {
					await expect(mutation()).rejects.toSatisfy((cause: unknown) => {
						expect(databaseCause(cause)).toMatchObject({
							message: 'organization_event is append-only'
						});
						return true;
					});
					expect(await snapshot(f)).toEqual(before);
				}
			}
		});
	});
