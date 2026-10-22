import { describe, expect, it, vi } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	normalizeReportName,
	normalizeReportOutputCardIds,
	validateReportOutputCardIds
} from './conversation-report-presentation';

const databaseWithCards = (cards: unknown[]) => {
	const where = vi.fn().mockResolvedValue(cards);
	const database = { select: () => ({ from: () => ({ where }) }) } as unknown as OrganizationDb;
	return { database, where };
};
describe('report presentation eligibility', () => {
	it('defaults off and never implicitly includes newly added cards', async () => {
		const { database, where } = databaseWithCards([
			{ id: 'new-card', kind: 'agreement', config: {} }
		]);
		expect(normalizeReportOutputCardIds(undefined)).toEqual([]);
		expect(
			await validateReportOutputCardIds(database, 'trusted-org', 'trusted-conversation', undefined)
		).toEqual([]);
		expect(where).not.toHaveBeenCalled();
	});
	it('sorts and deduplicates only explicitly selected IDs independently of input filters', () => {
		expect(normalizeReportOutputCardIds(['b', 'a', 'b'])).toEqual(['a', 'b']);
		expect(() => normalizeReportOutputCardIds({ cardAnswerFilters: [] })).toThrow();
		expect(() => normalizeReportOutputCardIds([''])).toThrow();
		expect(() => normalizeReportOutputCardIds([1])).toThrow();
	});
	it('scopes eligible cards to trusted organization and conversation, active or archived', async () => {
		const { database, where } = databaseWithCards([
			{ id: 'chosen', kind: 'agreement', config: {} }
		]);
		expect(
			await validateReportOutputCardIds(database, 'trusted-org', 'trusted-conversation', ['chosen'])
		).toEqual(['chosen']);
		const query = new PgDialect().sqlToQuery(where.mock.calls[0][0]);
		expect(query.params).toEqual([
			'trusted-org',
			'trusted-conversation',
			'chosen',
			'active',
			'archived'
		]);
	});
	it('rejects unknown, cross-conversation, draft, deleted and non-answer cards', async () => {
		const missing = databaseWithCards([]);
		await expect(
			validateReportOutputCardIds(missing.database, 'org', 'conversation', ['foreign-card'])
		).rejects.toThrow('output-cards-invalid');
		const unsupported = databaseWithCards([{ id: 'text', kind: 'text', config: {} }]);
		await expect(
			validateReportOutputCardIds(unsupported.database, 'org', 'conversation', ['text'])
		).rejects.toThrow('output-cards-invalid');
	});
	it('permits blank names without creating a persistent generated name or converting notes', () => {
		expect(normalizeReportName(undefined)).toBeNull();
		expect(normalizeReportName('  ')).toBeNull();
		expect(normalizeReportName('  Board report  ')).toBe('Board report');
		expect(normalizeReportName('x'.repeat(200))).toHaveLength(200);
		expect(() => normalizeReportName('x'.repeat(201))).toThrow('name-too-long');
	});
});
