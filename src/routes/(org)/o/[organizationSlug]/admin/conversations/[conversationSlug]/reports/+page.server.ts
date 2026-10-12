import {
	ConversationReportError,
	type ConversationReport
} from '$lib/server/repositories/conversation-reports';
import * as m from '$lib/paraglide/messages';
import { parseExploratoryAnalysisForm } from '$lib/server/conversation-exploratory-analysis-form';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { error, fail, type RequestEvent } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const serializeReport = (report: ConversationReport, canEdit: boolean) => ({
	id: report.id,
	locator: report.locator,
	visibility: report.visibility,
	internalNote: report.internalNote,
	configurationSchemaVersion: report.configurationSchemaVersion,
	configurationRevision: report.configurationRevision,
	renderMode: report.renderMode,
	isRefreshing: report.isRefreshing,
	lastSuccessfulAt: report.lastSuccessfulAt?.toISOString() ?? null,
	lastErrorCode: report.lastErrorCode,
	selectedSourceCount: report.configuration.sourceIds?.length ?? 0,
	statementWeightCount: report.configuration.statementWeights?.length ?? 0,
	cardAnswerFilterCount: report.configuration.cardAnswerFilters?.length ?? 0,
	configuration: canEdit ? report.configuration : undefined,
	createdAt: report.createdAt.toISOString(),
	updatedAt: report.updatedAt.toISOString()
});

const formString = (formData: FormData, key: string) => {
	const value = formData.get(key);
	return typeof value === 'string' ? value : '';
};

const mutationFailure = (
	cause: unknown,
	values: { reportId?: string; internalNote?: string } = {}
) => {
	if (!(cause instanceof ConversationReportError)) throw cause;
	return fail(cause.status, {
		...values,
		code: cause.code,
		message:
			cause.code === 'note-too-long'
				? m.conversation_admin_reports_error_note_too_long()
				: cause.code === 'stale'
					? m.conversation_admin_reports_error_stale()
					: cause.code === 'configuration-invalid'
						? m.conversation_admin_reports_error_configuration_invalid()
						: cause.code === 'source-not-found'
							? m.conversation_admin_reports_error_source_not_found()
							: cause.code === 'statement-not-found'
								? m.conversation_admin_reports_error_statement_not_found()
								: cause.code === 'card-answer-filter-invalid'
									? m.conversation_admin_report_config_error_card_answer_filter_invalid()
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
	return {
		organization,
		conversation,
		reports: context.reports,
		sources: context.sources,
		repository: context.repository
	};
};

export const load: PageServerLoad = async (event) => {
	const { organization, conversation, reports, sources, repository } = await resolveContext(event);
	const parent = await event.parent();
	const canEdit = parent.conversationPermissions.canEditReport;
	const [reportRows, sourceRows, statementRows, flowCards] = await Promise.all([
		reports.listReports(organization.id, conversation.id),
		canEdit ? sources.list(organization.id) : Promise.resolve([]),
		canEdit ? repository.listStatements(organization.id, conversation.id) : Promise.resolve([]),
		canEdit
			? repository.listReportFilterFlowCards(organization.id, conversation.id)
			: Promise.resolve([])
	]);
	return {
		reports: reportRows.map((report) => serializeReport(report, canEdit)),
		configurationOptions: canEdit
			? {
					sources: sourceRows.map(({ id, name, status }) => ({ id, name, status })),
					statements: statementRows
						.filter(({ status }) => status === 'published')
						.map(({ id, number, body }) => ({ id, number, body })),
					flowCards
				}
			: null
	};
};

export const actions: Actions = {
	create: async (event) => {
		const { organization, conversation, reports } = await resolveContext(event);
		const formData = await event.request.formData();
		const visibility = formString(formData, 'visibility');
		const internalNote = formString(formData, 'internalNote');
		if (visibility !== 'public' && visibility !== 'private') {
			return fail(400, {
				internalNote,
				message: m.conversation_admin_reports_error_visibility()
			});
		}
		try {
			const report = await reports.createReport({
				organizationId: organization.id,
				conversationId: conversation.id,
				visibility,
				internalNote
			});
			return { createdReportId: report.id };
		} catch (cause) {
			return mutationFailure(cause, { internalNote });
		}
	},

	configuration: async (event) => {
		const { organization, conversation, reports } = await resolveContext(event);
		const formData = await event.request.formData();
		const reportId = formString(formData, 'reportId');
		try {
			await reports.updateReportConfiguration({
				organizationId: organization.id,
				conversationId: conversation.id,
				reportId,
				configuration: parseExploratoryAnalysisForm(formData),
				expectedUpdatedAt: new Date(formString(formData, 'expectedUpdatedAt'))
			});
			return { updated: true };
		} catch (cause) {
			return mutationFailure(cause, { reportId });
		}
	},

	visibility: async (event) => {
		const { organization, conversation, reports } = await resolveContext(event);
		const formData = await event.request.formData();
		const visibility = formString(formData, 'visibility');
		if (visibility !== 'public' && visibility !== 'private') {
			return fail(400, { message: m.conversation_admin_reports_error_visibility() });
		}
		try {
			await reports.setReportVisibility({
				organizationId: organization.id,
				conversationId: conversation.id,
				reportId: formString(formData, 'reportId'),
				visibility,
				expectedUpdatedAt: new Date(formString(formData, 'expectedUpdatedAt'))
			});
			return { updated: true };
		} catch (cause) {
			return mutationFailure(cause);
		}
	},

	note: async (event) => {
		const { organization, conversation, reports } = await resolveContext(event);
		const formData = await event.request.formData();
		const reportId = formString(formData, 'reportId');
		const internalNote = formString(formData, 'internalNote');
		try {
			await reports.updateReportNote({
				organizationId: organization.id,
				conversationId: conversation.id,
				reportId,
				internalNote,
				expectedUpdatedAt: new Date(formString(formData, 'expectedUpdatedAt'))
			});
			return { updated: true };
		} catch (cause) {
			return mutationFailure(cause, { reportId, internalNote });
		}
	},

	delete: async (event) => {
		const { organization, conversation, reports } = await resolveContext(event);
		const formData = await event.request.formData();
		try {
			await reports.deleteReport({
				organizationId: organization.id,
				conversationId: conversation.id,
				reportId: formString(formData, 'reportId'),
				expectedUpdatedAt: new Date(formString(formData, 'expectedUpdatedAt'))
			});
			return { deleted: true };
		} catch (cause) {
			return mutationFailure(cause);
		}
	}
};
