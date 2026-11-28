import { hashConversationReportConfiguration } from '$lib/server/conversation-report-configuration';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationAnalysisRequests,
	conversationExploratoryAnalysisRuns,
	conversationFlowCards,
	conversationReportPublications,
	conversationReportAnalysisRequests,
	conversationReportRevisions,
	conversationReports,
	conversations,
	organizationEvents,
	organizationSources,
	organizationState,
	statements
} from '$lib/server/db/organization/schema';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import { and, asc, eq } from 'drizzle-orm';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { createOrganizationDb } from '../db/organization/client';
import { createConversationReportsRepository } from './conversation-reports';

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
const rollback = new Error('rollback report repository transaction');

const authorization = (allow = true) =>
	({
		user: { id: 'report-admin', isAnonymous: false },
		requireConversationPermission: allow
			? vi.fn().mockResolvedValue(undefined)
			: vi.fn().mockRejectedValue(new Error('denied'))
	}) as unknown as OrganizationAuthorization;

const inRollbackTransaction = async (
	callback: (input: {
		database: OrganizationDb;
		organizationId: string;
		conversationId: string;
		conversationSlug: string;
	}) => Promise<void>
) => {
	if (!database) return;
	await expect(
		database.transaction(async (transaction) => {
			const suffix = crypto.randomUUID();
			const organizationId = `org_report_repo_${suffix}`;
			const conversationId = `conversation_report_repo_${suffix}`;
			const conversationSlug = `report-repo-${suffix}`;
			await transaction.insert(organizationState).values({ organizationId });
			await transaction.insert(conversations).values({
				id: conversationId,
				organizationId,
				slug: conversationSlug,
				title: 'Report conversation',
				status: 'draft',
				accessMode: 'private'
			});
			await callback({
				database: transaction as unknown as OrganizationDb,
				organizationId,
				conversationId,
				conversationSlug
			});
			throw rollback;
		})
	).rejects.toBe(rollback);
};

