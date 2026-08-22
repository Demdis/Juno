import * as m from '$lib/paraglide/messages';
import { AmbassadorRepositoryError } from '$lib/server/repositories/ambassadors';
import { createRequestAmbassadorRepository } from '$lib/server/repositories/request-organizations';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { organization, conversation } = await event.parent();
	try {
		const ambassadors = createRequestAmbassadorRepository(event);
		const overview = await ambassadors.getAssignedOverview(organization.id, conversation.id);
		return {
			source: overview.source,
			metrics: overview.metrics,
			acceptedAt: overview.assignment.acceptedAt.toISOString()
		};
	} catch (cause) {
		if (cause instanceof AmbassadorRepositoryError) {
			error(cause.status, m.conversation_ambassador_overview_unavailable());
		}
		throw cause;
	}
};
