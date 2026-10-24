import { writeFileSync } from 'node:fs';
const manifest = {
	schemaVersion: 1,
	component: process.env.RELEASE_COMPONENT,
	version: process.env.RELEASE_VERSION,
	sourceCommit: process.env.SOURCE_COMMIT,
	migrationCompatibility: process.env.MIGRATION_COMPATIBILITY || 'unreviewed',
	migrationFingerprint: process.env.MIGRATION_FINGERPRINT || 'unreviewed'
};
writeFileSync('/app/release.json', JSON.stringify(manifest, null, 2) + '\n');
