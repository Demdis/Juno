import * as m from '$lib/paraglide/messages';
import {
	conversationLanguageOptions,
	resolveConversationLanguages
} from '$lib/conversation-languages';
import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const toSlug = (value: string) =>
	value
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')
		.slice(0, 64);

export const load: PageServerLoad = async (event) => {
	const { organization } = await event.parent();
	await createRequestOrganizationsRepository(event).requirePermission(organization.id, {
		conversation: ['create']
	});
	return { languageOptions: conversationLanguageOptions };
};

export const actions: Actions = {
	default: async (event) => {
		const repository = createRequestOrganizationsRepository(event);
		const organization = await repository.findOrganizationBySlug(event.params.organizationSlug);
		if (!organization) error(404, m.organization_admin_settings_organization_not_found());

		const formData = await event.request.formData();
		const title = String(formData.get('title') ?? '').trim();
		const description = String(formData.get('description') ?? '').trim();
		const languages = resolveConversationLanguages(formData.getAll('languages'));
		if (!title || !languages) {
			return fail(400, {
				title,
				description,
				languages: formData.getAll('languages').map(String),
				message: m.organization_admin_conversation_create_invalid()
			});
		}
		const [defaultLanguage, ...additionalLanguages] = languages;

		const baseSlug = toSlug(title) || 'conversation';
		const slug = (await repository.findConversationBySlug(organization.id, baseSlug))
			? `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`
			: baseSlug;
		const conversation = await repository.createConversation({
			organizationId: organization.id,
			slug,
			title,
			description: description || null,
			defaultLanguage,
			additionalLanguages
		});
		event.locals.log.set({
			organization: { id: organization.id, slug: organization.slug },
			outcome: { action: 'conversation_created', conversationId: conversation.id }
		});

		redirect(
			303,
			`/o/${encodeURIComponent(organization.slug)}/admin/conversations/${encodeURIComponent(slug)}`
		);
	}
};
