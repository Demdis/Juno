import { describe, expect, it } from 'vitest';
import { createAmbassadorInvitationToken, hashAmbassadorInvitationToken } from './ambassador-token';

describe('ambassador invitation tokens', () => {
	it('creates a long random token and a 64-character hex hash', async () => {
		const token = createAmbassadorInvitationToken();
		const hash = await hashAmbassadorInvitationToken(token);
		expect(token).toMatch(/^[0-9a-f]{64}$/);
		expect(hash).toMatch(/^[0-9a-f]{64}$/);
		expect(hash).not.toBe(token);
		expect(await hashAmbassadorInvitationToken(token)).toBe(hash);
		expect(await hashAmbassadorInvitationToken(createAmbassadorInvitationToken())).not.toBe(hash);
	});
});
