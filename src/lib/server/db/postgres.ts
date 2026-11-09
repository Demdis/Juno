import { traced } from '$lib/server/tracing';
import type { SQL } from 'drizzle-orm';
import postgres from 'postgres';

type PostgresClient = ReturnType<typeof postgres>;

const postgresClients = ((
	globalThis as { __junoPostgresClients?: Map<string, PostgresClient> }
).__junoPostgresClients ??= new Map());

const createPostgresClient = (connectionString: string) =>
	postgres(connectionString, {
		// Per process and database. Size it so all instances stay under Postgres max_connections;
		// more connections let concurrent votes share each WAL flush instead of queueing.
		max: Number((typeof process !== 'undefined' && process.env.JUNO_DATABASE_POOL_MAX) || 5),
		// Hyperdrive caches named prepared statements. prepare:false adds extra round-trips.
		prepare: true,
		fetch_types: false,
		idle_timeout: 20,
		connect_timeout: 10
	});

/** Kept for call sites that wrap a request; clients are process-wide and HMR-stable. */
export const withRequestPostgres = <T>(fn: () => T): T => fn();

export const getPostgresClient = (connectionString: string) => {
	const existing = postgresClients.get(connectionString);
	if (existing) return existing;

	const client = createPostgresClient(connectionString);
	postgresClients.set(connectionString, client);
	return client;
};

export type AtomicBatchQuery = {
	getSQL: () => SQL;
};

export type AtomicBatchResult = {
	meta: { changes: number };
	rows: unknown[];
};

/**
 * Replaces D1 `db.batch([...])` with one PostgreSQL transaction.
 * Query builders keep generating SQL against the outer database; the SQL is
 * executed on the transaction so the statements commit or roll back together.
 */
export const executeAtomicBatch = async (
	database: {
		transaction: <T>(
			fn: (tx: { execute: (query: SQL) => Promise<unknown> }) => Promise<T>
		) => Promise<T>;
	},
	queries: readonly AtomicBatchQuery[]
): Promise<AtomicBatchResult[]> =>
	traced('db.transaction', 'db', () =>
		database.transaction(async (tx) => {
			const executed = await Promise.all(
				queries.map(async (query) => {
					const result = await tx.execute(query.getSQL());
					const rows = Array.isArray(result)
						? result
						: ((result as { rows?: unknown[] }).rows ?? []);
					const changes =
						typeof result === 'object' && result && 'count' in result
							? Number(result.count)
							: rows.length;
					return { meta: { changes }, rows } satisfies AtomicBatchResult;
				})
			);
			return executed;
		})
	);
