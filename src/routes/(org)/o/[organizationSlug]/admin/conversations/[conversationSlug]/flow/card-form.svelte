<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Textarea } from '$lib/components/ui/textarea';
	import * as m from '$lib/paraglide/messages';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import { untrack } from 'svelte';

	type FlowKind =
		| 'agreement'
		| 'single-select'
		| 'multiple-select'
		| 'short-text'
		| 'long-text'
		| 'email'
		| 'consent'
		| 'text'
		| 'cluster-result';
	type Option = { value?: string; label: string; disabled?: boolean };

	let {
		kind,
		config = {},
		initialPosition,
		defaultStep = 1,
		cancelHref,
		submitLabel,
		expectedUpdatedAt,
		message
	}: {
		kind: FlowKind;
		config?: Record<string, unknown>;
		initialPosition?: number | null;
		defaultStep?: number;
		cancelHref: string;
		submitLabel: string;
		expectedUpdatedAt?: string;
		message?: string;
	} = $props();

	const value = (name: string) => (typeof config[name] === 'string' ? String(config[name]) : '');
	const boolValue = (name: string) => config[name] === true;
	const numberValue = (name: string, fallback: number) =>
		typeof config[name] === 'number' ? Number(config[name]) : fallback;
	const initialOptions = untrack(() => config.options);
	const configuredOptions = Array.isArray(initialOptions)
		? (initialOptions as Option[]).filter((option) => typeof option?.label === 'string')
		: [];
	let placement = $state<'fixed' | 'ending'>(
		untrack(() => initialPosition) === null ? 'ending' : 'fixed'
	);
	const startingOptions = configuredOptions.length
		? configuredOptions
		: [{ label: '' }, { label: '' }];
	let nextOptionId = startingOptions.length;
	let selectOptions = $state(
		startingOptions.map((option, index) => ({ ...option, id: `option-${index}` }))
	);
	const serializedOptions = $derived(
		selectOptions
			.map((option) => {
				const label = option.label.trim();
				return option.value ? `${option.value}|${label}` : label;
			})
			.join('\n')
	);
	const addOption = () => {
		selectOptions = [...selectOptions, { id: `option-${nextOptionId++}`, label: '' }];
	};
	const removeOption = (id: string) => {
		if (selectOptions.length > 1) {
			selectOptions = selectOptions.filter((option) => option.id !== id);
		}
	};
</script>

