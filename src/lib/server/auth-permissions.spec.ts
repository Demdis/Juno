import { describe, expect, it } from 'vitest';
import { organizationRoles } from './auth-permissions';

describe('organization roles', () => {
	it('allows participants to participate without organization administration access', () => {
		expect(organizationRoles.participant.authorize({ conversation: ['participate'] }).success).toBe(
			true
		);
		expect(organizationRoles.participant.authorize({ conversation: ['readAll'] }).success).toBe(
			false
		);
		expect(organizationRoles.participant.authorize({ member: ['create'] }).success).toBe(false);
	});

	it('gives analysts analysis access without content mutation access', () => {
		expect(organizationRoles.analyst.authorize({ analysis: ['read', 'run'] }).success).toBe(true);
		expect(organizationRoles.analyst.authorize({ conversation: ['update'] }).success).toBe(false);
	});

	it('reserves organization deletion and participant exports for owners and admins', () => {
		expect(organizationRoles.owner.authorize({ organization: ['delete'] }).success).toBe(true);
		expect(organizationRoles.admin.authorize({ organization: ['delete'] }).success).toBe(false);
		expect(organizationRoles.admin.authorize({ participantData: ['export'] }).success).toBe(true);
		expect(organizationRoles.editor.authorize({ participantData: ['export'] }).success).toBe(false);
	});
});
