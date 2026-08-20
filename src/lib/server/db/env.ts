import { error } from '@sveltejs/kit';
import { createControlDb } from './control/client';
import { createOrganizationDb } from './organization/client';

export const resolveDatabaseUrls = (env: App.RuntimeEnv) => {
	// Hyperdrive exists only on the Cloudflare Worker path. Node/Compose uses DATABASE_URL.
	const control = env.CONTROL_HYPERDRIVE?.connectionString ?? env.CONTROL_DATABASE_URL;
	const organization =
		env.ORGANIZATION_HYPERDRIVE?.connectionString ?? env.ORGANIZATION_DATABASE_URL;

	if (!control || !organization) {
		throw new Error(
			'CONTROL_DATABASE_URL and ORGANIZATION_DATABASE_URL are unavailable. Start Postgres with `pnpm db:up` and copy the URLs from .dev.vars.example.'
		);
	}

	return { control, organization };
};

export const controlDbFromEnv = (env: App.RuntimeEnv) =>
	createControlDb(resolveDatabaseUrls(env).control);

export const organizationDbFromEnv = (env: App.RuntimeEnv) =>
	createOrganizationDb(resolveDatabaseUrls(env).organization);

export const createRequestDatabases = (env: App.RuntimeEnv) => ({
	controlDatabase: controlDbFromEnv(env),
	organizationDatabase: organizationDbFromEnv(env)
});

export const requirePlatformDatabases = (platform: App.Platform | undefined) => {
	if (!platform) error(503, 'Application platform bindings are unavailable.');
	return createRequestDatabases(platform.env);
};
