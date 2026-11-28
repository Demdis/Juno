import { spawnSync } from 'node:child_process';
import { z } from 'zod';
import {
	createBrowserRuntime,
	remainingBrowserTime,
	runBrowserChild,
	type BrowserRuntime
} from './runtime';

const SESSION_PREFIX = 'juno';

export function parseBrowserSessionId(output: string): string {
	const sessionId = output.trim();
	if (!/^juno-[a-z0-9]+$/.test(sessionId)) {
		throw new Error('agent-browser returned an invalid worktree session ID.');
	}
	return sessionId;
}

export function getBrowserSessionId(
	rootDir = process.cwd(),
	runtime = createBrowserRuntime()
): string {
	const result = spawnSync(
		'agent-browser',
		['session', 'id', '--scope', 'worktree', '--prefix', SESSION_PREFIX],
		{
			cwd: rootDir,
			encoding: 'utf8',
			env: runtime.env,
			timeout: Math.min(5_000, remainingBrowserTime(runtime)),
			killSignal: 'SIGKILL'
		}
	);
	if (result.error) throw result.error;
	if (result.status !== 0) {
		throw new Error(result.stderr.trim() || 'Failed to resolve agent-browser worktree session ID.');
	}
	return parseBrowserSessionId(result.stdout);
}

function runAgentBrowser(rootDir: string, args: string[], runtime: BrowserRuntime): Promise<void> {
	return new Promise((resolve, reject) => {
		runBrowserChild(
			rootDir,
			args,
			runtime,
			'ignore',
			(code) => {
				if (code === 0) resolve();
				else reject(new Error(`agent-browser ${args.slice(2).join(' ')} failed with exit ${code}`));
			},
			reject
		);
	});
}

const browserSessionInfoSchema = z.object({
	success: z.literal(true),
	data: z.object({
		active: z.boolean(),
		runtime: z.object({ browserLaunched: z.boolean() }).nullable().optional()
	})
});

export function isBrowserSessionActive(
	rootDir: string,
	connectionArgs: string[],
	runtime: BrowserRuntime
): boolean {
	const result = spawnSync('agent-browser', [...connectionArgs, 'session', 'info', '--json'], {
		cwd: rootDir,
		encoding: 'utf8',
		env: runtime.env,
		timeout: Math.min(5_000, remainingBrowserTime(runtime)),
		killSignal: 'SIGKILL'
	});
	if (result.error) throw result.error;
	if (result.status !== 0) throw new Error('Failed to inspect the agent-browser session.');
	try {
		const { data } = browserSessionInfoSchema.parse(JSON.parse(result.stdout));
		if (!data.active) return false;
		if (!data.runtime) throw new Error('Active browser runtime is unavailable.');
		return data.runtime.browserLaunched;
	} catch {
		throw new Error('agent-browser returned invalid session information.');
	}
}

export async function resetBrowserSession(rootDir = process.cwd()): Promise<void> {
	const runtime = createBrowserRuntime();
	const sessionId = getBrowserSessionId(rootDir, runtime);
	if (!isBrowserSessionActive(rootDir, ['--session', sessionId], runtime)) return;
	const sessionArgs = ['--session', sessionId];
	await runAgentBrowser(rootDir, [...sessionArgs, 'storage', 'local', 'clear'], runtime);
	await runAgentBrowser(rootDir, [...sessionArgs, 'storage', 'session', 'clear'], runtime);
	await runAgentBrowser(rootDir, [...sessionArgs, 'cookies', 'clear'], runtime);
	await runAgentBrowser(rootDir, [...sessionArgs, 'close'], runtime);
}
