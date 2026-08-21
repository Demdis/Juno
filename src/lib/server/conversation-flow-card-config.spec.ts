import { describe, expect, it } from 'vitest';
import { parseOrganizationFlowCard } from './conversation-flow-card-config';

describe('parseOrganizationFlowCard', () => {
	it('parses an agreement question without statement configuration', () => {
		const formData = new FormData();
		formData.set('kind', 'agreement');
		formData.set('prompt', 'Public transport should be free.');

		expect(parseOrganizationFlowCard(formData)).toEqual({
			success: true,
			kind: 'agreement',
			config: { prompt: 'Public transport should be free.' }
		});
	});

	it('preserves existing option values while labels are edited and accepts new options', () => {
		const formData = new FormData();
		formData.set('kind', 'multiple-select');
		formData.set('prompt', 'Which services do you use?');
		formData.set('options', 'bus|Public bus\nrail|Regional rail\nCycling');
		formData.set('maxSelections', '2');
		formData.set('required', 'on');

		expect(parseOrganizationFlowCard(formData)).toEqual({
			success: true,
			kind: 'multiple-select',
			config: {
				prompt: 'Which services do you use?',
				options: [
					{ value: 'bus', label: 'Public bus' },
					{ value: 'rail', label: 'Regional rail' },
					{ value: 'option-3-cycling', label: 'Cycling' }
				],
				required: true,
				maxSelections: 2
			}
		});
	});

	it('keeps option values unique when a new option repeats an existing label', () => {
		const formData = new FormData();
		formData.set('kind', 'single-select');
		formData.set('prompt', 'Choose one');
		formData.set('options', 'option-2-bus|Bus\nBus');

		expect(parseOrganizationFlowCard(formData)).toEqual({
			success: true,
			kind: 'single-select',
			config: {
				prompt: 'Choose one',
				options: [
					{ value: 'option-2-bus', label: 'Bus' },
					{ value: 'option-2-bus-2', label: 'Bus' }
				],
				required: false
			}
		});
	});

	it('parses editable email configuration', () => {
		const formData = new FormData();
		formData.set('kind', 'email');
		formData.set('prompt', 'Where should we send updates?');
		formData.set('label', 'Email address');
		formData.set('placeholder', 'you@example.com');

		expect(parseOrganizationFlowCard(formData)).toEqual({
			success: true,
			kind: 'email',
			config: {
				prompt: 'Where should we send updates?',
				label: 'Email address',
				placeholder: 'you@example.com',
				required: false
			}
		});
	});

	it('parses a sign-in card as presentation-only configuration', () => {
		const formData = new FormData();
		formData.set('kind', 'sign-in');
		formData.set('title', 'Keep your participation');
		formData.set('body', 'Sign in or create an account.');

		expect(parseOrganizationFlowCard(formData)).toEqual({
			success: true,
			kind: 'sign-in',
			config: {
				title: 'Keep your participation',
				body: 'Sign in or create an account.'
			}
		});
	});

	it('rejects an agreement question without a prompt', () => {
		const formData = new FormData();
		formData.set('kind', 'agreement');

		expect(parseOrganizationFlowCard(formData)).toMatchObject({ success: false });
	});
});
