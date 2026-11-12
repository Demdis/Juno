import { controlDbFromEnv } from '$lib/server/db/env';
import { isPlatformAdministrator } from '$lib/server/platform-authorization';
import {
	createPlatformFeedbackRepository,
	feedbackScreenshotObjectKey
} from '$lib/server/repositories/platform-feedback';
import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Private screenshot download for the submitter or a platform administrator. */
export const GET: RequestHandler = async (event) => {
	const currentUser = event.locals.user;
	if (!currentUser || currentUser.isAnonymous) error(404, 'Not found.');
	if (!event.platform) error(503, 'Storage is unavailable.');
	const { feedbackId, screenshotId } = event.params;
	if (!uuid.test(feedbackId) || !uuid.test(screenshotId)) error(404, 'Not found.');

	const screenshots = await createPlatformFeedbackRepository(
		controlDbFromEnv(event.platform.env)
	).findReadableScreenshots(feedbackId, {
		id: currentUser.id,
		isAdmin: isPlatformAdministrator(currentUser, event.platform.env)
	});
	const screenshot = screenshots?.find((item) => item.id === screenshotId);
	if (!screenshot) error(404, 'Not found.');

	const object = await event.platform.env.ORGANIZATION_ASSETS.get(
		feedbackScreenshotObjectKey(feedbackId, screenshotId)
	);
	if (!object) error(404, 'Not found.');
	return new Response(object.body, {
		headers: {
			'content-type': screenshot.contentType,
			'cache-control': 'private, no-store, max-age=0',
			'x-content-type-options': 'nosniff'
		}
	});
};
