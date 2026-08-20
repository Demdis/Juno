import { controlDbFromEnv } from '$lib/server/db/env';
import { createParticipantContextRepository } from '$lib/server/repositories/participant-context';
import { error } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ params, platform }) => {
	if (!platform) error(503, 'Application platform bindings are unavailable.');
	const repository = createParticipantContextRepository(controlDbFromEnv(platform.env));
	const organization = await repository.findOrganizationBySlug(params.organizationSlug);
	if (!organization) error(404, 'Organization not found.');
	return { organization };
};
