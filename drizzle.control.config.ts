import { defineConfig } from 'drizzle-kit';

export default defineConfig({
	schema: './src/lib/server/db/control/schema.ts',
	out: './drizzle/control',
	dialect: 'sqlite',
	strict: true,
	verbose: true
});
