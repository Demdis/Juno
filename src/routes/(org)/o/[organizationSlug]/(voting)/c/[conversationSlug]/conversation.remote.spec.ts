import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const source = readFileSync(new URL('./conversation.remote.ts', import.meta.url), 'utf8');

describe('conversation remote logging', () => {
	it('records only safe card and statement outcomes', () => {
		const logCalls = [...source.matchAll(/log\.set\(([\s\S]*?)\);/g)].map((match) => match[1]);
		expect(logCalls.length).toBeGreaterThan(0);
		expect(source).toContain('cardKind: submission.answer.kind');
		for (const payload of logCalls) {
			expect(payload).not.toMatch(/\banswer:\s/);
			expect(payload).not.toMatch(/password|cookie|authorization/i);
			expect(payload).not.toContain('participantId');
		}
	});
});
