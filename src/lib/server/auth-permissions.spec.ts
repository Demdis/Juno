import { describe, expect, it } from 'vitest';
import { organizationRoles } from './auth-permissions';

describe('organization roles', () => {
	it('keeps participant access outside the administration workspace', () => {
		expect(organizationRoles.participant.authorize({ conversation: ['participate'] }).success).toBe(
			true
		);
		expect(organizationRoles.participant.authorize({ workspace: ['read'] }).success).toBe(false);
		expect(organizationRoles.participant.authorize({ statement: ['read'] }).success).toBe(false);
	});

	it('gives viewers read-only workspace access without participant data', () => {
		expect(
			organizationRoles.viewer.authorize({
				workspace: ['read'],
				conversation: ['readAll'],
				statement: ['read'],
				analysis: ['read'],
				report: ['read']
			}).success
		).toBe(true);
		expect(organizationRoles.viewer.authorize({ conversation: ['update'] }).success).toBe(false);
		expect(organizationRoles.viewer.authorize({ participantData: ['read'] }).success).toBe(false);
	});

	it('reserves report editing for owners and admins', () => {
		for (const role of ['owner', 'admin'] as const) {
			expect(organizationRoles[role].authorize({ report: ['read', 'edit'] }).success).toBe(true);
		}
		for (const role of ['viewer', 'moderator'] as const) {
			expect(organizationRoles[role].authorize({ report: ['read'] }).success).toBe(true);
			expect(organizationRoles[role].authorize({ report: ['edit'] }).success).toBe(false);
		}
		expect(organizationRoles.participant.authorize({ report: ['read'] }).success).toBe(false);
	});

	it('allows moderators to review statements without managing conversations', () => {
		expect(
			organizationRoles.moderator.authorize({
				statement: ['moderate', 'reword', 'archive'],
				participantData: ['read']
			}).success
		).toBe(true);
		expect(organizationRoles.moderator.authorize({ conversation: ['update'] }).success).toBe(false);
		expect(organizationRoles.moderator.authorize({ participantData: ['export'] }).success).toBe(
			false
		);
	});

	it('reserves conversation grant management for owners and admins', () => {
		expect(organizationRoles.owner.authorize({ conversationAccess: ['manage'] }).success).toBe(
			true
		);
		expect(organizationRoles.admin.authorize({ conversationAccess: ['manage'] }).success).toBe(
			true
		);
		expect(organizationRoles.moderator.authorize({ conversationAccess: ['manage'] }).success).toBe(
			false
		);
	});

	it('grants organization-wide source access without leaking it through participant roles', () => {
		for (const role of ['owner', 'admin'] as const) {
			expect(organizationRoles[role].authorize({ source: ['read', 'edit'] }).success).toBe(true);
		}
		for (const role of ['moderator', 'viewer'] as const) {
			expect(organizationRoles[role].authorize({ source: ['read'] }).success).toBe(true);
			expect(organizationRoles[role].authorize({ source: ['edit'] }).success).toBe(false);
		}
		expect(organizationRoles.participant.authorize({ source: ['read'] }).success).toBe(false);
		expect(organizationRoles.participant.authorize({ source: ['edit'] }).success).toBe(false);
	});

	it('reserves ambassador assignment management for owners and admins', () => {
		for (const role of ['owner', 'admin'] as const) {
			expect(organizationRoles[role].authorize({ ambassadorAssignment: ['manage'] }).success).toBe(
				true
			);
		}
		for (const role of ['moderator', 'viewer', 'participant'] as const) {
			expect(organizationRoles[role].authorize({ ambassadorAssignment: ['manage'] }).success).toBe(
				false
			);
		}
	});

	it('reserves organization deletion and internal events for owners', () => {
		expect(organizationRoles.owner.authorize({ organization: ['delete'] }).success).toBe(true);
		expect(organizationRoles.admin.authorize({ organization: ['delete'] }).success).toBe(false);
		expect(organizationRoles.admin.authorize({ participantData: ['export'] }).success).toBe(true);
		expect(organizationRoles.owner.authorize({ organizationEvent: ['read'] }).success).toBe(true);
		expect(organizationRoles.admin.authorize({ organizationEvent: ['read'] }).success).toBe(false);
	});
});
