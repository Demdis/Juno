import { describe, expect, it } from 'vitest';
import {
	predefinedStatementRejections,
	resolveStatementRejection,
	statementRejectionTypeLabel
} from './statement-rejection';

describe('statement rejection catalog', () => {
	it('uses the hardcoded value for a predefined type', () => {
		expect(resolveStatementRejection('question', 'ignored custom text')).toEqual({
			type: 'question',
			value: 'Je otázka.'
		});
	});

	it('covers the full predefined catalog plus other', () => {
		expect(predefinedStatementRejections.map((reason) => reason.type)).toEqual([
			'hate_speech',
			'vulgar',
			'oppressive_ideology',
			'dignity_attack',
			'question',
			'duplicate',
			'not_yes_no',
			'off_topic',
			'not_original',
			'unclear'
		]);
	});

	it('stores typed text as other', () => {
		expect(resolveStatementRejection('other', '  Needs a rewrite.  ')).toEqual({
			type: 'other',
			value: 'Needs a rewrite.'
		});
	});

	it('rejects empty other comments and unknown types', () => {
		expect(resolveStatementRejection('other', '   ')).toBeUndefined();
		expect(resolveStatementRejection('spam', 'nope')).toBeUndefined();
		expect(resolveStatementRejection('out_of_context', 'legacy')).toBeUndefined();
	});

	it('labels missing types as other so older rows still display', () => {
		expect(statementRejectionTypeLabel(null)).toBe('Other');
		expect(statementRejectionTypeLabel('hate_speech')).toBe('Hate speech');
	});
});
