import * as m from '$lib/paraglide/messages';
import {
	conversationLanguageOptions,
	resolveConversationLanguages
} from '$lib/conversation-languages';
import {
	resolveConversationCoverImage,
	type ConversationCoverImageError
} from '$lib/server/conversation-cover-image';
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

const coverImageFailMessage = (error: ConversationCoverImageError) => {
	switch (error) {
		case 'cover-action-invalid':
			return m.organization_admin_conversation_cover_action_invalid();
		case 'cover-required':
			return m.organization_admin_conversation_cover_required();
		case 'cover-too-large':
			return m.organization_admin_conversation_cover_too_large({ maxSize: 2 });
		case 'cover-type-invalid':
			return m.organization_admin_conversation_cover_type_invalid();
	}
};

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

		if (!event.platform) error(503, 'Cloudflare storage bindings are unavailable.');
		const formData = await event.request.formData();
		const title = String(formData.get('title') ?? '').trim();
		const description = String(formData.get('description') ?? '').trim();
		const languages = resolveConversationLanguages(formData.getAll('languages'));
		const invalidPayload = {
			title,
			description,
			languages: formData.getAll('languages').map(String)
		};
		if (!title || !languages) {
			return fail(400, {
				...invalidPayload,
				message: m.organization_admin_conversation_create_invalid()
			});
		}
		const [defaultLanguage, ...additionalLanguages] = languages;

		const baseSlug = toSlug(title) || 'conversation';
		const slug = (await repository.findConversationBySlug(organization.id, baseSlug))
			? `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`
			: baseSlug;
		const conversationId = crypto.randomUUID();
		const cover = await resolveConversationCoverImage({
			formData,
			currentCoverImage: null,
			assets: event.platform.env.ORGANIZATION_ASSETS,
			organizationId: organization.id,
			organizationSlug: organization.slug,
			conversationId,
			conversationSlug: slug
		});
		if (!cover.ok) {
			return fail(400, { ...invalidPayload, message: coverImageFailMessage(cover.error) });
		}

		try {
			const conversation = await repository.createConversation({
				organizationId: organization.id,
				id: conversationId,
				slug,
				title,
				description: description || null,
				coverImage: cover.coverImage,
				defaultLanguage,
				additionalLanguages
			});
			event.locals.log.set({
				organization: { id: organization.id, slug: organization.slug },
				outcome: { action: 'conversation_created', conversationId: conversation.id }
			});
		} catch (cause) {
			if (cover.uploadedKey) {
				await event.platform.env.ORGANIZATION_ASSETS.delete(cover.uploadedKey);
			}
			throw cause;
		}

		redirect(
			303,
			`/o/${encodeURIComponent(organization.slug)}/admin/conversations/${encodeURIComponent(slug)}`
		);
	}
};