describe.skipIf(!database)('conversation reports repository', () => {
	it('saves only a scoped successful run, copies frozen configuration, and queues a separate report-purpose request', async () => {
		await inRollbackTransaction(async ({ database, organizationId, conversationId }) => {
			const repository = createConversationReportsRepository(database, authorization());
			const runId = crypto.randomUUID();
			const configuration = { statementWeights: [{ statementId: 'frozen-statement', weight: 3 }] };
			await database.insert(conversationExploratoryAnalysisRuns).values({
				id: runId,
				organizationId,
				conversationId,
				requestedByUserId: 'other-analyst',
				configuration,
				configurationSchemaVersion: 1,
				configurationSha256: await hashConversationReportConfiguration(configuration),
				targetInputVersion: 0,
				targetVoteVersion: 0,
				publicationGeneration: 0,
				status: 'succeeded',
				completedAt: new Date(),
				expiresAt: new Date(Date.now() + 86400000)
			});
			await expect(
				repository.createReportFromExploratoryRun({
					organizationId,
					conversationId: 'another-conversation',
					runId
				})
			).rejects.toMatchObject({ code: 'not-found' });
			const report = await repository.createReportFromExploratoryRun({
				organizationId,
				conversationId,
				runId,
				name: 'Inspected analysis',
				visibility: 'private'
			});
			expect(report).toMatchObject({
				name: 'Inspected analysis',
				visibility: 'private',
				configuration,
				configurationRevision: 1,
				outputCardIds: []
			});
			const [revision] = await database
				.select()
				.from(conversationReportRevisions)
				.where(eq(conversationReportRevisions.reportId, report.id));
			expect(revision.configuration).toEqual(configuration);
			const [request] = await database
				.select()
				.from(conversationReportAnalysisRequests)
				.where(eq(conversationReportAnalysisRequests.reportId, report.id));
			expect(request).toMatchObject({ targetConfigurationRevision: 1, status: 'pending' });
			expect(
				await database
					.select()
					.from(conversationReportPublications)
					.where(eq(conversationReportPublications.reportId, report.id))
			).toEqual([]);
			const [event] = await database
				.select()
				.from(organizationEvents)
				.where(eq(organizationEvents.subjectId, report.id));
			expect(JSON.stringify(event.data)).not.toContain(report.name);
			expect(JSON.stringify(event.data)).not.toContain('frozen-statement');
			expect(
				await database
					.select()
					.from(conversationAnalysisRequests)
					.where(eq(conversationAnalysisRequests.conversationId, conversationId))
			).toEqual([]);
		});
	});

	it('retains legacy notes, stable locator, revision and sibling report on presentation edits; rejects stale and foreign writes', async () => {
		await inRollbackTransaction(async ({ database, organizationId, conversationId }) => {
			const repository = createConversationReportsRepository(database, authorization());
			const original = await repository.createReport({
				organizationId,
				conversationId,
				internalNote: 'Private legacy note'
			});
			const sibling = await repository.createReport({
				organizationId,
				conversationId,
				name: 'Sibling'
			});
			const cardId = crypto.randomUUID();
			await database.insert(conversationFlowCards).values({
				id: cardId,
				organizationId,
				conversationId,
				kind: 'agreement',
				status: 'active',
				config: {}
			});
			const edited = await repository.updateReportPresentation({
				organizationId,
				conversationId,
				reportId: original.id,
				name: 'Named report',
				visibility: 'private',
				outputCardIds: [cardId],
				expectedUpdatedAt: original.updatedAt
			});
			expect(edited).toMatchObject({
				name: 'Named report',
				internalNote: 'Private legacy note',
				locator: original.locator,
				configurationRevision: 1,
				configuration: {},
				outputCardIds: [cardId]
			});
			expect(await repository.getReport(organizationId, conversationId, sibling.id)).toEqual(
				sibling
			);
			const eventCount = (
				await database
					.select()
					.from(organizationEvents)
					.where(eq(organizationEvents.subjectId, original.id))
			).length;
			await expect(
				repository.updateReportPresentation({
					organizationId,
					conversationId,
					reportId: original.id,
					name: 'Stale',
					visibility: 'public',
					expectedUpdatedAt: original.updatedAt
				})
			).rejects.toMatchObject({ code: 'stale' });
			await expect(
				repository.updateReportPresentation({
					organizationId,
					conversationId: 'foreign',
					reportId: original.id,
					name: 'Foreign',
					visibility: 'public',
					expectedUpdatedAt: edited.updatedAt
				})
			).rejects.toMatchObject({ code: 'not-found' });
			expect(
				(
					await database
						.select()
						.from(organizationEvents)
						.where(eq(organizationEvents.subjectId, original.id))
				).length
			).toBe(eventCount);
			expect(await repository.getReport(organizationId, conversationId, original.id)).toEqual(
				edited
			);
			expect(
				await database
					.select()
					.from(conversationReportAnalysisRequests)
					.where(eq(conversationReportAnalysisRequests.reportId, original.id))
			).toEqual([]);
		});
	});

	it('rolls back report, revision and event when the enclosing transaction aborts', async () => {
		await inRollbackTransaction(async ({ database, organizationId, conversationId }) => {
			const repository = createConversationReportsRepository(database, authorization());
			// A nested transaction/savepoint abort must leave no partial durable report behind.
			const before = await repository.listReports(organizationId, conversationId);
			const sentinel = new Error('abort before commit');
			await expect(
				database.transaction(async (transaction) => {
					const nested = createConversationReportsRepository(
						transaction as unknown as OrganizationDb,
						authorization()
					);
					await nested.createReport({ organizationId, conversationId, name: 'Rolled back' });
					throw sentinel;
				})
			).rejects.toBe(sentinel);
			expect(await repository.listReports(organizationId, conversationId)).toEqual(before);
			expect(
				await database
					.select()
					.from(conversationReportRevisions)
					.where(eq(conversationReportRevisions.conversationId, conversationId))
			).toEqual([]);
			expect(
				await database
					.select()
					.from(organizationEvents)
					.where(eq(organizationEvents.conversationId, conversationId))
			).toEqual([]);
		});
	});

	it('rejects malformed locators at the database boundary', async () => {
		await inRollbackTransaction(async ({ database, organizationId, conversationId }) => {
			await expect(
				database.insert(conversationReports).values({
					id: crypto.randomUUID(),
					organizationId,
					conversationId,
					locator: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
					createdByUserId: 'report-admin',
					updatedByUserId: 'report-admin'
				})
			).rejects.toThrow();
		});
	});

	it('creates a public canonical alias with server-owned configuration and an audit event', async () => {
		await inRollbackTransaction(async ({ database, organizationId, conversationId }) => {
			const repository = createConversationReportsRepository(database, authorization());
			const report = await repository.createReport({
				organizationId,
				conversationId,
				internalNote: '  Board review  '
			});

			expect(report).toMatchObject({
				organizationId,
				conversationId,
				visibility: 'public',
				internalNote: 'Board review',
				configuration: {},
				configurationSchemaVersion: 1
			});
			expect(report.locator).toHaveLength(36);
			const [event] = await database
				.select({ eventType: organizationEvents.eventType, data: organizationEvents.data })
				.from(organizationEvents)
				.where(
					and(
						eq(organizationEvents.organizationId, organizationId),
						eq(organizationEvents.subjectId, report.id)
					)
				);
			expect(event.eventType).toBe('conversation.report.created');
			expect(JSON.stringify(event.data)).not.toContain(report.locator);
			expect(JSON.stringify(event.data)).not.toContain('Board review');
		});
	});

	it('creates immutable configuration revisions and queues custom analysis', async () => {
		await inRollbackTransaction(async ({ database, organizationId, conversationId }) => {
			const repository = createConversationReportsRepository(database, authorization());
			const created = await repository.createReport({ organizationId, conversationId });
			const sourceId = `source_${crypto.randomUUID()}`;
			const statementId = `statement_${crypto.randomUUID()}`;
			await database.insert(organizationSources).values({
				id: sourceId,
				organizationId,
				name: 'Partner source',
				slug: `partner-${crypto.randomUUID()}`
			});
			await database.insert(statements).values({
				id: statementId,
				organizationId,
				conversationId,
				body: 'Weighted statement',
				status: 'published'
			});

			const configured = await repository.updateReportConfiguration({
				organizationId,
				conversationId,
				reportId: created.id,
				configuration: {
					sourceIds: [sourceId],
					statementWeights: [{ statementId, weight: 3 }]
				},
				expectedUpdatedAt: created.updatedAt
			});
			expect(configured).toMatchObject({
				configurationRevision: 2,
				renderMode: 'custom',
				isRefreshing: true,
				configuration: {
					sourceIds: [sourceId],
					statementWeights: [{ statementId, weight: 3 }]
				}
			});
			const revisions = await database
				.select()
				.from(conversationReportRevisions)
				.where(eq(conversationReportRevisions.reportId, created.id))
				.orderBy(asc(conversationReportRevisions.revision));
			expect(revisions.map(({ revision }) => revision)).toEqual([1, 2]);
			const [request] = await database
				.select()
				.from(conversationReportAnalysisRequests)
				.where(eq(conversationReportAnalysisRequests.reportId, created.id));
			expect(request).toMatchObject({
				status: 'pending',
				reason: 'config-edit',
				targetConfigurationRevision: 2
			});
			await database
				.update(conversationReportAnalysisRequests)
				.set({
					windowId: null,
					status: 'idle',
					reason: null,
					eligibleAt: null,
					dispatchedAt: null,
					hatchetRunId: null
				})
				.where(eq(conversationReportAnalysisRequests.reportId, created.id));
			const dirtyAt = new Date();
			await database.insert(conversationAnalysisRequests).values({
				organizationId,
				conversationId,
				windowId: crypto.randomUUID(),
				requestRevision: 1,
				status: 'pending',
				reason: 'vote-window',
				targetInputVersion: 1,
				targetVoteVersion: 1,
				publicationGeneration: 1,
				eligibleAt: dirtyAt,
				updatedAt: dirtyAt
			});
			const [refreshed] = await database
				.select()
				.from(conversationReportAnalysisRequests)
				.where(eq(conversationReportAnalysisRequests.reportId, created.id));
			expect(refreshed).toMatchObject({
				status: 'pending',
				reason: 'vote-window',
				targetInputVersion: 1,
				targetVoteVersion: 1
			});
			expect(refreshed.eligibleAt!.getTime()).toBeGreaterThanOrEqual(dirtyAt.getTime() + 59_000);
			const events = await database
				.select({ eventType: organizationEvents.eventType, data: organizationEvents.data })
				.from(organizationEvents)
				.where(eq(organizationEvents.subjectId, created.id));
			expect(events.map(({ eventType }) => eventType).toSorted()).toEqual(
				['conversation.report.created', 'conversation.report.configuration-updated'].toSorted()
			);
			const configurationEvent = events.find(
				({ eventType }) => eventType === 'conversation.report.configuration-updated'
			);
			expect(JSON.stringify(configurationEvent?.data)).not.toContain(sourceId);
			expect(JSON.stringify(configurationEvent?.data)).not.toContain(statementId);
			await expect(
				database
					.update(conversationReportRevisions)
					.set({ configuration: {} })
					.where(
						and(
							eq(conversationReportRevisions.reportId, created.id),
							eq(conversationReportRevisions.revision, 2)
						)
					)
			).rejects.toThrow();
		});
	});

	it('returns to canonical analysis and removes pending custom work', async () => {
		await inRollbackTransaction(async ({ database, organizationId, conversationId }) => {
			const repository = createConversationReportsRepository(database, authorization());
			const created = await repository.createReport({ organizationId, conversationId });
			const sourceId = `source_${crypto.randomUUID()}`;
			await database.insert(organizationSources).values({
				id: sourceId,
				organizationId,
				name: 'Temporary source',
				slug: `temporary-${crypto.randomUUID()}`
			});
			const configured = await repository.updateReportConfiguration({
				organizationId,
				conversationId,
				reportId: created.id,
				configuration: { sourceIds: [sourceId] },
				expectedUpdatedAt: created.updatedAt
			});
			const canonical = await repository.updateReportConfiguration({
				organizationId,
				conversationId,
				reportId: created.id,
				configuration: {},
				expectedUpdatedAt: configured.updatedAt
			});
			expect(canonical).toMatchObject({
				configuration: {},
				configurationRevision: 3,
				renderMode: 'canonical',
				isRefreshing: false
			});
			expect(
				await database
					.select()
					.from(conversationReportAnalysisRequests)
					.where(eq(conversationReportAnalysisRequests.reportId, created.id))
			).toEqual([]);
		});
	});

	it('rejects configuration identifiers outside the trusted conversation', async () => {
		await inRollbackTransaction(async ({ database, organizationId, conversationId }) => {
			const repository = createConversationReportsRepository(database, authorization());
			const created = await repository.createReport({ organizationId, conversationId });
			await expect(
				repository.updateReportConfiguration({
					organizationId,
					conversationId,
					reportId: created.id,
					configuration: { sourceIds: ['missing-source'] },
					expectedUpdatedAt: created.updatedAt
				})
			).rejects.toMatchObject({ code: 'source-not-found' });
			await expect(
				repository.updateReportConfiguration({
					organizationId,
					conversationId,
					reportId: created.id,
					configuration: {
						statementWeights: [{ statementId: 'missing-statement', weight: 2 }]
					},
					expectedUpdatedAt: created.updatedAt
				})
			).rejects.toMatchObject({ code: 'statement-not-found' });
		});
	});

	it('counts Unicode code points when validating the internal note limit', async () => {
		await inRollbackTransaction(async ({ database, organizationId, conversationId }) => {
			const repository = createConversationReportsRepository(database, authorization());
			const acceptedNote = '😀'.repeat(300);
			const report = await repository.createReport({
				organizationId,
				conversationId,
				internalNote: acceptedNote
			});

			expect(report.internalNote).toBe(acceptedNote);
			await expect(
				repository.createReport({
					organizationId,
					conversationId,
					internalNote: '😀'.repeat(501)
				})
			).rejects.toMatchObject({ status: 400, code: 'note-too-long' });
		});
	});

	it('updates visibility and note, rejects stale writes, then soft deletes the report', async () => {
		await inRollbackTransaction(
			async ({ database, organizationId, conversationId, conversationSlug }) => {
				const repository = createConversationReportsRepository(database, authorization());
				const created = await repository.createReport({ organizationId, conversationId });
				const privateReport = await repository.setReportVisibility({
					organizationId,
					conversationId,
					reportId: created.id,
					visibility: 'private',
					expectedUpdatedAt: created.updatedAt
				});
				await expect(
					repository.updateReportNote({
						organizationId,
						conversationId,
						reportId: created.id,
						internalNote: 'stale',
						expectedUpdatedAt: created.updatedAt
					})
				).rejects.toMatchObject({ status: 409 });
				const noted = await repository.updateReportNote({
					organizationId,
					conversationId,
					reportId: created.id,
					internalNote: 'Private link',
					expectedUpdatedAt: privateReport.updatedAt
				});
				await repository.deleteReport({
					organizationId,
					conversationId,
					reportId: created.id,
					expectedUpdatedAt: noted.updatedAt
				});

				expect(await repository.listReports(organizationId, conversationId)).toEqual([]);
				const [deleted] = await database
					.select({
						deletedAt: conversationReports.deletedAt,
						locator: conversationReports.locator
					})
					.from(conversationReports)
					.where(eq(conversationReports.id, created.id));
				expect(deleted.deletedAt).toBeInstanceOf(Date);
				expect(deleted.locator).toBe(created.locator);
				const events = await database
					.select({ eventType: organizationEvents.eventType })
					.from(organizationEvents)
					.where(eq(organizationEvents.subjectId, created.id));
				// SQL row order is unspecified without ORDER BY; verify the exact event set.
				expect(events.map(({ eventType }) => eventType).sort()).toEqual(
					[
						'conversation.report.created',
						'conversation.report.visibility-updated',
						'conversation.report.note-updated',
						'conversation.report.deleted'
					].sort()
				);
				expect(
					await repository.resolveForViewing(organizationId, conversationSlug, created.locator)
				).toBeNull();
			}
		);
	});

	it('resolves only the exact active conversation and never returns administration fields', async () => {
		await inRollbackTransaction(
			async ({ database, organizationId, conversationId, conversationSlug }) => {
				const repository = createConversationReportsRepository(database, authorization());
				const report = await repository.createReport({
					organizationId,
					conversationId,
					internalNote: 'Must stay private'
				});
				const resolved = await repository.resolveForViewing(
					organizationId,
					conversationSlug,
					report.locator
				);
				expect(resolved).toMatchObject({
					reportId: report.id,
					conversationId,
					visibility: 'public',
					title: 'Report conversation',
					reportName: null,
					outputCardIds: []
				});
				expect(resolved).not.toHaveProperty('internalNote');
				expect(resolved).not.toHaveProperty('configuration');
				expect(
					await repository.resolveForViewing(organizationId, 'wrong-slug', report.locator)
				).toBeNull();
			}
		);
	});
});

describe('conversation reports authorization boundary', () => {
	it('rejects administration access before touching the database', async () => {
		const repository = createConversationReportsRepository(
			{} as OrganizationDb,
			authorization(false)
		);
		await expect(repository.listReports('org', 'conversation')).rejects.toThrow('denied');
		await expect(
			repository.createReport({ organizationId: 'org', conversationId: 'conversation' })
		).rejects.toThrow('denied');
	});
});
