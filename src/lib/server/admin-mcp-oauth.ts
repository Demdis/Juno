import { mcp } from '@better-auth/mcp';
import { getOAuthProviderApi } from '@better-auth/oauth-provider';
import { APIError, createAuthEndpoint } from 'better-auth/api';
import {
	createDpopReplayStore,
	createInsufficientScopeError,
	enforceDpopBinding,
	isDpopBindingError,
	parseAccessTokenAuthorization
} from 'better-auth/oauth2';
import { isPlatformAdministrator } from './platform-authorization';
import type { user as userTable } from './db/control/auth.schema';
import { z } from 'zod';

export const adminMcpScope = 'admin:inspect';
export const adminMcpResource = (baseURL: string) => new URL('/api/admin/mcp', baseURL).href;

/** Protocol handling belongs to Better Auth; this plugin adds Juno's live authorization policy. */
export const adminMcpOAuth = (env: {
	BETTER_AUTH_URL?: string;
	PLATFORM_ADMIN_USER_IDS?: string;
}) => {
	if (!env.BETTER_AUTH_URL)
		throw new Error('Admin MCP OAuth requires a canonical BETTER_AUTH_URL.');
	const resource = adminMcpResource(env.BETTER_AUTH_URL!);
	const provider = mcp({
		resource,
		loginPage: '/auth/mcp/login',
		consentPage: '/auth/mcp/consent',
		scopes: [adminMcpScope, 'offline_access'],
		grantTypes: ['authorization_code', 'refresh_token'],
		disableJwtPlugin: true,
		allowDynamicClientRegistration: true,
		allowUnauthenticatedClientRegistration: true,
		clientRegistrationDefaultApplicationType: 'infer',
		clientRegistrationRequirePKCE: true,
		clientPrivileges: () => false,
		resourcePrivileges: () => false,
		codeExpiresIn: 300,
		accessTokenExpiresIn: 900,
		refreshTokenExpiresIn: 60 * 60 * 24 * 7,
		refreshTokenReuseInterval: 0,
		prefix: { opaqueAccessToken: 'juno_mcp_', refreshToken: 'juno_mcp_refresh_' },
		postLogin: {
			page: '/auth/mcp/consent',
			consentReferenceId: () => undefined,
			shouldRedirect: ({ user, session }) => {
				if (user.banned || session.impersonatedBy || !isPlatformAdministrator(user, env))
					throw APIError.fromStatus('FORBIDDEN');
				return false;
			}
		},
		customAccessTokenClaims: ({ user }) => {
			if (!user || user.banned || !isPlatformAdministrator(user, env))
				throw APIError.fromStatus('FORBIDDEN');
			return {};
		}
	});
	return {
		...provider,
		endpoints: {
			...provider.endpoints,
			// Local introspection avoids an extra service credential and checks revocation immediately.
			getAdminMcpIdentity: createAuthEndpoint(
				'/admin-mcp/identity',
				{
					method: 'POST',
					metadata: { SERVER_ONLY: true },
					body: z.object({ method: z.string(), url: z.string() })
				},
				async (ctx) => {
					const authorization = parseAccessTokenAuthorization(ctx.headers?.get('authorization'));
					if (!authorization) throw APIError.fromStatus('UNAUTHORIZED');
					const payload = await getOAuthProviderApi(ctx, provider.options).requireActiveAccessToken(
						authorization.token
					);
					const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
					if (payload.iss !== ctx.context.baseURL || !audiences.includes(resource) || !payload.sid)
						throw APIError.fromStatus('UNAUTHORIZED');
					try {
						await enforceDpopBinding({
							payload,
							authorization,
							proofJwt: ctx.headers?.get('dpop'),
							method: ctx.body.method,
							url: ctx.body.url,
							replayStore: createDpopReplayStore(ctx.context.internalAdapter)
						});
					} catch (error) {
						if (isDpopBindingError(error))
							throw new APIError('UNAUTHORIZED', {
								error: error.code,
								error_description: error.message
							});
						throw error;
					}
					if (
						typeof payload.scope !== 'string' ||
						!payload.scope.split(' ').includes(adminMcpScope)
					)
						throw createInsufficientScopeError([adminMcpScope]);
					const session = await ctx.context.adapter.findOne<{ impersonatedBy?: string }>({
						model: 'session',
						where: [{ field: 'id', value: payload.sid as string }]
					});
					const user = await ctx.context.adapter.findOne<typeof userTable.$inferSelect>({
						model: 'user',
						where: [{ field: 'id', value: payload.sub! }]
					});
					if (
						!session ||
						session.impersonatedBy ||
						!user ||
						user.banned ||
						!isPlatformAdministrator(user, env)
					)
						throw APIError.fromStatus('FORBIDDEN');
					return { userId: user.id };
				}
			)
		}
	};
};
