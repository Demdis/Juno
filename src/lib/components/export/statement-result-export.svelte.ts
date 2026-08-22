import * as m from '$lib/paraglide/messages';
import type {
	StatementExportConsensus,
	StatementExportGroup,
	StatementExportLegend
} from './statement-result';

export interface StatementResultExportSource {
	id: string;
	statement: string;
	groups: readonly StatementExportGroup[];
	consensus?: StatementExportConsensus | null;
	logoUrl?: string | null;
	logoAlt?: string;
	legend?: StatementExportLegend;
	filename?: string;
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
