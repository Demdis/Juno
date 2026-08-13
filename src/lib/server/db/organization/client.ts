import { drizzle } from 'drizzle-orm/d1';
import * as schema from './schema';

export const createOrganizationDb = (database: D1Database) => drizzle(database, { schema });

export type OrganizationDb = ReturnType<typeof createOrganizationDb>;
