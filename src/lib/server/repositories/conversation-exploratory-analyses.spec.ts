import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationExploratoryAnalysisRuns,
	conversationFlowCards,
	conversations,
	organizationEvents,
	organizationSources,
	organizationState,
	statements
} from '$lib/server/db/organization/schema';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import { and, eq } from 'drizzle-orm';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { createOrganizationDb } from '../db/organization/client';
import {
	createConversationExploratoryAnalysesRepository,
	ExploratoryAnalysisError
} from './conversation-exploratory-analyses';

const connectionStringFromDevVars = () => {
	try {
		for (const line of readFileSync('.dev.vars', 'utf8').split('\n')) {
			const match = line.match(/^ORGANIZATION_DATABASE_URL\s*=\s*(.*)$/);
			if (match) return match[1].trim().replace(/^['"]|['"]$/g, '');
		}
	} catch {
		return undefined;
	}
};

const connectionString = process.env.ORGANIZATION_DATABASE_URL ?? connectionStringFromDevVars();
const database = connectionString ? createOrganizationDb(connectionString) : undefined;
const rollback = new Error('rollback exploratory analysis repository transaction');

const authorization = (allow = true) =>
	({
		user: { id: 'analysis-admin', isAnonymous: false },
		requireConversationPermission: allow
			? vi.fn().mockResolvedValue(undefined)
			: vi.fn().mockRejectedValue(new Error('denied'))
	}) as unknown as OrganizationAuthorization;

const inRollbackTransaction = async (
	callback: (input: {
		database: OrganizationDb;
		organizationId: string;
		conversationId: string;
	}) => Promise<void>
) => {
	if (!database) return;
	await expect(
		database.transaction(async (transaction) => {
			const suffix = crypto.randomUUID();
			const organizationId = `org_explore_${suffix}`;
			const conversationId = `conversation_explore_${suffix}`;
			await transaction.insert(organizationState).values({ organizationId });
			await transaction.insert(conversations).values({
				id: conversationId,
				organizationId,
				slug: `explore-${suffix}`,
				title: 'Exploratory analysis conversation',
				status: 'draft',
				accessMode: 'private',
				analysisInputVersion: 12,
				voteVersion: 10
			});
			await callback({
				database: transaction as unknown as OrganizationDb,
				organizationId,
				conversationId
			});
			throw rollback;
		})
	).rejects.toBe(rollback);
};

describe.skipIf(!database)('conversation exploratory analyses repository', () => {
	it('freezes a validated configuration and appends a safe audit event', async () => {
		await inRollbackTransaction(async ({ database, organizationId, conversationId }) => {
			const sourceId = `source_${crypto.randomUUID()}`;
			const statementId = `statement_${crypto.randomUUID()}`;
			await database.insert(organizationSources).values({
				id: sourceId,
				organizationId,
				name: 'Partner',
				slug: `partner-${crypto.randomUUID()}`
			});
			await database.insert(statements).values({
				id: statementId,
				organizationId,
				conversationId,
				body: 'Important statement',
				status: 'published'
			});

			const repository = createConversationExploratoryAnalysesRepository(database, authorization());
			const run = await repository.requestRun({
				organizationId,
				conversationId,
				configuration: {
					sourceIds: [sourceId, sourceId],
					statementWeights: [{ statementId, weight: 5 }]
				}
			});

			expect(run).toMatchObject({
				status: 'pending',
				targetInputVersion: 12,
				targetVoteVersion: 10,
				configuration: {
					sourceIds: [sourceId],
					statementWeights: [{ statementId, weight: 5 }]
				}
			});
			const [event] = await database
				.select({ eventType: organizationEvents.eventType, data: organizationEvents.data })
				.from(organizationEvents)
				.where(
					and(
						eq(organizationEvents.organizationId, organizationId),
						eq(organizationEvents.subjectId, run.id)
					)
				);
			expect(event.eventType).toBe('conversation.analysis.exploratory-run-requested');
			expect(event.data).toMatchObject({
				analysisRun: { selectedSourceCount: 1, statementWeightCount: 1 }
			});
			expect(JSON.stringify(event.data)).not.toContain(sourceId);
			expect(JSON.stringify(event.data)).not.toContain(statementId);
		});
	});

	it('accepts card answer filters only for the trusted conversation cards', async () => {
		await inRollbackTransaction(async ({ database, organizationId, conversationId }) => {
			const cardId = `card_${crypto.randomUUID()}`;
			await database.insert(conversationFlowCards).values({
				id: cardId,
				organizationId,
				conversationId,
				kind: 'single-select',
				status: 'active',
				config: {
					prompt: 'Education',
					options: [
						{ value: 'high-school', label: 'High school' },
						{ value: 'university', label: 'University' },
						{ value: 'primary', label: 'Primary' }
					]
				}
			});
			const repository = createConversationExploratoryAnalysesRepository(database, authorization());

			await expect(
				repository.requestRun({
					organizationId,
					conversationId,
					configuration: { cardAnswerFilters: [{ flowCardId: cardId, values: ['doctorate'] }] }
				})
			).rejects.toMatchObject({
				code: 'card-answer-filter-invalid'
			} satisfies Partial<ExploratoryAnalysisError>);
			await expect(
				repository.requestRun({
					organizationId,
					conversationId,
					configuration: {
						cardAnswerFilters: [{ flowCardId: `card_${crypto.randomUUID()}`, values: ['x'] }]
					}
				})
			).rejects.toMatchObject({
				code: 'card-answer-filter-invalid'
			} satisfies Partial<ExploratoryAnalysisError>);

			const run = await repository.requestRun({
				organizationId,
				conversationId,
				configuration: {
					cardAnswerFilters: [{ flowCardId: cardId, values: ['university', 'high-school'] }]
				}
			});
			expect(run.configuration).toEqual({
				cardAnswerFilters: [{ flowCardId: cardId, values: ['high-school', 'university'] }]
			});
			const [event] = await database
				.select({ data: organizationEvents.data })
				.from(organizationEvents)
				.where(
					and(
						eq(organizationEvents.organizationId, organizationId),
						eq(organizationEvents.subjectId, run.id)
					)
				);
			expect(event.data).toMatchObject({ analysisRun: { cardAnswerFilterCount: 1 } });
			expect(JSON.stringify(event.data)).not.toContain('university');
		});
	});

	it('rejects empty configurations and concurrent active runs', async () => {
		await inRollbackTransaction(async ({ database, organizationId, conversationId }) => {
			const sourceId = `source_${crypto.randomUUID()}`;
			await database.insert(organizationSources).values({
				id: sourceId,
				organizationId,
				name: 'Partner',
				slug: `partner-${crypto.randomUUID()}`
			});
			const repository = createConversationExploratoryAnalysesRepository(database, authorization());
			await expect(
				repository.requestRun({ organizationId, conversationId, configuration: {} })
			).rejects.toMatchObject({
				code: 'configuration-empty'
			} satisfies Partial<ExploratoryAnalysisError>);
			await repository.requestRun({
				organizationId,
				conversationId,
				configuration: { sourceIds: [sourceId] }
			});
			await expect(
				repository.requestRun({
					organizationId,
					conversationId,
					configuration: { sourceIds: [sourceId] }
				})
			).rejects.toMatchObject({ code: 'active-run' } satisfies Partial<ExploratoryAnalysisError>);
		});
	});

	it('keeps frozen run input immutable', async () => {
		await inRollbackTransaction(async ({ database, organizationId, conversationId }) => {
			const sourceId = `source_${crypto.randomUUID()}`;
			await database.insert(organizationSources).values({
				id: sourceId,
				organizationId,
				name: 'Partner',
				slug: `partner-${crypto.randomUUID()}`
			});
			const repository = createConversationExploratoryAnalysesRepository(database, authorization());
			const run = await repository.requestRun({
				organizationId,
				conversationId,
				configuration: { sourceIds: [sourceId] }
			});
			await expect(
				database
					.update(conversationExploratoryAnalysisRuns)
					.set({ configuration: {} })
					.where(eq(conversationExploratoryAnalysisRuns.id, run.id))
			).rejects.toThrow();
		});
	});

	it('enforces report permissions at the repository boundary', async () => {
		await inRollbackTransaction(async ({ database, organizationId, conversationId }) => {
			const repository = createConversationExploratoryAnalysesRepository(
				database,
				authorization(false)
			);
			await expect(repository.listRuns(organizationId, conversationId)).rejects.toThrow('denied');
			await expect(
				repository.requestRun({
					organizationId,
					conversationId,
					configuration: { sourceIds: ['source'] }
				})
			).rejects.toThrow('denied');
		});
	});
});
