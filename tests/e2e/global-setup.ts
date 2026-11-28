import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import postgres from 'postgres';

const root = resolve(import.meta.dirname, '../..');
const controlUrl =
	process.env.CONTROL_DATABASE_URL ?? 'postgres://juno:juno@127.0.0.1:5432/juno_control';
const organizationUrl =
	process.env.ORGANIZATION_DATABASE_URL ?? 'postgres://juno:juno@127.0.0.1:5432/juno_organization';

async function applyFile(database: ReturnType<typeof postgres>, path: string) {
	await database.unsafe(await readFile(resolve(root, path), 'utf8'));
}

export default async function globalSetup() {
	const control = postgres(controlUrl, { prepare: false, max: 1 });
	const organization = postgres(organizationUrl, { prepare: false, max: 1 });
	try {
		await applyFile(control, 'fixtures/control/development-conversation.sql');
		// Password-based OAuth fixtures must not become the permanent bootstrap administrator.
		await control`insert into platform_bootstrap (id, root_user_id)
			values ('root-administrator', 'user_demo_admin') on conflict do nothing`;
		await applyFile(organization, 'fixtures/organization/development-conversation.sql');
		await applyFile(organization, 'fixtures/organization/e2e-conversation-embeds.sql');
		const allowedOrigin = process.env.JUNO_E2E_ALLOWED_ORIGIN ?? 'http://allowed.localhost:4174';
		await organization`
			update conversation_embed_policy
			set mode = 'allowlist', origin_rules = ${organization.json([allowedOrigin])}
			where organization_id = 'org_demo'
		`;
		await organization`
			delete from conversation_embed_host_origin
			where organization_id = 'org_demo' and host_id = 'e2e_embed_host'
		`;
		await organization`
			insert into conversation_embed_host_origin (organization_id, host_id, origin)
			values ('org_demo', 'e2e_embed_host', ${allowedOrigin})
		`;
	} finally {
		await Promise.all([control.end(), organization.end()]);
	}
}
