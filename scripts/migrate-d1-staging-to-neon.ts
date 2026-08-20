import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import postgres from 'postgres';

const root = resolve(import.meta.dirname, '..');

const parseEnvFile = (path: string) => {
	const values: Record<string, string> = {};
	for (const line of readFileSync(path, 'utf8').split('\n')) {
		const match = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
		if (!match) continue;
		values[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
	}
	return values;
};

const neonUrl = (database: string) => {
	const fields = parseEnvFile(resolve(root, '.env.staging'));
	return `postgres://${encodeURIComponent(fields.Role)}:${encodeURIComponent(fields.Password)}@${fields.Host}:5432/${database}?sslmode=require`;
};

const queryD1 = async (database: string, command: string) => {
	const output = await new Promise<string>((resolvePromise, reject) => {
		const child = spawn(
			resolve(root, 'node_modules/.bin/wrangler'),
			['d1', 'execute', database, '--remote', '--json', '--command', command],
			{ cwd: root }
		);
		let stdout = '';
		let stderr = '';
		child.stdout.on('data', (chunk) => {
			stdout += String(chunk);
		});
		child.stderr.on('data', (chunk) => {
			stderr += String(chunk);
		});
		child.on('exit', (code) => {
			if (code === 0) resolvePromise(stdout);
			else reject(new Error(stderr || stdout || `d1 execute exited ${code}`));
		});
	});
	const jsonStart = output.indexOf('[');
	if (jsonStart === -1) throw new Error(`D1 query returned no JSON: ${output.slice(0, 300)}`);
	const parsed = JSON.parse(output.slice(jsonStart)) as Array<{ results: Record<string, unknown>[] }>;
	return parsed[0]?.results ?? [];
};

const booleanColumns = new Set([
	'user.email_verified',
	'user.banned',
	'user.is_anonymous',
	'conversation.authentication_required',
	'conversation.participant_statements_enabled',
	'conversation.pending_statements_visible'
]);

const jsonColumns = new Set([
	'control_audit_event.metadata',
	'conversation.additional_languages',
	'conversation.voting_buttons',
	'conversation_flow_card.config',
	'organization_event.data',
	'metadata_answer.answer_json',
	'analysis_algorithm_version.configuration'
]);

const coerce = (table: string, column: string, value: unknown) => {
	if (value == null) return null;
	const key = `${table}.${column}`;
	if (booleanColumns.has(key)) {
		if (typeof value === 'boolean') return value;
		if (typeof value === 'number') return value !== 0;
		if (typeof value === 'string') return !['0', 'false', ''].includes(value.toLowerCase());
		return Boolean(value);
	}
	if (jsonColumns.has(key)) {
		if (typeof value === 'string') {
			try {
				return JSON.parse(value);
			} catch {
				return value;
			}
		}
		return value;
	}
	return value;
};

const copyDatabase = async (d1Name: string, postgresUrl: string, tables: string[]) => {
	const sql = postgres(postgresUrl, { prepare: false, max: 1, ssl: 'require' });
	try {
		await sql`select 1`;
		for (const table of [...tables].reverse()) {
			await sql.unsafe(`TRUNCATE TABLE "${table}" CASCADE`);
		}

		for (const table of tables) {
			const rows = await queryD1(d1Name, `SELECT * FROM "${table}"`);
			if (rows.length === 0) {
				console.log(`${d1Name}.${table}: 0 rows`);
				continue;
			}
			const prepared = rows.map((row) =>
				Object.fromEntries(
					Object.entries(row).map(([key, value]) => [key, coerce(table, key, value)])
				)
			);
			await sql`INSERT INTO ${sql(table)} ${sql(prepared)}`;
			console.log(`${d1Name}.${table}: ${prepared.length} rows`);
		}
	} finally {
		await sql.end();
	}
};

const controlTables = [
	'user',
	'organization',
	'platform_bootstrap',
	'account',
	'session',
	'verification',
	'member',
	'invitation',
	'organization_domain',
	'organization_registration_request',
	'identity_link_operation',
	'user_preference',
	'control_audit_event'
];

const organizationTables = [
	'organization_state',
	'conversation',
	'participant',
	'statement',
	'conversation_access_grant',
	'conversation_flow_card',
	'conversation_card_submission',
	'conversation_surface_content',
	'statement_translation',
	'participant_merge',
	'vote',
	'vote_abuse_incident',
	'vote_invalidation',
	'metadata_answer',
	'organization_event',
	'conversation_participant_activity',
	'conversation_cluster_state',
	'participant_cluster_assignment',
	'analysis_algorithm_version',
	'conversation_analysis_request',
	'analysis_job',
	'analysis_job_attempt',
	'analysis_artifact',
	'analysis_result',
	'conversation_analysis_publication',
	'cluster_result_cluster',
	'cluster_result_participant',
	'cluster_result_statement',
	'cluster_result_cluster_statement'
];

await copyDatabase('juno-control-staging', neonUrl('juno_control'), controlTables);
await copyDatabase('juno-organization-staging', neonUrl('juno_organization'), organizationTables);
console.log('D1 staging data copied to Neon');
