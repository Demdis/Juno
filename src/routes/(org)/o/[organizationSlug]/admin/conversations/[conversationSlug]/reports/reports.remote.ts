import * as m from '$lib/paraglide/messages';
import { command, query, getRequestEvent } from '$app/server';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { ConversationReportError } from '$lib/server/repositories/conversation-reports';
import { ConversationReportPresentationError } from '$lib/server/conversation-report-presentation';
import { conversationReportPath } from '$lib/conversation-report';
import { error } from '@sveltejs/kit';
import { z } from 'zod';

const locatorSchema = z
	.object({
		organizationSlug: z.string().trim().min(1).max(100),
		conversationSlug: z.string().trim().min(1).max(100)
	})
	.strict();

const resolveContext = async (locator: z.infer<typeof locatorSchema>) => {
	const context = createRequestOrganizationsContext(getRequestEvent());
	const organization = await context.repository.findOrganizationBySlug(locator.organizationSlug);
	if (!organization) error(404, m.organization_admin_organization_not_found());
	const conversation = await context.repository.findConversationBySlug(
		organization.id,
		locator.conversationSlug
	);
	if (!conversation) error(404, m.organization_admin_conversation_not_found());
	return { ...context, organization, conversation };
};

export const getReportOutputOptions = query(locatorSchema, async (locator) => {
	const { repository, organization, conversation } = await resolveContext(locator);
	const cards = await repository.listReportFilterFlowCards(organization.id, conversation.id);
	return cards.map(({ id, number, title }) => ({ id, number, title }));
});

export const saveAnalysisAsReport = command(
	locatorSchema
		.extend({
			runId: z.uuid(),
			name: z.string().max(400).optional(),
			visibility: z.enum(['public', 'private']),
			outputCardIds: z.array(z.string().min(1).max(200)).max(500).default([])
		})
		.strict(),
	async ({ runId, name, visibility, outputCardIds, ...locator }) => {
		const { reports, organization, conversation } = await resolveContext(locator);
		try {
			const report = await reports.createReportFromExploratoryRun({
				organizationId: organization.id,
				conversationId: conversation.id,
				runId,
				name,
				visibility,
				outputCardIds
			});
			return {
				id: report.id,
				locator: report.locator,
				path: conversationReportPath(organization.slug, conversation.slug, report.locator)
			};
		} catch (cause) {
			if (cause instanceof ConversationReportError) {
				error(
					cause.status,
					cause.code === 'stale'
						? m.conversation_admin_reports_error_stale()
						: m.conversation_analysis_workspace_save_error()
				);
			}
			if (cause instanceof ConversationReportPresentationError) {
				error(
					400,
					cause.message === 'name-too-long'
						? m.conversation_analysis_workspace_name_error()
						: m.conversation_analysis_workspace_output_error()
				);
			}
			throw cause;
		}
	}
);
