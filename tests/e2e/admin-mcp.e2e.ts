import {
	expect,
	test,
	request as playwrightRequest,
	type APIRequestContext
} from '@playwright/test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createHash, randomBytes } from 'node:crypto';
import { Buffer } from 'node:buffer';
import postgres from 'postgres';

const endpoint = '/api/admin/mcp';
const headers = { accept: 'application/json, text/event-stream' };
const control = () =>
	postgres(process.env.CONTROL_DATABASE_URL ?? 'postgres://juno:juno@127.0.0.1:5432/juno_control', {
		max: 1
	});
const organization = () =>
	postgres(
		process.env.ORGANIZATION_DATABASE_URL ??
			'postgres://juno:juno@127.0.0.1:5432/juno_organization',
		{ max: 1 }
	);

async function login(
	request: APIRequestContext,
	userId: string,
	clients: string[],
	origin: string
) {
	const response = await request.post('/api/auth/development/login', {
		data: { userId },
		headers: { origin }
	});
	expect(response.status()).toBe(200);
	const anonymous = await playwrightRequest.newContext({ baseURL: new URL(response.url()).origin });
	const registration = await anonymous.post('/api/auth/oauth2/register', {
		data: {
			client_name: 'Juno inspection test',
			redirect_uris: ['http://127.0.0.1:49151/callback'],
			token_endpoint_auth_method: 'none',
			grant_types: ['authorization_code', 'refresh_token']
		}
	});
	expect(registration.status()).toBe(201);
	const { client_id } = await registration.json();
	clients.push(client_id);
	await anonymous.dispose();
	const verifier = Buffer.from(randomBytes(32)).toString('base64url');
	const resource = new URL(endpoint, response.url()).href;
	const query = new URLSearchParams({
		client_id,
		redirect_uri: 'http://127.0.0.1:49151/callback',
		response_type: 'code',
		scope: 'admin:inspect offline_access',
		resource,
		state: Buffer.from(randomBytes(16)).toString('hex'),
		code_challenge_method: 'S256',
		code_challenge: createHash('sha256').update(verifier).digest('base64url')
	});
	const authorization = await request.get(`/api/auth/oauth2/authorize?${query}`, {
		maxRedirects: 0
	});
	expect(authorization.status()).toBe(302);
	const consentUrl = new URL(authorization.headers().location, response.url()).href;
	expect((await request.get(consentUrl)).status()).toBe(200);
	const consent = await request.post(consentUrl, {
		form: { decision: 'approve' },
		headers: { origin: new URL(response.url()).origin, accept: 'text/html' },
		maxRedirects: 0
	});
	expect(consent.status()).toBe(303);
	const code = new URL(consent.headers().location).searchParams.get('code')!;
	const exchange = await request.post('/api/auth/oauth2/token', {
		headers: { origin: new URL(response.url()).origin },
		form: {
			client_id,
			grant_type: 'authorization_code',
			redirect_uri: 'http://127.0.0.1:49151/callback',
			code,
			code_verifier: verifier,
			resource
		}
	});
	expect(exchange.status()).toBe(200);
	return (await exchange.json()).access_token as string;
}

