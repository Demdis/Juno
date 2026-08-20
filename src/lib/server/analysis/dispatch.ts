import { and, eq } from 'drizzle-orm';
import { useLogger } from 'evlog/sveltekit';

const logAnalysis = (fields: Record<string, unknown>) => {
	try {
		useLogger().set({ analysis: fields });
	} catch {
		// Scripts and the worker have no request-scoped evlog context.
	}
};
import type { OrganizationDb } from '$lib/server/db/organization/client';
import { conversationAnalysisRequests } from '$lib/server/db/organization/schema';
import {
	CONVERSATION_ANALYSIS_WORKFLOW,
	resolveHatchetDispatchConfig,
	type HatchetDispatchConfig
} from './config';
import type {
	ConversationAnalysisReason,
	requestConversationAnalysis
} from '../conversation-analysis-request';

export interface CommittedAnalysisRequest {
	windowId: string | null;
	requestRevision: number;
	status: 'idle' | 'pending' | 'dispatched' | 'processing';
	reason: ConversationAnalysisReason | null;
	targetInputVersion: number;
	targetVoteVersion: number;
	eligibleAt: Date | null;
	hatchetRunId: string | null;
}

export const isHatchetDispatchConfigured = (env: Record<string, string | undefined>) =>
	resolveHatchetDispatchConfig(env) !== null;

export const resolveAnalysisEnv = (env?: Record<string, string | undefined>) =>
	env ?? (typeof process !== 'undefined' ? process.env : {});

export const finalizeConversationAnalysisRequest = async (
	database: OrganizationDb,
	analysisRequest: ReturnType<typeof requestConversationAnalysis>,
	ids: { organizationId: string; conversationId: string },
	env?: Record<string, string | undefined>
) => {
	const resolvedEnv = resolveAnalysisEnv(env);
	const request = await analysisRequest.logCommitted(resolvedEnv);
	return scheduleConversationAnalysisIfNeeded(database, resolvedEnv, {
		organizationId: ids.organizationId,
		conversationId: ids.conversationId,
		candidateWindowId: analysisRequest.candidateWindowId,
		request
	});
};

const triggerWorkflow = async (
	config: HatchetDispatchConfig,
	input: {
		organizationId: string;
		conversationId: string;
		windowId: string;
		requestRevision: number;
		reason: ConversationAnalysisReason;
		eligibleAt: string | null;
		targetInputVersion: number;
		targetVoteVersion: number;
	}
) => {
	const response = await fetch(
		`${config.serverUrl}/api/v1/stable/tenants/${config.tenantId}/workflow-runs/trigger`,
		{
			method: 'POST',
			headers: {
				authorization: `Bearer ${config.token}`,
				'content-type': 'application/json'
			},
			body: JSON.stringify({
				workflowName: CONVERSATION_ANALYSIS_WORKFLOW,
				input,
				additionalMetadata: {
					windowId: input.windowId,
					organizationId: input.organizationId,
					conversationId: input.conversationId
				}
			})
		}
	);

	if (!response.ok) {
		const body = await response.text();
		throw new Error(`Hatchet trigger failed (${response.status}): ${body.slice(0, 500)}`);
	}

	const payload = (await response.json()) as {
		run?: { metadata?: { id?: string } };
		metadata?: { id?: string };
	};
	return payload.run?.metadata?.id ?? payload.metadata?.id ?? 'unknown';
};

export const scheduleConversationAnalysisIfNeeded = async (
	database: OrganizationDb,
	env: Record<string, string | undefined>,
	input: {
		organizationId: string;
		conversationId: string;
		candidateWindowId: string;
		request: CommittedAnalysisRequest | null;
	}
) => {
	const config = resolveHatchetDispatchConfig(env);
	const request = input.request;
	if (
		!config ||
		!request ||
		request.status !== 'pending' ||
		!request.windowId ||
		!request.reason ||
		request.windowId !== input.candidateWindowId
	) {
		return request;
	}

	try {
		const hatchetRunId = await triggerWorkflow(config, {
			organizationId: input.organizationId,
			conversationId: input.conversationId,
			windowId: request.windowId,
			requestRevision: request.requestRevision,
			reason: request.reason,
			eligibleAt: request.eligibleAt?.toISOString() ?? null,
			targetInputVersion: request.targetInputVersion,
			targetVoteVersion: request.targetVoteVersion
		});
		const dispatchedAt = new Date();
		await database
			.update(conversationAnalysisRequests)
			.set({
				status: 'dispatched',
				dispatchedAt,
				hatchetRunId,
				updatedAt: dispatchedAt
			})
			.where(
				and(
					eq(conversationAnalysisRequests.organizationId, input.organizationId),
					eq(conversationAnalysisRequests.conversationId, input.conversationId),
					eq(conversationAnalysisRequests.windowId, request.windowId),
					eq(conversationAnalysisRequests.status, 'pending')
				)
			);
		logAnalysis({
			action: 'clustering_dispatched',
			windowId: request.windowId,
			hatchetRunId,
			hatchetDispatchConfigured: true
		});
		return { ...request, status: 'dispatched' as const, hatchetRunId };
	} catch (cause) {
		logAnalysis({
			action: 'clustering_dispatch_failed',
			windowId: request.windowId,
			hatchetDispatchConfigured: true,
			error: cause instanceof Error ? cause.message : 'unknown'
		});
		return request;
	}
};
