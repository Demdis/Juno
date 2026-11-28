import type { ControlDb } from '$lib/server/db/control/client';
import { member, organization, userPreferences } from '$lib/server/db/control/schema';
import { and, eq } from 'drizzle-orm';

export const createParticipantContextRepository = (database: ControlDb) => ({
	async findOrganizationBySlug(slug: string) {
		const [resolved] = await database
			.select({
				id: organization.id,
				name: organization.name,
				slug: organization.slug,
				logo: organization.logo
			})
			.from(organization)
			.where(eq(organization.slug, slug))
			.limit(1);
		return resolved;
	},

	async findMembership(organizationId: string, userId: string) {
		const [resolved] = await database
			.select({ id: member.id, role: member.role })
			.from(member)
			.where(and(eq(member.organizationId, organizationId), eq(member.userId, userId)))
			.limit(1);
		return resolved;
	},

	async getPreferredLanguage(userId: string) {
		const [preference] = await database
			.select({ language: userPreferences.preferredLanguage })
			.from(userPreferences)
			.where(eq(userPreferences.userId, userId))
			.limit(1);
		return preference?.language;
	},

	async setPreferredLanguage(userId: string, language: string) {
		await database
			.insert(userPreferences)
			.values({ userId, preferredLanguage: language })
			.onConflictDoUpdate({
				target: userPreferences.userId,
				set: { preferredLanguage: language }
			});
	},

	async ensureParticipantMembership(organizationId: string, userId: string) {
		const existing = await this.findMembership(organizationId, userId);
		if (existing) return existing;

		await database
			.insert(member)
			.values({
				id: crypto.randomUUID(),
				organizationId,
				userId,
				role: 'participant',
				createdAt: new Date()
			})
			.onConflictDoNothing();

		const created = await this.findMembership(organizationId, userId);
		if (!created) throw new Error('Participant membership could not be resolved');
		return created;
	}
});

export type ParticipantContextRepository = ReturnType<typeof createParticipantContextRepository>;
