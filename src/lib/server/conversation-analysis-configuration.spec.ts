import { describe, expect, it } from 'vitest';
import {
	assertCardAnswerFiltersMatchCards,
	ConversationAnalysisConfigurationError
} from './conversation-analysis-configuration';

const cards = [
	{
		id: 'card-gender',
		kind: 'single-select',
		config: {
			options: [
				{ value: 'male', label: 'Male' },
				{ value: 'female', label: 'Female' }
			]
		}
	},
	{
		id: 'card-commute',
		kind: 'single-select',
		config: { options: [{ value: 'walk', label: 'Walk' }], other: { label: 'Something else' } }
	},
	{
		id: 'card-topics',
		kind: 'multiple-select',
		config: { options: [{ value: 'housing', label: 'Housing' }] }
	},
	{ id: 'card-rating', kind: 'rating', config: { min: 1, max: 5 } },
	{ id: 'card-agreement', kind: 'agreement', config: { prompt: 'Agree?' } },
	{ id: 'card-email', kind: 'email', config: {} }
];

const expectInvalid = (filters: Parameters<typeof assertCardAnswerFiltersMatchCards>[0]) => {
	expect(() => assertCardAnswerFiltersMatchCards(filters, cards)).toThrowError(
		new ConversationAnalysisConfigurationError('card-answer-filter-invalid')
	);
};

describe('assertCardAnswerFiltersMatchCards', () => {
	it('accepts configured option, Other, rating, and agreement values', () => {
		expect(() =>
			assertCardAnswerFiltersMatchCards(
				[
					{ flowCardId: 'card-gender', values: ['male'] },
					{ flowCardId: 'card-commute', values: ['walk'], includeOther: true },
					{ flowCardId: 'card-topics', values: ['housing'] },
					{ flowCardId: 'card-rating', values: ['1', '5'] },
					{ flowCardId: 'card-agreement', values: ['agree', 'skip'] }
				],
				cards
			)
		).not.toThrow();
	});

	it('rejects cards from outside the trusted conversation', () => {
		expectInvalid([{ flowCardId: 'card-from-another-conversation', values: ['male'] }]);
	});

	it('rejects card kinds that cannot be filtered', () => {
		expectInvalid([{ flowCardId: 'card-email', values: ['someone@example.test'] }]);
	});

	it('rejects values the card does not offer', () => {
		expectInvalid([{ flowCardId: 'card-gender', values: ['unknown'] }]);
		expectInvalid([{ flowCardId: 'card-rating', values: ['0'] }]);
		expectInvalid([{ flowCardId: 'card-rating', values: ['6'] }]);
		expectInvalid([{ flowCardId: 'card-agreement', values: ['pass'] }]);
	});

	it('rejects Other on a card without an Other answer', () => {
		expectInvalid([{ flowCardId: 'card-gender', includeOther: true }]);
	});
});
