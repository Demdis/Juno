import { controlDbFromEnv } from '$lib/server/db/env';
import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import { createPlatformFeedbackRepository } from '$lib/server/repositories/platform-feedback';
import { PLATFORM_FEEDBACK_STATUSES, type PlatformFeedbackStatus } from '$lib/feedback/types';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 50;

export const load: PageServerLoad = async ({ locals, platform, url }) => {
	requirePlatformAdministrator(locals.user, platform?.env, url.pathname);
	const pageNumber = Math.max(1, Math.min(10000, Number(url.searchParams.get('page')) || 1));
	// Triage starts with unhandled feedback; `?status=all` shows every status.
	const requested = url.searchParams.get('status') ?? 'open';
	const status = PLATFORM_FEEDBACK_STATUSES.includes(requested as PlatformFeedbackStatus)
		? (requested as PlatformFeedbackStatus)
		: undefined;
	const { rows, total } = await createPlatformFeedbackRepository(
		controlDbFromEnv(platform!.env)
	).list({ limit: PAGE_SIZE, offset: (pageNumber - 1) * PAGE_SIZE, status });
	return {
		status: status ?? 'all',
		page: pageNumber,
		totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
		total,
		feedback: rows.map((row) => ({
			id: row.id,
			path: row.path,
			excerpt: row.body.slice(0, 200),
			screenshotCount: row.screenshots.length,
			status: row.status,
			authorName: row.authorName,
			authorEmail: row.authorEmail,
			createdAt: row.createdAt
		}))
	};
};
