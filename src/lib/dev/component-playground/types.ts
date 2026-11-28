import type { Component } from 'svelte';

export interface ScenarioState {
	id: string;
	label: string;
	description?: string;
}

export interface ScenarioDefinition {
	id: string;
	title: string;
	group: string;
	description?: string;
	states: readonly ScenarioState[];
	sections: readonly string[];
}

export type ScenarioRenderer = Component<{ state: string }>;

export interface RegisteredScenario extends ScenarioDefinition {
	renderer: ScenarioRenderer;
}

export interface AspectDefinition {
	id: string;
	label: string;
	width: number;
	height: number;
}

export const playgroundAspects = [
	{ id: 'phone', label: 'Phone', width: 390, height: 844 },
	{ id: 'square', label: 'Square', width: 640, height: 640 },
	{ id: 'desktop', label: 'Desktop', width: 1024, height: 768 }
] as const satisfies readonly AspectDefinition[];
