export const DEFAULT_ALGORITHM_VERSION = '2026-08-a';
export const DEFAULT_ALGORITHM_VERSION_ID = 'algorithm_clustering_2026-08-a';
export const SELECTION_STRATEGY_VERSION = 'cluster-rank/v1';
export const ANALYSIS_INPUT_SCHEMA_VERSION = 1;
export const ANALYSIS_OUTPUT_SCHEMA_VERSION = 1;
export const LOCAL_WORKER_IMAGE_DIGEST = 'sha256:local-analysis-worker';
export const CONVERSATION_ANALYSIS_WORKFLOW = 'conversation-analysis';
export const DEFAULT_HATCHET_TENANT_ID = '707d0855-80ab-4e1f-a156-f1c4546cbf52';

export interface AnalysisEnvironment {
	HATCHET_CLIENT_TOKEN?: string;
	HATCHET_SERVER_URL?: string;
	HATCHET_TENANT_ID?: string;
}

export interface HatchetDispatchConfig {
	token: string;
	serverUrl: string;
	tenantId: string;
}

export const resolveHatchetDispatchConfig = (
	env: AnalysisEnvironment
): HatchetDispatchConfig | null => {
	const token = env.HATCHET_CLIENT_TOKEN?.trim();
	if (!token) return null;
	return {
		token,
		serverUrl: (env.HATCHET_SERVER_URL?.trim() || 'http://127.0.0.1:8888').replace(/\/$/, ''),
		tenantId: env.HATCHET_TENANT_ID?.trim() || DEFAULT_HATCHET_TENANT_ID
	};
};
