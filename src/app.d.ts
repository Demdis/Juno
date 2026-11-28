import type { ApplicationServices } from '$lib/server/application-services';
import type { Auth } from '$lib/server/auth';
import type { RequestLogger } from 'evlog';

type CurrentSession = Auth['$Infer']['Session'];

declare global {
	interface ImportMetaEnv {
		readonly JUNO_WORKSPACE_ROOT?: string;
	}

	namespace App {
		interface AssetObject {
			body: ReadableStream;
			httpMetadata?: { contentType?: string };
			httpEtag: string;
		}

		interface AssetBucket {
			get(key: string): Promise<AssetObject | null>;
			put(
				key: string,
				value: ArrayBuffer | ArrayBufferView | string | Blob | ReadableStream,
				options?: { httpMetadata?: { contentType?: string } }
			): Promise<unknown>;
			delete(key: string): Promise<void>;
		}

		interface RuntimeEnv {
			ORGANIZATION_ASSETS: AssetBucket;
			BETTER_AUTH_SECRET: string;
			BETTER_AUTH_URL?: string;
			RESEND_API_KEY?: string;
			AUTH_EMAIL_FROM?: string;
			SENTRY_ENVIRONMENT?: string;
			DEV_ROUTES_ENABLED?: string;
			PLATFORM_ADMIN_USER_IDS?: string;
			CONTROL_DATABASE_URL?: string;
			ORGANIZATION_DATABASE_URL?: string;
			JUNO_LIVE_UPDATES?: 'local' | 'postgres';
			HATCHET_CLIENT_TOKEN?: string;
			HATCHET_SERVER_URL?: string;
			HATCHET_CLIENT_HOST_PORT?: string;
			HATCHET_CLIENT_TLS_STRATEGY?: string;
			HATCHET_TENANT_ID?: string;
			ANALYSIS_WORKER_SECRET?: string;
			JUNO_ANALYSIS_API_URL?: string;
			GOOGLE_GENERATIVE_AI_API_KEY?: string;
			OPENROUTER_API_KEY?: string;
			TYPESAFE_API_KEY?: string;
			TYPESAFE_API_URL?: string;
			TYPESAFE_MODEL?: string;
			AZURE_TRANSLATOR_KEY?: string;
			AZURE_TRANSLATOR_REGION?: string;
			AZURE_TRANSLATOR_ENDPOINT?: string;
		}

		interface Platform {
			env: RuntimeEnv;
			ctx: { waitUntil(promise: Promise<unknown>): void };
			caches: { default: Cache };
		}

		interface Locals {
			services: ApplicationServices;
			log: RequestLogger;
			auth: Auth;
			session?: CurrentSession['session'];
			user?: CurrentSession['user'];
		}
	}
}

export {};
