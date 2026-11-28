import { onDestroy } from 'svelte';
import { watch } from 'runed';
import { createLiveQueryRecovery, type RecoverableLiveQuery } from './recovery';

/** Call during component initialization. SvelteKit retains ownership of subscription cleanup. */
export function maintainLiveQuery(query: RecoverableLiveQuery): void {
	const recovery = createLiveQueryRecovery(query);
	watch([() => query.done, () => query.connected, () => query.ready, () => query.error], () =>
		recovery.sync()
	);
	onDestroy(() => recovery.dispose());
}
