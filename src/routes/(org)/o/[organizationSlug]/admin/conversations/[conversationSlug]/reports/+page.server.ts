import {
	ConversationReportError,
	type ConversationReport
} from '$lib/server/repositories/conversation-reports';
import { ConversationReportPresentationError } from '$lib/server/conversation-report-presentation';
import * as m from '$lib/paraglide/messages';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { error, fail, redirect, type RequestEvent } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const serializeReport = (report: ConversationReport) => ({
	id: report.id,
	locator: report.locator,
	name: report.name,
	visibility: report.visibility,
	outputCardIds: report.outputCardIds,
	configurationRevision: report.configurationRevision,
	renderMode: report.renderMode,
	isAmbassadorReport: report.isAmbassadorReport,
	isRefreshing: report.isRefreshing,
	lastSuccessfulAt: report.lastSuccessfulAt?.toISOString() ?? null,
	lastErrorCode: report.lastErrorCode,
	selectedSourceCount: report.configuration.sourceIds?.length ?? 0,
	statementWeightCount: report.configuration.statementWeights?.length ?? 0,
	cardAnswerFilterCount: report.configuration.cardAnswerFilters?.length ?? 0,
	createdAt: report.createdAt.toISOString(),
	updatedAt: report.updatedAt.toISOString()
});
const formString = (form: FormData, key: string) => {
	const value = form.get(key);
	return typeof value === 'string' ? value : '';
};
const mutationFailure = (cause: unknown, reportId: string) => {
	if (cause instanceof ConversationReportPresentationError)
		return fail(400, {
			reportId,
			code: cause.message,
			message:
				cause.message === 'name-too-long'
					? m.conversation_analysis_workspace_name_error()
					: m.conversation_analysis_workspace_output_error()
		});
	if (!(cause instanceof ConversationReportError)) throw cause;
	return fail(cause.status, {
		reportId,
		code: cause.code,
		message:
			cause.code === 'stale'
				? m.conversation_admin_reports_error_stale()
				: m.conversation_admin_reports_error_not_found()
	});
};
const resolveContext = async (event: RequestEvent) => {
	const context = createRequestOrganizationsContext(event);
	const organization = await context.repository.findOrganizationBySlug(
		event.params.organizationSlug!
	);
	if (!organization) error(404, m.organization_admin_organization_not_found());
	const conversation = await context.repository.findConversationBySlug(
		organization.id,
		event.params.conversationSlug!
	);
	if (!conversation) error(404, m.organization_admin_conversation_not_found());
	return { ...context, organization, conversation };
};
export const load: PageServerLoad = async (event) => {
	const { organization, conversation, reports, repository } = await resolveContext(event);
	const parent = await event.parent();
	const canEdit = parent.conversationPermissions.canEditReport;
	const [rows, cards] = await Promise.all([
		reports.listReports(organization.id, conversation.id),
		canEdit
			? repository.listReportFilterFlowCards(organization.id, conversation.id)
			: Promise.resolve([])
	]);
	return {
		reports: rows.map(serializeReport),
		outputCards: cards.map(({ id, number, title }) => ({ id, number, title }))
	};
};
export const actions: Actions = {
	/** A public whole-conversation link that follows the canonical analysis, usable before any votes. */
	create: async (event) => {
		const { organization, conversation, reports } = await resolveContext(event);
		await reports.createReport({
			organizationId: organization.id,
			conversationId: conversation.id,
			visibility: 'public'
		});
		redirect(
			303,
			`/o/${encodeURIComponent(organization.slug)}/admin/conversations/${encodeURIComponent(conversation.slug)}/reports`
		);
	},
	edit: async (event) => {
		const { organization, conversation, reports } = await resolveContext(event);
		const form = await event.request.formData();
		const reportId = formString(form, 'reportId');
		const visibility = formString(form, 'visibility');
		if (visibility !== 'public' && visibility !== 'private')
			return fail(400, { reportId, message: m.conversation_admin_reports_error_visibility() });
		try {
			await reports.updateReportPresentation({
				organizationId: organization.id,
				conversationId: conversation.id,
				reportId,
				name: formString(form, 'name'),
				visibility,
				outputCardIds: form.getAll('outputCardIds'),
				expectedUpdatedAt: new Date(formString(form, 'expectedUpdatedAt'))
			});
			return { updated: true };
		} catch (cause) {
			return mutationFailure(cause, reportId);
		}
	},
	delete: async (event) => {
		const { organization, conversation, reports } = await resolveContext(event);
		const form = await event.request.formData();
		const reportId = formString(form, 'reportId');
		try {
			await reports.deleteReport({
				organizationId: organization.id,
				conversationId: conversation.id,
				reportId,
				expectedUpdatedAt: new Date(formString(form, 'expectedUpdatedAt'))
			});
			return { deleted: true };
		} catch (cause) {
			return mutationFailure(cause, reportId);
		}
	}
};
