// Direct Node pure-source tests, following development-auth-email.test.mjs.
// Evaluate actual declarations only: no application imports, SDK, config, or network.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { test } from 'node:test';

const source = readFileSync(new URL('./statement-moderation-typesafe.ts', import.meta.url), 'utf8');
const moderation = readFileSync(new URL('./statement-moderation.ts', import.meta.url), 'utf8');
const declaration = (text, name) => {
	const match = text.match(new RegExp(`export const ${name}\\b[\\s\\S]*?\\n}\\)?;`));
	assert.ok(match, `Missing source declaration: ${name}`);
	return stripTypeScriptTypes(match[0].replace('export ', ''));
};
const mock = new Function(`${declaration(moderation, 'mockStatementModerationProvider')}
return mockStatementModerationProvider;`)();
const resolve = new Function(
	'mockStatementModerationProvider',
	`
${source
	.match(/export const TYPESAFE_(?:API_URL|MODEL)_DEFAULT = [^;]+;/g)
	.join('\n')
	.replaceAll('export ', '')}
${declaration(source, 'resolveTypesafeModerationConfig')}
${declaration(source, 'createTypesafeModerationProvider')}
${declaration(source, 'resolveStatementModerationProvider')}
return resolveStatementModerationProvider;
`
)(mock);

// All credentials below are synthetic; no runtime environment is read.
test('explicit development tools bypass all provider configuration reads and fetch', async () => {
	const env = { DEV_ROUTES_ENABLED: 'true' };
	for (const field of ['TYPESAFE_API_KEY', 'TYPESAFE_API_URL', 'TYPESAFE_MODEL']) {
		Object.defineProperty(env, field, {
			get() {
				throw new Error('PROVIDER_READ');
			}
		});
	}
	const originalFetch = globalThis.fetch;
	let calls = 0;
	globalThis.fetch = async () => {
		calls++;
		throw new Error('NETWORK_FORBIDDEN');
	};
	try {
		const provider = resolve(env, { dev: true });
		assert.equal(provider, mock);
		assert.deepEqual(await provider.assessStatement({ text: 'A question?', language: 'en' }), {
			verdict: 'needs-review',
			reasons: ['question'],
			confidence: 0.7,
			model: 'mock'
		});
		assert.equal(calls, 0);
	} finally {
		globalThis.fetch = originalFetch;
	}
});

test('production with flag true still constructs the original configured provider', () => {
	let reads = 0;
	const provider = resolve(
		{
			DEV_ROUTES_ENABLED: 'true',
			get TYPESAFE_API_KEY() {
				reads++;
				return 'synthetic-test-key';
			}
		},
		{ dev: false }
	);
	assert.equal(reads, 1);
	assert.notEqual(provider, mock);
	assert.equal(typeof provider.assessStatement, 'function');
	// Deliberately never invoke an external provider assessment.
});

test('missing, false, and nonliteral flags preserve configured-provider precedence', () => {
	for (const flag of [undefined, 'false', 'TRUE']) {
		for (const dev of [true, false]) {
			const provider = resolve(
				{ DEV_ROUTES_ENABLED: flag, TYPESAFE_API_KEY: 'synthetic-test-key' },
				{ dev }
			);
			assert.notEqual(provider, mock);
			assert.equal(typeof provider.assessStatement, 'function');
		}
	}
});

test('without a key production stays manual and development uses the same mock', () => {
	for (const flag of [undefined, 'false', 'true']) {
		assert.equal(resolve({ DEV_ROUTES_ENABLED: flag }, { dev: false }), undefined);
		assert.equal(resolve({ DEV_ROUTES_ENABLED: flag }, { dev: true }), mock);
	}
});
