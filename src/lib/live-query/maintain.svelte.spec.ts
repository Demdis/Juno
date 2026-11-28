import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Harness from './maintain-test.svelte';

function query() {
	return {
		done: true,
		connected: false,
		ready: true,
		error: undefined,
		reconnect: vi.fn(async (): Promise<void> => undefined)
	};
}

describe('mounted live-query recovery', () => {
	it('recovers an EOF through the mounted runed watcher', async () => {
		const live = query();
		live.reconnect.mockImplementation(async () => {
			live.done = false;
			live.connected = true;
		});
		const view = await render(Harness, { query: live });
		await expect.poll(() => live.reconnect.mock.calls.length).toBe(1);
		await view.unmount();
	});

	it('cancels a scheduled reconnect when its component unmounts', async () => {
		const live = query();
		const view = await render(Harness, { query: live });
		await view.unmount();
		await new Promise((resolve) => setTimeout(resolve, 650));
		expect(live.reconnect).not.toHaveBeenCalled();
	});
});
