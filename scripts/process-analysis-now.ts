import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { sql } from 'drizzle-orm';
import { createOrganizationDb } from '../src/lib/server/db/organization/client';
import { conversationAnalysisRequests } from '../src/lib/server/db/organization/schema';

const root = resolve(import.meta.dirname, '..');
const parseEnvFile = (path: string) => {
	const values: Record<string, string> = {};
	for (const line of readFileSync(path, 'utf8').split('\n')) {
		const match = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
		if (!match) continue;
		values[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
	}
	return values;
};

const env = { ...process.env, ...parseEnvFile(resolve(root, '.dev.vars')) };
if (!env.ORGANIZATION_DATABASE_URL) throw new Error('ORGANIZATION_DATABASE_URL is required');

const database = createOrganizationDb(env.ORGANIZATION_DATABASE_URL);
const windows = await database
	.select()
	.from(conversationAnalysisRequests)
	.where(sql`${conversationAnalysisRequests.status} in ('pending', 'dispatched')`);
console.log(JSON.stringify(windows, null, 2));
