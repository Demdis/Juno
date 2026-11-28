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

	it('uses the same declared section and framing for still and motion previews', () => {
		const selection = {
			scenario: 'voting-cards',
			state: 'single-other',
			section: 'card',
			theme: 'dark',
			width: '640',
			height: '720'
		};
		const still = new URL(componentPlaygroundPath({ ...selection, capture: true }), 'http://local');
		const motion = new URL(
			componentPlaygroundPath({ ...selection, presentation: true }),
			'http://local'
		);
		still.searchParams.delete('capture');
		motion.searchParams.delete('presentation');
		expect(still.href).toBe(motion.href);
		expect(still.searchParams.get('section')).toBe('card');
		expect(() => componentPlaygroundPath({ ...selection, section: 'avatar' })).toThrow(
			'Unknown section'
		);
		expect(() => componentPlaygroundPath({ section: 'card' })).toThrow('--section requires');
	});
});
