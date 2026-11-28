import { describe, expect, it } from 'vitest';
import {
	hashConversationReportConfiguration,
	normalizeConversationReportConfiguration,
	serializeConversationReportConfiguration
} from './conversation-report-configuration';

describe('conversation report configuration', () => {
	it('normalizes IDs and weights into stable canonical JSON', () => {
		const candidate = {
			sourceIds: ['source-b', 'source-a', 'source-b'],
			statementWeights: [
				{ statementId: 'statement-b', weight: 1 },
				{ statementId: 'statement-c', weight: 2.5 },
				{ statementId: 'statement-a', weight: 4 }
			]
		};

		expect(normalizeConversationReportConfiguration(candidate)).toEqual({
			sourceIds: ['source-a', 'source-b'],
			statementWeights: [
				{ statementId: 'statement-a', weight: 4 },
				{ statementId: 'statement-c', weight: 2.5 }
			]
		});
		expect(serializeConversationReportConfiguration(candidate)).toBe(
			'{"sourceIds":["source-a","source-b"],"statementWeights":[{"statementId":"statement-a","weight":4},{"statementId":"statement-c","weight":2.5}]}'
		);
	});

	it('canonicalizes channels and omits an empty channel list', () => {
		expect(
			normalizeConversationReportConfiguration({ channels: ['qr', 'live demo', 'qr'] })
		).toEqual({ channels: ['live demo', 'qr'] });
		expect(normalizeConversationReportConfiguration({ channels: [] })).toEqual({});
	});

	it('hashes equivalent normalized configurations identically', async () => {
		const left = {
			sourceIds: ['source-b', 'source-a', 'source-a'],
			statementWeights: [
				{ statementId: 'statement-b', weight: 3 },
				{ statementId: 'statement-a', weight: 2 }
			]
		};
		const right = {
			sourceIds: ['source-a', 'source-b'],
			statementWeights: [
				{ statementId: 'statement-a', weight: 2 },
				{ statementId: 'statement-b', weight: 3 }
			]
		};

		expect(await hashConversationReportConfiguration(left)).toBe(
			await hashConversationReportConfiguration(right)
		);
	});

	it('uses the empty object as the canonical alias for default configuration', async () => {
		for (const candidate of [
			{},
			{ sourceIds: [] },
			{ statementWeights: [] },
			{ sourceIds: [], statementWeights: [{ statementId: 'statement-1', weight: 1 }] }
		]) {
			expect(normalizeConversationReportConfiguration(candidate)).toEqual({});
			expect(serializeConversationReportConfiguration(candidate)).toBe('{}');
			expect(await hashConversationReportConfiguration(candidate)).toBe(
				'44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a'
			);
		}
	});

	it.each([
		{ unknown: true },
		{ sourceIds: [''] },
		{ channels: [''] },
		{ channels: [' live demo'] },
		{ channels: ['x'.repeat(201)] },
		{ statementWeights: [{ statementId: '', weight: 2 }] },
		{ statementWeights: [{ statementId: 'statement-1', weight: 0 }] },
		{ statementWeights: [{ statementId: 'statement-1', weight: 11 }] },
		{ statementWeights: [{ statementId: 'statement-1', weight: Number.POSITIVE_INFINITY }] },
		{
			statementWeights: [
				{ statementId: 'statement-1', weight: 2 },
				{ statementId: 'statement-1', weight: 3 }
			]
		},
		{ statementWeights: [{ statementId: 'statement-1', weight: 2, unknown: true }] },
		{ cardAnswerFilters: [{ flowCardId: '', values: ['a'] }] },
		{ cardAnswerFilters: [{ flowCardId: 'card-1', values: [''] }] },
		{ cardAnswerFilters: [{ flowCardId: 'card-1', values: ['a'], participantIds: ['p'] }] },
		{
			cardAnswerFilters: [
				{ flowCardId: 'card-1', values: ['a'] },
				{ flowCardId: 'card-1', values: ['b'] }
			]
		}
	])('rejects invalid configuration %#', (candidate) => {
		expect(() => normalizeConversationReportConfiguration(candidate)).toThrow();
	});

	it('normalizes card answer filters and omits conditions without a selected answer', () => {
		expect(
			normalizeConversationReportConfiguration({
				cardAnswerFilters: [
					{ flowCardId: 'card-education', values: ['university', 'high-school', 'university'] },
					{ flowCardId: 'card-empty', values: [] },
					{ flowCardId: 'card-gender', values: ['male'], includeOther: false },
					{ flowCardId: 'card-commute', includeOther: true }
				]
			})
		).toEqual({
			cardAnswerFilters: [
				{ flowCardId: 'card-commute', includeOther: true },
				{ flowCardId: 'card-education', values: ['high-school', 'university'] },
				{ flowCardId: 'card-gender', values: ['male'] }
			]
		});
		expect(
			normalizeConversationReportConfiguration({
				cardAnswerFilters: [{ flowCardId: 'card-empty', values: [], includeOther: false }]
			})
		).toEqual({});
	});
});
