import * as m from '$lib/paraglide/messages';

/** Presentation only: never use localized labels for membership or permission decisions. */
export function organizationInvitationRoleLabel(role: string): string {
	switch (role) {
		case 'participant':
			return m.organization_invitations_role_participant();
		case 'viewer':
			return m.organization_invitations_role_viewer();
		case 'moderator':
			return m.organization_invitations_role_moderator();
		case 'admin':
			return m.organization_invitations_role_admin();
		case 'owner':
			return m.organization_invitations_role_owner();
		default:
			return m.organization_invitations_role_unknown();
	}
}

export function organizationInvitationStatusLabel(status: string): string {
	switch (status) {
		case 'pending':
			return m.organization_invitations_state_pending();
		case 'accepted':
			return m.organization_invitations_state_accepted();
		case 'rejected':
			return m.organization_invitations_state_declined();
		case 'canceled':
			return m.organization_invitations_state_revoked();
		case 'expired':
			return m.organization_invitations_state_expired();
		default:
			return m.organization_invitations_state_unknown();
	}
}
