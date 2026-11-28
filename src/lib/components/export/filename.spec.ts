import { describe, expect, it } from 'vitest';
import {
	formatExportTimestamp,
	resolveExportFilename,
	sanitizeExportFilenameStem
} from './filename';

describe('export filenames', () => {
	const now = new Date(2026, 2, 27, 14, 32, 5);

	it('formats a filesystem-safe timestamp', () => {
		expect(formatExportTimestamp(now)).toBe('20260327-143205');
	});

	it('falls back to a timestamped name when no callback is provided', () => {
		expect(resolveExportFilename(undefined, now)).toBe('export-20260327-143205.png');
	});

	it('falls back when the callback is empty, whitespace, or throws', () => {
		expect(resolveExportFilename(() => '   ', now)).toBe('export-20260327-143205.png');
		expect(resolveExportFilename(() => '.png', now)).toBe('export-20260327-143205.png');
		expect(
			resolveExportFilename(() => {
				throw new Error('name failed');
			}, now)
		).toBe('export-20260327-143205.png');
	});

	it('keeps a caller-provided name and adds .png when needed', () => {
		expect(resolveExportFilename(() => 'media-and-democracy')).toBe('media-and-democracy.png');
		expect(resolveExportFilename(() => 'media-and-democracy.PNG')).toBe('media-and-democracy.png');
	});

	it('strips path characters from caller names', () => {
		expect(sanitizeExportFilenameStem('stats / Q1: final')).toBe('stats-Q1-final');
		expect(resolveExportFilename(() => 'exports/stats.png')).toBe('exports-stats.png');
	});
});