test('MCP requires scoped OAuth credentials and a current, non-impersonated platform administrator', async ({
	request,
	baseURL
}) => {
	const db = control();
	const id = `mcp_auth_${crypto.randomUUID()}`;
	const clients: string[] = [];
	try {
		await db`insert into "user" (id, name, email, email_verified, role) values (${id}, 'MCP test', ${id + '@example.test'}, true, 'platformAdmin')`;
		expect((await request.get(endpoint)).status()).toBe(401);
		const token = await login(request, id, clients, baseURL!);
		// request now has an admin browser cookie: cookie-only and bad bearer must still fail.
		expect((await request.get(endpoint)).status()).toBe(401);
		const sessionCookie = (await request.storageState()).cookies.find((cookie) =>
			cookie.name.endsWith('session_token')
		)!;
		for (const invalid of [
			'invalid.signature',
			token + 'tampered',
			decodeURIComponent(sessionCookie.value)
		]) {
			expect(
				(await request.get(endpoint, { headers: { authorization: `Bearer ${invalid}` } })).status()
			).toBe(401);
		}
		const auth = { authorization: `Bearer ${token}` };
		expect((await request.get(endpoint, { headers: auth })).status()).toBe(405);
		expect(
			(
				await request.post(endpoint, {
					headers: { ...auth, origin: 'https://evil.example' },
					data: {}
				})
			).status()
		).toBe(403);
		expect(
			(await request.post(endpoint, { headers: auth, data: 'x'.repeat(16385) })).status()
		).toBe(413);
		expect((await request.post(endpoint, { headers: auth, data: [] })).status()).toBe(400);
		await db`insert into member (id, organization_id, user_id, role, created_at) values (${id}, 'org_demo', ${id}, 'owner', 1)`;
		await db`update "user" set role = 'user' where id = ${id}`;
		// The provider treats credentials whose issuing-user policy no longer holds as invalid.
		expect((await request.get(endpoint, { headers: auth })).status()).toBe(401);
		await db`update "user" set role = 'platformAdmin', banned = true where id = ${id}`;
		expect((await request.get(endpoint, { headers: auth })).status()).toBe(401);
		await db`update "user" set banned = false where id = ${id}`;
		await db`update session set impersonated_by = 'user_demo_admin' where user_id = ${id}`;
		expect((await request.get(endpoint, { headers: auth })).status()).toBe(403);
		await db`update session set impersonated_by = null, expires_at = 1 where user_id = ${id}`;
		expect((await request.get(endpoint, { headers: auth })).status()).toBe(401);
		const fresh = await login(request, id, clients, baseURL!);
		await db`delete from session where user_id = ${id}`;
		expect(
			(await request.get(endpoint, { headers: { authorization: `Bearer ${fresh}` } })).status()
		).toBe(401);
	} finally {
		for (const client of clients) await db`delete from oauth_client where client_id = ${client}`;
		await db`delete from "user" where id = ${id}`;
		await db.end();
	}
});

