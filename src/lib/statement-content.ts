import { z } from 'zod';

/** The canonical limits for every statement entry point. */
export const statementBodyLimits = {
	minLength: 10,
	maxLength: 220
} as const;

export const statementBodySchema = z
	.string()
	.trim()
	.min(statementBodyLimits.minLength)
	.max(statementBodyLimits.maxLength);
