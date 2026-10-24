import { expect, test } from '@playwright/test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {
	UnauthorizedError,
	type OAuthClientProvider
} from '@modelcontextprotocol/sdk/client/auth.js';
import type {
	OAuthClientInformationMixed,
	OAuthTokens
} from '@modelcontextprotocol/sdk/shared/auth.js';
import { createServer } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { hashPassword } from 'better-auth/crypto';
import postgres from 'postgres';

const database = () =>
	postgres(process.env.CONTROL_DATABASE_URL ?? 'postgres://juno:juno@127.0.0.1:5432/juno_control', {
		max: 1
	});

test('URL-only SDK connection opens sign-in and consent, returns to the client, reads MCP and refreshes/revokes scoped tokens', async ({
	page,
	request,
	baseURL
}) => {
	test.setTimeout(120000);
	const db = database();
	const userId = `mcp_browser_${crypto.randomUUID()}`;
	const password = 'Local test password 42!';
	let registration: OAuthClientInformationMixed | undefined;
	let tokens: OAuthTokens | undefined;
	let verifier = '';
	let authorizationUrl: URL | undefined;
	let callbackUrl: URL | undefined;
	const state = Buffer.from(randomBytes(24)).toString('base64url');
	const callback = createServer((req, res) => {
		callbackUrl = new URL(req.url!, 'http://127.0.0.1');
		res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' });
		res.end('Authorization returned to the MCP client. You can close this tab.');
	});
	await new Promise<void>((resolve) => callback.listen(0, '127.0.0.1', resolve));
	const port = (callback.address() as { port: number }).port;
	const redirectUrl = `http://127.0.0.1:${port}/callback`;
	const provider: OAuthClientProvider = {
		redirectUrl,
		clientMetadata: {
			client_name: 'Juno SDK debugging client',
			redirect_uris: [redirectUrl],
			token_endpoint_auth_method: 'none',
			grant_types: ['authorization_code', 'refresh_token'],
			response_types: ['code'],
			scope: 'admin:inspect offline_access'
		},
		state: () => state,
		clientInformation: () => registration,
		saveClientInformation: (value) => {
			registration = value;
		},
		tokens: () => tokens,
		saveTokens: (value) => {
			tokens = value;
		},
		saveCodeVerifier: (value) => {
			verifier = value;
		},
		codeVerifier: () => verifier,
		redirectToAuthorization: (value) => {
			authorizationUrl = value;
		}
	};
	const resource = new URL('/api/admin/mcp', baseURL);
	let transport = new StreamableHTTPClientTransport(resource, { authProvider: provider });
	const client = new Client({ name: 'juno-oauth-browser-test', version: '1.0.0' });
	try {
		await db`insert into "user" (id, name, email, email_verified, role) values (${userId}, 'Local OAuth administrator', ${userId + '@example.test'}, true, 'platformAdmin')`;
		await db`insert into account (id, account_id, provider_id, user_id, password, created_at, updated_at) values (${userId}, ${userId}, 'credential', ${userId}, ${await hashPassword(password)}, ${Date.now()}, ${Date.now()})`;
		await expect(client.connect(transport)).rejects.toBeInstanceOf(UnauthorizedError);
		expect(authorizationUrl).toBeDefined();
		expect(authorizationUrl!.searchParams.get('code_challenge_method')).toBe('S256');
		await page.goto(authorizationUrl!.href);
		await expect(page.getByRole('heading', { name: 'Sign in', exact: true })).toBeVisible();
		await page.getByLabel('Email', { exact: true }).fill(userId + '@example.test');
		await page.getByLabel('Password', { exact: true }).fill(password);
		await page.getByRole('button', { name: 'Sign in', exact: true }).click();
		await expect(page.getByRole('heading', { name: 'Authorize debugging access?' })).toBeVisible();
		await expect(page.getByText('Juno SDK debugging client', { exact: false })).toBeVisible();
		await expect(page.getByText(redirectUrl, { exact: true })).toBeVisible();
		expect((await page.request.get(resource.href)).status()).toBe(401);
		const consentUrl = page.url();
		// Signed consent cannot be edited to add permissions or change the callback.
		const tampered = new URL(consentUrl);
		tampered.searchParams.set('redirect_uri', 'https://evil.example/callback');
		expect((await page.request.get(tampered.href)).status()).toBe(400);
		// A hard-loaded consent page must work too, not only sign-in's client-side navigation.
		await page.reload();
		await expect(page.getByRole('heading', { name: 'Authorize debugging access?' })).toBeVisible();
		await page.getByRole('button', { name: 'Approve access', exact: true }).click();
		await expect(
			page.getByText('Authorization returned to the MCP client. You can close this tab.')
		).toBeVisible();
		expect(callbackUrl!.searchParams.get('state')).toBe(state);
		expect(callbackUrl!.searchParams.get('iss')).toBe(`${baseURL}/api/auth`);
		const code = callbackUrl!.searchParams.get('code')!;
		await transport.finishAuth(code);
		expect(tokens!.access_token.startsWith('juno_mcp_')).toBe(true);
		expect(tokens!.expires_in).toBe(900);
		expect(new Set(tokens!.scope!.split(' '))).toEqual(
			new Set(['admin:inspect', 'offline_access'])
		);
		await client.close();
		transport = new StreamableHTTPClientTransport(resource, { authProvider: provider });
		await client.connect(transport);
		expect((await client.listTools()).tools.map((tool) => tool.name)).toEqual(['juno_inspect']);
		const result = await client.callTool({
			name: 'juno_inspect',
			arguments: { resource: 'organizations', organizationSlug: 'demo' }
		});
		expect(result.isError).not.toBe(true);
		expect(JSON.parse((result.content as { text: string }[])[0].text).rows[0].slug).toBe('demo');
		// OAuth credentials cannot be upgraded into a Juno browser/admin session.
		const session = await request.get('/api/auth/get-session', {
			headers: { authorization: `Bearer ${tokens!.access_token}` }
		});
		expect(await session.json()).toBeNull();
		expect(
			(
				await request.get('/api/auth/oauth2/userinfo', {
					headers: { authorization: `Bearer ${tokens!.access_token}` }
				})
			).status()
		).toBe(400);
		expect(
			(
				await request.post('/api/auth/admin-mcp/identity', {
					headers: { authorization: `Bearer ${tokens!.access_token}` },
					data: { method: 'GET', url: resource.href }
				})
			).status()
		).toBe(404);
		const [stored] =
			await db`select token, scopes, resources from oauth_access_token where client_id = ${registration!.client_id}`;
		expect(stored.token).not.toBe(tokens!.access_token);
		expect(stored.resources).toEqual([resource.href]);
		const authorizedStatus = () =>
			request.get(resource.href, { headers: { authorization: `Bearer ${tokens!.access_token}` } });
		await db`update oauth_access_token set scopes = array['offline_access'] where client_id = ${registration!.client_id}`;
		expect((await authorizedStatus()).status()).toBe(403);
		await db`update oauth_access_token set scopes = ${stored.scopes}, resources = array['https://other.example/mcp'] where client_id = ${registration!.client_id}`;
		expect((await authorizedStatus()).status()).toBe(401);
		await db`update oauth_access_token set resources = ${stored.resources} where client_id = ${registration!.client_id}`;
		await db`update oauth_client set disabled = true where client_id = ${registration!.client_id}`;
		expect((await authorizedStatus()).status()).toBe(401);
		await db`update oauth_client set disabled = false where client_id = ${registration!.client_id}`;
		await db`update oauth_access_token set confirmation = ${db.json({ jkt: 'a-different-proof-key' })} where client_id = ${registration!.client_id}`;
		expect((await authorizedStatus()).status()).toBe(401);
		await db`update oauth_access_token set confirmation = null where client_id = ${registration!.client_id}`;
		expect((await authorizedStatus()).status()).toBe(405);
		const oldRefresh = tokens!.refresh_token!;
		// The real SDK handles an expired access token without another browser approval.
		await db`update oauth_access_token set expires_at = 1 where client_id = ${registration!.client_id}`;
		expect((await authorizedStatus()).status()).toBe(401);
		expect((await client.listTools()).tools[0].name).toBe('juno_inspect');
		const rotated = { ...tokens! };
		expect(rotated.refresh_token).not.toBe(oldRefresh);
		expect(
			(
				await request.get(resource.href, {
					headers: { authorization: `Bearer ${rotated.access_token}` }
				})
			).status()
		).toBe(405);
		const revoked = await request.post('/api/auth/oauth2/revoke', {
			form: {
				client_id: registration!.client_id,
				token: rotated.access_token,
				token_type_hint: 'access_token'
			}
		});
		expect(revoked.status()).toBe(200);
		expect(
			(
				await request.get(resource.href, {
					headers: { authorization: `Bearer ${rotated.access_token}` }
				})
			).status()
		).toBe(401);
		// Reusing a rotated refresh token invalidates the delegated family.
		expect(
			(
				await request.post('/api/auth/oauth2/token', {
					form: {
						grant_type: 'refresh_token',
						client_id: registration!.client_id,
						refresh_token: oldRefresh,
						resource: resource.href
					}
				})
			).status()
		).toBe(400);
		expect(
			(
				await request.post('/api/auth/oauth2/token', {
					form: {
						grant_type: 'refresh_token',
						client_id: registration!.client_id,
						refresh_token: rotated.refresh_token!,
						resource: resource.href
					}
				})
			).status()
		).toBe(400);
		// Code replay is rejected too; the provider also revokes any credentials it issued.
		expect(
			(
				await request.post('/api/auth/oauth2/token', {
					form: {
						grant_type: 'authorization_code',
						client_id: registration!.client_id,
						code,
						code_verifier: verifier,
						redirect_uri: redirectUrl,
						resource: resource.href
					}
				})
			).status()
		).toBe(400);
	} finally {
		await client.close();
		await new Promise<void>((resolve, reject) =>
			callback.close((error) => (error ? reject(error) : resolve()))
		);
		if (registration)
			await db`delete from oauth_client where client_id = ${registration.client_id}`;
		await db`delete from "user" where id = ${userId}`;
		await db.end();
	}
});

