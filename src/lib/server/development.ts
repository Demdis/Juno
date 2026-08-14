import { error } from '@sveltejs/kit';

type DevelopmentEnvironment = Pick<App.RuntimeEnv, 'DEV_ROUTES_ENABLED'>;

export const developmentRoutesEnabled = (env: DevelopmentEnvironment | undefined) =>
	env?.DEV_ROUTES_ENABLED === 'true';

export const requireDevelopmentRoutes = (env: DevelopmentEnvironment | undefined) => {
	if (!developmentRoutesEnabled(env)) error(404, 'Not found');
};
