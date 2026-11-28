import * as m from '$lib/paraglide/messages';
import { parsePlatformAdminUserIds } from '$lib/server/auth';
import { error, redirect } from '@sveltejs/kit';

type PlatformUser = { id: string; role?: string | null } | undefined;
type PlatformEnvironment = { PLATFORM_ADMIN_USER_IDS?: string } | undefined;

export const isPlatformAdministrator = (
	currentUser: PlatformUser,
	environment: PlatformEnvironment
) =>
	Boolean(
		currentUser &&
		(currentUser.role?.split(',').includes('platformAdmin') ||
			parsePlatformAdminUserIds(environment?.PLATFORM_ADMIN_USER_IDS).includes(currentUser.id))
	);

export const requirePlatformAdministrator = <CurrentUser extends PlatformUser>(
	currentUser: CurrentUser,
	environment: PlatformEnvironment,
	pathname: string
): Exclude<CurrentUser, undefined> => {
	if (!currentUser) {
		redirect(303, `/auth/sign-in?redirectTo=${encodeURIComponent(pathname)}`);
	}

	if (!isPlatformAdministrator(currentUser, environment)) {
		error(403, m.platform_admin_access_required());
	}

	return currentUser as Exclude<CurrentUser, undefined>;
};
