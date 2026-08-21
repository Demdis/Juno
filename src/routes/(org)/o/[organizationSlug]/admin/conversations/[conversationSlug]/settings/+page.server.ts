import * as m from '$lib/paraglide/messages';
import {
	conversationLanguageOptions,
	resolveConversationLanguages
} from '$lib/conversation-languages';
import type { LocalizedConversationSurfaceContent } from '$lib/conversation-surface-content';
import {
	defaultVotingButtonIcons,
	isVotingButtonIconId,
	type VotingButtonConfiguration,
	type VotingButtonLabels,
	votingButtonActions
} from '$lib/conversation-voting/voting-buttons';
import { conversationLiveTopics } from '$lib/server/conversation-live';
import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const accessModes = ['public_listed', 'public_unlisted', 'private'] as const;

const parseVotingButtons = (
	formData: FormData,
	languages: string[]
): VotingButtonConfiguration | null | undefined => {
	if (formData.get('votingButtonsEnabled') !== 'on') return null;
	const icons = { ...defaultVotingButtonIcons };
	for (const action of votingButtonActions) {
		const icon = String(formData.get(`votingButtonIcon-${action}`) ?? '');
		if (!isVotingButtonIconId(icon)) return undefined;
		icons[action] = icon;
	}

	const translations: Record<string, VotingButtonLabels> = {};
	for (const language of languages) {
		const labels = Object.fromEntries(
			votingButtonActions.map((action) => [
				action,
				String(formData.get(`votingButtonLabel-${language}-${action}`) ?? '').trim()
			])
		) as VotingButtonLabels;
		const populated = votingButtonActions.filter((action) => labels[action]);
		if (populated.length === 0) continue;
		if (populated.length !== votingButtonActions.length) return undefined;
		if (votingButtonActions.some((action) => labels[action].length > 80)) return undefined;
		translations[language] = labels;
	}
	return { icons, translations };
};

export const load: PageServerLoad = async (event) => {
	const { organization } = await event.parent();
	await createRequestOrganizationsRepository(event).requirePermission(organization.id, {
		conversation: ['update']
	});
	return { languageOptions: conversationLanguageOptions };
};

export const actions: Actions = {
	default: async (event) => {
		const repository = createRequestOrganizationsRepository(event);
		const organization = await repository.findOrganizationBySlug(event.params.organizationSlug);
		if (!organization) error(404, m.organization_admin_settings_organization_not_found());
		const conversation = await repository.findConversationBySlug(
			organization.id,
			event.params.conversationSlug
		);
		if (!conversation) error(404, m.organization_admin_conversation_not_found());

		const formData = await event.request.formData();
		const title = String(formData.get('title') ?? '').trim();
		const description = String(formData.get('description') ?? '').trim();
		const languages = resolveConversationLanguages(formData.getAll('languages'));
		const votingContent: LocalizedConversationSurfaceContent = Object.fromEntries(
			(languages ?? []).map((language) => [
				language,
				{
					headerMarkdown: String(formData.get(`votingHeader-${language}`) ?? '').trim() || null,
					footerMarkdown: String(formData.get(`votingFooter-${language}`) ?? '').trim() || null
				}
			])
		);
		const reportContent: LocalizedConversationSurfaceContent = Object.fromEntries(
			(languages ?? []).map((language) => [
				language,
				{
					headerMarkdown: String(formData.get(`reportHeader-${language}`) ?? '').trim() || null,
					footerMarkdown: null
				}
			])
		);
		const accessMode = String(formData.get('accessMode') ?? '');
		const votingButtons = languages ? parseVotingButtons(formData, languages) : undefined;
		const pendingStatementsVisible = formData.get('pendingStatementsVisible') === 'on';

		if (
			!title ||
			!languages ||
			votingButtons === undefined ||
			!accessModes.includes(accessMode as (typeof accessModes)[number])
		) {
			return fail(400, { message: m.organization_admin_conversation_settings_invalid() });
		}

		const defaultLanguage = languages.includes(conversation.defaultLanguage)
			? conversation.defaultLanguage
			: languages[0];
		const additionalLanguages = languages.filter((language) => language !== defaultLanguage);
		await repository.updateConversationSettings(organization.id, conversation.id, {
			title,
			description: description || null,
			votingContent,
			reportContent,
			defaultLanguage,
			additionalLanguages,
			accessMode: accessMode as (typeof accessModes)[number],
			authenticationRequired: formData.get('authenticationRequired') === 'on',
			participantStatementsEnabled: formData.get('participantStatementsEnabled') === 'on',
			pendingStatementsVisible,
			butterflyEnabled: formData.get('butterflyEnabled') === 'on',
			votingButtons
		});
		if (!conversation.pendingStatementsVisible && pendingStatementsVisible) {
			const { eligibility } = conversationLiveTopics(organization.id, conversation.id);
			event.locals.services.liveUpdates.invalidate(eligibility);
		}
		event.locals.log.set({
			organization: { id: organization.id, slug: organization.slug },
			outcome: { action: 'conversation_settings_updated', conversationId: conversation.id }
		});

		return { success: true };
	}
};
