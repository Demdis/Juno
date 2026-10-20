import * as m from '$lib/paraglide/messages';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import CardForm from './card-form.svelte';

const markdown = '**Important**\n\n- First item\n\n[Read more](https://example.com/details)';
const flowKinds = [
	'agreement',
	'single-select',
	'multiple-select',
	'short-text',
	'long-text',
	'email',
	'rating',
	'consent',
	'text',
	'sign-in',
	'cluster-result'
] as const;

const config = {
	title: '**Plain title**',
	body: markdown,
	prompt: markdown,
	options: [{ value: 'yes', label: '**Plain option**' }],
	label: '**Plain label**',
	required: false,
	maxLength: 500,
	maxSelections: 1,
	description: 'Consent description',
	consentLabel: '**Plain consent label**',
	helpText: 'Consent help',
	ratingType: 'stars',
	min: 0,
	max: 5
};

describe('CardForm special-card Markdown', () => {
	it.each(flowKinds)(
		'edits and previews %s Markdown without submitting toolbar actions',
		async (kind) => {
			const body = ['text', 'sign-in', 'cluster-result'].includes(kind);
			const field = body ? 'body' : 'prompt';
			const ariaLabel = body
				? m.conversation_admin_flow_body_label()
				: kind === 'consent'
					? m.conversation_admin_flow_prompt_label()
					: m.conversation_admin_flow_question_label();
			const { container } = await render(CardForm, {
				kind,
				config,
				cancelHref: '/flow',
				submitLabel: 'Save changes'
			});
			const editor = page.getByRole('textbox', { name: ariaLabel, exact: true });
			await expect.element(editor).toHaveAttribute('contenteditable', 'true');
			const preview = container.querySelector<HTMLElement>(
				'[data-slot="conversation-card-renderer"]'
			)!;
			await expect
				.element(preview.querySelector<HTMLElement>('strong')!)
				.toHaveTextContent('Important');
			await expect
				.element(preview.querySelector<HTMLElement>('li')!)
				.toHaveTextContent('First item');
			await expect
				.element(preview.querySelector<HTMLAnchorElement>('a[href="https://example.com/details"]')!)
				.toHaveTextContent('Read more');
			expect(new FormData(container.querySelector('form')!).get(field)).toBe(markdown);

			let submissions = 0;
			container.querySelector('form')!.addEventListener('submit', (event) => {
				event.preventDefault();
				submissions += 1;
			});
			await userEvent.fill(editor, 'Updated copy');
			await expect
				.element(preview.querySelector<HTMLElement>('strong')!)
				.toHaveTextContent('Updated copy');
			expect(new FormData(container.querySelector('form')!).get(field)).toBe('**Updated copy**');
			const toolbar = container.querySelector('.markdown-editor .toolbar')!;
			for (const button of toolbar.querySelectorAll('button')) {
				expect(button).toHaveAttribute('type', 'button');
			}
			const beforeFormatting = Array.from(new FormData(container.querySelector('form')!).entries());
			await userEvent.click(
				toolbar.querySelector<HTMLButtonElement>(`button[title="${m.markdown_editor_bold()}"]`)!
			);
			expect(submissions).toBe(0);
			expect(Array.from(new FormData(container.querySelector('form')!).entries())).toEqual(
				beforeFormatting
			);
		}
	);

	it.each([
		['description', m.conversation_admin_flow_consent_description_label()],
		['helpText', m.conversation_admin_flow_additional_help_text()]
	])('edits and serializes consent %s as Markdown', async (field, ariaLabel) => {
		const { container } = await render(CardForm, {
			kind: 'consent',
			config: { ...config, prompt: 'Consent', [field]: markdown },
			cancelHref: '/flow',
			submitLabel: 'Save changes'
		});
		const editor = page.getByRole('textbox', { name: ariaLabel, exact: true });
		await expect.element(editor).toHaveAttribute('contenteditable', 'true');
		const preview = container.querySelector<HTMLElement>(
			'[data-slot="conversation-card-renderer"]'
		)!;
		await expect
			.element(preview.querySelector<HTMLElement>('strong')!)
			.toHaveTextContent('Important');
		await expect.element(preview.querySelector<HTMLElement>('li')!).toHaveTextContent('First item');
		await expect
			.element(preview.querySelector('a')!)
			.toHaveAttribute('href', 'https://example.com/details');
		await userEvent.fill(editor, 'Updated consent');
		await expect
			.element(preview.querySelector<HTMLElement>('strong')!)
			.toHaveTextContent('Updated consent');
		expect(new FormData(container.querySelector('form')!).get(field)).toBe('**Updated consent**');
		for (const button of container.querySelectorAll('.toolbar button')) {
			expect(button).toHaveAttribute('type', 'button');
		}
	});

	it('keeps required Markdown validation and focuses the editor when empty', async () => {
		const { container } = await render(CardForm, {
			kind: 'text',
			config: { title: 'Information' },
			cancelHref: '/flow',
			submitLabel: 'Create card'
		});
		const editor = page.getByRole('textbox', { name: m.conversation_admin_flow_body_label() });
		await expect.element(editor).toBeVisible();
		const form = container.querySelector('form')!;
		expect(form.checkValidity()).toBe(false);
		await userEvent.click(page.getByRole('button', { name: 'Create card', exact: true }));
		await expect.element(editor).toHaveFocus();
		await userEvent.fill(editor, 'Required body');
		expect(form.checkValidity()).toBe(true);
		expect(new FormData(form).getAll('body')).toEqual(['Required body']);
	});

	it('adds a link through the shared editor without submitting the card form', async () => {
		const { container } = await render(CardForm, {
			kind: 'text',
			config: { title: 'Information', body: 'Policy' },
			cancelHref: '/flow',
			submitLabel: 'Save changes'
		});
		const editor = page.getByRole('textbox', { name: m.conversation_admin_flow_body_label() });
		await expect.element(editor).toBeVisible();
		let submissions = 0;
		container.querySelector('form')!.addEventListener('submit', (event) => {
			event.preventDefault();
			submissions += 1;
		});
		await userEvent.click(editor);
		await userEvent.keyboard('{Home}{Shift>}{End}{/Shift}');
		await userEvent.click(
			page.getByRole('button', { name: m.markdown_editor_link(), exact: true })
		);
		await userEvent.fill(
			page.getByRole('textbox', { name: m.markdown_editor_url(), exact: true }),
			'https://example.com/policy'
		);
		await userEvent.click(
			page.getByRole('button', { name: m.markdown_editor_apply_link(), exact: true })
		);
		expect(new FormData(container.querySelector('form')!).get('body')).toBe(
			'[Policy](https://example.com/policy)'
		);
		await expect
			.element(page.getByRole('article').getByRole('link', { name: 'Policy', exact: true }))
			.toHaveAttribute('href', 'https://example.com/policy');
		expect(submissions).toBe(0);
	});

	it('retains a new consent draft after clicking Bold with all rich fields filled', async () => {
		const { container } = await render(CardForm, {
			kind: 'consent',
			cancelHref: '/flow',
			submitLabel: 'Create card'
		});
		await expect
			.element(
				page.getByRole('textbox', { name: m.conversation_admin_flow_prompt_label(), exact: true })
			)
			.toBeVisible();
		const form = container.querySelector('form')!;
		let submissions = 0;
		let resets = 0;
		form.addEventListener('submit', (event) => {
			event.preventDefault();
			submissions += 1;
		});
		form.addEventListener('reset', () => {
			resets += 1;
		});
		await userEvent.fill(
			page.getByRole('textbox', { name: m.conversation_admin_flow_prompt_label(), exact: true }),
			'Consent prompt'
		);
		await userEvent.fill(
			page.getByRole('textbox', {
				name: m.conversation_admin_flow_consent_description_label(),
				exact: true
			}),
			'Consent description'
		);
		await userEvent.fill(
			page.getByRole('textbox', {
				name: m.conversation_admin_flow_checkbox_wording(),
				exact: true
			}),
			'I agree'
		);
		const help = page.getByRole('textbox', {
			name: m.conversation_admin_flow_additional_help_text(),
			exact: true
		});
		await userEvent.fill(help, 'Consent help');
		const beforeFormatting = Array.from(new FormData(form).entries());
		const bold = container.querySelectorAll<HTMLButtonElement>(
			`.markdown-editor button[title="${m.markdown_editor_bold()}"]`
		)[2];
		await userEvent.click(bold);
		await expect.element(bold).toHaveAttribute('aria-pressed', 'true');
		expect(submissions).toBe(0);
		expect(resets).toBe(0);
		expect(Array.from(new FormData(form).entries())).toEqual(beforeFormatting);
		expect(new FormData(form).get('prompt')).toBe('Consent prompt');
		expect(new FormData(form).get('description')).toBe('Consent description');
		expect(new FormData(form).get('helpText')).toBe('Consent help');
	});

	it('locks answered consent Markdown while retaining values and editable help', async () => {
		const { container } = await render(CardForm, {
			kind: 'consent',
			config: { ...config, description: markdown, helpText: markdown },
			hasAnswers: true,
			cancelHref: '/flow',
			submitLabel: 'Save changes'
		});
		for (const name of [
			m.conversation_admin_flow_prompt_label(),
			m.conversation_admin_flow_consent_description_label()
		]) {
			const editor = page.getByRole('textbox', { name, exact: true });
			await expect.element(editor).toHaveAttribute('contenteditable', 'false');
		}
		const lockedEditors = container.querySelectorAll('.markdown-editor.disabled');
		expect(lockedEditors).toHaveLength(2);
		for (const editor of lockedEditors) {
			for (const control of editor.querySelectorAll('button, select'))
				expect(control).toBeDisabled();
		}
		await expect
			.element(page.getByRole('textbox', { name: m.conversation_admin_flow_checkbox_wording() }))
			.toHaveAttribute('readonly');
		const help = page.getByRole('textbox', {
			name: m.conversation_admin_flow_additional_help_text(),
			exact: true
		});
		await expect.element(help).toHaveAttribute('contenteditable', 'true');
		await userEvent.fill(help, 'Updated help');
		const data = new FormData(container.querySelector('form')!);
		expect(data.getAll('prompt')).toEqual([markdown]);
		expect(data.getAll('description')).toEqual([markdown]);
		expect(data.get('consentLabel')).toBe('**Plain consent label**');
		expect(data.get('helpText')).toBe('**Updated help**');
	});

	it.each([
		['text', 'title', m.conversation_admin_flow_title_label()],
		['short-text', 'label', m.conversation_admin_flow_field_label()],
		['consent', 'consentLabel', m.conversation_admin_flow_checkbox_wording()]
	] as const)('keeps %s %s a plain input', async (kind, field, name) => {
		const { container } = await render(CardForm, {
			kind,
			config,
			cancelHref: '/flow',
			submitLabel: 'Save changes'
		});
		const input = page.getByRole('textbox', { name, exact: true });
		await expect.element(input).toBeVisible();
		expect(container.querySelector<HTMLInputElement>(`input[name="${field}"]`)?.type).toBe('text');
		await userEvent.fill(input, '**Still plain**');
		expect(new FormData(container.querySelector('form')!).get(field)).toBe('**Still plain**');
		await expect
			.element(container.querySelector<HTMLElement>('[data-slot="conversation-card-renderer"]')!)
			.toHaveTextContent('**Still plain**');
	});
});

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
