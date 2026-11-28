import { defineConfig } from 'drizzle-kit';

export default defineConfig({
	schema: './src/lib/server/db/control/schema.ts',
	out: './drizzle/control',
	dialect: 'postgresql',
	strict: true,
	verbose: true,
	dbCredentials: {
		url: process.env.CONTROL_DATABASE_URL ?? 'postgres://juno:juno@127.0.0.1:5432/juno_control'
	}
});
