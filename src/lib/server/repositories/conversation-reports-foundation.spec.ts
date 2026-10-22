import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';
import {
	conversationExploratoryAnalysisRuns,
	conversationReportAnalysisRequests,
	conversationReportPublications,
	conversationReportRevisions,
	conversationReports,
	conversations,
	organizationEvents
} from '$lib/server/db/organization/schema';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import { hashConversationReportConfiguration } from '$lib/server/conversation-report-configuration';
import { createConversationReportsRepository } from './conversation-reports';

const permission = vi.fn();
const authorization = {
	user: { id: 'trusted-actor' },
	requireConversationPermission: permission
} as unknown as OrganizationAuthorization;
const makeDatabase = (run: Record<string, unknown>, failEvent = false) => {
	const inserts: { table: unknown; value: Record<string, unknown> }[] = [];
	const queries: unknown[][] = [];
	const database = {
		select: () => ({
			from: (table: unknown) => ({
				where: (where: never) => ({
					limit: async () => {
						const params = new PgDialect().sqlToQuery(where).params;
						queries.push(params);
						if (table === conversationExploratoryAnalysisRuns)
							return params[0] === 'trusted-org' &&
								params[1] === 'trusted-conversation' &&
								params[2] === 'trusted-run'
								? [run]
								: [];
						if (table === conversations) return [{ analysisInputVersion: 42, voteVersion: 30 }];
						if (table === conversationReports)
							return inserts.filter((entry) => entry.table === table).map((entry) => entry.value);
						if (table === conversationReportAnalysisRequests)
							return [{ status: 'pending', lastErrorCode: null }];
						if (table === conversationReportPublications) return [];
						throw new Error('Unexpected read');
					}
				})
			})
		}),
		insert: (table: unknown) => ({
			values: (value: Record<string, unknown>) => {
				const result = Promise.resolve().then(() => {
					if (failEvent && table === organizationEvents) throw new Error('Event unavailable');
					inserts.push({ table, value });
				});
				return Object.assign(result, { onConflictDoUpdate: () => result });
			}
		}),
		transaction: async (callback: (transaction: unknown) => Promise<unknown>) => {
			const length = inserts.length;
			try {
				return await callback(database);
			} catch (cause) {
				inserts.splice(length);
				throw cause;
			}
		}
	};
	return { database: database as unknown as OrganizationDb, inserts, queries };
};
const frozen = async () => ({
	configuration: { sourceIds: ['frozen-source'] },
	configurationSha256: await hashConversationReportConfiguration({ sourceIds: ['frozen-source'] }),
	configurationSchemaVersion: 1,
	status: 'succeeded',
	expiresAt: new Date(Date.now() + 86400000)
});
const input = {
	organizationId: 'trusted-org',
	conversationId: 'trusted-conversation',
	runId: 'trusted-run',
	name: 'Inspected report',
	visibility: 'private' as const
};
beforeEach(() => {
	permission.mockReset().mockResolvedValue(undefined);
});
describe('save from exploratory run foundation', () => {
	it('selects only explicit safe report presentation fields for the viewing resolver', async () => {
		const safe = {
			reportId: 'report',
			reportName: 'Explicit public title',
			outputCardIds: ['selected-agreement'],
			conversationId: 'trusted-conversation',
			visibility: 'public',
			title: 'Conversation title',
			usesCanonicalAnalysis: false,
			activeResultId: 'published-report-result'
		};
		let projection: Record<string, unknown> = {};
		const query = {
			innerJoin: () => query,
			leftJoin: () => query,
			where: () => query,
			limit: async () => [safe]
		};
		const select = vi
			.fn()
			.mockImplementationOnce((fields) => {
				projection = fields;
				return { from: () => query };
			})
			.mockReturnValueOnce({ from: () => ({ where: async () => [] }) });
		const repository = createConversationReportsRepository(
			{ select } as unknown as OrganizationDb,
			authorization
		);
		const resolved = await repository.resolveForViewing(
			'trusted-org',
			'conversation-slug',
			'stable-locator'
		);
		expect(projection.reportName).toBe(conversationReports.name);
		expect(projection.outputCardIds).toBe(conversationReports.outputCardIds);
		expect(projection).not.toHaveProperty('internalNote');
		expect(projection).not.toHaveProperty('configuration');
		expect(projection).not.toHaveProperty('createdByUserId');
		expect(resolved).toMatchObject(safe);
		expect(resolved).not.toHaveProperty('internalNote');
		expect(resolved).not.toHaveProperty('configuration');
	});
	it('copies frozen input, creates revision and pending report request, never attaches exploratory results', async () => {
		const { database, inserts, queries } = makeDatabase(await frozen());
		const report = await createConversationReportsRepository(
			database,
			authorization
		).createReportFromExploratoryRun(input);
		expect(permission).toHaveBeenCalledWith('trusted-org', 'trusted-conversation', {
			report: ['edit']
		});
		expect(queries[0]).toEqual(['trusted-org', 'trusted-conversation', 'trusted-run']);
		expect(report).toMatchObject({
			name: 'Inspected report',
			configuration: { sourceIds: ['frozen-source'] },
			outputCardIds: [],
			configurationRevision: 1,
			isRefreshing: true
		});
		expect(inserts.map(({ table }) => table)).toEqual([
			conversationReports,
			conversationReportRevisions,
			conversationReportAnalysisRequests,
			organizationEvents
		]);
		expect(inserts[2].value).toMatchObject({
			reportId: report.id,
			targetConfigurationRevision: 1,
			targetInputVersion: 42,
			targetVoteVersion: 30,
			status: 'pending'
		});
		expect(JSON.stringify(inserts[3].value)).not.toContain('frozen-source');
		expect(JSON.stringify(inserts[3].value)).not.toContain('Inspected report');
		expect(JSON.stringify(inserts[3].value)).not.toContain(report.locator);
	});
	it('enforces edit permission before reading any frozen run or writing data', async () => {
		const { database, inserts, queries } = makeDatabase(await frozen());
		permission.mockRejectedValue(new Error('denied'));
		await expect(
			createConversationReportsRepository(database, authorization).createReportFromExploratoryRun(
				input
			)
		).rejects.toThrow('denied');
		expect(inserts).toEqual([]);
		expect(queries).toEqual([]);
	});
	it('rejects a mismatched organization/conversation/run locator without mutation', async () => {
		const { database, inserts } = makeDatabase(await frozen());
		for (const mismatch of [
			{ organizationId: 'foreign' },
			{ conversationId: 'foreign' },
			{ runId: 'foreign' }
		]) {
			await expect(
				createConversationReportsRepository(database, authorization).createReportFromExploratoryRun(
					{ ...input, ...mismatch }
				)
			).rejects.toMatchObject({ code: 'not-found' });
		}
		expect(inserts).toEqual([]);
	});
	it('rejects expired, incomplete and corrupted frozen state without creating reports', async () => {
		for (const override of [
			{ expiresAt: new Date(0) },
			{ status: 'processing' },
			{ configurationSha256: 'corrupted' }
		]) {
			const { database, inserts } = makeDatabase({ ...(await frozen()), ...override });
			await expect(
				createConversationReportsRepository(database, authorization).createReportFromExploratoryRun(
					input
				)
			).rejects.toThrow();
			expect(inserts).toEqual([]);
		}
	});
	it('rolls back report, immutable revision and queue when event insertion fails', async () => {
		const { database, inserts } = makeDatabase(await frozen(), true);
		await expect(
			createConversationReportsRepository(database, authorization).createReportFromExploratoryRun(
				input
			)
		).rejects.toThrow('Event unavailable');
		expect(inserts).toEqual([]);
	});
});
