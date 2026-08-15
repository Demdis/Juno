import type { Auth } from '$lib/server/auth';

export const canCreateOrganizationApplication = async (auth: Auth, userId: string) => {
	const result = await auth.api.userHasPermission({
		body: {
			userId,
			permissions: { organizationApplication: ['create'] }
		}
	});

	return result.success;
};
