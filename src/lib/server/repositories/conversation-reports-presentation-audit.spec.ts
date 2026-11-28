import { describe, expect, it, vi } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationFlowCards,
	conversationReports,
	organizationEvents
} from '$lib/server/db/organization/schema';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import { createConversationReportsRepository } from './conversation-reports';

const initial = {
	id: 'report',
	organizationId: 'org',
	conversationId: 'conversation',
	name: 'Sensitive old name',
	visibility: 'public' as const,
	outputCardIds: ['secret-card-a'],
	internalNote: 'Sensitive internal note',
	locator: 'secret-locator',
	configuration: { sourceIds: ['secret-source'] },
	configurationRevision: 4,
	updatedAt: new Date(1000)
};
const input: Parameters<
	ReturnType<typeof createConversationReportsRepository>['updateReportPresentation']
>[0] & { outputCardIds: string[] } = {
	organizationId: 'org',
	conversationId: 'conversation',
	reportId: 'report',
	name: initial.name,
	visibility: initial.visibility,
	outputCardIds: initial.outputCardIds,
	expectedUpdatedAt: initial.updatedAt
};

// Transactional double: failed event inserts and lost optimistic writes never commit state.
const fixture = (options: { failEvent?: boolean; lostRace?: boolean; missing?: boolean } = {}) => {
	let row: Record<string, unknown> = { ...initial };
	const events: Record<string, unknown>[] = [];
	const permission = vi.fn().mockResolvedValue(undefined);
	const update = vi.fn(() => ({
		set: (values: Record<string, unknown>) => ({
			where: (where: never) => ({
				returning: async () => {
					expect(new PgDialect().sqlToQuery(where).params).toEqual([
						'org',
						'conversation',
						'report',
						String(initial.updatedAt.getTime())
					]);
					if (options.lostRace) return [];
					row = { ...row, ...values };
					return [{ id: 'report' }];
				}
			})
		})
	}));
	const database = {
		select: () => ({
			from: (table: unknown) => ({
				where: () => {
					if (table === conversationFlowCards)
						return Promise.resolve(
							[
								{ id: 'secret-card-a', kind: 'agreement', config: {} },
								{ id: 'secret-card-b', kind: 'agreement', config: {} }
							].filter((card) => requestedCards.includes(card.id))
						);
					return {
						limit: async () =>
							table === conversationReports && !options.missing ? [{ ...row }] : []
					};
				}
			})
		}),
		update,
		insert: (table: unknown) => ({
			values: async (value: Record<string, unknown>) => {
				expect(table).toBe(organizationEvents);
				if (options.failEvent) throw new Error('event unavailable');
				events.push(value);
			}
		}),
		transaction: async (callback: (transaction: unknown) => Promise<unknown>) => {
			const before = row;
			const count = events.length;
			try {
				return await callback(database);
			} catch (cause) {
				row = before;
				events.splice(count);
				throw cause;
			}
		}
	};
	let requestedCards = [...initial.outputCardIds];
	const repository = createConversationReportsRepository(
		database as unknown as OrganizationDb,
		{
			user: { id: 'trusted-actor' },
			requireConversationPermission: permission
		} as unknown as OrganizationAuthorization
	);
	return {
		events,
		update,
		permission,
		row: () => row,
		save: (changes: Partial<typeof input> = {}) => {
			const submitted = { ...input, ...changes };
			requestedCards = submitted.outputCardIds;
			return repository.updateReportPresentation(submitted);
		}
	};
};

