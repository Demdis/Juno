import { requirePermanentAccountUser } from '$lib/server/account-authorization';
import { listAccountOrganizations } from '$lib/server/account-organization-discovery';
import { requirePlatformDatabases } from '$lib/server/db/env';
import { createParticipantHistoryRepository } from '$lib/server/repositories/participant-history';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const user = requirePermanentAccountUser(event.locals, event.url.pathname);
	const { controlDatabase, organizationDatabase } = requirePlatformDatabases(event.platform);
	const repository = createParticipantHistoryRepository(controlDatabase, organizationDatabase);

	const [conversations, accountOrganizations] = await Promise.all([
		repository.listForAccount(user.id),
		listAccountOrganizations(event)
	]);

	return { conversations, accountOrganizations };
};
