import {
	ConversationReportError,
	type ConversationReport
} from '$lib/server/repositories/conversation-reports';
import * as m from '$lib/paraglide/messages';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { error, fail, type RequestEvent } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const serializeReport = (report: ConversationReport) => ({
	id: report.id,
	locator: report.locator,
	visibility: report.visibility,
	internalNote: report.internalNote,
	configurationSchemaVersion: report.configurationSchemaVersion,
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
	return { organization, conversation, reports: context.reports };
};

export const load: PageServerLoad = async (event) => {
	const { organization, conversation, reports } = await resolveContext(event);
	return {
		reports: (await reports.listReports(organization.id, conversation.id)).map(serializeReport)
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