describe('saved-report presentation audit', () => {
	it.each([
		{
			changes: { name: 'Sensitive new name' },
			nameChanged: true,
			outputCardsChanged: false,
			count: 1,
			hasName: true,
			visibility: 'public'
		},
		{
			changes: { name: '' },
			nameChanged: true,
			outputCardsChanged: false,
			count: 1,
			hasName: false,
			visibility: 'public'
		},
		{
			changes: { outputCardIds: ['secret-card-b'] },
			nameChanged: false,
			outputCardsChanged: true,
			count: 1,
			hasName: true,
			visibility: 'public'
		},
		{
			changes: { outputCardIds: ['secret-card-b', 'secret-card-a', 'secret-card-a'] },
			nameChanged: false,
			outputCardsChanged: true,
			count: 2,
			hasName: true,
			visibility: 'public'
		},
		{
			changes: { outputCardIds: [] },
			nameChanged: false,
			outputCardsChanged: true,
			count: 0,
			hasName: true,
			visibility: 'public'
		},
		{
			changes: { visibility: 'private' as const },
			nameChanged: false,
			outputCardsChanged: false,
			count: 1,
			hasName: true,
			visibility: 'private'
		},
		{
			changes: { name: 'Sensitive new name', visibility: 'private' as const, outputCardIds: [] },
			nameChanged: true,
			outputCardsChanged: true,
			count: 0,
			hasName: true,
			visibility: 'private'
		}
	])(
		'emits exactly one safe presentation event for $changes',
		async ({ changes, nameChanged, outputCardsChanged, count, hasName, visibility }) => {
			const f = fixture();
			const result = await f.save(changes);
			expect(f.permission).toHaveBeenCalledWith('org', 'conversation', { report: ['edit'] });
			expect(f.events).toHaveLength(1);
			expect(f.events[0]).toMatchObject({
				eventType: 'conversation.report.presentation-updated',
				subjectType: 'report',
				subjectId: 'report',
				actorId: 'trusted-actor',
				visibility: 'private',
				retentionClass: 'permanent',
				occurredAt: result.updatedAt
			});
			expect(f.events[0].data).toEqual({
				report: {
					visibilityBefore: 'public',
					visibilityAfter: visibility,
					hadName: true,
					hasName,
					nameChanged,
					outputCardsChanged,
					outputCardCountBefore: 1,
					outputCardCountAfter: count
				}
			});
			for (const sensitive of [
				'Sensitive',
				'secret-card',
				'secret-locator',
				'secret-source',
				'configuration',
				'internalNote'
			])
				expect(JSON.stringify(f.events)).not.toContain(sensitive);
			expect(result).toMatchObject({
				internalNote: initial.internalNote,
				locator: initial.locator,
				configurationRevision: 4,
				configuration: initial.configuration
			});
		}
	);

	it('does not write or emit for a normalized no-op', async () => {
		const f = fixture();
		await f.save({ name: ` ${initial.name} `, outputCardIds: ['secret-card-a', 'secret-card-a'] });
		expect(f.events).toEqual([]);
		expect(f.update).not.toHaveBeenCalled();
	});

	it.each([
		{ options: {}, changes: { expectedUpdatedAt: new Date(0) }, error: 'stale' },
		{ options: { lostRace: true }, changes: { name: 'changed' }, error: 'stale' },
		{ options: { failEvent: true }, changes: { name: 'changed' }, error: 'event unavailable' },
		{ options: { missing: true }, changes: { name: 'changed' }, error: 'not-found' },
		{ options: {}, changes: { name: 'x'.repeat(201) }, error: 'name-too-long' },
		{ options: {}, changes: { outputCardIds: ['unknown-card'] }, error: 'output-cards-invalid' }
	])(
		'leaves state and ledger unchanged on $error ($options)',
		async ({ options, changes, error }) => {
			const f = fixture(options);
			await expect(f.save(changes)).rejects.toThrow(error);
			expect(f.row()).toEqual(initial);
			expect(f.events).toEqual([]);
		}
	);

	it('authorizes before changing state or history', async () => {
		const f = fixture();
		f.permission.mockRejectedValueOnce(new Error('denied'));
		await expect(f.save({ name: 'changed' })).rejects.toThrow('denied');
		expect(f.update).not.toHaveBeenCalled();
		expect(f.events).toEqual([]);
	});
});
