import { drizzle } from 'drizzle-orm/postgres-js';
import { executeAtomicBatch, getPostgresClient, type AtomicBatchQuery } from '../postgres';
import * as schema from './schema';

export const createControlDb = (connectionString: string) => {
	const database = drizzle(getPostgresClient(connectionString), { schema });
	return Object.assign(database, {
		batch: <T extends readonly AtomicBatchQuery[]>(queries: T) =>
			executeAtomicBatch(database, queries)
	});
};

export type ControlDb = ReturnType<typeof createControlDb>;
