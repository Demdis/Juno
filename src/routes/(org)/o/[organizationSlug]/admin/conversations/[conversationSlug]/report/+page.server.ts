import { conversationLanguageOptions } from '$lib/conversation-languages';
import { loadPublishedUnpersonalizedPublicReport } from '$lib/server/conversation-live';
import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { organization, conversation, permissions } = await event.parent();
	const repository = createRequestOrganizationsRepository(event);
	await repository.requireConversationPermission(organization.id, conversation.id, {
		report: ['read']
	});
	const configuredLanguages = [conversation.defaultLanguage, ...conversation.additionalLanguages];
	const report = await loadPublishedUnpersonalizedPublicReport(
		event.platform!.env,
		organization.id,
		conversation.id
	);
	// Pin source membership to the report we loaded, even if a new result publishes mid-request.
	const [sourceSummary, sourceClusterSummary] = await Promise.all([
		permissions.canReadSources
			? repository.listConversationSourceSummary(organization.id, conversation.id, report?.resultId)
			: Promise.resolve([]),
		permissions.canReadSources
			? repository.listConversationSourceClusterSummary(
					organization.id,
					conversation.id,
					report?.resultId
				)
			: Promise.resolve([])
	]);
	return {
		report,
		sourcesAvailable: permissions.canReadSources,
		sourceSummary,
		sourceClusterSummary,
		languages: conversationLanguageOptions.filter((language) =>
			configuredLanguages.includes(language.code)
		)
	};
};
