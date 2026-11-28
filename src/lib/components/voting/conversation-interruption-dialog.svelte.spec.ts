import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ConversationInterruptionDialog from './conversation-interruption-dialog.svelte';

const interruption = {
	reason: 'spam-protection' as const,
	title: 'Voting paused',
	message: 'Please wait before continuing.',
	retryAt: '2099-01-01T00:00:00.000Z',
	action: 'retry' as const
};

describe('ConversationInterruptionDialog', () => {
	it('remains open when Escape is pressed or the backdrop is clicked', async () => {
		const onretry = vi.fn();
		await render(ConversationInterruptionDialog, { interruption, onretry });

		const dialog = page.getByRole('dialog');
		await expect.element(dialog).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await expect.element(dialog).toBeVisible();

		const overlay = document.querySelector('[data-slot="conversation-interruption-overlay"]');
		expect(overlay).not.toBeNull();
		overlay?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
		overlay?.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true }));
		overlay?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
		await expect.element(dialog).toBeVisible();
		expect(onretry).not.toHaveBeenCalled();
	});
});
