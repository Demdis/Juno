import { AmbassadorRepositoryError } from '$lib/server/repositories/ambassadors';
import { createRequestAmbassadorRepository } from '$lib/server/repositories/request-organizations';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	if (!event.locals.user || event.locals.user.isAnonymous) {
		error(401, 'Sign in to view this ambassador overview.');
	}
	try {
		const ambassadors = createRequestAmbassadorRepository(event);
		const overview = await ambassadors.getAssignedOverviewBySlug(
			event.params.organizationSlug,
			event.params.conversationSlug
		);
		return {
			conversationTitle: overview.conversation.title,
			organizationName: overview.organization.name,
			source: overview.source,
			acceptedAt: overview.assignment.acceptedAt.toISOString()
		};
	} catch (cause) {
		if (cause instanceof AmbassadorRepositoryError) {
			error(cause.status, 'Ambassador overview is unavailable.');
		}
		throw cause;
	}
};
