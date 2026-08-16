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

	it('rejects an agreement question without a prompt', () => {
		const formData = new FormData();
		formData.set('kind', 'agreement');

		expect(parseOrganizationFlowCard(formData)).toMatchObject({ success: false });
	});
});
