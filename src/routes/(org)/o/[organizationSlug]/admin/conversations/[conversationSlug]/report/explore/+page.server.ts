import * as m from '$lib/paraglide/messages';
import {
	parseExploratoryAnalysisForm,
	validateExploratoryWorkspace
} from '$lib/server/conversation-exploratory-analysis-form';
import {
	ExploratoryAnalysisError,
	type ExploratoryAnalysisRun
} from '$lib/server/repositories/conversation-exploratory-analyses';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { error, fail, redirect, type RequestEvent } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

import {
	workspaceForm,
	workspaceHref,
	frozenWorkspaceForm
} from '../_components/analysis-workspace';

const serializeRun = (run: ExploratoryAnalysisRun) => ({
	id: run.id,
	status: run.status,
	selectedSourceCount: run.configuration.sourceIds?.length ?? 0,
	selectedChannelCount: run.configuration.channels?.length ?? 0,
	statementWeightCount: run.configuration.statementWeights?.length ?? 0,
	cardAnswerFilterCount: run.configuration.cardAnswerFilters?.length ?? 0,
	targetInputVersion: run.targetInputVersion,
	targetVoteVersion: run.targetVoteVersion,
	errorCode: run.errorCode,
	requestedAt: run.requestedAt.toISOString(),
	completedAt: run.completedAt?.toISOString() ?? null,
	expiresAt: run.expiresAt.toISOString()
});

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
	return { organization, conversation, ...context };
};

export const load: PageServerLoad = async (event) => {
	event.setHeaders({ 'cache-control': 'private, no-store' });
	const { organization, conversation, exploratoryAnalyses, sources, repository } =
		await resolveContext(event);
	const parent = await event.parent();
	const canEdit = parent.conversationPermissions.canEditReport;
	const [runs, sourceRows, statementRows, flowCards, channels] = await Promise.all([
		exploratoryAnalyses.listRuns(organization.id, conversation.id),
		canEdit ? sources.list(organization.id) : Promise.resolve([]),
		canEdit ? repository.listStatements(organization.id, conversation.id) : Promise.resolve([]),
		canEdit
			? repository.listReportFilterFlowCards(organization.id, conversation.id)
			: Promise.resolve([]),
		canEdit
			? repository.listReportFilterChannels(organization.id, conversation.id)
			: Promise.resolve([])
	]);
	const configurationOptions = {
		sources: sourceRows,
		channels,
		statements: statementRows,
		flowCards
	};
	let workspace;
	try {
		workspace = validateExploratoryWorkspace(
			workspaceForm(event.url.searchParams),
			configurationOptions
		);
	} catch {
		error(400, m.conversation_admin_reports_error_configuration_invalid());
	}
	return {
		workspace,
		canEdit,
		runs: runs.filter((run): run is ExploratoryAnalysisRun => run !== null).map(serializeRun),
		configurationOptions: canEdit
			? {
					sources: sourceRows.map(({ id, name, status }) => ({ id, name, status })),
					channels,
					statements: statementRows
						.filter(({ status }) => status === 'published')
						.map(({ id, number, body }) => ({ id, number, body })),
					flowCards
				}
			: null
	};
};

export const actions: Actions = {
	run: async (event) => {
		const { organization, conversation, exploratoryAnalyses, repository } =
			await resolveContext(event);
		const formData = await event.request.formData();
		const configuration = parseExploratoryAnalysisForm(formData);
		try {
			const cards = await repository.listReportFilterFlowCards(organization.id, conversation.id);
			const outputCardIds = [...new Set(formData.getAll('outputCardId').map(String))];
			if (outputCardIds.some((id) => !cards.some((card) => card.id === id))) {
				throw new ExploratoryAnalysisError(400, 'configuration-invalid');
			}
			const run = await exploratoryAnalyses.requestRun({
				organizationId: organization.id,
				conversationId: conversation.id,
				configuration
			});
			redirect(
				303,
				workspaceHref(
					`/o/${encodeURIComponent(organization.slug)}/admin/conversations/${encodeURIComponent(conversation.slug)}/report/runs/${encodeURIComponent(run.id)}`,
					frozenWorkspaceForm(run.configuration, outputCardIds)
				)
			);
		} catch (cause) {
			if (!(cause instanceof ExploratoryAnalysisError)) throw cause;
			return fail(cause.status, {
				code: cause.code,
				configuration,
				outputCardIds: formData.getAll('outputCardId').map(String),
				message:
					cause.code === 'configuration-empty'
						? m.conversation_admin_explore_error_empty()
						: cause.code === 'active-run'
							? m.conversation_admin_explore_error_active()
							: cause.code === 'source-not-found'
								? m.conversation_admin_reports_error_source_not_found()
								: cause.code === 'statement-not-found'
									? m.conversation_admin_reports_error_statement_not_found()
									: cause.code === 'card-answer-filter-invalid'
										? m.conversation_admin_report_config_error_card_answer_filter_invalid()
										: m.conversation_admin_reports_error_configuration_invalid()
			});
		}
	}
};
