<script lang="ts">
	import { Label } from '$lib/components/ui/label';
	import { Switch } from '$lib/components/ui/switch';
	import * as ToggleGroup from '$lib/components/ui/toggle-group';
	import * as m from '$lib/paraglide/messages';
	import type {
		BundleExportOptions,
		ChartExportOptions,
		ExportBackground,
		ExportLanguageOption,
		ExportValues
	} from './export-options';

	/**
	 * The shared option controls of every export dialog. `bundle` adds the ZIP parts and image
	 * quality; everything else applies the same way to one chart and to every chart in a bundle.
	 */
	let {
		options = $bindable(),
		languages = [],
		overallLabel = null,
		groups = [],
		bundle = false,
		configurationIncluded = false
	}: {
		options: ChartExportOptions | BundleExportOptions;
		languages?: readonly ExportLanguageOption[];
		/** Label of the "Overall" bar; null when the chart has none. */
		overallLabel?: string | null;
		groups?: readonly { id: string; label: string }[];
		bundle?: boolean;
		/** The page's server load authorized configuration.json for this bundle. */
		configurationIncluded?: boolean;
	} = $props();

	const id = $props.id();
	const OVERALL = '__overall__';
	const itemClass =
		'data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary/90 data-[state=on]:hover:text-primary-foreground';
	const bundleOptions = $derived(bundle ? (options as BundleExportOptions) : null);
	const backgrounds = $derived<{ value: ExportBackground; label: string }[]>([
		{ value: 'light', label: m.conversation_export_options_background_light() },
		{ value: 'dark', label: m.conversation_export_options_background_dark() },
		{ value: 'transparent', label: m.conversation_export_options_background_transparent() }
	]);
	const valueModes = $derived<{ value: ExportValues; label: string }[]>([
		{ value: 'percentages', label: m.conversation_export_options_values_percentages() },
		{ value: 'counts', label: m.conversation_export_options_values_counts() }
	]);
	const selectedBars = $derived([
		...(overallLabel !== null && options.showOverall ? [OVERALL] : []),
		...groups.filter((group) => !options.hiddenGroupIds.includes(group.id)).map((group) => group.id)
	]);

	function setBars(selected: string[]) {
		options.showOverall = selected.includes(OVERALL);
		options.hiddenGroupIds = groups
			.filter((group) => !selected.includes(group.id))
			.map((group) => group.id);
	}
</script>

