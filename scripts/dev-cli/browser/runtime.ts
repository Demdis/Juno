import { spawn, type StdioOptions } from 'node:child_process';

const MAX_TIMEOUT_MS = 2_147_483_647;
const TERMINATION_GRACE_MS = 2_000;

export interface BrowserRuntime {
	env: NodeJS.ProcessEnv;
	deadline: number;
}

function timeoutSetting(env: NodeJS.ProcessEnv, name: string, fallback: number): number {
	const value = env[name];
	if (value === undefined) return fallback;
	const milliseconds = Number(value);
	if (
		!/^\d+$/.test(value) ||
		!Number.isSafeInteger(milliseconds) ||
		milliseconds <= 0 ||
		milliseconds > MAX_TIMEOUT_MS
	) {
		throw new Error(
			`${name} must be a positive integer of at most ${MAX_TIMEOUT_MS} milliseconds.`
		);
	}
	return milliseconds;
}

/** One environment and deadline for the command, including its internal follow-up checks. */
export function createBrowserRuntime(
	env: NodeJS.ProcessEnv = process.env,
	args: string[] = []
): BrowserRuntime {
	if (args.some((arg) => arg === '--idle-timeout' || arg.startsWith('--idle-timeout='))) {
		throw new Error(
			'Configure AGENT_BROWSER_IDLE_TIMEOUT_MS consistently for the session instead of passing --idle-timeout. Browser idle cleanup cannot be disabled.'
		);
	}
	const actionTimeout = timeoutSetting(env, 'AGENT_BROWSER_DEFAULT_TIMEOUT', 25_000);
	const idleTimeout = timeoutSetting(env, 'AGENT_BROWSER_IDLE_TIMEOUT_MS', 600_000);
	const commandTimeout = timeoutSetting(env, 'DEV_CLI_BROWSER_COMMAND_TIMEOUT_MS', 90_000);
	return {
		env: {
			...env,
			AGENT_BROWSER_DEFAULT_TIMEOUT: String(actionTimeout),
			AGENT_BROWSER_IDLE_TIMEOUT_MS: String(idleTimeout)
		},
		deadline: Date.now() + commandTimeout
	};
}

export class BrowserDeadlineError extends Error {
	constructor() {
		super(
			'Browser command deadline exceeded. The action outcome may be unknown; inspect the same session before retrying. The browser idle timeout remains active.'
		);
	}
}

export function remainingBrowserTime(runtime: BrowserRuntime): number {
	const remaining = runtime.deadline - Date.now();
	if (remaining <= 0) throw new BrowserDeadlineError();
	return remaining;
}

/** Stop only the CLI child on deadline/cancellation; its browser retains the idle safety net. */
export function runBrowserChild(
	rootDir: string,
	args: string[],
	runtime: BrowserRuntime,
	stdio: StdioOptions,
	onExit: (code: number) => void,
	onError: (error: NodeJS.ErrnoException) => void
): void {
	if (Date.now() >= runtime.deadline) {
		console.error(new BrowserDeadlineError().message);
		onExit(124);
		return;
	}
	const child = spawn('agent-browser', args, { cwd: rootDir, env: runtime.env, stdio });
	let settled = false;
	let forcedExitCode: number | undefined;
	let escalation: ReturnType<typeof setTimeout> | undefined;
	const terminate = (signal: NodeJS.Signals) => {
		child.kill(signal);
		escalation ??= setTimeout(() => child.kill('SIGKILL'), TERMINATION_GRACE_MS);
		escalation.unref();
	};
	const interrupt = () => {
		forcedExitCode ??= 130;
		clearTimeout(timer);
		terminate('SIGINT');
	};
	const stop = () => {
		forcedExitCode ??= 143;
		clearTimeout(timer);
		terminate('SIGTERM');
	};
	const timer = setTimeout(
		() => {
			forcedExitCode = 124;
			console.error(new BrowserDeadlineError().message);
			terminate('SIGTERM');
		},
		Math.max(0, runtime.deadline - Date.now())
	);
	timer.unref();
	process.on('SIGINT', interrupt);
	process.on('SIGTERM', stop);
	const cleanup = () => {
		settled = true;
		clearTimeout(timer);
		clearTimeout(escalation);
		process.off('SIGINT', interrupt);
		process.off('SIGTERM', stop);
	};
	child.once('error', (error) => {
		if (settled) return;
		cleanup();
		onError(error);
	});
	child.once('exit', (code, signal) => {
		if (settled) return;
		cleanup();
		onExit(forcedExitCode ?? code ?? (signal === 'SIGINT' ? 130 : signal === 'SIGTERM' ? 143 : 1));
	});
}
