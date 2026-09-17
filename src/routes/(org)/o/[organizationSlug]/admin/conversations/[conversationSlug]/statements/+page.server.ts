import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { organization, conversation } = await event.parent();
	const repository = createRequestOrganizationsRepository(event);
	const statements = await repository.listStatements(organization.id, conversation.id);

	return {
		statements: statements.map((statement) => ({
			...statement,
			createdAt: statement.createdAt.toISOString(),
			moderation: statement.moderation
				? {
						...statement.moderation,
						assessedAt: statement.moderation.assessedAt.toISOString()
					}
				: null
		}))
	};
};
