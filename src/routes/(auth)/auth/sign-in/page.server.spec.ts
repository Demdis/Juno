import { describe, expect, it } from 'vitest';
import { load } from './+page.server';

describe('sign-in development shortcut', () => {
	it.each([undefined, 'false', 'true'])(
		'enables passwordless user selection only for the explicit development flag %s',
		async (flag) => {
			const data = await load({
				url: new URL('https://juno.test/auth/sign-in?redirectTo=%2Faccount%2Fsettings'),
				platform: { env: { DEV_ROUTES_ENABLED: flag } }
			} as Parameters<typeof load>[0]);

			expect(data).toMatchObject({
				developmentLoginEnabled: flag === 'true',
				redirectTo: '/account/settings'
			});
		}
	);
});
