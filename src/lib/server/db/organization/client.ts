import { drizzle } from 'drizzle-orm/postgres-js';
import { executeAtomicBatch, getPostgresClient, type AtomicBatchQuery } from '../postgres';
import * as schema from './schema';

export const createOrganizationDb = (connectionString: string) => {
	const database = drizzle(getPostgresClient(connectionString), { schema });
	return Object.assign(database, {
		batch: <T extends readonly AtomicBatchQuery[]>(queries: T) =>
			executeAtomicBatch(database, queries)
	});
};

export type OrganizationDb = ReturnType<typeof createOrganizationDb>;
