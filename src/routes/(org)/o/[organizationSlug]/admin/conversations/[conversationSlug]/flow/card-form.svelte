<script lang="ts">
	import ConversationCardRenderer from '$lib/components/voting/conversation-card-renderer.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Textarea } from '$lib/components/ui/textarea';
	import { isFlowCardConfigFieldLocked } from '$lib/conversation-flow/card-update-policy';
	import type { ConversationCard } from '$lib/conversation-voting/contracts';
	import { conversationCardSchema } from '$lib/conversation-voting/schemas';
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
		| 'sign-in'
		| 'cluster-result'
		| 'rating';
	type Option = { value?: string; label: string; disabled?: boolean };
	type OtherOption = { label: string; placeholder?: string; maxLength: number };

	let {
		kind,
		config = {},
		initialPosition,
		defaultStep = 1,
		cancelHref,
		submitLabel,
		expectedUpdatedAt,
		hasAnswers = false,
		message
	}: {
		kind: FlowKind;
		config?: Record<string, unknown>;
		initialPosition?: number | null;
		defaultStep?: number;
		cancelHref: string;
		submitLabel: string;
		expectedUpdatedAt?: string;
		hasAnswers?: boolean;
		message?: string;
	} = $props();

	const lock = (field: string) => isFlowCardConfigFieldLocked(kind, field, hasAnswers);
	const lockedFieldClass = 'cursor-not-allowed bg-muted/40';

	const stringValue = (name: string) =>
		typeof config[name] === 'string' ? String(config[name]) : '';
	const boolValue = (name: string) => config[name] === true;
	const numberValue = (name: string, fallback: number) =>
		typeof config[name] === 'number' ? Number(config[name]) : fallback;
	const initialOptions = untrack(() => config.options);
	const initialOther = untrack(() => config.other);
	const configuredOther =
		initialOther && typeof initialOther === 'object'
			? (initialOther as Partial<OtherOption>)
			: undefined;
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
	let title = $state(untrack(() => stringValue('title')));
	let body = $state(untrack(() => stringValue('body')));
	let prompt = $state(untrack(() => stringValue('prompt')));
	let label = $state(untrack(() => stringValue('label')));
	let placeholder = $state(untrack(() => stringValue('placeholder')));
	let description = $state(untrack(() => stringValue('description')));
	let consentLabel = $state(untrack(() => stringValue('consentLabel')));
	let helpText = $state(untrack(() => stringValue('helpText')));
	let lowLabel = $state(untrack(() => stringValue('lowLabel')));
	let highLabel = $state(untrack(() => stringValue('highLabel')));
	let answerRequired = $state(untrack(() => boolValue('required')));
	let otherEnabled = $state(untrack(() => configuredOther !== undefined));
	let otherLabel = $state(untrack(() => configuredOther?.label ?? ''));
	let otherPlaceholder = $state(untrack(() => configuredOther?.placeholder ?? ''));
	let otherMaxLength = $state(untrack(() => configuredOther?.maxLength ?? 500));
	let maxSelections = $state(
		untrack(() => numberValue('maxSelections', Math.min(2, startingOptions.length)))
	);
	let maxLength = $state(
		untrack(() => numberValue('maxLength', kind === 'short-text' ? 500 : 2000))
	);
	const serializedOptions = $derived(
		selectOptions
			.map((option) => {
				const optionLabel = option.label.trim();
				return option.value ? `${option.value}|${optionLabel}` : optionLabel;
			})
			.join('\n')
	);
	const previewCard = $derived.by((): ConversationCard | null => {
		const fallback = (value: string, placeholderText: string) => value.trim() || placeholderText;
		const options = selectOptions
			.map((option, index) => ({
				value: option.value?.trim() || `option-${index + 1}`,
				label: fallback(option.label, `Option ${index + 1}`)
			}))
			.slice(0, 100);
		const parsedMaxSelections = Math.max(1, Number(maxSelections) || 1);
		const parsedMaxLength = Math.max(1, Number(maxLength) || 1);
		const other = otherEnabled
			? {
					label: otherLabel.trim(),
					placeholder: otherPlaceholder.trim() || undefined,
					maxLength: Math.max(1, Number(otherMaxLength) || 1)
				}
			: undefined;
		const candidate =
			kind === 'agreement'
				? { kind, cardInstanceId: 'admin-preview', prompt: fallback(prompt, 'Question') }
				: kind === 'single-select'
					? {
							kind,
							cardInstanceId: 'admin-preview',
							prompt: fallback(prompt, 'Question'),
							options,
							other,
							required: answerRequired
						}
					: kind === 'multiple-select'
						? {
								kind,
								cardInstanceId: 'admin-preview',
								prompt: fallback(prompt, 'Question'),
								options,
								other,
								required: answerRequired,
								maxSelections: parsedMaxSelections
							}
						: kind === 'short-text' || kind === 'long-text'
							? {
									kind,
									cardInstanceId: 'admin-preview',
									prompt: fallback(prompt, 'Question'),
									label: fallback(label, 'Answer'),
									placeholder: placeholder.trim() || undefined,
									maxLength: parsedMaxLength,
									required: answerRequired
								}
							: kind === 'email'
								? {
										kind,
										cardInstanceId: 'admin-preview',
										prompt: fallback(prompt, 'Question'),
										label: label.trim() || undefined,
										placeholder: placeholder.trim() || undefined,
										required: answerRequired
									}
								: kind === 'consent'
									? {
											kind,
											cardInstanceId: 'admin-preview',
											prompt: fallback(prompt, 'Prompt'),
											description: fallback(description, 'Consent description'),
											consentLabel: fallback(consentLabel, 'I agree'),
											helpText: helpText.trim() || undefined
										}
									: kind === 'text' || kind === 'sign-in'
										? {
												kind,
												cardInstanceId: 'admin-preview',
												title: fallback(title, 'Card title'),
												body: fallback(body, 'Card body')
											}
										: kind === 'rating'
											? {
													kind,
													cardInstanceId: 'admin-preview',
													prompt: fallback(prompt, 'Question'),
													ratingType: 'stars' as const,
													min: 0,
													max: 5,
													required: answerRequired
												}
											: {
													kind,
													cardInstanceId: 'admin-preview',
													title: fallback(title, 'Card title'),
													body: body.trim() || undefined
												};
		const parsed = conversationCardSchema.safeParse(candidate);
		return parsed.success && parsed.data.kind !== 'statement' ? parsed.data : null;
	});
	const previewProgress = { completed: 0, target: 8, available: 8, visible: false };
	const previewClusterResult = {
		status: 'ready' as const,
		voteVersion: 1,
		generatedAt: new Date(0).toISOString(),
		cluster: {
			id: 'preview',
			label: 'Example group',
			summary: 'This is sample result wording so you can check the card layout.',
			participantCount: 24
		}
	};
	const addOption = () => {
		if (lock('options')) return;
		selectOptions = [...selectOptions, { id: `option-${nextOptionId++}`, label: '' }];
	};
	const removeOption = (id: string) => {
		if (lock('options') || selectOptions.length <= 1) return;
		selectOptions = selectOptions.filter((option) => option.id !== id);
	};
