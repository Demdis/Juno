import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';
import { createControlDb } from '$lib/server/db/control/client';
import { member, organization, user } from '$lib/server/db/control/schema';
import { createParticipantContextRepository } from './participant-context';

const connectionStringFromDevVars = () => {
	try {
		for (const line of readFileSync('.dev.vars', 'utf8').split('\n')) {
			const match = line.match(/^CONTROL_DATABASE_URL\s*=\s*(.*)$/);
			if (match) return match[1].trim().replace(/^['"]|['"]$/g, '');
		}
	} catch {
		return undefined;
	}
	return undefined;
};

const connectionString = process.env.CONTROL_DATABASE_URL ?? connectionStringFromDevVars();
const database = connectionString ? createControlDb(connectionString) : undefined;
const suffix = crypto.randomUUID();
const organizationId = `org_membership_${suffix}`;
const ownerUserId = `user_membership_owner_${suffix}`;
const newUserId = `user_membership_new_${suffix}`;

const clean = async () => {
	if (!database) return;
	await database.delete(member).where(eq(member.organizationId, organizationId));
	await database.delete(organization).where(eq(organization.id, organizationId));
	await database.delete(user).where(eq(user.id, ownerUserId));
	await database.delete(user).where(eq(user.id, newUserId));
};

afterAll(clean);

describe.skipIf(!database)('participant membership linking', () => {
	it('creates only the participant role and never elevates an existing owner', async () => {
		if (!database) return;
		await clean();
		await database.insert(user).values([
			{
				id: ownerUserId,
				name: 'Owner',
				email: `owner-${suffix}@example.test`,
				emailVerified: true
			},
			{
				id: newUserId,
				name: 'New member',
				email: `new-${suffix}@example.test`,
				emailVerified: true
			}
		]);
		await database.insert(organization).values({
			id: organizationId,
			name: 'Membership org',
			slug: `membership-${suffix}`,
			createdAt: new Date()
		});
		await database.insert(member).values({
			id: `member_owner_${suffix}`,
			organizationId,
			userId: ownerUserId,
			role: 'owner',
			createdAt: new Date()
		});

		const repository = createParticipantContextRepository(database);
		await expect(
			repository.ensureParticipantMembership(organizationId, ownerUserId)
		).resolves.toEqual({
			id: `member_owner_${suffix}`,
			role: 'owner'
		});
		await expect(
			repository.ensureParticipantMembership(organizationId, newUserId)
		).resolves.toMatchObject({
			role: 'participant'
		});
		const roles = await database
			.select({ userId: member.userId, role: member.role })
			.from(member)
			.where(eq(member.organizationId, organizationId));
		expect(roles).toEqual(
			expect.arrayContaining([
				{ userId: ownerUserId, role: 'owner' },
				{ userId: newUserId, role: 'participant' }
			])
		);
	});
});
