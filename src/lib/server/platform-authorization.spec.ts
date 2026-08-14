import { describe, expect, it } from 'vitest';
import { isPlatformAdministrator } from './platform-authorization';

describe('platform administrator authorization', () => {
	it('accepts the platform administrator role', () => {
		expect(isPlatformAdministrator({ id: 'admin-user', role: 'platformAdmin' }, undefined)).toBe(
			true
		);
	});

	it('accepts a configured administrator ID', () => {
		expect(
			isPlatformAdministrator(
				{ id: 'configured-admin', role: 'user' },
				{ PLATFORM_ADMIN_USER_IDS: 'other-user, configured-admin' }
			)
		).toBe(true);
	});

	it('rejects ordinary and unauthenticated users', () => {
		expect(isPlatformAdministrator({ id: 'ordinary-user', role: 'user' }, undefined)).toBe(false);
		expect(isPlatformAdministrator(undefined, undefined)).toBe(false);
	});
});
