import { describe, expect, it } from 'vitest';
import { conversationCardSchema } from './schemas';
import { defaultVotingButtonIcons, isVotingButtonIconId } from './voting-buttons';

const statementCard = {
	kind: 'statement' as const,
	cardInstanceId: 'statement-1',
	statement: { text: 'A statement', attribution: 'Participant' }
};

describe('statement voting button configuration', () => {
	it('uses thumbs for the default agree and disagree actions', () => {
		expect(defaultVotingButtonIcons).toEqual({
			disagree: 'thumbs-down',
			skip: 'arrow-right',
			agree: 'thumbs-up'
		});
		expect(isVotingButtonIconId('thumbs-down')).toBe(true);
		expect(isVotingButtonIconId('thumbs-up')).toBe(true);
	});

	it('accepts complete translated labels and predefined icons', () => {
		const parsed = conversationCardSchema.parse({
			...statementCard,
			votingButtons: {
				defaultLanguage: 'sk',
				icons: { ...defaultVotingButtonIcons, skip: 'none' },
				translations: {
					sk: { agree: 'Súhlasím', disagree: 'Nesúhlasím', skip: 'Preskočiť' }
				}
			}
		});

		expect(parsed.kind === 'statement' && parsed.votingButtons?.translations.sk.agree).toBe(
			'Súhlasím'
		);
	});

	it('rejects icon identifiers outside the supported set', () => {
		expect(isVotingButtonIconId('sparkles')).toBe(false);
		expect(() =>
			conversationCardSchema.parse({
				...statementCard,
				votingButtons: {
					defaultLanguage: 'en',
					icons: { ...defaultVotingButtonIcons, agree: 'sparkles' },
					translations: {}
				}
			})
		).toThrow();
	});
});
