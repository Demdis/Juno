import { createRemoteJWKSet, jwtVerify } from 'jose';

type AccessEnvironment = Pick<
	App.RuntimeEnv,
	'CLOUDFLARE_ACCESS_AUD' | 'CLOUDFLARE_ACCESS_TEAM_DOMAIN'
>;

const jwksByTeamDomain = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function getJwks(teamDomain: string) {
	const existing = jwksByTeamDomain.get(teamDomain);
	if (existing) return existing;

	const jwks = createRemoteJWKSet(new URL('/cdn-cgi/access/certs', teamDomain));
	jwksByTeamDomain.set(teamDomain, jwks);
	return jwks;
}

export function isCloudflareAccessConfigured(env: AccessEnvironment) {
	return Boolean(env.CLOUDFLARE_ACCESS_AUD || env.CLOUDFLARE_ACCESS_TEAM_DOMAIN);
}

export async function verifyCloudflareAccess(request: Request, env: AccessEnvironment) {
	if (!env.CLOUDFLARE_ACCESS_AUD || !env.CLOUDFLARE_ACCESS_TEAM_DOMAIN) return false;

	const token = request.headers.get('cf-access-jwt-assertion');
	if (!token) return false;

	try {
		await jwtVerify(token, getJwks(env.CLOUDFLARE_ACCESS_TEAM_DOMAIN), {
			issuer: env.CLOUDFLARE_ACCESS_TEAM_DOMAIN,
			audience: env.CLOUDFLARE_ACCESS_AUD
		});
		return true;
	} catch {
		return false;
	}
}
