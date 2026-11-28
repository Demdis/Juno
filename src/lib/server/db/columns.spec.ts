import { describe, expect, it } from 'vitest';
import { timestampMsValue } from './columns';

describe('timestampMsValue', () => {
	it('binds a Date as epoch milliseconds with a bigint cast', () => {
		const instant = new Date('2026-08-19T20:28:24.000Z');
		const value = timestampMsValue(instant);
		expect(JSON.stringify(value.queryChunks)).toContain(String(instant.getTime()));
		expect(JSON.stringify(value.queryChunks)).toContain('::bigint');
	});

	it('rejects non-finite values', () => {
		expect(() => timestampMsValue(Number.NaN)).toThrow(/finite/);
	});
});
