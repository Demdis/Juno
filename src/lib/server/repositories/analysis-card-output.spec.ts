import { describe, expect, it, vi } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { SQL } from 'drizzle-orm';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	analysisCardOutputSchema,
	createAnalysisCardOutputRepository
} from './analysis-card-output';

const aggregate = {
	schemaVersion: 1,
	card: {
		id: 'card',
		number: 1,
		kind: 'single-select',
		prompt: 'Education?',
		choices: [{ value: 'uni', label: 'University' }]
	},
	participantCount: 2,
	submittedCount: 2,
	answeredCount: 2,
	otherCount: 0,
	buckets: [{ value: 'uni', count: 2 }],
	rating: null
};
const ratingAggregate = {
	...aggregate,
	card: {
		...aggregate.card,
		kind: 'rating',
		choices: [
			{ value: '0', label: '0' },
			{ value: '1', label: '1' },
			{ value: '2', label: '2' }
		],
		lowLabel: 'Low',
		highLabel: 'High'
	},
	buckets: [
		{ value: '0', count: 1 },
		{ value: '1', count: 0 },
		{ value: '2', count: 1 }
	],
	rating: { min: 0, max: 2, count: 2, sum: 2, mean: 1 }
};
const invalidAggregates = [
	{
		...aggregate,
		answeredCount: 1,
		buckets: [
			{ value: 'uni', count: 1 },
			{ value: 'school', count: 1 }
		],
		card: {
			...aggregate.card,
			choices: [...aggregate.card.choices, { value: 'school', label: 'School' }]
		}
	},
	{ ...aggregate, otherCount: 1 },
	{ ...aggregate, card: { ...aggregate.card, kind: 'agreement' } },
	...[
		{ min: 5, max: 1, count: 999, sum: -9, mean: 1234 },
		{ min: -1 },
		{ max: 11 },
		{ min: 2, max: 1 },
		{ count: 999 },
		{ sum: -9 },
		{ sum: 3, mean: 1.5 },
		{ mean: 1234 },
		{ mean: null }
	].map((rating) => ({ ...ratingAggregate, rating: { ...ratingAggregate.rating, ...rating } })),
	{ ...ratingAggregate, otherCount: 1 },
	{
		...ratingAggregate,
		card: {
			...ratingAggregate.card,
			choices: [
				{ value: '0', label: '0' },
				{ value: '2', label: '2' }
			]
		},
		buckets: [
			{ value: '0', count: 1 },
			{ value: '2', count: 1 }
		]
	},
	...['', 'x'.repeat(2001)].map((prompt) => ({
		...aggregate,
		card: { ...aggregate.card, prompt }
	})),
	...[
		[],
		Array.from({ length: 101 }, (_, i) => ({ value: String(i), label: 'X' })),
		[{ value: '', label: 'X' }],
		[{ value: 'x'.repeat(201), label: 'X' }],
		[{ value: 'uni', label: '' }],
		[{ value: 'uni', label: 'X'.repeat(501) }]
	].map((choices) => ({ ...aggregate, card: { ...aggregate.card, choices } })),
	{ ...ratingAggregate, card: { ...ratingAggregate.card, lowLabel: 'x'.repeat(2001) } }
];
const scope = { organizationId: 'org', conversationId: 'conversation', resultId: 'result' };
function database(resultExists = true, rows: unknown[] = []) {
	const queries: { sql: string; params: unknown[] }[] = [];
	let queryNumber = 0;
	const select = vi.fn(() => {
		const n = queryNumber++;
		return {
			from: () => ({
				where: (condition: SQL) => {
					queries.push(new PgDialect().sqlToQuery(condition));
					if (n === 0) return { limit: async () => (resultExists ? [{ id: 'result' }] : []) };
					return Promise.resolve(rows);
				}
			})
		};
	});
	return { db: { select } as unknown as OrganizationDb, queries, select };
}

