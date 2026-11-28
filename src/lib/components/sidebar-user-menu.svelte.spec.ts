import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import SidebarUserMenuHarness from './sidebar-user-menu.spec-harness.svelte';

const currentUser = {
	id: 'user-1',
	name: 'Ada Lovelace',
	email: 'ada@example.com',
	image: null,
	avatarSeed: 'user-1'
};

vi.mock('$lib/paraglide/runtime', async (importOriginal) => {
	const actual = await importOriginal<typeof import('$lib/paraglide/runtime')>();
	return {
		...actual,
		setLocale: vi.fn()
	};
});

describe('SidebarUserMenu', () => {
	it.each([
		['Čeština', 'cs'],
		['Українська', 'uk']
	])('lets the signed-in user choose %s', async (label, locale) => {
		const { setLocale } = await import('$lib/paraglide/runtime');
		await render(SidebarUserMenuHarness, {
			currentUser,
			accountHref: '/account'
		});

		await userEvent.click(page.getByRole('button', { name: 'Ada Lovelace' }));
		await userEvent.hover(page.getByRole('menuitem', { name: 'Language' }));
		await expect.element(page.getByRole('menuitemradio', { name: 'English' })).toBeVisible();
		await userEvent.click(page.getByRole('menuitemradio', { name: label }));

		expect(setLocale).toHaveBeenCalledWith(locale);
	});
});
