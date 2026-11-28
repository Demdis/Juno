import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { defineCommand } from 'citty';
import { z } from 'zod';
import type { DevCliConfig } from './config';
import { getBrowserSessionId, isBrowserSessionActive } from './session';
import {
	BrowserDeadlineError,
	createBrowserRuntime,
	remainingBrowserTime,
	runBrowserChild,
	type BrowserRuntime
} from './runtime';

export function createBrowserCommand() {
	return defineCommand({
		meta: {
			name: 'browser',
			description:
				'Passthrough to agent-browser with auth state, session, and bounded command/browser lifetimes'
		},
		async run() {
			// Browser arguments bypass Citty in dev-cli.ts.
		}
	});
}

// Global value options from agent-browser 0.39.1. Skip their values rather than mistaking
// a session name, header, script, etc. for a navigation command or URL.
const GLOBAL_VALUE_OPTIONS = new Set([
	'--session',
	'--namespace',
	'--headers',
	'--executable-path',
	'--cdp',
	'--extension',
	'--init-script',
	'--enable',
	'--profile',
	'--state',
	'--proxy',
	'--proxy-bypass',
	'--args',
	'--user-agent',
	'-p',
	'--provider',
	'--device',
	'--session-name',
	'--color-scheme',
	'--download-path',
	'--max-output',
	'--allowed-domains',
	'--action-policy',
	'--confirm-actions',
	'--config',
	'--engine',
	'--input-mode',
	'--screenshot-dir',
	'--screenshot-quality',
	'--screenshot-format',
	'--idle-timeout',
	'--ca-cert',
	'--model',
	'--restore-save',
	'--restore-check-url',
	'--restore-check-text',
	'--restore-check-fn'
]);
const OPEN_COMMANDS = new Set(['open', 'goto', 'navigate']);

function browserNavigation(
	args: string[]
): { urlIndex?: number; loadState: boolean; newDocument?: boolean } | undefined {
	if (args.some((arg) => ['--help', '-h', '--version', '-V'].includes(arg))) return;
	const indices: number[] = [];
	for (let index = 0; index < args.length; index++) {
		const argument = args[index]!;
		const option = argument.split('=')[0]!;
		if (GLOBAL_VALUE_OPTIONS.has(option)) {
			if (!argument.includes('=')) index++;
		} else if (argument === '--restore' && indices.length === 0) {
			// Optional restore names are ambiguous with command names. Leave this advanced
			// persistence mode to the native CLI instead of guessing and replaying auth.
			return;
		} else if (argument.startsWith('-')) {
			if (args[index + 1] === 'true' || args[index + 1] === 'false') index++;
		} else {
			indices.push(index);
		}
	}
	const command = args[indices[0] ?? -1];
	if (command && OPEN_COMMANDS.has(command)) return { urlIndex: indices[1], loadState: true };
	if (command && ['reload', 'back', 'forward'].includes(command)) return { loadState: false };
	if (command !== 'tab') return;
	const subcommand = args[indices[1] ?? -1];
	if (!subcommand || subcommand === 'list') return;
	if (subcommand !== 'new') return { loadState: false }; // Switch/close may activate another tab.
	const urlIndex = indices.slice(2).find((index) => args[index - 1] !== '--label');
	return {
		urlIndex,
		loadState: urlIndex !== undefined,
		newDocument: urlIndex !== undefined && args[urlIndex] !== 'about:blank'
	};
}

export function resolveBrowserArgs(config: DevCliConfig, args: string[]): string[] {
	const urlIndex = browserNavigation(args)?.urlIndex;
	if (urlIndex === undefined || !args[urlIndex]?.startsWith('/')) return args;
	return args.map((argument, index) =>
		index === urlIndex ? new URL(argument, config.serverUrl()).toString() : argument
	);
}

const HYDRATED_SELECTOR = 'html[data-hydrated="true"]';
const pageInspectionSchema = z.object({
	success: z.literal(true),
	data: z.object({ result: z.boolean() })
});

/** Keep follow-up commands on the same daemon/browser selected by passthrough options. */
function browserConnectionArgs(sessionId: string, args: string[]): string[] {
	const connectionArgs = ['--session', sessionId];
	const valueOptions = new Set([
		'--session',
		'--namespace',
		'--cdp',
		'--provider',
		'-p',
		'--config'
	]);
	for (let index = 0; index < args.length; index++) {
		const argument = args[index]!;
		const option = argument.split('=')[0]!;
		if (valueOptions.has(option)) {
			connectionArgs.push(argument);
			if (!argument.includes('=') && args[index + 1] !== undefined) {
				connectionArgs.push(args[++index]!);
			}
		} else if (argument === '--auto-connect') {
			connectionArgs.push(argument);
		}
	}
	return connectionArgs;
}