describe('result-scoped card output', () => {
	it.each(invalidAggregates.map((value, index) => [index, value] as const))(
		'rejects impossible projection %s and retains its valid neighbor',
		async (_, bad) => {
			expect(analysisCardOutputSchema.safeParse(bad).success).toBe(false);
			const neighbor = { ...aggregate, card: { ...aggregate.card, id: 'neighbor' } };
			const { db } = database(true, [
				{ flowCardId: 'card', aggregate: bad },
				{ flowCardId: 'neighbor', aggregate: neighbor }
			]);
			expect(
				await createAnalysisCardOutputRepository(db, scope).read(['card', 'neighbor'])
			).toEqual({
				status: 'available',
				resultId: 'result',
				outputs: [neighbor],
				unavailableCardIds: ['card']
			});
		}
	);
	it('accepts overlapping multiselect and exclusive Other-only single-select', () => {
		expect(
			analysisCardOutputSchema.safeParse({
				...aggregate,
				card: { ...aggregate.card, kind: 'multiple-select' },
				otherCount: 2
			}).success
		).toBe(true);
		expect(
			analysisCardOutputSchema.safeParse({
				...aggregate,
				otherCount: 2,
				buckets: [{ value: 'uni', count: 0 }]
			}).success
		).toBe(true);
	});
	it('accepts fixed agreement vocabulary, including explicit skip', () => {
		const choices = ['agree', 'disagree', 'skip'].map((value) => ({ value, label: value }));
		expect(
			analysisCardOutputSchema.safeParse({
				...aggregate,
				card: { ...aggregate.card, kind: 'agreement', choices },
				buckets: choices.map(({ value }) => ({ value, count: value === 'skip' ? 2 : 0 }))
			}).success
		).toBe(true);
	});
	it('keeps optional frozen endpoint labels and version-1 compatibility', () => {
		expect(analysisCardOutputSchema.parse(ratingAggregate)).toEqual(ratingAggregate);
		const { lowLabel, highLabel, ...card } = ratingAggregate.card;
		expect(lowLabel).toBe('Low');
		expect(highLabel).toBe('High');
		expect(analysisCardOutputSchema.safeParse({ ...ratingAggregate, card }).success).toBe(true);
	});
	it('accepts rating null mean only when empty, one-point scales and floating tolerance', () => {
		const card = { ...ratingAggregate.card, choices: [{ value: '1', label: '1' }] };
		expect(
			analysisCardOutputSchema.safeParse({
				...ratingAggregate,
				card,
				buckets: [{ value: '1', count: 2 }],
				rating: { min: 1, max: 1, count: 2, sum: 2, mean: 1 }
			}).success
		).toBe(true);
		const empty = {
			...ratingAggregate,
			answeredCount: 0,
			buckets: ratingAggregate.buckets.map((b) => ({ ...b, count: 0 })),
			rating: { min: 0, max: 2, count: 0, sum: 0, mean: null }
		};
		expect(analysisCardOutputSchema.safeParse(empty).success).toBe(true);
		expect(
			analysisCardOutputSchema.safeParse({ ...empty, rating: { ...empty.rating, mean: 0 } }).success
		).toBe(false);
		expect(
			analysisCardOutputSchema.safeParse({
				...ratingAggregate,
				rating: { ...ratingAggregate.rating, mean: 1 + Number.EPSILON }
			}).success
		).toBe(true);
	});
	it('reads only selected cards, bound to tenant/conversation/ready result', async () => {
		const { db, queries } = database(true, [{ flowCardId: 'card', aggregate }]);
		const read = await createAnalysisCardOutputRepository(db, scope).read(['card']);
		expect(read).toEqual({
			status: 'available',
			resultId: 'result',
			outputs: [aggregate],
			unavailableCardIds: []
		});
		expect(queries[0].params).toEqual(['org', 'conversation', 'result', 'ready']);
		expect(queries[1].params).toEqual(['org', 'conversation', 'result', 'card']);
		expect(queries[1].sql).not.toContain('metadata_answer');
	});
	it.each(['organizationId', 'conversationId', 'resultId'] as const)(
		'wrong %s is unavailable without querying answers or projections',
		async (key) => {
			const { db, select, queries } = database(false);
			const read = await createAnalysisCardOutputRepository(db, { ...scope, [key]: 'wrong' }).read([
				'card'
			]);
			expect(read.status).toBe('unavailable');
			expect(select).toHaveBeenCalledTimes(1);
			expect(queries[0].params).toContain('wrong');
		}
	);
	it('old result and new card explicitly unavailable; no live fallback', async () => {
		const { db, select } = database();
		expect(await createAnalysisCardOutputRepository(db, scope).read(['new-card'])).toEqual({
			status: 'unavailable',
			resultId: 'result',
			reason: 'projection-unavailable',
			unavailableCardIds: ['new-card']
		});
		expect(select).toHaveBeenCalledTimes(2);
	});
	it('defaults output to empty, independently of input filters', async () => {
		const { db, select } = database();
		expect(await createAnalysisCardOutputRepository(db, scope).read([])).toMatchObject({
			status: 'available',
			outputs: []
		});
		expect(select).toHaveBeenCalledTimes(1);
	});
	it('serializes only the allowlisted aggregate, stripping raw nested fields', async () => {
		const dirty = {
			...aggregate,
			answer_json: 'secret',
			participantIds: ['secret'],
			card: { ...aggregate.card, aliases: ['secret'] },
			buckets: [{ value: 'uni', count: 2, samples: ['secret'] }]
		};
		const { db } = database(true, [{ flowCardId: 'card', aggregate: dirty }]);
		expect(
			JSON.stringify(await createAnalysisCardOutputRepository(db, scope).read(['card']))
		).not.toContain('secret');
		expect(analysisCardOutputSchema.parse(dirty)).toEqual(aggregate);
	});
	it('rejects unsupported text and mismatched card identities', async () => {
		const { db } = database(true, [
			{
				flowCardId: 'text',
				aggregate: { ...aggregate, card: { ...aggregate.card, id: 'text', kind: 'short-text' } }
			},
			{ flowCardId: 'other', aggregate }
		]);
		expect(
			await createAnalysisCardOutputRepository(db, scope).read(['text', 'other'])
		).toMatchObject({ status: 'unavailable', unavailableCardIds: ['text', 'other'] });
	});
	it('validates scope and selection IDs before executing SQL', async () => {
		const { db, select } = database();
		expect(() => createAnalysisCardOutputRepository(db, { ...scope, resultId: '' })).toThrow();
		await expect(createAnalysisCardOutputRepository(db, scope).read([''])).rejects.toThrow();
		expect(select).not.toHaveBeenCalled();
	});
});
