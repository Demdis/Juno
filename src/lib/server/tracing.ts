import { startSpan } from '@sentry/sveltekit';

export const traced = <T>(name: string, op: string, fn: () => Promise<T>) =>
	startSpan({ name, op }, fn);
