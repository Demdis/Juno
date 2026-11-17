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

	it.each(['user', 'organizationApplicant', 'platformAdmin'] as const)(
		'allows %s to request an organization without granting ordinary users review access',
		(role) => {
			expect(platformRoles[role].authorize({ organizationApplication: ['create'] }).success).toBe(
				true
			);
			for (const permission of ['review', 'approve', 'reject'] as const) {
				expect(
					platformRoles[role].authorize({ organizationApplication: [permission] }).success
				).toBe(role === 'platformAdmin');
			}
		}
	);

	it('parses configured bootstrap user IDs', () => {
		expect(parsePlatformAdminUserIds(' first-user,second-user, first-user ')).toEqual([
			'first-user',
			'second-user',
			'first-user'
		]);
		expect(parsePlatformAdminUserIds(undefined)).toEqual([]);
	});
});
