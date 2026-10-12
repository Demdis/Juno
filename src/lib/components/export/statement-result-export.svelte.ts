import * as m from '$lib/paraglide/messages';
import type { ExportLanguageOption, ExportValues } from './export-options';
import type {
	StatementExportConsensus,
	StatementExportGroup,
	StatementExportLegend
} from './statement-result';

/** Chart content rendered in one export language. */
export interface StatementResultExportContent {
	statement: string;
	groups: readonly StatementExportGroup[];
	consensus?: StatementExportConsensus | null;
	legend?: StatementExportLegend;
}

export interface StatementResultExportSource extends StatementResultExportContent {
	id: string;
	number?: number | null;
	logoUrl?: string | null;
	logoAlt?: string;
	filename?: string;
	/** Languages the export can be rendered in; omitted or one entry hides the choice. */
	languages?: readonly ExportLanguageOption[];
	/** Initial export language, normally the current viewing language. */
	language?: string;
	/** Initial values mode, normally the statement's current on-screen display. */
	values?: ExportValues;
	/**
	 * Re-renders the content for another export language. Without it the export always uses the
	 * content above.
	 */
	localize?: (language: string) => StatementResultExportContent;
}

export class StatementResultExportSession {
	open = $state(false);
	loading = $state(false);
	error = $state<string | null>(null);
	source = $state<StatementResultExportSource | null>(null);

	async openWith(
		load: () => StatementResultExportSource | Promise<StatementResultExportSource>
	): Promise<void> {
		this.open = true;
		this.loading = true;
		this.error = null;
		this.source = null;
		try {
			this.source = await load();
		} catch (cause) {
			this.error = cause instanceof Error ? cause.message : m.conversation_export_load_error();
		} finally {
			this.loading = false;
		}
	}
}
