import { createAuth } from './auth';

/**
 * Better Auth's schema generator inspects configuration without querying D1.
 * This module is CLI-only; application code must use the request-scoped auth in hooks.server.ts.
 */
export const auth = createAuth(undefined as unknown as D1Database, {
	BETTER_AUTH_SECRET: 'schema-generation-only-secret-32-chars',
	BETTER_AUTH_URL: 'http://localhost:5173'
});
