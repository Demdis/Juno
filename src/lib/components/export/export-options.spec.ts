import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	exportSurfaceClass,
	initialBundleExportOptions,
	initialChartExportOptions,
	parseRememberedExportOptions,
	rememberExportOptions,
	resolveExportLanguage
} from './export-options';

const languages = [
	{ code: 'en', label: 'English' },
	{ code: 'cs', label: 'Čeština' }
];

function stubStorage() {
	const values = new Map<string, string>();
	vi.stubGlobal('localStorage', {
		getItem: (key: string) => values.get(key) ?? null,
		setItem: (key: string, value: string) => void values.set(key, value)
	});
	return values;
}

afterEach(() => vi.unstubAllGlobals());

describe('export options', () => {
	it('keeps defaults for unexpected stored values', () => {
		expect(
			parseRememberedExportOptions({ background: 'neon', showTitle: 'yes', scale: 4 })
		).toMatchObject({ background: 'light', showTitle: true, scale: 2 });
		expect(parseRememberedExportOptions(null).includeData).toBe(true);
	});

	it('remembers per-viewer choices but takes language and values from the context', () => {
		stubStorage();
		rememberExportOptions({ background: 'transparent', showLegend: false, scale: 3 });

		const chart = initialChartExportOptions({ language: 'cs', languages, values: 'counts' });
		expect(chart).toMatchObject({
			background: 'transparent',
			showLegend: false,
			language: 'cs',
			values: 'counts',
			hiddenGroupIds: []
		});

		const bundle = initialBundleExportOptions({ language: 'de', languages });
		expect(bundle).toMatchObject({ scale: 3, values: 'percentages', language: 'en' });
	});

	it('works without storage', () => {
		vi.stubGlobal('localStorage', {
			getItem: () => {
				throw new Error('blocked');
			},
			setItem: () => {
				throw new Error('blocked');
			}
		});
		expect(() => rememberExportOptions({ background: 'dark' })).not.toThrow();
		expect(initialChartExportOptions({ language: 'en', languages }).background).toBe('light');
	});

	it('resolves languages and surfaces', () => {
		expect(resolveExportLanguage('cs', languages)).toBe('cs');
		expect(resolveExportLanguage('pl', languages)).toBe('en');
		expect(resolveExportLanguage('pl', [])).toBe('pl');
		expect(exportSurfaceClass('dark')).toContain('dark');
		expect(exportSurfaceClass('transparent')).toContain('bg-transparent');
	});
});
