import * as m from '$lib/paraglide/messages';
import { canonicalizeLanguage } from '$lib/language-preference';
import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { organization, conversation } = await event.parent();
	const repository = createRequestOrganizationsRepository(event);
	const statement = await repository.findStatementById(
		organization.id,
		conversation.id,
		event.params.statementId
	);
	if (!statement) error(404, m.organization_admin_statement_not_found());

	return {
		statement: {
			...statement,
			originalLanguage:
				canonicalizeLanguage(statement.originalLanguage) ?? conversation.defaultLanguage,
			createdAt: statement.createdAt.toISOString(),
			updatedAt: statement.updatedAt.toISOString(),
			moderatedAt: statement.moderatedAt?.toISOString() ?? null,
			moderation: statement.moderation
				? {
						...statement.moderation,
						assessedAt: statement.moderation.assessedAt.toISOString()
					}
				: null,
			translations: statement.translations.map((translation) => ({
				...translation,
				createdAt: translation.createdAt.toISOString()
			}))
		}
	};
};

export const actions: Actions = {
	saveTranslation: async (event) => {
		const repository = createRequestOrganizationsRepository(event);
		const organization = await repository.findOrganizationBySlug(event.params.organizationSlug);
		if (!organization) error(404, m.organization_admin_settings_organization_not_found());
		const conversation = await repository.findConversationBySlug(
			organization.id,
			event.params.conversationSlug
		);
		if (!conversation) error(404, m.organization_admin_conversation_not_found());
		const formData = await event.request.formData();
		const language = String(formData.get('language') ?? '').trim();
		const body = String(formData.get('body') ?? '').trim();
		const result = await repository.saveStatementTranslation({
			organizationId: organization.id,
			conversationId: conversation.id,
			statementId: event.params.statementId,
			language,
			body
		});
		if (result.status === 'not-found') error(404, m.organization_admin_statement_not_found());
		if (result.status === 'invalid-language') {
			return fail(400, { message: m.organization_admin_translation_language_invalid() });
		}
		if (result.status === 'invalid') {
			return fail(400, {
				message: m.organization_admin_translation_body_invalid()
			});
		}
		return {
			success: true,
			message:
				result.status === 'unchanged'
					? m.organization_admin_translation_unchanged()
					: m.organization_admin_translation_saved()
		};
	},

	deleteTranslation: async (event) => {
		const repository = createRequestOrganizationsRepository(event);
		const organization = await repository.findOrganizationBySlug(event.params.organizationSlug);
		if (!organization) error(404, m.organization_admin_settings_organization_not_found());
		const conversation = await repository.findConversationBySlug(
			organization.id,
			event.params.conversationSlug
		);
		if (!conversation) error(404, m.organization_admin_conversation_not_found());
		const formData = await event.request.formData();
		const result = await repository.deleteStatementTranslation({
			organizationId: organization.id,
			conversationId: conversation.id,
			statementId: event.params.statementId,
			language: String(formData.get('language') ?? '').trim()
		});
		if (result.status === 'invalid')
			return fail(400, { message: m.organization_admin_translation_invalid_language() });
		if (result.status === 'not-found')
			return fail(404, { message: m.organization_admin_translation_not_found() });
		return { success: true, message: m.organization_admin_translation_deleted() };
	}
};
