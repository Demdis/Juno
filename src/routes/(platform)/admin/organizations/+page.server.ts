import { createControlDb } from '$lib/server/db/control/client';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import {
	approveOrganizationRegistration,
	OrganizationRegistrationError,
	submitOrganizationRegistration
} from '$lib/server/organizations/registration';
import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import { createPlatformAdminRepository } from '$lib/server/repositories/platform-admin';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ platform, url }) => {
	const repository = createPlatformAdminRepository(createControlDb(platform!.env.CONTROL_DB));

	return {
		organizations: await repository.listOrganizations(),
		createdSlug: url.searchParams.get('created')
	};
};

export const actions: Actions = {
	create: async (event) => {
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
			return fail(400, { name, slug, ownerEmail, message: 'Complete every required field.' });
		}

		const controlDatabase = createControlDb(event.platform!.env.CONTROL_DB);
		const repository = createPlatformAdminRepository(controlDatabase);
		const owner = await repository.findOrganizationOwnerByEmail(ownerEmail);
		if (!owner) {
			return fail(400, {
				name,
				slug,
				ownerEmail,
				message: 'Choose an existing, permanent, unbanned user as the owner.'
			});
		}

		try {
			const request = await submitOrganizationRegistration(controlDatabase, {
				applicantUserId: owner.id,
				proposedName: name,
				proposedSlug: slug,
				contactEmail: owner.email,
				message: 'Created directly by a platform administrator.'
			});
			const organizationId = await approveOrganizationRegistration(
				event.locals.auth,
				controlDatabase,
				createOrganizationDb(event.platform!.env.ORG_DB),
				{ requestId: request.id, reviewerUserId: actor.id }
			);
			event.locals.log.set({
				organization: { id: organizationId, slug },
				outcome: { action: 'organization_created', ownerUserId: owner.id }
			});
		} catch (error) {
			return fail(400, {
				name,
				slug,
				ownerEmail,
				message:
					error instanceof OrganizationRegistrationError
						? error.message
						: 'Unable to create the organization.'
			});
		}

		redirect(303, `/admin/organizations?created=${encodeURIComponent(slug)}`);
	}
};
