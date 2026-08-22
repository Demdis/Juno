import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { conversationPermissions } = await parent();
	if (!conversationPermissions.canManageAmbassadorAssignments) {
		error(403, 'You do not have permission to manage ambassadors.');
	}
	return {};
};
