import { describe, expect, it } from 'vitest';
import {
	conversationLanguagePreferenceInputSchema,
	conversationLocatorSchema,
	participantStatementInputSchema,
	submitConversationCardInputSchema
} from './schemas';

const locator = {
	organizationSlug: 'demo',
	conversationSlug: 'example'
};

describe('conversation participant command schemas', () => {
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
