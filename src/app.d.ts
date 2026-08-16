import type { Auth } from '$lib/server/auth';
import type { RequestLogger } from 'evlog';
import '../worker-configuration';

type CurrentSession = Auth['$Infer']['Session'];

declare global {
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
		}

		interface Platform {
			env: RuntimeEnv;
			cf: CfProperties;
			ctx: ExecutionContext;
			caches: CacheStorage;
		}

		interface Locals {
			log: RequestLogger;
			auth: Auth;
			session?: CurrentSession['session'];
			user?: CurrentSession['user'];
		}
	}
}

export {};
