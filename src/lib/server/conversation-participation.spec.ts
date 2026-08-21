import { describe, expect, it } from 'vitest';
import { participantIdForOrganization } from './conversation-participation';

describe('participantIdForOrganization', () => {
	it('maps one anonymous cookie deterministically and independently per organization', async () => {
		const identity = '352f2462-2928-40cb-a2f9-166a6ed5119e';
		const first = await participantIdForOrganization('organization-one', identity);
		const replay = await participantIdForOrganization('organization-one', identity);
		const otherOrganization = await participantIdForOrganization('organization-two', identity);

		expect(first).toBe(replay);
		expect(first).toMatch(/^participant_[0-9a-f-]{36}$/);
		expect(otherOrganization).not.toBe(first);
	});
});
