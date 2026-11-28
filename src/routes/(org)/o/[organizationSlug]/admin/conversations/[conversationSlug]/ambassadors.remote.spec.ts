import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const source = readFileSync(new URL('./ambassadors.remote.ts', import.meta.url), 'utf8');

describe('ambassador invitation remotes', () => {
	it('does not log invitation tokens or hashes', () => {
		const logCalls = [...source.matchAll(/log\.set\(([\s\S]*?)\);/g)].map((match) => match[1]);
		expect(logCalls.length).toBeGreaterThan(0);
		for (const payload of logCalls) {
			expect(payload).not.toMatch(/\btoken\b/i);
			expect(payload).not.toMatch(/tokenHash/);
		}
	});
});
