import { describe, expect, it } from 'vitest';
import { componentPlaygroundPath, defaultScreenshotPath } from './dev-cli-components';

describe('component playground CLI helpers', () => {
	it('builds deterministic playground URLs', () => {
		expect(
			componentPlaygroundPath({
				scenario: 'avatar-upload',
				state: 'empty',
				aspect: 'desktop',
				capture: true
			})
		).toBe('/__dev/components?scenario=avatar-upload&state=empty&aspect=desktop&capture=1');
	});

	it('requires a complete and safe selection', () => {
		expect(() => componentPlaygroundPath({ scenario: 'button' })).toThrow(
			'Provide both --scenario and --state'
		);
		expect(() => componentPlaygroundPath({ scenario: '../button', state: 'default' })).toThrow(
			'URL-safe'
		);
		expect(() => componentPlaygroundPath({ aspect: 'wide' })).toThrow('Aspect must be one of');
	});

	it('creates an ignored screenshot filename', () => {
		expect(defaultScreenshotPath('/repo', 'button', 'disabled', 'phone')).toBe(
			'/repo/.dev/screenshots/button-disabled-phone.png'
		);
	});
});