test('SDK inspection separates current valid voters, canonical clusters and nullable first touch without exposing answers', async ({
	request,
	baseURL
}) => {
	test.setTimeout(120000);
	const db = organization();
	const cp = control();
	const id = `mcp_data_${crypto.randomUUID()}`;
	const conv = id + '_conversation';
	const source = id + '_source';
	const algorithm = id + '_algorithm';
	const generation = Math.floor(Math.random() * 100000000) + 1000000000;
	const client = new Client({ name: 'juno-mcp-e2e', version: '1.0.0' });
	const clients: string[] = [];
	try {
		await cp`insert into organization (id, name, slug, created_at) values (${id}, 'MCP fixture', ${id}, 1)`;
		await db`insert into organization_state (organization_id) values (${id})`;
		await db`insert into conversation (id, organization_id, slug, title, vote_version, analysis_input_version) values (${conv}, ${id}, 'fixture', 'Private fixture text', 6, 7)`;
		await db`insert into organization_source (id, organization_id, slug, name) values (${source}, ${id}, 'demdis-sk', 'demdis.sk')`;
		for (const person of ['a', 'b', 'c', 'd', 'e']) {
			await db`insert into participant (id, organization_id, status) values (${id + person}, ${id}, 'anonymous')`;
		}
		for (const person of ['a', 'b', 'c']) {
			await db`insert into conversation_participant_attribution (organization_id, conversation_id, participant_id, source_id) values (${id}, ${conv}, ${id + person}, ${person === 'c' ? null : source})`;
		}
		for (const statement of ['s1', 's2']) {
			await db`insert into statement (id, organization_id, conversation_id, body, status) values (${id + statement}, ${id}, ${conv}, 'Sensitive statement body', 'published')`;
		}
		let version = 0;
		for (const [person, statement] of [
			['a', 's1'],
			['b', 's1'],
			['c', 's1'],
			['d', 's1'],
			['e', 's1'],
			['a', 's2']
		]) {
			version++;
			await db`insert into vote (id, organization_id, conversation_id, participant_id, statement_id, value, vote_version, idempotency_key) values (${id + 'v' + version}, ${id}, ${conv}, ${id + person}, ${id + statement}, 'skip', ${version}, ${id + 'v' + version})`;
		}
		await db`insert into vote_abuse_incident (id, organization_id, conversation_id, participant_id, kind, detected_at, blocked_until) values (${id + 'abuse'}, ${id}, ${conv}, ${id + 'e'}, 'rapid_voting', 1, 2)`;
		await db`insert into vote_invalidation (vote_id, organization_id, conversation_id, abuse_incident_id, reason, analysis_input_version) values (${id + 'v5'}, ${id}, ${conv}, ${id + 'abuse'}, 'rapid_voting', 7)`;
		await db`insert into analysis_algorithm_version (id, kind, version, publication_generation, input_schema_version, output_schema_version, selection_strategy_version, worker_image_digest, configuration_sha256) values (${algorithm}, 'clustering', ${id}, ${generation}, 1, 1, 'test', 'test', ${'0'.repeat(64)})`;
		// A newer result deliberately has different membership but is NOT published.
		for (const [index, people] of [
			[1, ['a', 'c', 'e']],
			[2, ['a', 'b', 'c', 'd']]
		] as const) {
			const job = id + 'job' + index;
			const attempt = id + 'attempt' + index;
			const result = id + 'result' + index;
			await db`insert into analysis_job (id, organization_id, conversation_id, window_id, request_revision, analysis_input_version, source_vote_version, algorithm_version_id, publication_generation, status) values (${job}, ${id}, ${conv}, ${job}, ${index}, ${index}, ${index}, ${algorithm}, ${generation}, 'succeeded')`;
			await db`insert into analysis_job_attempt (id, organization_id, conversation_id, job_id, attempt_number, status, fencing_token_sha256, lease_expires_at, claimed_at, heartbeat_at) values (${attempt}, ${id}, ${conv}, ${job}, 1, 'succeeded', ${'0'.repeat(64)}, 2, 1, 1)`;
			for (const kind of ['result-data', 'result-manifest']) {
				await db`insert into analysis_artifact (id, organization_id, conversation_id, job_id, attempt_id, kind, object_key, schema_version, media_type, byte_size, sha256) values (${result + kind}, ${id}, ${conv}, ${job}, ${attempt}, ${kind}, ${result + kind}, 1, 'application/json', 0, ${'0'.repeat(64)})`;
			}
			await db`insert into analysis_result (id, organization_id, conversation_id, job_id, attempt_id, status, analysis_input_version, source_vote_version, algorithm_version_id, publication_generation, result_artifact_id, result_manifest_artifact_id, participant_count, participants_clustered, vote_count, statement_count, cluster_count, expected_cluster_projection_count, expected_participant_projection_count, expected_statement_projection_count, expected_cluster_statement_projection_count, generated_at, validated_at, projection_verified_at) values (${result}, ${id}, ${conv}, ${job}, ${attempt}, 'ready', ${index}, ${index}, ${algorithm}, ${generation}, ${result + 'result-data'}, ${result + 'result-manifest'}, ${people.length}, ${people.length}, ${people.length}, 1, 1, 1, ${people.length}, 0, 0, ${index}, ${index}, ${index})`;
			await db`insert into cluster_result_cluster (organization_id, conversation_id, result_id, cluster_id, label, participant_count, center_x, center_y) values (${id}, ${conv}, ${result}, 'one', 'Sensitive cluster label', ${people.length}, 0, 0)`;
			for (const person of people) {
				await db`insert into cluster_result_participant (organization_id, conversation_id, result_id, participant_id, cluster_id, x, y) values (${id}, ${conv}, ${result}, ${id + person}, 'one', 0, 0)`;
			}
		}
		await db`insert into conversation_analysis_publication (organization_id, conversation_id, active_result_id, revision, published_at) values (${id}, ${conv}, ${id + 'result1'}, 1, 1)`;
		const token = await login(request, 'user_demo_admin', clients, baseURL!);
		await client.connect(
			new StreamableHTTPClientTransport(new URL(endpoint, baseURL), {
				requestInit: { headers: { authorization: `Bearer ${token}` } }
			})
		);
		const tools = await client.listTools();
		expect(tools.tools.map((tool) => [tool.name, tool.annotations?.readOnlyHint])).toEqual([
			['juno_inspect', true]
		]);
		const inspect = async (arguments_: Record<string, unknown>) => {
			const response = await client.callTool({ name: 'juno_inspect', arguments: arguments_ });
			expect(Boolean(response.isError)).toBe(false);
			const content = response.content as { type: string; text: string }[];
			return JSON.parse(content[0].text);
		};
		for (const resource of [
			'organizations',
			'users',
			'members',
			'conversations',
			'sources',
			'ambassadors',
			'clusters',
			'votes'
		]) {
			const result = await inspect({
				resource,
				organizationSlug: id,
				conversationSlug: 'fixture',
				limit: 1
			});
			expect(result.rows.length).toBeLessThanOrEqual(1);
			expect(result.limit).toBe(1);
			expect(JSON.stringify(result)).not.toMatch(
				/Sensitive|@juno.test|password|token|participantId|"value"/
			);
		}
		const votePage = await inspect({
			resource: 'votes',
			organizationSlug: id,
			conversationSlug: 'fixture',
			limit: 1
		});
		expect(votePage.rows).toEqual([
			{ statement_id: id + 's1', ledger_votes: 5, valid_votes: 4, invalidated_votes: 1 }
		]);
		expect(votePage.nextOffset).toBe(1);
		expect(
			(
				await inspect({
					resource: 'votes',
					organizationSlug: id,
					conversationSlug: 'fixture',
					limit: 1,
					offset: 1
				})
			).rows
		).toEqual([{ statement_id: id + 's2', ledger_votes: 1, valid_votes: 1, invalidated_votes: 0 }]);
		const result = await inspect({
			resource: 'diagnostics',
			organizationSlug: id,
			conversationSlug: 'fixture'
		});
		expect(result.current).toMatchObject({
			ledger_votes: 6,
			valid_votes: 5,
			invalidated_votes: 1,
			valid_voters: 4
		});
		expect(result.canonicalPublication).toMatchObject({
			active_result_id: id + 'result1',
			participants_clustered: 3,
			source_vote_version: 1
		});
		expect(result.conversation).toMatchObject({ voteVersion: 6, analysisInputVersion: 7 });
		expect(result.firstTouch.rows).toEqual([
			{
				source_id: null,
				has_first_touch: false,
				valid_voters: 1,
				published_members: 1,
				currently_clustered_voters: 0,
				currently_unclustered_voters: 1
			},
			{
				source_id: null,
				has_first_touch: true,
				valid_voters: 1,
				published_members: 1,
				currently_clustered_voters: 1,
				currently_unclustered_voters: 0
			},
			{
				source_id: source,
				has_first_touch: true,
				valid_voters: 2,
				published_members: 1,
				currently_clustered_voters: 1,
				currently_unclustered_voters: 1
			}
		]);
		// A two-step alias contributes another valid vote but not another voter or source.
		await db`insert into participant (id, organization_id, status, merged_into_id) values (${id + 'middle'}, ${id}, 'merged', ${id + 'b'})`;
		await db`insert into participant (id, organization_id, status, merged_into_id) values (${id + 'alias'}, ${id}, 'merged', ${id + 'middle'})`;
		await db`insert into conversation_participant_attribution (organization_id, conversation_id, participant_id, source_id) values (${id}, ${conv}, ${id + 'alias'}, null)`;
		await db`insert into vote (id, organization_id, conversation_id, participant_id, statement_id, value, vote_version, idempotency_key) values (${id + 'v7'}, ${id}, ${conv}, ${id + 'alias'}, ${id + 's2'}, 'skip', 7, ${id + 'v7'})`;
		const merged = await inspect({
			resource: 'diagnostics',
			organizationSlug: id,
			conversationSlug: 'fixture'
		});
		expect(merged.current).toMatchObject({
			ledger_votes: 7,
			valid_votes: 6,
			invalidated_votes: 1,
			valid_voters: 4
		});
		expect(merged.firstTouch.rows).toEqual(result.firstTouch.rows);
		expect(
			await inspect({ resource: 'diagnostics', organizationSlug: id, conversationSlug: 'missing' })
		).toEqual({ code: 'conversation_not_found' });
		expect(
			await inspect({
				resource: 'diagnostics',
				organizationSlug: "missing' OR 1=1 --",
				conversationSlug: 'fixture'
			})
		).toEqual({ code: 'organization_not_found' });
		await db`delete from conversation_analysis_publication where organization_id = ${id}`;
		const unpublished = await inspect({
			resource: 'diagnostics',
			organizationSlug: id,
			conversationSlug: 'fixture'
		});
		expect(unpublished.canonicalPublication).toBeNull();
		expect(
			unpublished.firstTouch.rows.map(
				(row: { currently_clustered_voters: number }) => row.currently_clustered_voters
			)
		).toEqual([0, 0, 0]);
		expect(
			(await inspect({ resource: 'clusters', organizationSlug: id, conversationSlug: 'fixture' }))
				.rows
		).toEqual([]);
		for (const arguments_ of [
			{ resource: 'votes' },
			{ resource: 'users', limit: 101 },
			{ resource: 'users', offset: 10001 },
			{ resource: 'users', sql: 'select * from account' }
		]) {
			expect((await client.callTool({ name: 'juno_inspect', arguments: arguments_ })).isError).toBe(
				true
			);
		}
		const response = await request.post(endpoint, {
			headers: { ...headers, authorization: `Bearer ${token}` },
			data: { jsonrpc: '2.0', id: 99, method: 'tools/list' }
		});
		expect(response.headers()['cache-control']).toBe('no-store');
		expect(response.headers()['set-cookie']).toBeUndefined();
		await request.post('/api/auth/sign-out', {
			headers: { origin: new URL(baseURL!).origin },
			data: {}
		});
		expect(
			(await request.get(endpoint, { headers: { authorization: `Bearer ${token}` } })).status()
		).toBe(401);
	} finally {
		await client.close();
		for (const clientId of clients)
			await cp`delete from oauth_client where client_id = ${clientId}`;
		await db`delete from conversation_analysis_publication where organization_id = ${id}`;
		await db`delete from analysis_result where organization_id = ${id}`;
		await db`delete from analysis_job where organization_id = ${id}`;
		await db`delete from analysis_algorithm_version where id = ${algorithm}`;
		await db`delete from vote_invalidation where organization_id = ${id}`;
		await db`delete from vote_abuse_incident where organization_id = ${id}`;
		await db`delete from vote where organization_id = ${id}`;
		await db`delete from statement where organization_id = ${id}`;
		await db`delete from conversation_participant_attribution where organization_id = ${id}`;
		await db`delete from conversation where organization_id = ${id}`;
		await db`delete from organization_source where organization_id = ${id}`;
		await db`delete from participant where organization_id = ${id}`;
		await db`delete from organization_state where organization_id = ${id}`;
		await cp`delete from organization where id = ${id}`;
		await Promise.all([db.end(), cp.end()]);
	}
});
