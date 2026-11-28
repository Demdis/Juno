import { controlDbFromEnv } from '$lib/server/db/env';
import * as m from '$lib/paraglide/messages';
import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import {
	createPlatformFeedbackRepository,
	feedbackScreenshotPath
} from '$lib/server/repositories/platform-feedback';
import { feedbackCommentBodySchema } from '$lib/feedback/schemas';
import { PLATFORM_FEEDBACK_STATUSES, type PlatformFeedbackStatus } from '$lib/feedback/types';
import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, platform, url }) => {
	requirePlatformAdministrator(locals.user, platform?.env, url.pathname);
	const repository = createPlatformFeedbackRepository(controlDbFromEnv(platform!.env));
	const feedback = /^[0-9a-f-]{36}$/.test(params.feedbackId)
		? await repository.get(params.feedbackId)
		: null;
	if (!feedback) error(404, m.platform_admin_feedback_not_found());
	const { screenshots, ...rest } = feedback;
	return {
		comments: await repository.listComments(feedback.id),
		feedback: {
			...rest,
			screenshotUrls: screenshots.map((screenshot) =>
				feedbackScreenshotPath(rest.id, screenshot.id)
			)
		}
	};
};

export const actions: Actions = {
	setStatus: async ({ locals, params, platform, request, url }) => {
		const actor = requirePlatformAdministrator(locals.user, platform?.env, url.pathname);
		const status = String((await request.formData()).get('status') ?? '');
		if (!PLATFORM_FEEDBACK_STATUSES.includes(status as PlatformFeedbackStatus)) {
			return fail(400, { message: m.platform_admin_feedback_status_invalid() });
		}
		const updated = await createPlatformFeedbackRepository(
			controlDbFromEnv(platform!.env)
		).setStatus(params.feedbackId, status as PlatformFeedbackStatus, actor.id);
		if (!updated) error(404, m.platform_admin_feedback_not_found());
		return { status: updated.status };
	},
	addComment: async ({ locals, params, platform, request, url }) => {
		const actor = requirePlatformAdministrator(locals.user, platform?.env, url.pathname);
		const body = feedbackCommentBodySchema.safeParse((await request.formData()).get('body'));
		if (!body.success)
			return fail(400, { commentError: m.platform_admin_feedback_comment_invalid() });
		const comment = await createPlatformFeedbackRepository(
			controlDbFromEnv(platform!.env)
		).addComment(params.feedbackId, body.data, actor.id);
		if (!comment) error(404, m.platform_admin_feedback_not_found());
		return { commentAdded: true };
	},
	deleteComment: async ({ locals, params, platform, request, url }) => {
		const actor = requirePlatformAdministrator(locals.user, platform?.env, url.pathname);
		const commentId = String((await request.formData()).get('commentId') ?? '');
		const deleted = await createPlatformFeedbackRepository(
			controlDbFromEnv(platform!.env)
		).deleteComment(params.feedbackId, commentId, actor.id);
		if (!deleted) error(404, m.platform_admin_feedback_comment_not_found());
		return { commentDeleted: true };
	}
};
