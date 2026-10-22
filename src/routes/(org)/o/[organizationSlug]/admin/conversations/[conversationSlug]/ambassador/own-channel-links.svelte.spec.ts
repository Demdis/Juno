import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Overview from './+page.svelte';
import type { PageProps } from './$types';

function fixture(status: 'active' | 'disabled' = 'active') {
	return {
		organization: { slug: 'demo' },
		conversation: {
			slug: 'discussion',
			title: 'Discussion',
			accessMode: 'public_listed',
			status: 'open'
		},
		source: { id: 'own-source', name: 'My publication', slug: 'my-publication', status },
		metrics: {
			overall: { participants: 100, validVotes: 500, participantStatements: 20 },
			source: { participants: 10, validVotes: 50, participantStatements: 2 }
		},
		acceptedAt: '2026-01-01T00:00:00.000Z'
	} as unknown as PageProps['data'];
}

async function mount(data = fixture()) {
	return render(Overview, {
		data,
		form: null,
		params: { organizationSlug: 'demo', conversationSlug: 'discussion' }
	});
}

describe('ambassador own-channel distribution', () => {
	it('copies two arbitrary channels with the same fixed own source, not new source records', async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
		await mount();
		await expect.element(page.getByText('Your distribution link', { exact: true })).toBeVisible();
		expect(page.getByRole('combobox', { name: 'Source', exact: true }).query()).toBeNull();
		for (const channel of ['Article sidebar & newsletter', 'Community / Bratislava']) {
			await page.getByRole('textbox', { name: 'Channel', exact: true }).fill(channel);
			await page.getByRole('button', { name: 'Copy link', exact: true }).click();
			const copied = new URL(writeText.mock.lastCall![0]);
			expect(copied.origin).toBe(location.origin);
			expect(copied.pathname).toBe('/o/demo/c/discussion');
			expect([...copied.searchParams.keys()].sort()).toEqual(['channel', 'source']);
			expect(copied.searchParams.get('source')).toBe('my-publication');
			expect(copied.searchParams.get('channel')).toBe(channel);
			await expect.element(page.getByRole('status')).toHaveTextContent('Conversation link copied');
		}
		expect(writeText).toHaveBeenCalledTimes(2);
	});

	it('distinguishes overall and named own-source totals and the overall public report', async () => {
		await mount();
		await expect.element(page.getByText('Overall conversation', { exact: true })).toBeVisible();
		await expect.element(page.getByText('My source', { exact: true })).toBeVisible();
		const ownTitle = page.getByText('My source', { exact: true }).element();
		expect(ownTitle.parentElement?.textContent).toContain('My publication');
		await expect
			.element(page.getByRole('link', { name: 'View overall conversation report' }))
			.toHaveAttribute('href', '/o/demo/c/discussion/report');
		expect(document.querySelector('a[href*="/sources"]')).toBeNull();
		expect(document.querySelector('a[href*="/ambassadors"]')).toBeNull();
	});

	it('explains disabled source attribution instead of offering unusable tracked links', async () => {
		await mount(fixture('disabled'));
		await expect.element(page.getByRole('status')).toHaveTextContent('Your source is disabled.');
		expect(page.getByRole('button', { name: 'Copy link', exact: true }).query()).toBeNull();
		expect(page.getByRole('textbox', { name: 'Channel', exact: true }).query()).toBeNull();
		await expect.element(page.getByText('My source', { exact: true })).toBeVisible();
	});
});
