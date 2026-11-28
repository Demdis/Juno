import { describe, expect, it } from 'vitest';
import {
	getManagedUserAvatarKey,
	isAvatarSeed,
	userAvatarObjectKey,
	userAvatarPath
} from './user-avatar';

describe('user avatar storage', () => {
	it('only resolves managed current avatar paths to object keys', () => {
		const version = '123e4567-e89b-12d3-a456-426614174000';
		const path = userAvatarPath(version);
		expect(getManagedUserAvatarKey('user-1', path)).toBe(userAvatarObjectKey('user-1', version));
		expect(getManagedUserAvatarKey('user-1', 'https://example.com/avatar.png')).toBeNull();
		expect(getManagedUserAvatarKey('user-1', null)).toBeNull();
	});

	it('accepts UUID avatar seeds', () => {
		expect(isAvatarSeed('123e4567-e89b-12d3-a456-426614174000')).toBe(true);
		expect(isAvatarSeed('not-a-seed')).toBe(false);
	});
});
