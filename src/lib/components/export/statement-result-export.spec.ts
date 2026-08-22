import { describe, expect, it } from 'vitest';
import { StatementResultExportSession } from './statement-result-export.svelte.js';

describe('StatementResultExportSession', () => {
	it('opens, loads, and stores the statement snapshot', async () => {
		const session = new StatementResultExportSession();
		await session.openWith(() => ({
			id: 's1',
			statement: 'Public transport should come first.',
			groups: []
		}));

		expect(session.open).toBe(true);
		expect(session.loading).toBe(false);
		expect(session.error).toBeNull();
		expect(session.source?.id).toBe('s1');
	});

	it('keeps the dialog open and surfaces a load error', async () => {
		const session = new StatementResultExportSession();
		await session.openWith(() => {
			throw new Error('Missing statement');
		});

		expect(session.open).toBe(true);
		expect(session.loading).toBe(false);
		expect(session.source).toBeNull();
		expect(session.error).toBe('Missing statement');
	});
});
