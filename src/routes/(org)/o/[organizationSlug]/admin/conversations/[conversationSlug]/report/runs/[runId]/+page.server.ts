import * as m from '$lib/paraglide/messages';
import {
	parseExploratoryAnalysisForm,
	validateExploratoryWorkspace
} from '$lib/server/conversation-exploratory-analysis-form';
import {
	loadPublishedUnpersonalizedPublicReport,
	loadUnpersonalizedPublicReportForResult
} from '$lib/server/conversation-live';
import { ExploratoryAnalysisError } from '$lib/server/repositories/conversation-exploratory-analyses';
import { reportBundleConfiguration } from '$lib/server/report-bundle-configuration';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { error, fail, redirect, type RequestEvent } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

import {
	workspaceForm,
	workspaceHref,
	frozenWorkspaceForm
} from '../../_components/analysis-workspace';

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
	const { organization, conversation, conversationPermissions } = await event.parent();
	const { exploratoryAnalyses, sources, repository } = createRequestOrganizationsContext(event);
	if (
		!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
			event.params.runId
		)
	) {
		error(404, m.conversation_admin_explore_not_found());
	}
	const run = await exploratoryAnalyses.getRun(
		organization.id,
		conversation.id,
		event.params.runId
	);
	if (!run) error(404, m.conversation_admin_explore_not_found());

	const [report, canonicalReport, sourceRows, statementRows, flowCards, channels] =
		await Promise.all([
			run.resultId
				? loadUnpersonalizedPublicReportForResult(
						event.platform!.env,
						organization.id,
						conversation.id,
						run.resultId
					)
				: Promise.resolve(null),
			loadPublishedUnpersonalizedPublicReport(
				event.platform!.env,
				organization.id,
				conversation.id
			),
			conversationPermissions.canEditReport ? sources.list(organization.id) : Promise.resolve([]),
			conversationPermissions.canEditReport
				? repository.listStatements(organization.id, conversation.id)
				: Promise.resolve([]),
			conversationPermissions.canEditReport
				? repository.listReportFilterFlowCards(organization.id, conversation.id)
				: Promise.resolve([]),
			conversationPermissions.canEditReport
				? repository.listReportFilterChannels(organization.id, conversation.id)
				: Promise.resolve([])
		]);

	const configurationOptions = conversationPermissions.canEditReport
		? {
				sources: sourceRows.map(({ id, name, status }) => ({ id, name, status })),
				channels,
				statements: statementRows
					.filter(({ status }) => status === 'published')
					.map(({ id, number, body }) => ({ id, number, body })),
				flowCards
			}
		: null;
	let workspace;
	try {
		workspace = configurationOptions
			? validateExploratoryWorkspace(
					event.url.search
						? workspaceForm(event.url.searchParams)
						: frozenWorkspaceForm(run.configuration),
					{ sources: sourceRows, channels, statements: statementRows, flowCards }
				)
			: null;
	} catch {
		error(400, m.conversation_admin_reports_error_configuration_invalid());
	}
	const cardOutputs = workspace?.outputCardIds.length
		? await exploratoryAnalyses.readCardOutputs(
				organization.id,
				conversation.id,
				run.id,
				workspace.outputCardIds
			)
		: null;
	return {
		cardOutputs,
		workspace,
		canEdit: conversationPermissions.canEditReport,
		configurationOptions,
		// "Download all" includes the frozen configuration only for report editors.
		bundleConfiguration: configurationOptions
			? reportBundleConfiguration(
					{
						configuration: run.configuration,
						schemaVersion: run.configurationSchemaVersion,
						revision: null
					},
					configurationOptions
				)
			: null,
		run: {
			id: run.id,
			selectedSourceCount: run.configuration.sourceIds?.length ?? 0,
			selectedChannelCount: run.configuration.channels?.length ?? 0,
			statementWeightCount: run.configuration.statementWeights?.length ?? 0,
			cardAnswerFilterCount: run.configuration.cardAnswerFilters?.length ?? 0,
			configuration: conversationPermissions.canEditReport ? run.configuration : null,
			configurationSchemaVersion: run.configurationSchemaVersion,
			targetInputVersion: run.targetInputVersion,
			targetVoteVersion: run.targetVoteVersion,
			status: run.status,
			errorCode: run.errorCode,
			requestedAt: run.requestedAt.toISOString(),
			startedAt: run.startedAt?.toISOString() ?? null,
			completedAt: run.completedAt?.toISOString() ?? null,
			expiresAt: run.expiresAt.toISOString()
		},
		report,
		canonicalReport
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
