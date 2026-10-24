import type { ApplicationServices } from '$lib/server/application-services';
import type { Auth } from '$lib/server/auth';
import type { RequestLogger } from 'evlog';
import '../worker-configuration';

type CurrentSession = Auth['$Infer']['Session'];

declare global {
	interface ImportMetaEnv {
		readonly JUNO_WORKSPACE_ROOT?: string;
	}

	namespace App {
		interface RuntimeEnv extends Cloudflare.Env {
			BETTER_AUTH_SECRET: string;
			BETTER_AUTH_URL?: string;
			RESEND_API_KEY?: string;
			AUTH_EMAIL_FROM?: string;
			DEV_ROUTES_ENABLED?: string;
			PLATFORM_ADMIN_USER_IDS?: string;
			CLOUDFLARE_ACCESS_AUD?: string;
			CLOUDFLARE_ACCESS_TEAM_DOMAIN?: string;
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
			CONTROL_HYPERDRIVE?: Hyperdrive;
			ORGANIZATION_HYPERDRIVE?: Hyperdrive;
		}

		interface Platform {
			env: RuntimeEnv;
			cf: IncomingRequestCfProperties;
			ctx: ExecutionContext;
			caches: CacheStorage;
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
