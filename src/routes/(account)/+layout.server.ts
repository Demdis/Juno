import * as m from '$lib/paraglide/messages';
import { canCreateOrganizationApplication } from '$lib/server/account-authorization';
import { listAccountOrganizations } from '$lib/server/account-organization-discovery';
import { isPlatformAdministrator } from '$lib/server/platform-authorization';
import { error, redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async (event) => {
	const { locals, url } = event;
	if (!locals.user) {
		redirect(303, `/auth/sign-in?redirectTo=${encodeURIComponent(url.pathname)}`);
	}
	if (locals.user.isAnonymous) {
		if (event.route.id === '/(account)/account/invitations/[invitationId]') {
			redirect(303, `/auth/sign-in?redirectTo=${encodeURIComponent(url.pathname)}`);
		}
		error(403, m.organization_authorization_permanent_account_required());
	}

	const accountOrganizations = await listAccountOrganizations(event);
	return {
		currentUser: {
			id: locals.user.id,
			name: locals.user.name,
			email: locals.user.email,
			image: locals.user.image ?? null,
			avatarSeed: locals.user.avatarSeed ?? null
		},
		canCreateOrganizationApplication: await canCreateOrganizationApplication(
			locals.auth,
			locals.user.id
		),
		isPlatformAdministrator: isPlatformAdministrator(locals.user, event.platform?.env),
		hasOrganizations: accountOrganizations.length > 0,
		organizations: accountOrganizations.filter((organization) => organization.destination !== null)
	};
};
