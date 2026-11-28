import type {
	ConversationCard,
	ParticipantClusterResult
} from '$lib/conversation-voting/contracts';
import * as m from '$lib/paraglide/messages';
import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ConversationCardRenderer from './conversation-card-renderer.svelte';

const markdown = '**Important**\n\n- First item\n\n[Read more](https://example.com/details)';
const plain = '**Plain wording**';
const base = { cardInstanceId: 'markdown-fixture' };
const cards = [
	{ ...base, kind: 'agreement', prompt: markdown },
	{
		...base,
		kind: 'single-select',
		prompt: markdown,
		options: [{ value: 'yes', label: plain }],
		required: false
	},
	{
		...base,
		kind: 'multiple-select',
		prompt: markdown,
		options: [{ value: 'yes', label: plain }],
		required: false
	},
	{ ...base, kind: 'short-text', prompt: markdown, label: plain, maxLength: 500, required: false },
	{ ...base, kind: 'long-text', prompt: markdown, label: plain, maxLength: 2000, required: false },
	{ ...base, kind: 'email', prompt: markdown, label: plain, required: false },
	{
		...base,
		kind: 'rating',
		prompt: markdown,
		ratingType: 'stars',
		min: 0,
		max: 5,
		lowLabel: plain,
		highLabel: 'High **label**',
		required: false
	},
	{ ...base, kind: 'consent', prompt: markdown, description: 'Description', consentLabel: plain },
	{ ...base, kind: 'text', title: plain, body: markdown },
	{ ...base, kind: 'sign-in', title: plain, body: markdown },
	{ ...base, kind: 'cluster-result', title: plain, body: markdown }
] satisfies Exclude<ConversationCard, { kind: 'statement' }>[];

const progress = { completed: 0, target: 8, available: 8, visible: false };
const ready = {
	status: 'ready',
	voteVersion: 1,
	generatedAt: '2025-01-01T00:00:00.000Z',
	cluster: { id: 'group-a', label: 'Example group', summary: 'Group summary', participantCount: 24 }
} satisfies ParticipantClusterResult;

async function expectRichCopy(container: HTMLElement) {
	await expect.element(page.getByText('Important', { exact: true })).toBeVisible();
	await expect
		.element(container.querySelector<HTMLElement>('.markdown-renderer strong')!)
		.toHaveTextContent('Important');
	await expect
		.element(container.querySelector<HTMLElement>('.markdown-renderer li')!)
		.toHaveTextContent('First item');
	await expect
		.element(container.querySelector<HTMLAnchorElement>('.markdown-renderer a')!)
		.toHaveTextContent('Read more');
	expect(container.querySelector('.markdown-renderer a')).toHaveAttribute(
		'href',
		'https://example.com/details'
	);
	// Markdown blocks cannot live inside a heading, even when the prompt used to be an h2.
	expect(
		container.querySelector(
			'h2 p, h2 ul, h2 ol, h2 div, h2 blockquote, h2 h1, h2 h2, h2 h3, h2 table, h2 pre'
		)
	).toBeNull();
}

describe('ConversationCardRenderer special-card Markdown', () => {
	it.each(cards)('renders $kind rich copy through the participant renderer', async (card) => {
		const { container } = await render(ConversationCardRenderer, {
			card,
			progress,
			clusterResult: ready
		});
		await expectRichCopy(container);
		if ('title' in card) {
			await expect.element(page.getByRole('heading', { name: plain, exact: true })).toBeVisible();
		}
	});

	it.each(cards.filter((card) => card.kind !== 'agreement' && card.kind !== 'rating'))(
		'keeps $kind titles, options and labels plain',
		async (card) => {
			const { container } = await render(ConversationCardRenderer, {
				card,
				progress,
				clusterResult: ready
			});
			await expect.element(page.getByText(plain, { exact: true })).toBeVisible();
			for (const element of container.querySelectorAll('label, h2, h3')) {
				if (element.textContent?.includes(plain)) {
					expect(element.querySelector('strong, em, a')).toBeNull();
				}
			}
		}
	);

	it.each(['description', 'helpText'] as const)(
		'renders consent %s Markdown outside the checkbox label',
		async (field) => {
			const { container } = await render(ConversationCardRenderer, {
				card: {
					...base,
					kind: 'consent',
					prompt: 'Consent',
					description: 'Description',
					consentLabel: plain,
					[field]: markdown
				},
				progress,
				clusterResult: ready
			});
			await expectRichCopy(container);
			const link = container.querySelector<HTMLAnchorElement>(
				'a[href="https://example.com/details"]'
			)!;
			expect(link.closest('label')).toBeNull();
			await expect
				.element(page.getByRole('checkbox', { name: plain, exact: true }))
				.not.toBeChecked();
			expect(container.querySelector('label a')).toBeNull();
		}
	);

	it.each([
		ready,
		{ status: 'processing', requestedVoteVersion: 2 },
		{ status: 'unavailable' },
		{ status: 'failed', message: 'Analysis failed' }
	] satisfies ParticipantClusterResult[])(
		'preserves configured cluster copy when $status',
		async (clusterResult) => {
			const { container } = await render(ConversationCardRenderer, {
				card: { ...base, kind: 'cluster-result', title: plain, body: markdown },
				progress,
				clusterResult
			});
			await expect.element(page.getByRole('heading', { name: plain, exact: true })).toBeVisible();
			await expectRichCopy(container);
			if (clusterResult.status === 'ready') {
				await expect
					.element(page.getByRole('link', { name: 'Read more', exact: true }))
					.toBeVisible();
				await expect
					.element(page.getByRole('heading', { name: m.conversation_result_ready_title() }))
					.toBeVisible();
			} else {
				await expect.element(page.getByRole('status')).toBeVisible();
			}
		}
	);
});
