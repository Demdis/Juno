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
		await applyFile(organization, 'fixtures/organization/development-conversation.sql');
		await applyFile(organization, 'fixtures/organization/e2e-conversation-embeds.sql');
	} finally {
		await Promise.all([control.end(), organization.end()]);
	}
}
