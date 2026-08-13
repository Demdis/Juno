import { drizzle } from 'drizzle-orm/d1';
import * as schema from './schema';

export const createControlDb = (database: D1Database) => drizzle(database, { schema });

export type ControlDb = ReturnType<typeof createControlDb>;
