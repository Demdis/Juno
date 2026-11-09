import { drizzle } from 'drizzle-orm/postgres-js';
import { executeAtomicBatch, getPostgresClient, type AtomicBatchQuery } from '../postgres';
import * as schema from './schema';

const create = (connectionString: string) => {
	const database = drizzle(getPostgresClient(connectionString), { schema });
	return Object.assign(database, {
		batch: <T extends readonly AtomicBatchQuery[]>(queries: T) =>
			executeAtomicBatch(database, queries)
	});
};

// Building a Drizzle instance extracts the whole relational schema; reuse one per client.
const databases: Map<string, ReturnType<typeof create>> = ((
	globalThis as { __junoOrganizationDbs?: Map<string, ReturnType<typeof create>> }
).__junoOrganizationDbs ??= new Map());

export const createOrganizationDb = (connectionString: string) => {
	let database = databases.get(connectionString);
	if (!database) databases.set(connectionString, (database = create(connectionString)));
	return database;
};

export type OrganizationDb = ReturnType<typeof createOrganizationDb>;
