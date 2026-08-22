import { ambassadorOverviewPath } from '$lib/ambassador-invitation';
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	redirect(303, ambassadorOverviewPath(params.organizationSlug, params.conversationSlug));
};
