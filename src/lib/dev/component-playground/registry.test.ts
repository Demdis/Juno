import { describe, expect, it } from 'vitest';
import { componentScenarios, getComponentScenario } from './registry';
import { componentCatalog } from './catalog';

const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

describe('component playground registry', () => {
	it('discovers valid, deterministic scenarios and states', () => {
		expect(componentScenarios.map(({ id }) => id)).toEqual(
			expect.arrayContaining([
				'auth-email',
				'butterfly',
				'avatar-upload',
				'markdown',
				'button',
				'cluster-map',
				'cluster-statement-results',
				'conversation-flow',
				'export-dialog',
				'voting-cards'
			])
		);
		expect(componentScenarios.map(({ id }) => id).sort()).toEqual(
			componentCatalog.map(({ id }) => id).sort()
		);
		expect(new Set(componentScenarios.map(({ id }) => id)).size).toBe(componentScenarios.length);
		for (const scenario of componentScenarios) {
			expect(scenario.id).toMatch(idPattern);
			expect(scenario.states.length).toBeGreaterThan(0);
			expect(new Set(scenario.states.map(({ id }) => id)).size).toBe(scenario.states.length);
			expect(scenario.sections.length).toBeGreaterThan(0);
			for (const section of scenario.sections) expect(section).toMatch(idPattern);
		}
	});

	it('looks up known scenarios without silently falling back', () => {
		expect(getComponentScenario('button')?.title).toBe('Button');
		expect(getComponentScenario('missing')).toBeUndefined();
	});
});
