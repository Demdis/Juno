import { controlDbFromEnv } from '$lib/server/db/env';
import * as m from '$lib/paraglide/messages';
import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import {
	createPlatformFeedbackRepository,
	feedbackScreenshotPath
} from '$lib/server/repositories/platform-feedback';
import { error, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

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

export const actions: Actions = {
	/** Marks the feedback done, or reopens it when the form sends `resolved=false`. */
	setResolved: async (event) => {
		const administrator = requirePlatformAdministrator(
			event.locals.user,
			event.platform?.env,
			event.url.pathname
		);
		const resolved = (await event.request.formData()).get('resolved') !== 'false';
		const updated = /^[0-9a-f-]{36}$/.test(event.params.feedbackId)
			? await createPlatformFeedbackRepository(controlDbFromEnv(event.platform!.env)).setResolved(
					event.params.feedbackId,
					resolved ? administrator.id : null
				)
			: false;
		if (!updated) error(404, m.platform_admin_feedback_not_found());
		event.locals.log.set({
			feedback: { id: event.params.feedbackId },
			outcome: { action: resolved ? 'platform_feedback_resolved' : 'platform_feedback_reopened' }
		});
		redirect(303, event.url.pathname);
	}
};
