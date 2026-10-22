import * as m from '$lib/paraglide/messages';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Detail from './[flowCardId]/+page.svelte';
import Inventory from './+page.svelte';

const card = {
	id: 'card',
	number: 1,
	kind: 'single-select',
	status: 'active',
	position: 2,
	config: { prompt: 'Choose one', options: [{ value: 'yes', label: 'Yes' }] },
	hasAnswers: true,
	updatedAt: '2026-10-17T00:00:00Z'
};
const data = {
	organization: { slug: 'demo' },
	conversation: { slug: 'test', initialVoteTarget: 8 },
	card,
	flowCard: card,
	canManageFlow: false,
	participantCount: 0,
	answers: [],
	summary: {
		presentation: 'options',
		responseCount: 0,
		answeredCount: 0,
		blankCount: 0,
		lastResponseAt: null,
		distribution: [],
		rating: null,
		samples: [],
		multipleSelection: false
	}
};
describe('canonical card detail views', () => {
	it('keeps zero-answer results readable without mutation controls', async () => {
		await render(Detail, { data, form: null } as never);
		await expect.element(page.getByRole('heading', { name: 'Choose one' })).toBeVisible();
		await expect
			.element(page.getByText(m.conversation_admin_flow_answers_none(), { exact: true }))
			.toBeVisible();
		await expect
			.element(page.getByText(m.conversation_admin_flow_edit_card(), { exact: true }))
			.not.toBeInTheDocument();
	});
	it('does not render respondent rows for flow-only readers', async () => {
		await render(Detail, { data: { ...data, summary: null, answers: null }, form: null } as never);
		await expect.element(page.getByRole('heading', { name: 'Choose one' })).toBeVisible();
		await expect.element(page.getByRole('table')).not.toBeInTheDocument();
	});
	it('combines results with separately gated, locked editing and archive controls', async () => {
		await render(Detail, { data: { ...data, canManageFlow: true }, form: null } as never);
		await userEvent.click(page.getByText(m.conversation_admin_flow_edit_card(), { exact: true }));
		await expect
			.element(page.getByRole('button', { name: m.conversation_admin_flow_save_changes() }))
			.toBeVisible();
		await expect
			.element(page.getByRole('button', { name: m.conversation_admin_flow_add_option() }))
			.toBeDisabled();
		await expect
			.element(page.getByRole('button', { name: m.conversation_admin_flow_remove(), exact: true }))
			.toBeVisible();
	});
	it('never exposes editing for archived cards even to managers', async () => {
		await render(Detail, {
			data: {
				...data,
				flowCard: { ...card, status: 'archived' },
				card: { ...card, status: 'archived' },
				canManageFlow: true
			},
			form: null
		} as never);
		await expect
			.element(page.getByText(m.conversation_admin_answers_status_archived(), { exact: true }))
			.toBeVisible();
		await expect
			.element(page.getByRole('button', { name: m.conversation_admin_flow_remove(), exact: true }))
			.not.toBeInTheDocument();
	});
	it('links active and historical inventory cards to canonical detail for readers', async () => {
		await render(Inventory, {
			data: {
				...data,
				flowCards: [card],
				historicalCards: [
					{ ...card, id: 'old', number: 2, status: 'archived', config: { prompt: 'Old card' } }
				],
				conversationPermissions: { canManageFlow: false }
			},
			form: null
		} as never);
		await expect
			.element(page.getByRole('link', { name: 'Choose one', exact: true }))
			.toHaveAttribute('href', '/o/demo/admin/conversations/test/flow/card');
		await expect
			.element(page.getByRole('link', { name: '#2 · Old card', exact: true }))
			.toHaveAttribute('href', '/o/demo/admin/conversations/test/flow/old');
	});
});
