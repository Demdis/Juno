import { join } from 'node:path';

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
}): string {
	if (Boolean(options.scenario) !== Boolean(options.state)) {
		throw new Error('Provide both --scenario and --state, or neither.');
	}
	const params = new URLSearchParams();
	if (options.scenario && options.state) {
		params.set('scenario', validateId(options.scenario, 'Scenario'));
		params.set('state', validateId(options.state, 'State'));
	}
	if (options.aspect) {
		if (!componentAspects.includes(options.aspect as ComponentAspect)) {
			throw new Error(`Aspect must be one of: ${componentAspects.join(', ')}.`);
		}
		params.set('aspect', options.aspect);
	}
	if (options.capture) params.set('capture', '1');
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
