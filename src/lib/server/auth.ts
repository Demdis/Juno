import { getRequestEvent } from '$app/server';
import { createControlDb } from '$lib/server/db/control/client';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { betterAuth } from 'better-auth/minimal';
import { sveltekitCookies } from 'better-auth/svelte-kit';

type AuthEnvironment = Pick<App.RuntimeEnv, 'BETTER_AUTH_SECRET' | 'BETTER_AUTH_URL'>;

export const createAuth = (database: D1Database, env: AuthEnvironment) =>
	betterAuth({
		baseURL: env.BETTER_AUTH_URL,
		secret: env.BETTER_AUTH_SECRET,
		database: drizzleAdapter(createControlDb(database), { provider: 'sqlite' }),
		emailAndPassword: { enabled: true },
		plugins: [sveltekitCookies(getRequestEvent)]
	});

export type Auth = ReturnType<typeof createAuth>;
