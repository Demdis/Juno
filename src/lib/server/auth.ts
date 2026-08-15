import { getRequestEvent } from '$app/server';
import { organizationAccessControl, organizationRoles } from '$lib/server/auth-permissions';
import { createControlDb } from '$lib/server/db/control/client';
import { platformBootstrap, user } from '$lib/server/db/control/schema';
import { developmentAuth } from '$lib/server/development-auth';
import { developmentRoutesEnabled } from '$lib/server/development';
import { platformAccessControl, platformRoles } from '$lib/server/platform-permissions';
import { eq } from 'drizzle-orm';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { createAuthMiddleware } from 'better-auth/api';
import { betterAuth } from 'better-auth/minimal';
import { admin, anonymous, organization } from 'better-auth/plugins';
import { sveltekitCookies } from 'better-auth/svelte-kit';

type AuthEnvironment = Pick<App.RuntimeEnv, 'BETTER_AUTH_SECRET' | 'BETTER_AUTH_URL'> & {
	DEV_ROUTES_ENABLED?: string;
	PLATFORM_ADMIN_USER_IDS?: string;
};

export const parsePlatformAdminUserIds = (value: string | undefined) =>
	value
		?.split(',')
		.map((id) => id.trim())
		.filter(Boolean) ?? [];

export const getRootAdministratorUserId = async (database: ReturnType<typeof createControlDb>) => {
	const [bootstrap] = await database
		.select({ rootUserId: platformBootstrap.rootUserId })
		.from(platformBootstrap)
		.where(eq(platformBootstrap.id, 'root-administrator'))
		.limit(1);

	return bootstrap?.rootUserId;
};

export const claimRootAdministrator = async (
	database: ReturnType<typeof createControlDb>,
	userId: string
) => {
	await database
		.insert(platformBootstrap)
		.values({ id: 'root-administrator', rootUserId: userId })
		.onConflictDoNothing();

	if ((await getRootAdministratorUserId(database)) !== userId) return false;

	await database
		.update(user)
		.set({ emailVerified: true, role: 'platformAdmin' })
		.where(eq(user.id, userId));

	return true;
};

export const createAuth = (database: D1Database, env: AuthEnvironment) => {
	const controlDatabase = createControlDb(database);

	return betterAuth({
		baseURL: env.BETTER_AUTH_URL,
		secret: env.BETTER_AUTH_SECRET,
		database: drizzleAdapter(controlDatabase, { provider: 'sqlite' }),
		emailAndPassword: { enabled: true },
		hooks: {
			after: createAuthMiddleware(async (context) => {
				if (!['/sign-up/email', '/sign-in/email'].includes(context.path)) return;

				const authenticatedUser = context.context.newSession?.user;
				if (!authenticatedUser) return;

				await claimRootAdministrator(controlDatabase, authenticatedUser.id);
			})
		},
		plugins: [
			developmentAuth(controlDatabase, developmentRoutesEnabled(env)),
			admin({
				ac: platformAccessControl,
				roles: platformRoles,
				defaultRole: 'user',
				adminRoles: ['platformAdmin'],
				adminUserIds: parsePlatformAdminUserIds(env.PLATFORM_ADMIN_USER_IDS)
			}),
			anonymous({
				// Juno owns the durable, user-confirmed merge before removing the source identity.
				disableDeleteAnonymousUser: true
			}),
			organization({
				ac: organizationAccessControl,
				roles: organizationRoles,
				allowUserToCreateOrganization: false,
				membershipLimit: Number.MAX_SAFE_INTEGER,
				dynamicAccessControl: { enabled: false },
				disableOrganizationDeletion: true
			}),
			sveltekitCookies(getRequestEvent)
		]
	});
};

export type Auth = ReturnType<typeof createAuth>;
