import type { Session, User } from 'better-auth';
import type { Auth } from '$lib/server/auth';
import '../worker-configuration';

declare global {
	namespace App {
		interface RuntimeEnv extends Cloudflare.Env {
			BETTER_AUTH_SECRET: string;
			BETTER_AUTH_URL?: string;
		}

		interface Platform {
			env: RuntimeEnv;
			cf: CfProperties;
			ctx: ExecutionContext;
			caches: CacheStorage;
		}

		interface Locals {
			auth: Auth;
			session?: Session;
			user?: User;
		}
	}
}

export {};
