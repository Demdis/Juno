import { componentScenarios, getComponentScenario } from '$lib/dev/component-playground/registry';
import { playgroundAspects } from '$lib/dev/component-playground/types';
import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
	const scenarioId = url.searchParams.get('scenario') ?? componentScenarios[0].id;
	const scenario = getComponentScenario(scenarioId);
	if (!scenario) error(404, 'Unknown component scenario.');

	const stateId = url.searchParams.get('state') ?? scenario.states[0].id;
	if (!scenario.states.some((state) => state.id === stateId)) {
		error(404, 'Unknown component state.');
	}

	const aspectId = url.searchParams.get('aspect') ?? 'desktop';
	if (!playgroundAspects.some((aspect) => aspect.id === aspectId)) {
		error(404, 'Unknown component aspect.');
	}

	const captureValue = url.searchParams.get('capture');
	if (captureValue !== null && captureValue !== '1') error(404, 'Unknown capture mode.');

	const section = url.searchParams.get('section');
	if (section && !scenario.sections?.includes(section)) error(404, 'Unknown preview section.');
	const theme = url.searchParams.get('theme') ?? 'light';
	if (!['light', 'dark'].includes(theme)) error(404, 'Unknown preview theme.');
	const preset = playgroundAspects.find((aspect) => aspect.id === aspectId)!;
	function dimension(key: 'width' | 'height') {
		const value = url.searchParams.get(key);
		if (value === null) return preset[key];
		const parsed = Number(value);
		if (!Number.isInteger(parsed) || parsed < 100 || parsed > 4096)
			error(400, 'Preview dimensions must be between 100 and 4096.');
		return parsed;
	}
	return {
		scenarioId,
		stateId,
		aspectId,
		capture: captureValue === '1',
		presentation: url.searchParams.get('presentation') === '1' || Boolean(section),
		section,
		theme,
		width: dimension('width'),
		height: dimension('height')
	};
};
