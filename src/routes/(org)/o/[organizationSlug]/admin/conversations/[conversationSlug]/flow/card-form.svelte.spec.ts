import * as m from '$lib/paraglide/messages';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import CardForm from './card-form.svelte';

describe('CardForm select options', () => {
	it.each(['single-select', 'multiple-select'] as const)(
		'adds an option to a new %s card without reusing a keyed row ID',
		async (kind) => {
			await render(CardForm, {
				kind,
				cancelHref: '/flow',
				submitLabel: 'Create card'
			});

			await userEvent.click(
				page.getByRole('button', { name: m.conversation_admin_flow_add_option() })
			);

			await expect
				.element(
					page.getByRole('textbox', {
						name: m.conversation_admin_flow_option({ number: 3 })
					})
				)
				.toBeVisible();
			await expect
				.element(page.getByRole('heading', { name: m.conversation_admin_flow_preview_title() }))
				.toBeVisible();
		}
	);

	it('configures an Other answer and previews its text field', async () => {
		await render(CardForm, {
			kind: 'single-select',
			cancelHref: '/flow',
			submitLabel: 'Create card'
		});

		await userEvent.click(
			page.getByRole('checkbox', { name: m.conversation_admin_flow_other_enabled() })
		);
		await userEvent.fill(
			page.getByRole('textbox', { name: m.conversation_admin_flow_other_label() }),
			'Somewhere else'
		);
		await expect.element(page.getByRole('radio', { name: 'Somewhere else' })).toBeVisible();
	});

	it('locks options after people have answered', async () => {
		await render(CardForm, {
			kind: 'single-select',
			config: {
				prompt: 'Choose one',
				options: [
					{ value: 'yes', label: 'Yes' },
					{ value: 'no', label: 'No' }
				],
				required: true
			},
			cancelHref: '/flow',
			submitLabel: 'Save changes',
			hasAnswers: true
		});

		await expect
			.element(page.getByRole('button', { name: m.conversation_admin_flow_add_option() }))
			.toBeDisabled();
		await expect
			.element(
				page.getByRole('button', { name: m.conversation_admin_flow_remove_option({ number: 1 }) })
			)
			.toBeDisabled();
		await expect
			.element(page.getByText(m.conversation_admin_flow_answered_lock_note()))
			.toBeVisible();
	});

	it('locks an existing Other contract after people have answered', async () => {
		await render(CardForm, {
			kind: 'single-select',
			config: {
				prompt: 'Choose one',
				options: [{ value: 'yes', label: 'Yes' }],
				other: { label: 'Other', placeholder: 'Describe it', maxLength: 100 },
				required: true
			},
			cancelHref: '/flow',
			submitLabel: 'Save changes',
			hasAnswers: true
		});

		await expect
			.element(page.getByRole('checkbox', { name: m.conversation_admin_flow_other_enabled() }))
			.toBeDisabled();
		await expect
			.element(page.getByRole('textbox', { name: m.conversation_admin_flow_other_label() }))
			.toHaveAttribute('readonly');
	});
});
