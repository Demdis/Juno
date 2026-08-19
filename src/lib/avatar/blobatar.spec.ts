import { describe, expect, it } from 'vitest';
import { blobPath, createBlobatar, superellipsePath } from './blobatar';

describe('createBlobatar', () => {
	it('normalizes and deterministically renders a seed', () => {
		const first = createBlobatar(' Ada@example.com ');
		const second = createBlobatar('ada@example.com');

		expect(first).toEqual(second);
		expect(first).toMatchObject({
			shape: 'round',
			headColor: '#0090cf',
			eyeColor: '#071117'
		});
		expect(superellipsePath(first.eyes[0])).toBe(
			'M38.91 50.25C38.75 56.99 38.75 56.99 35.93 56.92C33.1 56.85 33.1 56.85 33.27 50.12C33.43 43.38 33.43 43.38 36.26 43.45C39.08 43.52 39.08 43.52 38.91 50.25Z'
		);
	});

	it('renders organic body paths', () => {
		const avatar = createBlobatar('café');
		expect(['organic', 'cloud']).toContain(avatar.shape);
		expect(blobPath(avatar.body)).toMatch(/^M[\d.-]+ [\d.-]+C/);
		expect(blobPath(avatar.body)).not.toContain('NaN');
	});
});
