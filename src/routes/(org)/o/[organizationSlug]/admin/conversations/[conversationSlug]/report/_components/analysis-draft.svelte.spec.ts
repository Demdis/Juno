import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { page as appPage } from '$app/state';
import { goto } from '$app/navigation';
import * as m from '$lib/paraglide/messages';
import ExploratoryAnalysisForm from './ExploratoryAnalysisForm.svelte';

vi.mock('$app/forms', () => ({
	enhance: () => ({ destroy() {} })
}));
vi.mock('$app/state', () => ({
	page: { url: new URL('https://local.test/report/explore'), state: {} }
}));
vi.mock('$app/navigation', async () => {
	const { page } = await import('$app/state');
	return {
		invalidateAll: vi.fn().mockResolvedValue(undefined),
		goto: vi.fn().mockResolvedValue(undefined),
		pushState: (href: string) => {
			Object.assign(page, { url: new URL(href, 'https://local.test') });
		}
	};
});

const initialConfiguration = {
	sourceIds: ['source-a'],
	statementWeights: [{ statementId: 'statement-a', weight: 3 }],
	cardAnswerFilters: [{ flowCardId: 'card-a', values: ['bike'] }]
};

describe('analysis draft controls', () => {
	it('updates only the URL draft and separates output state from input conditions', async () => {
		await render(ExploratoryAnalysisForm, {
			sources: [{ id: 'source-a', name: 'Partner', status: 'active' }],
			statements: [{ id: 'statement-a', number: 1, body: 'Opinion' }],
			flowCards: [
				{
					id: 'card-a',
					number: 1,
					title: 'Travel',
					status: 'active',
					kind: 'single-select',
					values: [{ value: 'bike', label: 'Bike' }],
					allowsOther: false,
					otherLabel: null
				}
			],
			initialConfiguration
		});
		await page.getByRole('checkbox', { name: '#1 Travel', exact: true }).click();
		await expect.poll(() => appPage.url.searchParams.getAll('outputCardId')).toEqual(['card-a']);
		expect(appPage.url.searchParams.getAll('sourceId')).toEqual(['source-a']);
		expect(appPage.url.searchParams.get('weight:statement-a')).toBe('3');
		expect(appPage.url.searchParams.get('cardAnswer:card-a')).toBe('bike');
		const form = document.querySelector('form')!;
		expect(form.getAttribute('action')).toBe('?/run');
		// Removing a weight through a child component must also preserve the URL, not just input events.
		await page
			.getByRole('button', {
				name: m.conversation_admin_report_config_weight_remove_label({ number: 1 })
			})
			.click();
		await expect.poll(() => appPage.url.searchParams.has('weight:statement-a')).toBe(false);
		expect(initialConfiguration.statementWeights).toEqual([
			{ statementId: 'statement-a', weight: 3 }
		]);
		vi.mocked(goto).mockClear();
		window.dispatchEvent(new PopStateEvent('popstate'));
		await expect.poll(() => vi.mocked(goto).mock.calls.length).toBeGreaterThan(0);
		expect(goto).toHaveBeenLastCalledWith(new URL(location.href), {
			replaceState: true,
			invalidateAll: true,
			noScroll: true,
			state: appPage.state
		});
	});
});
