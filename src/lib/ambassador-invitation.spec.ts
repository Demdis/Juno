import { describe, expect, it } from 'vitest';
import {
	ambassadorInvitationPath,
	ambassadorOverviewPath,
	isAmbassadorInvitationToken,
	redactAmbassadorInvitationPath
} from './ambassador-invitation';

describe('ambassador invitation paths', () => {
	it('builds local invitation and overview paths without leaking a raw query token', () => {
		const token = 'ab'.repeat(32);
		expect(ambassadorInvitationPath('demo', 'example', token)).toBe(
			`/o/demo/c/example/ambassador-invite/${token}`
		);
		expect(ambassadorOverviewPath('demo', 'example')).toBe(
			'/o/demo/admin/conversations/example/ambassador'
		);
		expect(isAmbassadorInvitationToken(token)).toBe(true);
		expect(isAmbassadorInvitationToken('not-a-token')).toBe(false);
		expect(
			redactAmbassadorInvitationPath(
				`/auth/sign-in?redirectTo=${ambassadorInvitationPath('demo', 'example', token)}`
			)
		).toBe('/auth/sign-in?redirectTo=/o/demo/c/example/ambassador-invite/[token]');
	});
});
