import { controlDbFromEnv, organizationDbFromEnv } from '$lib/server/db/env';
import * as m from '$lib/paraglide/messages';
import {
	approveOrganizationRegistration,
	submitOrganizationRegistration
} from '$lib/server/organizations/registration';
import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import { createPlatformAdminRepository } from '$lib/server/repositories/platform-admin';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, platform, url }) => {
	requirePlatformAdministrator(locals.user, platform?.env, url.pathname);
};

export const actions: Actions = {
	default: async (event) => {
		const actor = requirePlatformAdministrator(
			event.locals.user,
			event.platform?.env,
			event.url.pathname
		);
		const formData = await event.request.formData();
		const name = String(formData.get('name') ?? '').trim();
		const slug = String(formData.get('slug') ?? '')
			.trim()
			.toLowerCase();
		const ownerEmail = String(formData.get('ownerEmail') ?? '')
			.trim()
			.toLowerCase();

		if (!name || !slug || !ownerEmail) {
			return fail(400, {
				name,
				slug,
				ownerEmail,
				message: m.platform_admin_error_required_fields()
			});
		}

		const controlDatabase = controlDbFromEnv(event.platform!.env);
		const repository = createPlatformAdminRepository(
			controlDatabase,
			organizationDbFromEnv(event.platform!.env)
		);
		const owner = await repository.findOrganizationOwnerByEmail(ownerEmail);
		if (!owner) {
			return fail(400, {
				name,
				slug,
				ownerEmail,
				message: m.platform_admin_error_choose_owner()
			});
		}

		try {
			const request = await submitOrganizationRegistration(controlDatabase, {
				applicantUserId: owner.id,
				proposedName: name,
				proposedSlug: slug,
				contactEmail: owner.email,
				message: m.platform_admin_created_by_admin()
			});
			const organizationId = await approveOrganizationRegistration(
				event.locals.auth,
				controlDatabase,
				organizationDbFromEnv(event.platform!.env),
				{ requestId: request.id, reviewerUserId: actor.id }
			);
			event.locals.log.set({
				organization: { id: organizationId, slug },
				outcome: { action: 'organization_created', ownerUserId: owner.id }
			});
		} catch {
			return fail(400, {
				name,
				slug,
				ownerEmail,
				message: m.platform_admin_error_create_organization()
			});
		}

		redirect(303, `/admin/organizations?created=${encodeURIComponent(slug)}`);
	}
};