{#snippet requiredToggle(description: string)}
	<label
		class="flex cursor-pointer items-center justify-between gap-4 rounded-xl border bg-muted/20 p-4 transition-colors hover:bg-muted/35"
	>
		<span>
			<span class="block text-sm font-medium">{m.conversation_admin_flow_answer_required()}</span>
			<span class="mt-1 block text-xs leading-5 text-muted-foreground">{description}</span>
		</span>
		<span class="relative shrink-0">
			<input type="checkbox" name="required" checked={boolValue('required')} class="peer sr-only" />
			<span
				class="block h-6 w-11 rounded-full bg-input transition-colors peer-checked:bg-foreground peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50"
			></span>
			<span
				class="pointer-events-none absolute top-0.5 left-0.5 size-5 rounded-full bg-background shadow-sm transition-transform peer-checked:translate-x-5"
			></span>
		</span>
	</label>
{/snippet}

{#if message}
	<p
		class="mt-5 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
		role="alert"
	>
		{message}
	</p>
{/if}

<form method="POST" class="mt-5 grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
	<input type="hidden" name="kind" value={kind} />
	{#if expectedUpdatedAt}<input
			type="hidden"
			name="expectedUpdatedAt"
			value={expectedUpdatedAt}
		/>{/if}

	<div class="grid gap-5 rounded-xl border bg-background p-6 shadow-sm">
		{#if kind === 'text' || kind === 'cluster-result'}
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_title_label()}
				<Input name="title" value={value('title')} required />
			</label>
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_body_label()}
				<Textarea name="body" rows={6} value={value('body')} required={kind === 'text'} />
			</label>
		{:else if kind === 'agreement'}
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_question_label()}
				<Textarea name="prompt" rows={3} value={value('prompt')} required />
			</label>
			<p class="rounded-lg border bg-muted/20 p-4 text-sm text-muted-foreground">
				{m.conversation_admin_flow_agreement_storage_note()}
			</p>
		{:else if kind === 'single-select' || kind === 'multiple-select'}
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_question_label()}
				<Textarea name="prompt" rows={3} value={value('prompt')} required />
			</label>
			<fieldset class="grid gap-3">
				<div>
					<legend class="text-sm font-medium">{m.conversation_admin_flow_options_label()}</legend>
					<p class="mt-1 text-xs text-muted-foreground">
						{m.conversation_admin_flow_options_help()}
					</p>
				</div>
				<input type="hidden" name="options" value={serializedOptions} />
				<div class="grid gap-2">
					{#each selectOptions as option, index (option.id)}
						<div
							class="grid grid-cols-[2rem_minmax(0,1fr)_2.25rem] items-center gap-2 rounded-lg border bg-muted/20 p-2"
						>
							<span
								class="flex size-8 items-center justify-center rounded-md bg-background text-xs font-semibold text-muted-foreground"
								>{index + 1}</span
							>
							<Input
								bind:value={option.label}
								placeholder={m.conversation_admin_flow_option({ number: index + 1 })}
								aria-label={m.conversation_admin_flow_option({ number: index + 1 })}
								required
							/>
							<Button
								type="button"
								variant="ghost"
								size="icon-sm"
								aria-label={m.conversation_admin_flow_remove_option({ number: index + 1 })}
								disabled={selectOptions.length === 1}
								onclick={() => removeOption(option.id)}
							>
								<Trash2Icon />
							</Button>
						</div>
					{/each}
				</div>
				<Button type="button" variant="outline" size="sm" class="w-fit" onclick={addOption}>
					<PlusIcon data-icon="inline-start" />
					{m.conversation_admin_flow_add_option()}
				</Button>
			</fieldset>
			{#if kind === 'multiple-select'}
				<label class="grid gap-1.5 text-sm font-medium">
					{m.conversation_admin_flow_maximum_selections()}
					<Input
						name="maxSelections"
						type="number"
						min="1"
						max={selectOptions.length}
						value={numberValue('maxSelections', Math.min(2, selectOptions.length))}
						required
					/>
				</label>
			{/if}
			{@render requiredToggle(m.conversation_admin_flow_required_selection_description())}
		{:else if kind === 'short-text' || kind === 'long-text' || kind === 'email'}
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_question_label()}
				<Textarea name="prompt" rows={3} value={value('prompt')} required />
			</label>
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_field_label()}
				<Input name="label" value={value('label')} required={kind !== 'email'} />
			</label>
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_placeholder_label()}
				<Input name="placeholder" value={value('placeholder')} />
			</label>
			{#if kind !== 'email'}
				<label class="grid gap-1.5 text-sm font-medium">
					{m.conversation_admin_flow_maximum_length()}
					<Input
						name="maxLength"
						type="number"
						min="1"
						value={numberValue('maxLength', kind === 'short-text' ? 500 : 2000)}
						required
					/>
				</label>
			{/if}
			{@render requiredToggle(m.conversation_admin_flow_required_answer_description())}
		{:else if kind === 'consent'}
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_prompt_label()}
				<Input name="prompt" value={value('prompt')} required />
			</label>
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_consent_description_label()}
				<Textarea name="description" rows={6} value={value('description')} required />
			</label>
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_checkbox_wording()}
				<Input name="consentLabel" value={value('consentLabel')} required />
			</label>
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_additional_help_text()}
				<Input name="helpText" value={value('helpText')} />
			</label>
		{/if}
	</div>

	<aside class="h-fit rounded-xl border bg-muted/25 p-5">
		<h4 class="font-semibold">{m.conversation_admin_flow_choose_placement()}</h4>
		<label class="mt-4 grid gap-1.5 text-sm font-medium">
			{m.conversation_admin_flow_placement_label()}
			<select
				name="placement"
				bind:value={placement}
				class="h-9 rounded-md border border-input bg-background px-3 text-sm"
			>
				<option value="fixed">{m.conversation_admin_flow_fixed_voting_step()}</option>
				<option value="ending">{m.conversation_admin_flow_after_voting()}</option>
			</select>
		</label>
		{#if placement === 'fixed'}
			<label class="mt-4 grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_voting_step()}
				<Input
					name="step"
					type="number"
					min="1"
					max="1000"
					value={(initialPosition ?? defaultStep - 1) + 1}
					required
				/>
				<span class="text-xs font-normal text-muted-foreground"
					>{m.conversation_admin_flow_step_first_note()}</span
				>
			</label>
		{:else}
			<p class="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
				{m.conversation_admin_flow_after_voting_placement_note()}
			</p>
		{/if}

		<div class="mt-6 grid gap-2">
			<Button type="submit">{submitLabel}</Button>
			<Button href={cancelHref} variant="outline">{m.conversation_admin_flow_cancel()}</Button>
		</div>
	</aside>
</form>