/** Inspect the final document, not the requested route (which may redirect or return JSON). */
function isApplicationPage(
	config: DevCliConfig,
	connectionArgs: string[],
	runtime: BrowserRuntime
): boolean {
	const origin = new URL(config.serverUrl()).origin;
	const inspection = spawnSync(
		'agent-browser',
		[
			...connectionArgs,
			'--json',
			'eval',
			`(location.origin === ${JSON.stringify(origin)} ||
				(['http:', 'https:'].includes(location.protocol) &&
				['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) &&
				(location.pathname === '/__dev/components' || location.pathname.startsWith('/__dev/components/')))) &&
				document.contentType === 'text/html' && document.querySelector('[data-juno-app]') !== null`
		],
		{
			cwd: config.rootDir,
			encoding: 'utf8',
			env: runtime.env,
			timeout: Math.min(10_000, remainingBrowserTime(runtime)),
			killSignal: 'SIGKILL'
		}
	);
	if (inspection.error) throw inspection.error;
	if (inspection.status !== 0) throw new Error('Failed to inspect the opened browser page.');
	return pageInspectionSchema.parse(JSON.parse(inspection.stdout)).data.result;
}

/** Typing into the server-rendered app before hydration is lost. */
function waitForHydration(
	config: DevCliConfig,
	connectionArgs: string[],
	runtime: BrowserRuntime
): void {
	runBrowserChild(
		config.rootDir,
		[...connectionArgs, 'wait', HYDRATED_SELECTOR],
		runtime,
		['ignore', 'ignore', 'inherit'],
		(code) => {
			if (code !== 0)
				console.error(`Page hydration check did not complete (${HYDRATED_SELECTOR}).`);
			process.exit(code);
		},
		(error) => {
			console.error('Failed to wait for page hydration:', error);
			process.exit(1);
		}
	);
}

/** A new tab can report its URL before its document exists; inspect only after DOM readiness. */
function waitForNavigation(
	config: DevCliConfig,
	connectionArgs: string[],
	runtime: BrowserRuntime,
	newDocument: boolean
): void {
	runBrowserChild(
		config.rootDir,
		[
			...connectionArgs,
			'wait',
			...(newDocument
				? ['--fn', 'location.href !== "about:blank" && document.readyState !== "loading"']
				: ['--load', 'domcontentloaded'])
		],
		runtime,
		['ignore', 'ignore', 'inherit'],
		(code) => {
			if (code !== 0) {
				console.error('Browser navigation readiness check did not complete.');
				process.exit(code);
			}
			try {
				if (isApplicationPage(config, connectionArgs, runtime)) {
					waitForHydration(config, connectionArgs, runtime);
					return;
				}
			} catch (error) {
				console.error('Failed to determine whether the opened page needs hydration:', error);
				process.exit(
					error instanceof BrowserDeadlineError || Date.now() >= runtime.deadline ? 124 : 1
				);
			}
			process.exit(0);
		},
		(error) => {
			console.error('Failed to wait for browser navigation:', error);
			process.exit(1);
		}
	);
}

export function runBrowserPassthrough(config: DevCliConfig, args: string[]): void {
	let sessionId: string;
	let runtime: BrowserRuntime;
	try {
		runtime = createBrowserRuntime(process.env, args);
		sessionId = getBrowserSessionId(config.rootDir, runtime);
	} catch (error) {
		console.error(
			`Failed to initialize agent-browser: ${error instanceof Error ? error.message : error}`
		);
		process.exit(
			error instanceof BrowserDeadlineError ||
				(error instanceof Error && 'code' in error && error.code === 'ETIMEDOUT')
				? 124
				: 1
		);
	}
	const connectionArgs = browserConnectionArgs(sessionId, args);
	const hasState = existsSync(config.agentBrowserStateFile);
	const navigation = browserNavigation(args);
	const explicitState = args.some((arg) => arg === '--state' || arg.startsWith('--state='));
	let shouldLoadState = false;
	try {
		// Replaying --state replaces native tabs/history and resets theme/viewport, even
		// when the daemon reports reused:true. Bootstrap auth only for a fresh browser.
		shouldLoadState =
			hasState &&
			navigation?.loadState === true &&
			!explicitState &&
			!isBrowserSessionActive(config.rootDir, connectionArgs, runtime);
	} catch (error) {
		console.error('Failed to inspect the browser before loading saved authentication:', error);
		process.exit(error instanceof BrowserDeadlineError || Date.now() >= runtime.deadline ? 124 : 1);
	}
	runBrowserChild(
		config.rootDir,
		[
			...(shouldLoadState ? ['--state', config.agentBrowserStateFile] : []),
			'--session',
			sessionId,
			...resolveBrowserArgs(config, args)
		],
		runtime,
		'inherit',
		(code) => {
			if (code === 0 && navigation) {
				waitForNavigation(config, connectionArgs, runtime, navigation.newDocument === true);
				return;
			}
			process.exit(code);
		},
		(error) => {
			if (error.code === 'ENOENT') {
				console.error(
					'agent-browser is not installed. Run pnpm install and pnpm exec agent-browser install.'
				);
				process.exit(127);
			}
			console.error('Failed to spawn agent-browser:', error);
			process.exit(1);
		}
	);
}
