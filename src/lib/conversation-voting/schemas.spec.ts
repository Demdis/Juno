import { describe, expect, it } from 'vitest';
import {
	conversationAnswerSchema,
	conversationCardSchema,
	conversationLanguagePreferenceInputSchema,
	conversationLocatorSchema,
	participantStatementInputSchema,
	submitConversationCardInputSchema
} from './schemas';

const locator = {
	organizationSlug: 'demo',
	conversationSlug: 'example'
};

describe('conversation select Other schemas', () => {
	it('accepts explicit Other configuration and structured free-text answers', () => {
		expect(
			conversationCardSchema.parse({
				kind: 'single-select',
				cardInstanceId: 'single',
				prompt: 'Choose one',
				options: [{ value: 'bus', label: 'Bus' }],
				other: { label: 'Other', placeholder: 'Describe it', maxLength: 100 },
				required: true
			})
		).toMatchObject({ other: { label: 'Other', maxLength: 100 } });
		expect(
			conversationAnswerSchema.parse({
				kind: 'multiple-select',
				values: ['bus'],
				otherText: 'Ferry'
			})
		).toEqual({ kind: 'multiple-select', values: ['bus'], otherText: 'Ferry' });
	});
});

describe('conversation rating schemas', () => {
	it('accepts a stars rating card and an integer or skipped answer', () => {
		expect(
			conversationCardSchema.parse({
				kind: 'rating',
				cardInstanceId: 'rating',
				prompt: 'How important?',
				ratingType: 'stars',
				min: 0,
				max: 5,
				required: true
			})
		).toMatchObject({ kind: 'rating', ratingType: 'stars', min: 0, max: 5 });
		expect(conversationAnswerSchema.parse({ kind: 'rating', value: 0 })).toEqual({
			kind: 'rating',
			value: 0
		});
		expect(conversationAnswerSchema.parse({ kind: 'rating', value: null })).toEqual({
			kind: 'rating',
			value: null
		});
	});
});

describe('conversation participant command schemas', () => {
	it('accepts persisted legacy conversation slugs with a trailing hyphen', () => {
		const legacyLocator = {
			...locator,
			conversationSlug: 'ake-vychodiska-su-klucove-pre-tvorbu-strategie-na-q4-26-q3-27-a-'
		};
		expect(conversationLocatorSchema.parse(legacyLocator)).toEqual(legacyLocator);
		expect(() =>
			conversationLocatorSchema.parse({ ...locator, conversationSlug: '-invalid' })
		).toThrow();
		expect(() =>
			conversationLocatorSchema.parse({ ...locator, conversationSlug: 'invalid--slug' })
		).toThrow();
	});

	it('accepts only slugs and card answers, never merge or participant identifiers', () => {
		expect(conversationLocatorSchema.parse(locator)).toEqual(locator);
		expect(() =>
			conversationLocatorSchema.parse({
				...locator,
				organizationId: 'org_chosen',
				participantId: 'participant_chosen'
			})
		).toThrow();
		expect(() =>
			submitConversationCardInputSchema.parse({
				...locator,
				submissionId: '11111111-1111-4111-8111-111111111111',
				cardInstanceId: 'card-1',
				answer: { kind: 'sign-in', value: 'skip' },
				participantId: 'participant_chosen',
				memberId: 'member_chosen',
				mergeTarget: 'participant_destination'
			})
		).toThrow();
		expect(() =>
			participantStatementInputSchema.parse({
				...locator,
				body: 'A participant statement.',
				organizationId: 'org_chosen'
			})
		).toThrow();
		expect(() =>
			conversationLanguagePreferenceInputSchema.parse({
				...locator,
				language: 'en',
				userId: 'user_chosen'
			})
		).toThrow();
	});
});
