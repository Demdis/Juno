import type { ApplicationServices } from './application-services';
import { resolveDatabaseUrls } from './db/env';
import { getPostgresClient } from './db/postgres';

export async function checkDatabaseReady(url: string): Promise<void> {
	const query = getPostgresClient(url)`select 1`;
	let timeout: ReturnType<typeof setTimeout> | undefined;
	try {
		await Promise.race([
			query,
			new Promise<never>((_, reject) => {
				timeout = setTimeout(() => {
					void query.cancel().catch(() => undefined);
					reject(new Error('Readiness probe timed out.'));
				}, 2500);
			})
		]);
	} finally {
		clearTimeout(timeout);
	}
}

export async function applicationReady(
	env: App.RuntimeEnv,
	services: ApplicationServices,
	checkDatabase = checkDatabaseReady
): Promise<boolean> {
	try {
		const urls = resolveDatabaseUrls(env);
		const checks: Promise<unknown>[] = [...new Set([urls.control, urls.organization])].map((url) =>
			checkDatabase(url)
		);
		if (env.JUNO_LIVE_UPDATES === 'postgres') {
			checks.push(
				services.sharedLiveUpdates?.ready().then((ready) => {
					if (!ready) throw new Error('Shared live updates are not ready.');
				}) ?? Promise.reject(new Error('Shared live updates are not initialized.'))
			);
		}
		await Promise.all(checks);
		return true;
	} catch {
		return false;
	}
}
