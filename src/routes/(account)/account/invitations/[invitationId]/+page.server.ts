import { createRecipientOrganizationInvitations } from '$lib/server/repositories/organization-invitations';
import { isHttpError } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	event.setHeaders({ 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
	const invitations = createRecipientOrganizationInvitations(event);
	try {
		const invitation = await invitations.get(event.params.invitationId);
		return {
			invitation: {
				organizationName: invitation.organizationName,
				role: invitation.role,
				expiresAt: invitation.expiresAt.toISOString()
			}
		};
	} catch (cause) {
		if (isHttpError(cause, 410)) return { invitation: null };
		throw cause;
	}
};

export const actions: Actions = {
	accept: async (event) => {
		await createRecipientOrganizationInvitations(event).respond(
			event.params.invitationId,
			'accept'
		);
		return { response: 'accepted' as const };
	},
	reject: async (event) => {
		await createRecipientOrganizationInvitations(event).respond(
			event.params.invitationId,
			'reject'
		);
		return { response: 'declined' as const };
	}
};
