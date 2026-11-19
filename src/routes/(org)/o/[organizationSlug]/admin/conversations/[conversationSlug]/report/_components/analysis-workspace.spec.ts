import { describe, expect, it } from 'vitest';
import { validateExploratoryWorkspace } from '$lib/server/conversation-exploratory-analysis-form';
import { frozenWorkspaceForm, workspaceForm, workspaceHref } from './analysis-workspace';

const options = {
	sources: [{ id: 'source-a' }],
	channels: [{ channel: 'live demo' }],
	statements: [{ id: 'statement-a' }],
	flowCards: [
		{
			id: 'card-a',
			number: 1,
			title: 'Travel',
			status: 'active',
			kind: 'single-select' as const,
			values: [{ value: 'bike', label: 'Bike' }],
			allowsOther: true,
			otherLabel: null
		}
	]
};
const configuration = {
	sourceIds: ['source-a'],
	channels: ['live demo'],
	statementWeights: [{ statementId: 'statement-a', weight: 3 }],
	cardAnswerFilters: [{ flowCardId: 'card-a', values: ['bike'], includeOther: true as const }]
};
const restore = (href: string) =>
	validateExploratoryWorkspace(
		workspaceForm(new URL(href, 'https://local.test').searchParams),
		options
	);

describe('private analysis workspace URL', () => {
	it('roundtrips combined inputs and separate output selection for copied URLs and refresh', () => {
		const href = workspaceHref('/report/explore', frozenWorkspaceForm(configuration, ['card-a']));
		expect(restore(href)).toEqual({ configuration, outputCardIds: ['card-a'] });
		expect(restore(href).configuration).not.toHaveProperty('outputCardIds');
	});
	it('restores independent drafts on return and Back/Forward without changing frozen inputs', () => {
		const frozen = structuredClone(configuration);
		const origin = workspaceHref('/report/explore', frozenWorkspaceForm(configuration, ['card-a']));
		const otherAnalyst = workspaceHref('/report/explore', frozenWorkspaceForm({}));
		const edited = workspaceHref(
			'/report/runs/run-a',
			frozenWorkspaceForm({ sourceIds: ['source-a'] })
		);
		expect(restore(edited).configuration).toEqual({ sourceIds: ['source-a'] });
		expect(restore(origin).configuration).toEqual(frozen);
		expect(restore(otherAnalyst)).toEqual({ configuration: {}, outputCardIds: [] });
		expect(restore(origin).outputCardIds).toEqual(['card-a']);
		expect(configuration).toEqual(frozen);
	});
	it('keeps an explicitly cleared run draft empty rather than restoring frozen inputs', () => {
		const href = workspaceHref('/report/runs/run-a', frozenWorkspaceForm({}));
		expect(new URL(href, 'https://local.test').search).toBe('?workspace=1');
		expect(restore(href)).toEqual({ configuration: {}, outputCardIds: [] });
	});
	it.each([
		'?weight:statement-a=NaN',
		'?weight:statement-a=11',
		'?weight:foreign-statement=2',
		'?weight:foreign-statement=1',
		'?cardAnswer:=bike',
		'?cardAnswer:card-a=',
		'?sourceId=foreign-source',
		'?channel=unrecorded-channel',
		'?channel=',
		'?cardAnswer:foreign-card=bike',
		'?cardAnswer:card-a=invalid',
		'?outputCardId=foreign-card',
		'?participantId=private-id',
		'?workspace=9'
	])('rejects malformed or unauthorized/obsolete selections: %s', (query) => {
		expect(() => restore(`/report/explore${query}`)).toThrow();
	});
	it('bounds URL size before parsing and never uses external return URLs', () => {
		expect(() => workspaceForm(new URLSearchParams({ sourceId: 'x'.repeat(33_000) }))).toThrow();
		expect(() => restore('/report/explore?returnTo=https://evil.test')).toThrow();
	});
});
