import { dev } from '$app/environment';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import {
	createDevelopmentParticipantId,
	developmentConversation,
	developmentParticipantCookie,
	ensureDevelopmentParticipant,
	isDevelopmentParticipantId,
	loadDevelopmentConversation
} from '$lib/server/development-conversation';
import { requireDevelopmentRoutes } from '$lib/server/development';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

function randomActiveParticipantCount(): number {
	const value = new Uint32Array(1);
	crypto.getRandomValues(value);
	return value[0] % 101;
}

export const load: PageServerLoad = async ({ cookies, platform }) => {
	requireDevelopmentRoutes(platform?.env);
	if (!platform) error(503, 'Cloudflare development bindings are unavailable.');

	let participantId = cookies.get(developmentParticipantCookie);
	if (!isDevelopmentParticipantId(participantId)) {
		participantId = createDevelopmentParticipantId();
		cookies.set(developmentParticipantCookie, participantId, {
			path: '/__dev/conversation',
			httpOnly: true,
			sameSite: 'lax',
			secure: !dev,
			maxAge: 60 * 60 * 24 * 30
		});
	}

	const database = createOrganizationDb(platform.env.ORG_DB);
	await ensureDevelopmentParticipant(database, participantId);
	const fixture = await loadDevelopmentConversation(database, participantId);
	if (!fixture) {
		error(503, 'Development conversation data is missing. Run pnpm db:seed:local:conversation.');
	}

	return {
		organization: {
			name: developmentConversation.organizationName,
			slug: developmentConversation.organizationSlug
		},
		...fixture,
		activeParticipantCount: randomActiveParticipantCount(),
		activeParticipantAsOf: new Date().toISOString()
	};
};
