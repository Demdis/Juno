import { defineConfig } from 'drizzle-kit';

export default defineConfig({
	schema: './src/lib/server/db/organization/schema.ts',
	out: './drizzle/organization',
	dialect: 'sqlite',
	strict: true,
	verbose: true
});
