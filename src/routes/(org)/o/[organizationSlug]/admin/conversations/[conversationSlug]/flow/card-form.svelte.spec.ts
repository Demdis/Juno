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
			await expect.element(page.getByRole('heading', { name: 'Preview' })).toBeVisible();
		}
	);
});
