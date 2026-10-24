import { describe, expect, it } from 'vitest';
import { shouldLoadNewVersion } from './version-navigation';

const navigation = {
	updated: true,
	type: 'link',
	shallow: false,
	from: new URL('https://juno.test/voting'),
	to: new URL('https://juno.test/account')
};

describe('new build navigation', () => {
	it('loads a new version on explicit links and history navigation', () => {
		expect(shouldLoadNewVersion(navigation)).toBe(true);
		expect(shouldLoadNewVersion({ ...navigation, type: 'popstate' })).toBe(true);
	});

	it('does not interrupt forms, programmatic state changes, hash links or unchanged builds', () => {
		for (const type of ['form', 'goto', 'enter']) {
			expect(shouldLoadNewVersion({ ...navigation, type })).toBe(false);
		}
		expect(shouldLoadNewVersion({ ...navigation, updated: false })).toBe(false);
		expect(shouldLoadNewVersion({ ...navigation, shallow: true })).toBe(false);
		expect(
			shouldLoadNewVersion({ ...navigation, to: new URL('https://juno.test/voting#next') })
		).toBe(false);
	});
});
