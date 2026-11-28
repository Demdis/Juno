import { requireDevelopmentRoutes } from '$lib/server/development';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ platform }) => {
	requireDevelopmentRoutes(platform?.env);
};
