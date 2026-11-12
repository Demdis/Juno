import { controlDbFromEnv } from '$lib/server/db/env';
import * as m from '$lib/paraglide/messages';
import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import {
	createPlatformFeedbackRepository,
	feedbackScreenshotPath
} from '$lib/server/repositories/platform-feedback';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, platform, url }) => {
	requirePlatformAdministrator(locals.user, platform?.env, url.pathname);
	const feedback = /^[0-9a-f-]{36}$/.test(params.feedbackId)
		? await createPlatformFeedbackRepository(controlDbFromEnv(platform!.env)).get(params.feedbackId)
		: null;
	if (!feedback) error(404, m.platform_admin_feedback_not_found());
	const { screenshots, ...rest } = feedback;
	return {
		feedback: {
			...rest,
			screenshotUrls: screenshots.map((screenshot) =>
				feedbackScreenshotPath(rest.id, screenshot.id)
			)
		}
	};
};
