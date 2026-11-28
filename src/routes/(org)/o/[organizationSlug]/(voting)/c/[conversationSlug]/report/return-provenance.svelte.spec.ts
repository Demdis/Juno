import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Report from './+page.svelte';
import type { PageData } from './$types';

const current = vi.hoisted(() => ({ url: new URL('https://juno.test/') }));
vi.mock('$app/state', () => ({ page: current }));
const data = {
	organization: { slug: 'demo' },
	conversation: {
		slug: 'discussion',
		title: 'Discussion',
		defaultLanguage: 'en',
		reportContent: {},
		languages: [{ code: 'en', name: 'English' }]
	},
	uiLanguage: 'en',
	report: null,
	canGenerateAiSummary: false
} as unknown as PageData;

describe('public report return navigation', () => {
	it('preserves only source and channel across report mount and remount at the same URL', async () => {
		current.url = new URL(
			'https://juno.test/o/demo/c/discussion/report?source=publisher&channel=Email+%26+QR&resumeCredential=secret&token=secret&externalSubject=secret&parentOrigin=https://host.test&language=sk'
		);
		for (let mount = 0; mount < 2; mount += 1) {
			const rendered = await render(Report, { data });
			await expect
				.element(page.getByRole('link', { name: 'Back', exact: true }))
				.toHaveAttribute('href', '/o/demo/c/discussion?channel=Email+%26+QR&source=publisher');
			await rendered.unmount();
		}
	});

	it('keeps direct report return untracked', async () => {
		current.url = new URL('https://juno.test/o/demo/c/discussion/report?token=secret');
		await render(Report, { data });
		await expect
			.element(page.getByRole('link', { name: 'Back', exact: true }))
			.toHaveAttribute('href', '/o/demo/c/discussion');
	});
});
