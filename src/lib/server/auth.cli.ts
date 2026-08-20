import { createAuth } from './auth';

/**
 * Better Auth's schema generator inspects configuration without querying Postgres.
 * This module is CLI-only; application code must use the request-scoped auth in hooks.server.ts.
 */
export const auth = createAuth('postgres://127.0.0.1:1/schema-generation', {
	BETTER_AUTH_SECRET: 'schema-generation-only-secret-32-chars',
	BETTER_AUTH_URL: 'http://localhost:5173'
});
