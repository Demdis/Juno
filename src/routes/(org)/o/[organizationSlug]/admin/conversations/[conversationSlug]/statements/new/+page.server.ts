import {
	conversationContentLanguages,
	preferredStatementLanguage
} from '$lib/conversation-languages';
import * as m from '$lib/paraglide/messages';
import { conversationLiveTopics } from '$lib/server/conversation-live';
import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import { error, fail, type RequestEvent } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const resolveCreationContext = async (
	event: RequestEvent<{ organizationSlug: string; conversationSlug: string }>
) => {
	const repository = createRequestOrganizationsRepository(event);
	const organization = await repository.findOrganizationBySlug(event.params.organizationSlug);
	if (!organization) error(404, m.organization_admin_settings_organization_not_found());
	const conversation = await repository.findConversationBySlug(
		organization.id,
		event.params.conversationSlug
	);
	if (!conversation) error(404, m.organization_admin_conversation_not_found());
	await repository.requireConversationPermission(organization.id, conversation.id, {
		statement: ['create']
	});
	return { repository, organization, conversation };
};

export const load: PageServerLoad = async (event) => {
	const { conversation } = await resolveCreationContext(event);
	const languages = conversationContentLanguages(conversation);
	return {
		languages,
		preferredLanguage: preferredStatementLanguage(languages)
	};
};

export const actions: Actions = {
	default: async (event) => {
		const { repository, organization, conversation } = await resolveCreationContext(event);

		const languages = conversationContentLanguages(conversation);
		const formData = await event.request.formData();
		const bodies = Object.fromEntries(
			languages.map((language) => [language, String(formData.get(`body-${language}`) ?? '').trim()])
		);
		const filledLanguages = languages.filter((language) => bodies[language]);
		if (filledLanguages.length === 0) {
			return fail(400, {
				message: m.organization_admin_add_statement_language_required(),
				bodies
			});
		}

		const originalLanguage = preferredStatementLanguage(filledLanguages);
		const body = bodies[originalLanguage] ?? '';
		const translations = filledLanguages.flatMap((language) =>
			language === originalLanguage ? [] : [{ language, body: bodies[language] ?? '' }]
		);

		const result = await repository.createAdminStatement({
			organizationId: organization.id,
			conversationId: conversation.id,
			body,
			originalLanguage,
			translations
		});
		if (result.status === 'invalid' || result.status === 'invalid-translation') {
			return fail(400, {
				message: m.organization_admin_statement_body_invalid(),
				bodies
			});
		}
		if (conversation.pendingStatementsVisible) {
			const { eligibility } = conversationLiveTopics(organization.id, conversation.id);
			event.locals.services.liveUpdates.invalidate(eligibility);
		}

		event.locals.log.set({
			organization: { id: organization.id, slug: organization.slug },
			outcome: {
				action: 'conversation_statement_created',
				conversationId: conversation.id,
				statementId: result.id
			}
		});
		return { created: true };
	}
};