</script>

{#snippet requiredToggle(help: string)}
	<label
		class="flex items-center justify-between gap-4 rounded-xl border bg-muted/20 p-4 transition-colors {lock(
			'required'
		)
			? 'cursor-not-allowed opacity-80'
			: 'cursor-pointer hover:bg-muted/35'}"
	>
		<span>
			<span class="block text-sm font-medium">{m.conversation_admin_flow_answer_required()}</span>
			<span class="mt-1 block text-xs leading-5 text-muted-foreground">{help}</span>
		</span>
		<span class="relative shrink-0">
			<input
				type="checkbox"
				name="required"
				bind:checked={answerRequired}
				disabled={lock('required')}
				class="peer sr-only"
			/>
			{#if lock('required') && answerRequired}
				<input type="hidden" name="required" value="on" />
			{/if}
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
{#if hasAnswers}
	<p
		class="mt-5 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
		role="status"
	>
		{m.conversation_admin_flow_answered_lock_note()}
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
		{#if kind === 'text' || kind === 'sign-in' || kind === 'cluster-result'}
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_title_label()}
				<Input name="title" bind:value={title} required />
			</label>
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_body_label()}
				<Textarea name="body" rows={6} bind:value={body} required={kind !== 'cluster-result'} />
			</label>
		{:else if kind === 'agreement'}
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_question_label()}
				<Textarea name="prompt" rows={3} bind:value={prompt} required />
			</label>
			<p class="rounded-lg border bg-muted/20 p-4 text-sm text-muted-foreground">
				{m.conversation_admin_flow_agreement_storage_note()}
			</p>
		{:else if kind === 'single-select' || kind === 'multiple-select'}
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_question_label()}
				<Textarea name="prompt" rows={3} bind:value={prompt} required />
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
								readonly={lock('options')}
								class={lock('options') ? lockedFieldClass : undefined}
								required
							/>
							<Button
								type="button"
								variant="ghost"
								size="icon-sm"
								aria-label={m.conversation_admin_flow_remove_option({ number: index + 1 })}
								disabled={lock('options') || selectOptions.length === 1}
								onclick={() => removeOption(option.id)}
							>
								<Trash2Icon />
							</Button>
						</div>
					{/each}
				</div>
				<Button
					type="button"
					variant="outline"
					size="sm"
					class="w-fit"
					disabled={lock('options')}
					onclick={addOption}
				>
					<PlusIcon data-icon="inline-start" />
					{m.conversation_admin_flow_add_option()}
				</Button>
			</fieldset>
			<label
				class="flex items-center justify-between gap-4 rounded-xl border bg-muted/20 p-4 transition-colors {lock(
					'other'
				)
					? 'cursor-not-allowed opacity-80'
					: 'cursor-pointer hover:bg-muted/35'}"
			>
				<span>
					<span class="block text-sm font-medium">{m.conversation_admin_flow_other_enabled()}</span>
					<span class="mt-1 block text-xs leading-5 text-muted-foreground"
						>{m.conversation_admin_flow_other_enabled_help()}</span
					>
				</span>
				<span class="relative shrink-0">
					<input
						type="checkbox"
						name="otherEnabled"
						bind:checked={otherEnabled}
						disabled={lock('other')}
						class="peer sr-only"
					/>
					{#if lock('other') && otherEnabled}
						<input type="hidden" name="otherEnabled" value="on" />
					{/if}
					<span
						class="block h-6 w-11 rounded-full bg-input transition-colors peer-checked:bg-foreground peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50"
					></span>
					<span
						class="pointer-events-none absolute top-0.5 left-0.5 size-5 rounded-full bg-background shadow-sm transition-transform peer-checked:translate-x-5"
					></span>
				</span>
			</label>
			{#if otherEnabled}
				<div class="grid gap-4 rounded-xl border bg-muted/10 p-4 sm:grid-cols-2">
					<label class="grid gap-1.5 text-sm font-medium">
						{m.conversation_admin_flow_other_label()}
						<Input
							name="otherLabel"
							bind:value={otherLabel}
							readonly={lock('other')}
							class={lock('other') ? lockedFieldClass : undefined}
							required
						/>
					</label>
					<label class="grid gap-1.5 text-sm font-medium">
						{m.conversation_admin_flow_other_placeholder()}
						<Input
							name="otherPlaceholder"
							bind:value={otherPlaceholder}
							readonly={lock('other')}
							class={lock('other') ? lockedFieldClass : undefined}
						/>
					</label>
					<label class="grid gap-1.5 text-sm font-medium sm:col-span-2">
						{m.conversation_admin_flow_other_maximum_length()}
						<Input
							name="otherMaxLength"
							type="number"
							min="1"
							max="10000"
							bind:value={otherMaxLength}
							readonly={lock('other')}
							class={lock('other') ? lockedFieldClass : undefined}
							required
						/>
					</label>
				</div>
			{/if}
			{#if kind === 'multiple-select'}
				<label class="grid gap-1.5 text-sm font-medium">
					{m.conversation_admin_flow_maximum_selections()}
					<Input
						name="maxSelections"
						type="number"
						min="1"
						max={selectOptions.length + (otherEnabled ? 1 : 0)}
						bind:value={maxSelections}
						readonly={lock('maxSelections')}
						class={lock('maxSelections') ? lockedFieldClass : undefined}
						required
					/>
				</label>
			{/if}
			{@render requiredToggle(m.conversation_admin_flow_required_selection_description())}
		{:else if kind === 'short-text' || kind === 'long-text' || kind === 'email'}
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_question_label()}
				<Textarea name="prompt" rows={3} bind:value={prompt} required />
			</label>
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_field_label()}
				<Input name="label" bind:value={label} required={kind !== 'email'} />
			</label>
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_placeholder_label()}
				<Input name="placeholder" bind:value={placeholder} />
			</label>
			{#if kind !== 'email'}
				<label class="grid gap-1.5 text-sm font-medium">
					{m.conversation_admin_flow_maximum_length()}
					<Input
						name="maxLength"
						type="number"
						min="1"
						bind:value={maxLength}
						readonly={lock('maxLength')}
						class={lock('maxLength') ? lockedFieldClass : undefined}
						required
					/>
				</label>
			{/if}
			{@render requiredToggle(m.conversation_admin_flow_required_answer_description())}
		{:else if kind === 'rating'}
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_question_label()}
				<Textarea name="prompt" rows={3} bind:value={prompt} required />
			</label>
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_rating_type_label()}
				<select
					name="ratingType"
					class="h-9 rounded-md border border-input bg-background px-3 text-sm {lock('ratingType')
						? lockedFieldClass
						: ''}"
					disabled={lock('ratingType')}
				>
					<option value="stars" selected>{m.conversation_admin_flow_rating_type_stars()}</option>
				</select>
				{#if lock('ratingType')}
					<input type="hidden" name="ratingType" value="stars" />
				{/if}
			</label>
			<input type="hidden" name="min" value="0" />
			<input type="hidden" name="max" value="5" />
			<p class="rounded-lg border bg-muted/20 p-4 text-sm text-muted-foreground">
				{m.conversation_admin_flow_rating_scale_note()}
			</p>
			{@render requiredToggle(m.conversation_admin_flow_required_selection_description())}
		{:else if kind === 'consent'}
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_prompt_label()}
				<Input
					name="prompt"
					bind:value={prompt}
					readonly={lock('prompt')}
					class={lock('prompt') ? lockedFieldClass : undefined}
					required
				/>
			</label>
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_consent_description_label()}
				<Textarea
					name="description"
					rows={6}
					bind:value={description}
					readonly={lock('description')}
					class={lock('description') ? lockedFieldClass : undefined}
					required
				/>
			</label>
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_checkbox_wording()}
				<Input
					name="consentLabel"
					bind:value={consentLabel}
					readonly={lock('consentLabel')}
					class={lock('consentLabel') ? lockedFieldClass : undefined}
					required
				/>
			</label>
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_admin_flow_additional_help_text()}
				<Input name="helpText" bind:value={helpText} />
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

	<section class="rounded-xl border bg-muted/20 p-5 xl:col-span-2">
		<h4 class="font-semibold">{m.conversation_admin_flow_preview_title()}</h4>
		<p class="mt-1 text-sm text-muted-foreground">
			{m.conversation_admin_flow_preview_description()}
		</p>
		<div class="mt-5 grid w-full justify-items-center">
			{#if previewCard}
				<div class="w-full min-w-0 max-w-[600px]">
					<ConversationCardRenderer
						card={previewCard}
						progress={previewProgress}
						clusterResult={previewClusterResult}
						disabled
					/>
				</div>
			{:else}
				<p class="rounded-xl border border-dashed px-4 py-10 text-sm text-muted-foreground">
					{m.conversation_admin_flow_preview_empty()}
				</p>
			{/if}
		</div>
	</section>
</form>
