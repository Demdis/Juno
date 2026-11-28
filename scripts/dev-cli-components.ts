import { join } from 'node:path';
import { dirname, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { defineCommand } from 'citty';
import { chromium } from 'playwright';
import { componentCatalog } from '../src/lib/dev/component-playground/catalog';
import { playgroundAspects } from '../src/lib/dev/component-playground/types';

const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const componentAspects = ['phone', 'square', 'desktop'] as const;
export type ComponentAspect = (typeof componentAspects)[number];

function validateId(value: string, name: string): string {
	const normalized = value.trim();
	if (!idPattern.test(normalized)) throw new Error(`${name} must be a URL-safe kebab-case ID.`);
	return normalized;
}

export function componentPlaygroundPath(options: {
	scenario?: string;
	state?: string;
	aspect?: string;
	capture?: boolean;
	presentation?: boolean;
	section?: string;
	theme?: string;
	width?: string;
	height?: string;
}): string {
	if (Boolean(options.scenario) !== Boolean(options.state)) {
		throw new Error('Provide both --scenario and --state, or neither.');
	}
	const params = new URLSearchParams();
	if (options.scenario && options.state) {
		const scenarioId = validateId(options.scenario, 'Scenario');
		const scenario = componentCatalog.find((entry) => entry.id === scenarioId);
		if (!scenario) throw new Error(`Unknown component scenario: ${scenarioId}.`);
		if (!scenario.states.some((entry) => entry.id === options.state))
			throw new Error(`Unknown state ${options.state} for ${scenarioId}.`);
		if (options.section && !(scenario.sections as readonly string[]).includes(options.section))
			throw new Error(`Unknown section ${options.section} for ${scenarioId}.`);
		params.set('scenario', scenarioId);
		params.set('state', validateId(options.state, 'State'));
	}
	if (options.section && !options.scenario) throw new Error('--section requires --scenario.');
	if (options.aspect) {
		if (!componentAspects.includes(options.aspect as ComponentAspect)) {
			throw new Error(`Aspect must be one of: ${componentAspects.join(', ')}.`);
		}
		params.set('aspect', options.aspect);
	}
	if (options.capture) params.set('capture', '1');
	if (options.presentation) params.set('presentation', '1');
	if (options.section) params.set('section', validateId(options.section, 'Section'));
	if (options.theme) {
		if (!['light', 'dark'].includes(options.theme)) throw new Error('Theme must be light or dark.');
		params.set('theme', options.theme);
	}
	for (const key of ['width', 'height'] as const) {
		if (options[key]) {
			const value = Number(options[key]);
			if (!Number.isInteger(value) || value < 100 || value > 4096)
				throw new Error(`${key} must be between 100 and 4096.`);
			params.set(key, String(value));
		}
	}
	const query = params.toString();
	return `/__dev/components${query ? `?${query}` : ''}`;
}

export function defaultScreenshotPath(
	rootDir: string,
	scenario: string,
	state: string,
	aspect: string
): string {
	return join(
		rootDir,
		'.dev',
		'screenshots',
		`${validateId(scenario, 'Scenario')}-${validateId(state, 'State')}-${validateId(aspect, 'Aspect')}.png`
	);
}

export function createComponentsCommand(config: { rootDir: string; serverUrl: () => string }) {
	const selectionArgs = {
		scenario: { type: 'string', description: 'Scenario ID from components list' },
		state: { type: 'string', description: 'State ID (default: first declared state)' },
		aspect: { type: 'string', default: 'desktop', description: 'phone, square, desktop' },
		theme: { type: 'string', default: 'light', description: 'light or dark' },
		width: { type: 'string', description: 'Override canvas width (100–4096 CSS pixels)' },
		height: { type: 'string', description: 'Override canvas height (100–4096 CSS pixels)' },
		section: { type: 'string', description: 'Declared component-only section' }
	} as const;
	const select = (id?: string, state?: string) => {
		const scenario = componentCatalog.find((entry) => entry.id === id);
		if (!scenario) throw new Error('Choose a scenario from ./dev-cli components list.');
		const selected = state ?? scenario.states[0].id;
		if (!scenario.states.some((entry) => entry.id === selected))
			throw new Error(`Unknown state ${selected} for ${scenario.id}.`);
		return { scenario: scenario.id, state: selected };
	};
	const sessionArgs = {
		session: { type: 'string', description: 'Task-owned agent-browser session' }
	} as const;
	function browser(command: string[], session?: string, quiet = false) {
		const result = spawnSync(
			join(config.rootDir, 'dev-cli'),
			['browser', ...(session ? ['--session', session] : []), ...command],
			{
				cwd: config.rootDir,
				stdio: quiet ? ['ignore', 'ignore', 'inherit'] : 'inherit',
				timeout: 95_000
			}
		);
		if (result.error) throw result.error;
		if (result.status !== 0) throw new Error(`Component browser command failed: ${command[0]}.`);
	}
	function openPreview(args: {
		scenario?: string;
		state?: string;
		aspect?: string;
		theme?: string;
		section?: string;
		width?: string;
		height?: string;
		presentation?: boolean;
		session?: string;
	}) {
		const selection = args.scenario ? select(args.scenario, args.state) : {};
		const path = componentPlaygroundPath({ ...args, ...selection });
		browser(['open', path], args.session);
		if (args.presentation || args.section) {
			const aspect = playgroundAspects.find((entry) => entry.id === args.aspect)!;
			browser(
				[
					'set',
					'viewport',
					args.width ?? String(aspect.width),
					args.height ?? String(aspect.height),
					'2'
				],
				args.session,
				true
			);
		}
		browser(['wait', '[data-dev-scenario-ready="true"]'], args.session, true);
		browser(
			['eval', 'new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))'],
			args.session,
			true
		);
	}
	const capture = defineCommand({
		meta: { name: 'capture', description: 'Capture isolated, deterministic component canvases' },
		args: {
			...selectionArgs,
			category: { type: 'string', description: 'Capture every state in this group' },
			all: { type: 'boolean', description: 'Capture every catalog state' },
			output: { type: 'string', alias: 'o', description: 'PNG path (single capture only)' },
			wait: {
				type: 'string',
				default: '0',
				description: 'Additional settling time in milliseconds'
			}
		},
		async run({ args }) {
			if ([args.scenario, args.category, args.all].filter(Boolean).length !== 1)
				throw new Error('Choose exactly one of --scenario, --category, or --all.');
			if (!args.scenario && (args.state || args.output || args.section))
				throw new Error('--state, --output, and --section require a single --scenario.');
			const wait = Number(args.wait);
			if (!Number.isInteger(wait) || wait < 0 || wait > 30_000)
				throw new Error('--wait must be between 0 and 30000 milliseconds.');
			const entries = args.scenario
				? [select(args.scenario, args.state)]
				: componentCatalog
						.filter((entry) => !args.category || entry.group === args.category)
						.flatMap((entry) =>
							entry.states.map((state) => ({ scenario: entry.id, state: state.id }))
						);
			if (!entries.length) throw new Error('Unknown or empty component category.');
			const aspect = playgroundAspects.find((entry) => entry.id === args.aspect);
			if (!aspect) throw new Error('Unknown aspect.');
			// Validate every option before launching a browser or writing any artifact.
			const paths = entries.map((entry) =>
				componentPlaygroundPath({ ...args, ...entry, capture: true })
			);
			const browser = await chromium.launch();
			let failures = 0;
			try {
				for (const [index, entry] of entries.entries()) {
					// Release each fixture's DOM/modules and storage before the next capture.
					const page = await browser.newPage({
						viewport: {
							width: Number(args.width ?? aspect.width),
							height: Number(args.height ?? aspect.height)
						},
						deviceScaleFactor: 2
					});
					page.setDefaultTimeout(30_000);
					try {
						const response = await page.goto(new URL(paths[index], config.serverUrl()).href, {
							waitUntil: 'domcontentloaded',
							timeout: 90_000
						});
						if (!response?.ok()) throw new Error(`HTTP ${response?.status() ?? 'unknown'}`);
						await page.waitForSelector('[data-dev-scenario-ready="true"]');
						if (wait) await page.waitForTimeout(wait);
						const output = args.output
							? resolve(config.rootDir, args.output)
							: defaultScreenshotPath(
									config.rootDir,
									entry.scenario,
									entry.state,
									`${args.aspect}-${args.theme}${args.width ? `-${args.width}` : ''}${args.height ? `-${args.height}` : ''}${args.section ? `-${args.section}` : ''}`
								);
						if (!output.endsWith('.png')) throw new Error('Output must be a PNG.');
						mkdirSync(dirname(output), { recursive: true, mode: 0o700 });
						await page
							.locator(args.section ? '[data-preview-selected]' : '[data-dev-scenario-canvas]')
							.screenshot({ path: output });
						console.log(`Saved ${entry.scenario}/${entry.state} → ${output}`);
					} catch (error) {
						failures++;
						console.error(
							`Failed ${entry.scenario}/${entry.state}: ${error instanceof Error ? error.message : 'capture failed'}`
						);
					} finally {
						await page.close();
					}
				}
			} finally {
				await browser.close();
			}
			if (failures) throw new Error(`${failures} of ${entries.length} captures failed.`);
		}
	});
	return defineCommand({
		meta: {
			name: 'components',
			description: 'Discover, interact with, and capture real component fixtures'
		},
		subCommands: {
			list: defineCommand({
				meta: {
					name: 'list',
					description: 'List the offline component catalog and available states'
				},
				args: { json: { type: 'boolean' }, category: { type: 'string' } },
				run({ args }) {
					const entries = componentCatalog.filter(
						(entry) => !args.category || entry.group === args.category
					);
					if (!entries.length) throw new Error('Unknown component category.');
					const catalog = entries.map((entry) => ({
						...entry,
						path: componentPlaygroundPath({ scenario: entry.id, state: entry.states[0].id })
					}));
					if (args.json) console.log(JSON.stringify(catalog, null, 2));
					else
						for (const entry of catalog)
							console.log(
								`${entry.group} · ${entry.id}: ${entry.states.map((state) => state.id).join(', ')}${'sections' in entry ? ` · sections: ${entry.sections}` : ''}`
							);
				}
			}),
			open: defineCommand({
				meta: { name: 'open', description: 'Open a real fixture in an owned interactive browser' },
				args: {
					...selectionArgs,
					...sessionArgs,
					presentation: { type: 'boolean', description: 'Hide chrome, preserve motion' }
				},
				run({ args }) {
					openPreview(args);
				}
			}),
			record: defineCommand({
				meta: { name: 'record', description: 'Record the same canvas or section as capture' },
				subCommands: {
					start: defineCommand({
						meta: {
							name: 'start',
							description: 'Open a fixture and start recording its isolated surface'
						},
						args: {
							...selectionArgs,
							...sessionArgs,
							output: { type: 'string', alias: 'o', description: 'MP4 or WebM path' }
						},
						run({ args }) {
							const selection = select(args.scenario, args.state);
							// Validate before navigation, including a section's catalog ownership.
							componentPlaygroundPath({ ...args, ...selection });
							const output = resolve(
								config.rootDir,
								args.output ?? `.dev/recordings/${selection.scenario}-${selection.state}.mp4`
							);
							if (!/\.(mp4|webm)$/.test(output)) throw new Error('Output must be MP4 or WebM.');
							const aspect = playgroundAspects.find((entry) => entry.id === args.aspect)!;
							if (Number(args.width ?? aspect.width) < 500)
								console.warn(
									'Native narrow recordings can distort; use --width 500 or --aspect square and inspect the video.'
								);
							mkdirSync(dirname(output), { recursive: true, mode: 0o700 });
							openPreview({ ...args, ...selection, presentation: true });
							browser(['record', 'start', output, '--cursor', '--contact-sheet'], args.session);
							console.log(
								'Interact with ./dev-cli browser using the same --session, then components record stop.'
							);
						}
					}),
					stop: defineCommand({
						meta: {
							name: 'stop',
							description: 'Flush the recording; leave the fixture open for inspection'
						},
						args: sessionArgs,
						run({ args }) {
							browser(['record', 'stop'], args.session);
						}
					})
				}
			}),
			capture,
			screenshot: capture
		}
	});
}
