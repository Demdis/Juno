import { createControlDb } from '$lib/server/db/control/client';
import { createParticipantContextRepository } from '$lib/server/repositories/participant-context';
import { error } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ params, platform }) => {
	if (!platform) error(503, 'Cloudflare database bindings are unavailable.');
	const repository = createParticipantContextRepository(createControlDb(platform.env.CONTROL_DB));
	const organization = await repository.findOrganizationBySlug(params.organizationSlug);
	if (!organization) error(404, 'Organization not found.');
	return { organization };
};
