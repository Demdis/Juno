import {
	detectOrganizationLogoContentType,
	getManagedOrganizationLogoKey,
	ORGANIZATION_LOGO_MAX_BYTES,
	organizationLogoObjectKey,
	organizationLogoPath
} from '$lib/server/organization-logo';
import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const validLogoActions = new Set(['keep', 'upload', 'delete']);

export const load: PageServerLoad = async (event) => {
	const { organization } = await event.parent();
	await createRequestOrganizationsRepository(event).requirePermission(organization.id, {
		organization: ['update']
	});
	return {};
};

export const actions: Actions = {
	default: async (event) => {
		const repository = createRequestOrganizationsRepository(event);
		const organization = await repository.findOrganizationBySlug(event.params.organizationSlug);
		if (!organization) return fail(404, { error: 'organization-not-found' as const });

		const formData = await event.request.formData();
		const name = String(formData.get('name') ?? '').trim();
		if (!name) return fail(400, { error: 'name-required' as const, name });
		if (name.length > 100) return fail(400, { error: 'name-too-long' as const, name });

		const logoAction = String(formData.get('logoAction') ?? 'keep');
		if (!validLogoActions.has(logoAction)) {
			return fail(400, { error: 'logo-action-invalid' as const, name });
		}

		let logo = organization.logo;
		let uploadedKey: string | null = null;
		if (logoAction === 'delete') {
			logo = null;
		} else if (logoAction === 'upload') {
			const file = formData.get('logo');
			if (!(file instanceof File) || file.size === 0) {
				return fail(400, { error: 'logo-required' as const, name });
			}
			if (file.size > ORGANIZATION_LOGO_MAX_BYTES) {
				return fail(400, { error: 'logo-too-large' as const, name });
			}

			const bytes = new Uint8Array(await file.arrayBuffer());
			const contentType = detectOrganizationLogoContentType(bytes);
			if (!contentType) return fail(400, { error: 'logo-type-invalid' as const, name });

			const version = crypto.randomUUID();
			uploadedKey = organizationLogoObjectKey(organization.id, version);
			await event.platform!.env.ORGANIZATION_ASSETS.put(uploadedKey, bytes, {
				httpMetadata: { contentType }
			});
			logo = organizationLogoPath(organization.slug, version);
		}

		try {
			await repository.updateOrganizationProfile({ organizationId: organization.id, name, logo });
		} catch (cause) {
			if (uploadedKey) await event.platform!.env.ORGANIZATION_ASSETS.delete(uploadedKey);
			throw cause;
		}

		const previousKey = getManagedOrganizationLogoKey(
			organization.id,
			organization.slug,
			organization.logo
		);
		if (previousKey && previousKey !== uploadedKey) {
			event.platform!.ctx.waitUntil(event.platform!.env.ORGANIZATION_ASSETS.delete(previousKey));
		}
		event.locals.log.set({
			organization: { id: organization.id, slug: organization.slug },
			outcome: { action: 'organization_profile_updated', logoAction }
		});
		return { success: true as const };
	}
};
