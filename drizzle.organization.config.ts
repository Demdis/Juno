import { defineConfig } from 'drizzle-kit';

export default defineConfig({
	schema: './src/lib/server/db/organization/schema.ts',
	out: './drizzle/organization',
	dialect: 'postgresql',
	strict: true,
	verbose: true,
	dbCredentials: {
		url:
			process.env.ORGANIZATION_DATABASE_URL ??
			'postgres://juno:juno@127.0.0.1:5432/juno_organization'
	}
});
