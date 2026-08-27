import * as m from '$lib/paraglide/messages';
import { describe, expect, it } from 'vitest';
import { flowCardTitle, formatFlowCardAnswer } from './format-answer';

describe('flowCardTitle', () => {
	it('prefers title, then prompt, then the fallback', () => {
		expect(flowCardTitle({ title: 'Welcome' }, 'Card')).toBe('Welcome');
		expect(flowCardTitle({ prompt: 'Age group?' }, 'Card')).toBe('Age group?');
		expect(flowCardTitle({}, 'Card')).toBe('Card');
	});
});

describe('formatFlowCardAnswer', () => {
	it('formats select answers with current option labels', () => {
		const config = {
			options: [
				{ value: 'bus', label: 'Public bus' },
				{ value: 'rail', label: 'Rail' }
			],
			other: { label: 'Another mode', maxLength: 100 }
		};
		expect(
			formatFlowCardAnswer({
				kind: 'single-select',
				answer: { value: 'bus' },
				config
			})
		).toBe('Public bus');
		expect(
			formatFlowCardAnswer({
				kind: 'multiple-select',
				answer: { values: ['bus', 'rail'] },
				config
			})
		).toBe('Public bus, Rail');
		expect(
			formatFlowCardAnswer({
				kind: 'single-select',
				answer: { value: null, otherText: 'Ferry' },
				config
			})
		).toBe('Another mode: Ferry');
		expect(
			formatFlowCardAnswer({
				kind: 'multiple-select',
				answer: { values: ['bus'], otherText: 'Ferry' },
				config
			})
		).toBe('Public bus, Another mode: Ferry');
	});

	it('formats agreement, consent, and empty answers', () => {
		expect(
			formatFlowCardAnswer({ kind: 'agreement', answer: { value: 'disagree' }, config: {} })
		).toBe(m.conversation_action_disagree());
		expect(formatFlowCardAnswer({ kind: 'consent', answer: { value: true }, config: {} })).toBe(
			m.conversation_admin_flow_answers_value_agreed()
		);
		expect(formatFlowCardAnswer({ kind: 'email', answer: { value: null }, config: {} })).toBe(
			m.conversation_admin_flow_answers_value_none()
		);
		expect(formatFlowCardAnswer({ kind: 'rating', answer: { value: 4 }, config: {} })).toBe('4');
		expect(formatFlowCardAnswer({ kind: 'rating', answer: { value: 0 }, config: {} })).toBe('0');
		expect(formatFlowCardAnswer({ kind: 'text', answer: null, config: {} })).toBe(
			m.conversation_admin_flow_answers_value_acknowledged()
		);
	});
});
