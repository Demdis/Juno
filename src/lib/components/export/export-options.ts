import { getLocale, isLocale, type Locale } from '$lib/paraglide/runtime';

/**
 * Shared options for every chart export: single-statement PNGs and the "Download all" bundle.
 * Pure data and helpers only; the dialog UI lives in `export-options-fields.svelte`.
 */

export type ExportBackground = 'light' | 'dark' | 'transparent';
export type ExportValues = 'percentages' | 'counts';
export type ExportScale = 2 | 3;

export interface ExportLanguageOption {
	code: string;
	label: string;
}

export interface ChartExportOptions {
	background: ExportBackground;
	/** Headings: statement text and number, chart titles, group-card and shared-ground headings. */
	showTitle: boolean;
	showLegend: boolean;
	/** The "Overall" bar on statement charts. */
	showOverall: boolean;
	/** Groups left out of statement charts; empty means every group is shown. */
	hiddenGroupIds: string[];
	values: ExportValues;
	/** Conversation/content language; also the platform locale for chrome when supported. */
	language: string;
}

export interface BundleExportOptions extends ChartExportOptions {
	includeCharts: boolean;
	/** `statements.csv` and `analysis.json`. */
	includeData: boolean;
	includeReadme: boolean;
	scale: ExportScale;
}

/** The subset remembered per browser. Language, values, and groups always follow the context. */
type RememberedExportOptions = Pick<
	BundleExportOptions,
	| 'background'
	| 'showTitle'
	| 'showLegend'
	| 'showOverall'
	| 'includeCharts'
	| 'includeData'
	| 'includeReadme'
	| 'scale'
>;

const STORAGE_KEY = 'juno:export-options:v1';

const rememberedDefaults: RememberedExportOptions = {
	background: 'light',
	showTitle: true,
	showLegend: true,
	showOverall: true,
	includeCharts: true,
	includeData: true,
	includeReadme: true,
	scale: 2
};

const backgrounds = new Set<ExportBackground>(['light', 'dark', 'transparent']);

/** Validates untrusted stored JSON field by field, keeping defaults for anything unexpected. */
export function parseRememberedExportOptions(raw: unknown): RememberedExportOptions {
	const value = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
	const bool = (key: keyof RememberedExportOptions) =>
		typeof value[key] === 'boolean'
			? (value[key] as boolean)
			: (rememberedDefaults[key] as boolean);
	return {
		background: backgrounds.has(value.background as ExportBackground)
			? (value.background as ExportBackground)
			: rememberedDefaults.background,
		showTitle: bool('showTitle'),
		showLegend: bool('showLegend'),
		showOverall: bool('showOverall'),
		includeCharts: bool('includeCharts'),
		includeData: bool('includeData'),
		includeReadme: bool('includeReadme'),
		scale: value.scale === 3 ? 3 : 2
	};
}

function readRemembered(): RememberedExportOptions {
	try {
		const stored = globalThis.localStorage?.getItem(STORAGE_KEY);
		return parseRememberedExportOptions(stored ? JSON.parse(stored) : null);
	} catch {
		return { ...rememberedDefaults };
	}
}

/** Per-viewer convenience only; failures (private mode, blocked storage) are ignored. */
export function rememberExportOptions(options: Partial<RememberedExportOptions>): void {
	try {
		const next = { ...readRemembered(), ...options };
		const remembered = parseRememberedExportOptions(next);
		globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(remembered));
	} catch {
		// Storage is optional.
	}
}

/** Picks the export language: the requested one when the report offers it, else the first offer. */
export function resolveExportLanguage(
	language: string,
	languages: readonly ExportLanguageOption[]
): string {
	if (languages.length === 0 || languages.some((option) => option.code === language)) {
		return language;
	}
	return languages[0]!.code;
}

export function initialChartExportOptions(context: {
	language: string;
	languages: readonly ExportLanguageOption[];
	values?: ExportValues;
}): ChartExportOptions {
	const remembered = readRemembered();
	return {
		background: remembered.background,
		showTitle: remembered.showTitle,
		showLegend: remembered.showLegend,
		showOverall: remembered.showOverall,
		hiddenGroupIds: [],
		values: context.values ?? 'percentages',
		language: resolveExportLanguage(context.language, context.languages)
	};
}

export function initialBundleExportOptions(context: {
	language: string;
	languages: readonly ExportLanguageOption[];
}): BundleExportOptions {
	const remembered = readRemembered();
	return {
		...initialChartExportOptions({ ...context, values: 'percentages' }),
		includeCharts: remembered.includeCharts,
		includeData: remembered.includeData,
		includeReadme: remembered.includeReadme,
		scale: remembered.scale
	};
}

/** Platform locale for chrome in an export: the content language when Paraglide supports it. */
export function exportLocale(language: string): Locale {
	return isLocale(language) ? language : getLocale();
}

/**
 * Classes for the capture surface. `dark` re-scopes the design tokens to the dark palette;
 * transparent keeps the light text tokens, which read best on light backgrounds.
 */
export function exportSurfaceClass(background: ExportBackground): string {
	if (background === 'dark') return 'dark bg-background text-foreground';
	if (background === 'transparent') return 'bg-transparent text-foreground';
	return 'bg-background text-foreground';
}
