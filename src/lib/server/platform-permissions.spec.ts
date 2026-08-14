import { describe, expect, it } from 'vitest';
import { parsePlatformAdminUserIds } from './auth';
import { platformRoles } from './platform-permissions';

describe('platform roles', () => {
	it('allows platform administrators to review organization applications', () => {
		expect(
			platformRoles.platformAdmin.authorize({
				organizationApplication: ['review', 'approve', 'reject']
			}).success
		).toBe(true);
	});

	it('does not grant application access to ordinary users', () => {
		expect(platformRoles.user.authorize({ organizationApplication: ['approve'] }).success).toBe(
			false
		);
	});

	it('parses configured bootstrap user IDs', () => {
		expect(parsePlatformAdminUserIds(' first-user,second-user, first-user ')).toEqual([
			'first-user',
			'second-user',
			'first-user'
		]);
		expect(parsePlatformAdminUserIds(undefined)).toEqual([]);
	});
});