<div data-slot="export-options" class="grid min-w-0 content-start gap-4">
	{#if languages.length > 1}
		<div class="grid gap-2">
			<span id={`${id}-language`} class="text-xs font-semibold text-muted-foreground">
				{m.conversation_export_options_language()}
			</span>
			<ToggleGroup.Root
				type="single"
				variant="outline"
				size="sm"
				spacing={1}
				class="flex-wrap"
				aria-labelledby={`${id}-language`}
				bind:value={
					() => options.language,
					(value: string) => {
						if (value) options.language = value;
					}
				}
			>
				{#each languages as language (language.code)}
					<ToggleGroup.Item value={language.code} lang={language.code} class={itemClass}>
						{language.label}
					</ToggleGroup.Item>
				{/each}
			</ToggleGroup.Root>
		</div>
	{/if}

	<div class="grid gap-2">
		<span id={`${id}-background`} class="text-xs font-semibold text-muted-foreground">
			{m.conversation_export_options_background()}
		</span>
		<ToggleGroup.Root
			type="single"
			variant="outline"
			size="sm"
			spacing={1}
			class="flex-wrap"
			aria-labelledby={`${id}-background`}
			bind:value={
				() => options.background,
				(value: string) => {
					if (value) options.background = value as ExportBackground;
				}
			}
		>
			{#each backgrounds as background (background.value)}
				<ToggleGroup.Item value={background.value} class={itemClass}>
					<span
						aria-hidden="true"
						class={[
							'size-3 rounded-full border border-foreground/20',
							background.value === 'light' && 'bg-[#f7f9f8]',
							background.value === 'dark' && 'bg-[#171810]',
							background.value === 'transparent' &&
								'bg-[conic-gradient(#d4d4d4_25%,#fff_0_50%,#d4d4d4_0_75%,#fff_0)] bg-[length:6px_6px]'
						]}
					></span>
					{background.label}
				</ToggleGroup.Item>
			{/each}
		</ToggleGroup.Root>
		{#if options.background === 'transparent'}
			<p class="text-xs leading-5 text-muted-foreground">
				{m.conversation_export_options_transparent_hint()}
			</p>
		{/if}
	</div>

	<div class="grid gap-2">
		<span id={`${id}-values`} class="text-xs font-semibold text-muted-foreground">
			{m.conversation_export_options_values()}
		</span>
		<ToggleGroup.Root
			type="single"
			variant="outline"
			size="sm"
			spacing={1}
			class="flex-wrap"
			aria-labelledby={`${id}-values`}
			bind:value={
				() => options.values,
				(value: string) => {
					if (value) options.values = value as ExportValues;
				}
			}
		>
			{#each valueModes as mode (mode.value)}
				<ToggleGroup.Item value={mode.value} class={itemClass}>{mode.label}</ToggleGroup.Item>
			{/each}
		</ToggleGroup.Root>
	</div>

	<div class="grid gap-3">
		<div class="flex items-start justify-between gap-3">
			<Label for={`${id}-title`} class="grid gap-1 leading-5">
				{m.conversation_export_options_title()}
				<span class="text-xs font-normal text-muted-foreground">
					{bundle
						? m.conversation_export_options_title_bundle_hint()
						: m.conversation_export_options_title_statement_hint()}
				</span>
			</Label>
			<Switch id={`${id}-title`} bind:checked={options.showTitle} />
		</div>
		<div class="flex items-center justify-between gap-3">
			<Label for={`${id}-legend`}>{m.conversation_export_options_legend()}</Label>
			<Switch id={`${id}-legend`} bind:checked={options.showLegend} />
		</div>
	</div>

	{#if overallLabel !== null || groups.length > 0}
		<div class="grid gap-2">
			<span id={`${id}-bars`} class="text-xs font-semibold text-muted-foreground">
				{m.conversation_export_options_bars()}
			</span>
			<ToggleGroup.Root
				type="multiple"
				variant="outline"
				size="sm"
				spacing={1}
				class="flex-wrap"
				aria-labelledby={`${id}-bars`}
				bind:value={() => selectedBars, setBars}
			>
				{#if overallLabel !== null}
					<ToggleGroup.Item value={OVERALL} class={itemClass}>{overallLabel}</ToggleGroup.Item>
				{/if}
				{#each groups as group (group.id)}
					<ToggleGroup.Item value={group.id} class={itemClass}>{group.label}</ToggleGroup.Item>
				{/each}
			</ToggleGroup.Root>
			{#if bundle}
				<p class="text-xs leading-5 text-muted-foreground">
					{m.conversation_export_options_bars_bundle_hint()}
				</p>
			{/if}
		</div>
	{/if}

	{#if bundleOptions}
		<fieldset class="grid gap-3 border-t border-dashed pt-4">
			<legend class="mb-3 text-xs font-semibold text-muted-foreground">
				{m.conversation_export_options_contents()}
			</legend>
			<div class="flex items-center justify-between gap-3">
				<Label for={`${id}-charts`}>{m.conversation_export_options_charts()}</Label>
				<Switch id={`${id}-charts`} bind:checked={bundleOptions.includeCharts} />
			</div>
			<div class="flex items-start justify-between gap-3">
				<Label for={`${id}-data`} class="grid gap-1 leading-5">
					{m.conversation_export_options_data()}
					<span class="text-xs font-normal text-muted-foreground">
						statements.csv, analysis.json
					</span>
				</Label>
				<Switch id={`${id}-data`} bind:checked={bundleOptions.includeData} />
			</div>
			<div class="flex items-center justify-between gap-3">
				<Label for={`${id}-readme`}>{m.conversation_export_options_readme()}</Label>
				<Switch id={`${id}-readme`} bind:checked={bundleOptions.includeReadme} />
			</div>
			{#if configurationIncluded}
				<p class="text-xs leading-5 text-muted-foreground">
					{m.conversation_export_options_configuration_note()}
				</p>
			{/if}
		</fieldset>

		<div class="grid gap-2">
			<span id={`${id}-quality`} class="text-xs font-semibold text-muted-foreground">
				{m.conversation_export_options_quality()}
			</span>
			<ToggleGroup.Root
				type="single"
				variant="outline"
				size="sm"
				spacing={1}
				class="flex-wrap"
				aria-labelledby={`${id}-quality`}
				disabled={!bundleOptions.includeCharts}
				bind:value={
					() => String(bundleOptions.scale),
					(value: string) => {
						if (value) bundleOptions.scale = value === '3' ? 3 : 2;
					}
				}
			>
				<ToggleGroup.Item value="2" class={itemClass}>
					{m.conversation_export_options_quality_standard()}
				</ToggleGroup.Item>
				<ToggleGroup.Item value="3" class={itemClass}>
					{m.conversation_export_options_quality_high()}
				</ToggleGroup.Item>
			</ToggleGroup.Root>
		</div>
	{/if}
</div>
