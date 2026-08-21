import type { ConversationCard } from '$lib/conversation-voting/contracts';
import { describe, expect, it } from 'vitest';
import { validateFlowCardAnswer } from './conversation-flow-answer';

const agreementCard: Extract<ConversationCard, { kind: 'agreement' }> = {
	kind: 'agreement',
	cardInstanceId: 'agreement',
	prompt: 'Public transport should be free.'
};

const singleSelectCard: Extract<ConversationCard, { kind: 'single-select' }> = {
	kind: 'single-select',
	cardInstanceId: 'single',
	prompt: 'Choose one',
	required: true,
	options: [
		{ value: 'available', label: 'Available' },
		{ value: 'disabled', label: 'Disabled', disabled: true }
	]
};

const multipleSelectCard: Extract<ConversationCard, { kind: 'multiple-select' }> = {
	kind: 'multiple-select',
	cardInstanceId: 'multiple',
	prompt: 'Choose two',
	required: true,
	maxSelections: 2,
	options: [
		{ value: 'one', label: 'One' },
		{ value: 'two', label: 'Two' },
		{ value: 'three', label: 'Three' }
	]
};

describe('validateFlowCardAnswer', () => {
	it('stores agreement responses as metadata instead of statement votes', () => {
		for (const value of ['agree', 'disagree', 'skip'] as const) {
			expect(validateFlowCardAnswer(agreementCard, { kind: 'agreement', value })).toEqual({
				valid: true,
				metadata: { kind: 'agreement', answer: { value } }
			});
		}
		expect(
			validateFlowCardAnswer(agreementCard, { kind: 'single-select', value: 'agree' })
		).toMatchObject({ valid: false, code: 'answer-mismatch' });
	});

	it('accepts an enabled configured option and rejects missing or disabled options', () => {
		expect(
			validateFlowCardAnswer(singleSelectCard, { kind: 'single-select', value: 'available' })
		).toEqual({
			valid: true,
			metadata: { kind: 'single-select', answer: { value: 'available' } }
		});
		expect(
			validateFlowCardAnswer(singleSelectCard, { kind: 'single-select', value: 'disabled' })
		).toMatchObject({ valid: false });
		expect(
			validateFlowCardAnswer(singleSelectCard, { kind: 'single-select', value: null })
		).toMatchObject({ valid: false });
	});

	it('rejects duplicate, excessive, and unknown multiple selections', () => {
		expect(
			validateFlowCardAnswer(multipleSelectCard, {
				kind: 'multiple-select',
				values: ['one', 'one']
			})
		).toMatchObject({ valid: false });
		expect(
			validateFlowCardAnswer(multipleSelectCard, {
				kind: 'multiple-select',
				values: ['one', 'two', 'three']
			})
		).toMatchObject({ valid: false });
		expect(
			validateFlowCardAnswer(multipleSelectCard, {
				kind: 'multiple-select',
				values: ['unknown']
			})
		).toMatchObject({ valid: false });
	});

	it('normalizes text and enforces required and configured length rules', () => {
		const card: Extract<ConversationCard, { kind: 'short-text' }> = {
			kind: 'short-text',
			cardInstanceId: 'short',
			prompt: 'Answer',
			label: 'Answer',
			maxLength: 5,
			required: true
		};
		expect(validateFlowCardAnswer(card, { kind: 'short-text', value: '  yes  ' })).toEqual({
			valid: true,
			metadata: { kind: 'short-text', answer: { value: 'yes' } }
		});
		expect(validateFlowCardAnswer(card, { kind: 'short-text', value: '   ' })).toMatchObject({
			valid: false
		});
		expect(validateFlowCardAnswer(card, { kind: 'short-text', value: 'longer' })).toMatchObject({
			valid: false
		});
	});

	it('accepts only the sign-in card skip acknowledgement without metadata', () => {
		const card: Extract<ConversationCard, { kind: 'sign-in' }> = {
			kind: 'sign-in',
			cardInstanceId: 'sign-in',
			title: 'Keep your participation',
			body: 'Sign in or create an account.'
		};
		expect(validateFlowCardAnswer(card, { kind: 'sign-in', value: 'skip' })).toEqual({
			valid: true,
			metadata: undefined
		});
		expect(validateFlowCardAnswer(card, { kind: 'text', value: true })).toMatchObject({
			valid: false,
			code: 'answer-mismatch'
		});
	});

	it('stores normalized email values and rejects malformed addresses', () => {
		const card: Extract<ConversationCard, { kind: 'email' }> = {
			kind: 'email',
			cardInstanceId: 'email',
			prompt: 'Email?',
			required: false
		};
		expect(validateFlowCardAnswer(card, { kind: 'email', value: ' person@example.com ' })).toEqual({
			valid: true,
			metadata: { kind: 'email', answer: { value: 'person@example.com' } }
		});
		expect(validateFlowCardAnswer(card, { kind: 'email', value: 'not-an-email' })).toMatchObject({
			valid: false
		});
	});
});
