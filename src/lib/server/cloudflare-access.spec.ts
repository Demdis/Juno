import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { verifyCloudflareAccess } from './cloudflare-access';

const environment = {
	CLOUDFLARE_ACCESS_AUD: 'juno-staging-audience',
	CLOUDFLARE_ACCESS_TEAM_DOMAIN: 'https://juno-test.cloudflareaccess.com'
};

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('verifyCloudflareAccess', () => {
	it('accepts a correctly signed token for the configured issuer and audience', async () => {
		const { privateKey, publicKey } = await generateKeyPair('RS256');
		const publicJwk = await exportJWK(publicKey);
		const token = await new SignJWT({ email: 'denis.capkovic@demdis.sk' })
			.setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
			.setIssuer(environment.CLOUDFLARE_ACCESS_TEAM_DOMAIN)
			.setAudience(environment.CLOUDFLARE_ACCESS_AUD)
			.setIssuedAt()
			.setExpirationTime('5m')
			.sign(privateKey);

		vi.stubGlobal(
			'fetch',
			vi.fn().mockResolvedValue(
				new Response(JSON.stringify({ keys: [{ ...publicJwk, kid: 'test-key', alg: 'RS256' }] }), {
					headers: { 'content-type': 'application/json' }
				})
			)
		);

		const request = new Request('https://juno.test', {
			headers: { 'cf-access-jwt-assertion': token }
		});

		await expect(verifyCloudflareAccess(request, environment)).resolves.toBe(true);
	});

	it('rejects requests without an Access token', async () => {
		await expect(
			verifyCloudflareAccess(new Request('https://juno.test'), environment)
		).resolves.toBe(false);
	});
});