test('registration, authorization and consent fail closed for unsafe callbacks, missing PKCE, denial and non-admins', async ({
	page,
	request,
	baseURL
}) => {
	const db = database();
	let clientId = '';
	try {
		// Production SvelteKit form protection still covers ordinary application forms.
		for (const origin of [undefined, 'https://evil.example']) {
			expect(
				(
					await request.post('/auth/sign-in', {
						form: { email: 'nobody@example.test' },
						headers: origin ? { origin } : {}
					})
				).status()
			).toBe(403);
		}
		for (const redirect of [
			'https://example.com/cb#fragment',
			'http://evil.example/cb',
			'https://user:password@example.com/cb',
			'javascript:alert(1)',
			'http://127.1/cb'
		]) {
			expect(
				(
					await request.post('/api/auth/oauth2/register', {
						data: { redirect_uris: [redirect], token_endpoint_auth_method: 'none' }
					})
				).status()
			).toBe(400);
		}
		for (const metadata of [
			{ skip_consent: true },
			{ require_pkce: false },
			{ scope: 'admin:write' },
			{ grant_types: ['client_credentials'] }
		]) {
			const response = await request.post('/api/auth/oauth2/register', {
				data: {
					redirect_uris: ['http://127.0.0.1:49152/callback'],
					token_endpoint_auth_method: 'none',
					...metadata
				}
			});
			if (response.status() === 201) {
				const client = await response.json();
				try {
					const [stored] =
						await db`select skip_consent, require_pkce, scopes, grant_types from oauth_client where client_id = ${client.client_id}`;
					expect(stored.skip_consent).not.toBe(true);
					expect(stored.require_pkce).not.toBe(false);
					expect(stored.scopes).not.toContain('admin:write');
					expect(stored.grant_types).not.toContain('client_credentials');
				} finally {
					await db`delete from oauth_client where client_id = ${client.client_id}`;
				}
			} else expect(response.status()).toBe(400);
		}
		const registration = await request.post('/api/auth/oauth2/register', {
			data: {
				client_name: 'Unverified debugging client',
				redirect_uris: ['http://127.0.0.1:49152/callback'],
				token_endpoint_auth_method: 'none',
				grant_types: ['authorization_code']
			}
		});
		expect(registration.status()).toBe(201);
		clientId = (await registration.json()).client_id;
		const verifier = Buffer.from(randomBytes(32)).toString('base64url');
		const query = new URLSearchParams({
			client_id: clientId,
			redirect_uri: 'http://127.0.0.1:49152/callback',
			response_type: 'code',
			scope: 'admin:inspect',
			resource: `${baseURL}/api/admin/mcp`,
			state: 'denial-state',
			code_challenge_method: 'S256',
			code_challenge: createHash('sha256').update(verifier).digest('base64url')
		});
		const authorize = () => `/api/auth/oauth2/authorize?${query}`;
		for (const [field, value] of [
			['redirect_uri', 'https://evil.example/callback'],
			['code_challenge', ''],
			['code_challenge_method', 'plain'],
			['scope', 'admin:write'],
			['resource', 'https://evil.example/mcp']
		]) {
			const changed = new URLSearchParams(query);
			changed.set(field, value);
			const response = await request.get(`/api/auth/oauth2/authorize?${changed}`, {
				maxRedirects: 0
			});
			if (response.status() === 302) {
				const destination = new URL(response.headers().location, baseURL);
				expect(destination.origin).toBe(
					field === 'redirect_uri' ? baseURL : 'http://127.0.0.1:49152'
				);
				expect(destination.searchParams.has('error')).toBe(true);
			} else expect(response.status()).toBe(400);
		}
		await page.request.post('/api/auth/development/login', { data: { userId: 'user_demo_admin' } });
		await page.goto(authorize());
		await expect(page.getByRole('heading', { name: 'Authorize debugging access?' })).toBeVisible();
		const consentUrl = page.url();
		expect(
			(
				await page.request.post(consentUrl, {
					form: { decision: 'approve' },
					headers: { origin: 'https://evil.example' },
					maxRedirects: 0
				})
			).status()
		).toBe(403);
		expect(
			(
				await page.request.post('/api/auth/oauth2/consent', {
					data: { accept: true, oauth_query: new URL(consentUrl).search.slice(1) }
				})
			).status()
		).toBe(404);
		const denied = await page.request.post(consentUrl, {
			form: { decision: 'deny' },
			headers: { origin: baseURL!, accept: 'text/html' },
			maxRedirects: 0
		});
		expect(denied.status()).toBe(303);
		const destination = new URL(denied.headers().location);
		expect(destination.searchParams.get('error')).toBe('access_denied');
		expect(destination.searchParams.get('state')).toBe('denial-state');
		expect(destination.searchParams.has('code')).toBe(false);
		expect((await db`select id from oauth_access_token where client_id = ${clientId}`).length).toBe(
			0
		);
		expect(
			(
				await page.request.post(consentUrl, {
					form: { decision: 'approve' },
					headers: { origin: baseURL!, accept: 'text/html' },
					maxRedirects: 0
				})
			).status()
		).toBe(400);
		// The grant cannot be redeemed by a different client, redirect or PKCE verifier.
		for (const [field, value] of [
			['client_id', `${clientId}-wrong`],
			['redirect_uri', 'http://127.0.0.1:49152/different'],
			['code_verifier', Buffer.from(randomBytes(32)).toString('base64url')],
			['expired', '']
		]) {
			query.set('prompt', 'consent');
			await page.goto(authorize());
			await expect(
				page.getByRole('heading', { name: 'Authorize debugging access?' })
			).toBeVisible();
			const approval = await page.request.post(page.url(), {
				form: { decision: 'approve' },
				headers: { origin: baseURL!, accept: 'text/html' },
				maxRedirects: 0
			});
			expect(approval.status()).toBe(303);
			if (field === 'expired')
				await db`update verification set expires_at = 1 where value like ${'%"client_id":"' + clientId + '"%'}`;
			const exchange = await request.post('/api/auth/oauth2/token', {
				form: {
					grant_type: 'authorization_code',
					client_id: clientId,
					code: new URL(approval.headers().location).searchParams.get('code')!,
					code_verifier: verifier,
					redirect_uri: query.get('redirect_uri')!,
					resource: query.get('resource')!,
					...(field === 'expired' ? {} : { [field]: value })
				}
			});
			expect([400, 401]).toContain(exchange.status());
		}
		await page.goto(authorize());
		await expect(page.getByRole('heading', { name: 'Authorize debugging access?' })).toBeVisible();
		const previousSessionConsent = page.url();
		expect(
			(
				await page.request.post('/api/auth/development/login', {
					data: { userId: 'user_demo_admin' },
					headers: { origin: baseURL! }
				})
			).status()
		).toBe(200);
		expect(
			(
				await page.request.post(previousSessionConsent, {
					form: { decision: 'approve' },
					headers: { origin: baseURL!, accept: 'text/html' },
					maxRedirects: 0
				})
			).status()
		).toBe(400);
		await page.request.post('/api/auth/development/login', {
			data: { userId: 'user_demo_participant' },
			headers: { origin: baseURL! }
		});
		expect((await page.request.get(authorize(), { maxRedirects: 0 })).status()).toBe(403);
		expect((await page.request.get(consentUrl)).status()).toBe(403);
	} finally {
		if (clientId) await db`delete from oauth_client where client_id = ${clientId}`;
		await db.end();
	}
});
