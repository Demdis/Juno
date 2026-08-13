import { query } from '$app/server';

export const getRuntimeStatus = query(async () => ({
	application: 'Juno',
	runtime: 'Cloudflare Workers',
	remoteFunctions: true
}));
