import { describe, expect, it } from 'vitest';
import {
	isFlowCardConfigFieldLocked,
	resolveOrganizationFlowCardUpdate
} from './card-update-policy';

const selectConfig = {
	prompt: 'Which services do you use?',
	options: [
		{ value: 'bus', label: 'Bus' },
		{ value: 'rail', label: 'Rail' }
	],
	required: true
};

describe('resolveOrganizationFlowCardUpdate', () => {
	it('accepts any same-kind change when nobody has answered', () => {
		expect(
			resolveOrganizationFlowCardUpdate({
				currentKind: 'single-select',
				nextKind: 'single-select',
				currentConfig: selectConfig,
				nextConfig: {
					...selectConfig,
					options: [{ value: 'walk', label: 'Walk' }],
					required: false
				},
				hasAnswers: false
			})
		).toEqual({
			status: 'ok',
			config: {
				...selectConfig,
				options: [{ value: 'walk', label: 'Walk' }],
				required: false
			}
		});
	});

	it('allows prompt edits after answers and keeps the option contract', () => {
		expect(
			resolveOrganizationFlowCardUpdate({
				currentKind: 'single-select',
				nextKind: 'single-select',
				currentConfig: selectConfig,
				nextConfig: {
					...selectConfig,
					prompt: 'Which transport do you use most?'
				},
				hasAnswers: true
			})
		).toEqual({
			status: 'ok',
			config: {
				...selectConfig,
				prompt: 'Which transport do you use most?'
			}
		});
	});

	it('rejects option, Other, required, and consent-text edits after answers', () => {
		expect(
			resolveOrganizationFlowCardUpdate({
				currentKind: 'single-select',
				nextKind: 'single-select',
				currentConfig: selectConfig,
				nextConfig: {
					...selectConfig,
					options: [{ value: 'bus', label: 'Public bus' }]
				},
				hasAnswers: true
			})
		).toEqual({ status: 'locked' });

		expect(
			resolveOrganizationFlowCardUpdate({
				currentKind: 'single-select',
				nextKind: 'single-select',
				currentConfig: selectConfig,
				nextConfig: {
					...selectConfig,
					other: { label: 'Other', maxLength: 100 }
				},
				hasAnswers: true
			})
		).toEqual({ status: 'locked' });

		expect(
			resolveOrganizationFlowCardUpdate({
				currentKind: 'short-text',
				nextKind: 'short-text',
				currentConfig: { prompt: 'Why?', label: 'Answer', maxLength: 500, required: true },
				nextConfig: { prompt: 'Why?', label: 'Answer', maxLength: 200, required: true },
				hasAnswers: true
			})
		).toEqual({ status: 'locked' });

		expect(
			resolveOrganizationFlowCardUpdate({
				currentKind: 'consent',
				nextKind: 'consent',
				currentConfig: {
					prompt: 'Consent',
					description: 'We will use this for research.',
					consentLabel: 'I agree'
				},
				nextConfig: {
					prompt: 'Consent',
					description: 'Changed legal text.',
					consentLabel: 'I agree'
				},
				hasAnswers: true
			})
		).toEqual({ status: 'locked' });
	});

	it('allows consent help text and information-card copy after answers', () => {
		expect(
			resolveOrganizationFlowCardUpdate({
				currentKind: 'consent',
				nextKind: 'consent',
				currentConfig: {
					prompt: 'Consent',
					description: 'We will use this for research.',
					consentLabel: 'I agree'
				},
				nextConfig: {
					prompt: 'Consent',
					description: 'We will use this for research.',
					consentLabel: 'I agree',
					helpText: 'You can leave later.'
				},
				hasAnswers: true
			})
		).toEqual({
			status: 'ok',
			config: {
				prompt: 'Consent',
				description: 'We will use this for research.',
				consentLabel: 'I agree',
				helpText: 'You can leave later.'
			}
		});

		expect(
			resolveOrganizationFlowCardUpdate({
				currentKind: 'text',
				nextKind: 'text',
				currentConfig: { title: 'Welcome', body: 'Hello' },
				nextConfig: { title: 'Welcome back', body: 'Updated body' },
				hasAnswers: true
			})
		).toEqual({
			status: 'ok',
			config: { title: 'Welcome back', body: 'Updated body' }
		});
	});

	it('rejects a kind change', () => {
		expect(
			resolveOrganizationFlowCardUpdate({
				currentKind: 'email',
				nextKind: 'short-text',
				currentConfig: { prompt: 'Email?', required: false },
				nextConfig: { prompt: 'Email?', label: 'Email', maxLength: 320, required: false },
				hasAnswers: false
			})
		).toEqual({ status: 'kind-change' });
	});
});

describe('isFlowCardConfigFieldLocked', () => {
	it('locks select options after answers and leaves the prompt editable', () => {
		expect(isFlowCardConfigFieldLocked('single-select', 'options', true)).toBe(true);
		expect(isFlowCardConfigFieldLocked('single-select', 'prompt', true)).toBe(false);
		expect(isFlowCardConfigFieldLocked('single-select', 'options', false)).toBe(false);
	});
});
