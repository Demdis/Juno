import { describe, expect, it } from 'vitest';
import { createAvatarSeed, resolveAvatarSeed } from './seed';

describe('resolveAvatarSeed', () => {
	it('uses the stored seed when present', () => {
		expect(resolveAvatarSeed({ id: 'user-1', avatarSeed: 'seed-9' })).toBe('seed-9');
	});

	it('falls back to the user id', () => {
		expect(resolveAvatarSeed({ id: 'user-1', avatarSeed: null })).toBe('user-1');
		expect(resolveAvatarSeed({ id: 'user-1' })).toBe('user-1');
	});
});

describe('createAvatarSeed', () => {
	it('returns a unique seed', () => {
		expect(createAvatarSeed()).not.toBe(createAvatarSeed());
	});
});
