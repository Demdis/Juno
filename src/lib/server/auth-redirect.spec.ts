import { describe, expect, it } from 'vitest';
import { safeLocalRedirect, withRedirectTo } from './auth-redirect';

describe('safeLocalRedirect', () => {
	it('keeps local conversation paths with query parameters', () => {
		expect(safeLocalRedirect('/o/demo/c/example?source=paper')).toBe(
			'/o/demo/c/example?source=paper'
		);
	});

	it.each(['https://example.test/o/demo', '//example.test/o/demo', '/\\example.test', '/o/demo\n'])(
		'rejects unsafe destination %s',
		(value) => expect(safeLocalRedirect(value, '/account')).toBe('/account')
	);

	it('builds an encoded redirect query', () => {
		expect(withRedirectTo('/auth/sign-in', '/o/demo/c/example?source=paper')).toBe(
			'/auth/sign-in?redirectTo=%2Fo%2Fdemo%2Fc%2Fexample%3Fsource%3Dpaper'
		);
	});
});
