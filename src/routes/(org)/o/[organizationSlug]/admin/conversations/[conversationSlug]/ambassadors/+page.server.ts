import * as m from '$lib/paraglide/messages';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { conversationPermissions } = await parent();
	if (!conversationPermissions.canManageAmbassadorAssignments) {
		error(403, m.conversation_ambassador_manage_forbidden());
	}
	return {};
};
