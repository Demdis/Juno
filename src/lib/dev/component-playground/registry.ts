import type { RegisteredScenario, ScenarioDefinition, ScenarioRenderer } from './types';

interface ScenarioModule {
	default: ScenarioRenderer;
	scenario: ScenarioDefinition;
}

const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const modules = import.meta.glob<ScenarioModule>('./scenarios/*.scenario.svelte', { eager: true });

function validateScenario(path: string, module: ScenarioModule): RegisteredScenario {
	const definition = module.scenario;
	if (!definition || !module.default) throw new Error(`Invalid component scenario module: ${path}`);
	if (!idPattern.test(definition.id)) {
		throw new Error(`Scenario ID must be URL-safe: ${definition.id}`);
	}
	if (!definition.title.trim() || !definition.group.trim()) {
		throw new Error(`Scenario ${definition.id} must have a title and group.`);
	}
	if (definition.states.length === 0) {
		throw new Error(`Scenario ${definition.id} must define at least one state.`);
	}
	if (
		!definition.sections.length ||
		definition.sections.some((section) => !idPattern.test(section)) ||
		new Set(definition.sections).size !== definition.sections.length
	) {
		throw new Error(`Scenario ${definition.id} must define unique URL-safe preview sections.`);
	}
	const stateIds = new Set<string>();
	for (const state of definition.states) {
		if (!idPattern.test(state.id)) {
			throw new Error(`State ID must be URL-safe: ${definition.id}/${state.id}`);
		}
		if (stateIds.has(state.id)) {
			throw new Error(`Duplicate state ID: ${definition.id}/${state.id}`);
		}
		stateIds.add(state.id);
	}
	return { ...definition, renderer: module.default };
}

export const componentScenarios = Object.entries(modules)
	.map(([path, module]) => validateScenario(path, module))
	.sort(
		(left, right) => left.group.localeCompare(right.group) || left.title.localeCompare(right.title)
	);

const duplicateScenario = componentScenarios.find(
	(scenario, index) => componentScenarios.findIndex((item) => item.id === scenario.id) !== index
);
if (duplicateScenario) throw new Error(`Duplicate scenario ID: ${duplicateScenario.id}`);
if (componentScenarios.length === 0) throw new Error('The component playground has no scenarios.');

export function getComponentScenario(id: string): RegisteredScenario | undefined {
	return componentScenarios.find((scenario) => scenario.id === id);
}
