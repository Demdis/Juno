import { describe, expect, it } from 'vitest';
import { canTransitionConversationStatus, isConversationLifecycleStatus } from './organizations';

describe('conversation lifecycle transitions', () => {
	it.each(['draft', 'open', 'closed', 'archived'])('recognizes the %s status', (status) => {
		expect(isConversationLifecycleStatus(status)).toBe(true);
	});

	it.each(['published', 'toString', ''])('rejects the unknown %s status', (status) => {
		expect(isConversationLifecycleStatus(status)).toBe(false);
	});

	it.each([
		['draft', 'open'],
		['draft', 'closed'],
		['open', 'draft'],
		['open', 'closed'],
		['closed', 'open']
	] as const)('allows %s to become %s', (statusBefore, statusAfter) => {
		expect(canTransitionConversationStatus(statusBefore, statusAfter)).toBe(true);
	});

	it.each([
		['draft', 'draft'],
		['open', 'open'],
		['closed', 'closed'],
		['closed', 'draft'],
		['archived', 'draft'],
		['archived', 'open'],
		['archived', 'closed']
	] as const)('rejects %s to %s', (statusBefore, statusAfter) => {
		expect(canTransitionConversationStatus(statusBefore, statusAfter)).toBe(false);
	});
});
