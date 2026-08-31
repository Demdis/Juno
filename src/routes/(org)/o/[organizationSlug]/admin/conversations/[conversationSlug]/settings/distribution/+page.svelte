<script lang="ts">
	import * as Alert from '$lib/components/ui/alert';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import * as m from '$lib/paraglide/messages';
	import { Textarea } from '$lib/components/ui/textarea';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	const copy = async (text: string) => navigator.clipboard.writeText(text);
	const statusLabel = (status: string) =>
		status === 'active'
			? m.conversation_embed_status_active()
			: m.conversation_embed_status_disabled();
</script>

<svelte:head>
	<title
		>{m.conversation_embed_distribution_page_title({
			conversation: data.conversation.title
		})}</title
	>
</svelte:head>

<div class="py-8">
	<header>
		<p class="text-sm font-medium text-muted-foreground">
			{m.conversation_embed_conversation_settings()}
		</p>
		<h2 class="mt-1 text-2xl font-semibold">{m.conversation_embed_distribution_title()}</h2>
		<p class="mt-2 max-w-3xl text-sm text-muted-foreground">
			{m.conversation_embed_distribution_description()}
		</p>
	</header>

	{#if form?.error}
		<Alert.Root variant="destructive" class="mt-6"
			><Alert.Title>{m.conversation_embed_placement_save_error_title()}</Alert.Title
			><Alert.Description
				>{form.error === 'stale'
					? m.conversation_embed_placement_error_stale()
					: form.error === 'invalid-origin-policy'
						? m.conversation_embed_placement_error_invalid_origin_policy()
						: form.error === 'not-public'
							? m.conversation_embed_placement_error_not_public()
							: form.error === 'authentication-required'
								? m.conversation_embed_placement_error_authentication_required()
								: form.error === 'host-not-found'
									? m.conversation_embed_placement_error_host_not_found()
									: form.error === 'source-not-found'
										? m.conversation_embed_placement_error_source_not_found()
										: m.conversation_embed_placement_error_invalid()}</Alert.Description
			></Alert.Root
		>
	{:else if data.notice}<p class="mt-6 rounded-lg border bg-muted/40 p-3 text-sm" role="status">
			{m.conversation_embed_distribution_saved()}
		</p>{/if}

	{#if !data.policy || data.policy.mode === 'disabled'}
		<Alert.Root variant="destructive" class="mt-6"
			><Alert.Title>{m.conversation_embed_embedding_disabled_title()}</Alert.Title
			><Alert.Description>{m.conversation_embed_embedding_disabled_description()}</Alert.Description
			></Alert.Root
		>
	{:else if data.policy.mode === 'anywhere'}
		<Alert.Root class="mt-6"
			><Alert.Title>{m.conversation_embed_embedding_anywhere_title()}</Alert.Title
			><Alert.Description>{m.conversation_embed_embedding_anywhere_description()}</Alert.Description
			></Alert.Root
		>
	{:else if data.policy.originRules.some((rule) => rule.includes('*'))}
		<Alert.Root class="mt-6"
			><Alert.Title>{m.conversation_embed_embedding_wildcards_title()}</Alert.Title
			><Alert.Description
				>{m.conversation_embed_embedding_wildcards_description()}</Alert.Description
			></Alert.Root
		>
	{/if}

	<section class="mt-8">
		<h3 class="text-xl font-semibold">{m.conversation_embed_placements_title()}</h3>
		<div class="mt-5 grid gap-6">
			{#each data.placements as placement (placement.id)}
				<article class="rounded-xl border bg-card p-5 shadow-sm">
					<div class="flex flex-wrap items-center justify-between gap-3">
						<div>
							<h4 class="font-semibold">{placement.name}</h4>
							<code class="text-xs text-muted-foreground">{placement.locator}</code>
						</div>
						<Badge variant={placement.status === 'active' ? 'default' : 'secondary'}
							>{statusLabel(placement.status)}</Badge
						>
					</div>
					<div class="mt-4 grid gap-2 rounded-lg bg-muted/40 p-4 text-xs sm:grid-cols-2">
						<p>
							<strong>{m.conversation_embed_organization_origin_label()}</strong>
							<code>{placement.origins.organization}</code>
						</p>
						<p>
							<strong>{m.conversation_embed_trusted_host_origin_label()}</strong>
							<code>{placement.origins.host}</code>
						</p>
						<p>
							<strong>{m.conversation_embed_placement_origin_label()}</strong>
							<code>{placement.origins.placement}</code>
						</p>
						<p>
							<strong>{m.conversation_embed_effective_origin_label()}</strong>
							<code>{placement.origins.effective}</code>
						</p>
						<p class="sm:col-span-2">
							<strong>{m.conversation_embed_host_identity_label()}</strong>
							{placement.origins.hostIdentityEligibleOrigins.length
								? m.conversation_embed_host_identity_eligible({
										origins: placement.origins.hostIdentityEligibleOrigins.join(', ')
									})
								: m.conversation_embed_host_identity_ineligible()}
						</p>
					</div>
					<div class="mt-4 flex gap-2">
						<Input
							readonly
							value={placement.markup}
							aria-label={m.conversation_embed_loader_markup_aria({ placement: placement.name })}
							class="font-mono text-xs"
						/><Button type="button" variant="outline" onclick={() => copy(placement.markup)}
							>{m.conversation_embed_copy_loader()}</Button
						>
					</div>
					<details class="mt-5">
						<summary class="cursor-pointer text-sm font-medium">
							{m.conversation_embed_edit_placement()}
						</summary>
						<form method="POST" action="?/update" class="mt-4 grid gap-4 sm:grid-cols-2">
							<input type="hidden" name="placementId" value={placement.id} /><input
								type="hidden"
								name="expectedUpdatedAt"
								value={placement.updatedAt}
							/>
							<div class="grid gap-2">
								<Label for={`name-${placement.id}`}>{m.conversation_embed_name_label()}</Label
								><Input
									id={`name-${placement.id}`}
									name="name"
									value={placement.name}
									required
									maxlength={200}
								/>
							</div>
							<div class="grid gap-2">
								<Label for={`host-${placement.id}`}
									>{m.conversation_embed_trusted_host_optional_label()}</Label
								><select
									id={`host-${placement.id}`}
									name="hostId"
									value={placement.hostId ?? ''}
									class="h-9 rounded-md border bg-background px-3 text-sm"
									><option value="">{m.conversation_embed_no_trusted_host()}</option
									>{#each data.hosts as host (host.id)}<option value={host.id}
											>{m.conversation_embed_host_option({
												host: host.name,
												status: statusLabel(host.status)
											})}</option
										>{/each}</select
								>
							</div>
							<label class="flex items-center gap-2 text-sm sm:col-span-2"
								><input
									type="checkbox"
									name="narrowOrigins"
									value="yes"
									checked={placement.originRules !== null}
								/>
								{m.conversation_embed_narrow_existing_origins()}</label
							>
							<div class="grid gap-2 sm:col-span-2">
								<Label for={`rules-${placement.id}`}
									>{m.conversation_embed_narrowing_origin_rules_label()}</Label
								><Textarea
									id={`rules-${placement.id}`}
									name="originRules"
									rows={3}
									value={placement.originRules?.join('\n') ?? ''}
								/>
							</div>
							<div class="grid gap-2">
								<Label for={`source-${placement.id}`}
									>{m.conversation_embed_fixed_source_optional_label()}</Label
								><select
									id={`source-${placement.id}`}
									name="sourceId"
									value={placement.sourceId ?? ''}
									class="h-9 rounded-md border bg-background px-3 text-sm"
									><option value="">{m.conversation_embed_no_source()}</option
									>{#each data.sources as source (source.id)}<option value={source.id}
											>{m.conversation_embed_source_option({
												source: source.name,
												status: statusLabel(source.status)
											})}</option
										>{/each}</select
								>
							</div>
							<div class="grid gap-2">
								<Label for={`channel-${placement.id}`}
									>{m.conversation_embed_fixed_channel_optional_label()}</Label
								><Input
									id={`channel-${placement.id}`}
									name="channel"
									value={placement.channel ?? ''}
									maxlength={200}
								/>
							</div>
							<div>
								<Button type="submit" size="sm">{m.conversation_embed_save_placement()}</Button>
							</div>
						</form>
					</details>
					<div class="mt-4 flex flex-wrap gap-2">
						<form method="POST" action="?/setStatus">
							<input type="hidden" name="placementId" value={placement.id} /><input
								type="hidden"
								name="expectedUpdatedAt"
								value={placement.updatedAt}
							/><input
								type="hidden"
								name="status"
								value={placement.status === 'active' ? 'disabled' : 'active'}
							/><Button size="sm" variant="outline" type="submit"
								>{placement.status === 'active'
									? m.conversation_embed_disable_placement()
									: m.conversation_embed_enable_placement()}</Button
							>
						</form>
						<form method="POST" action="?/rotate">
							<input type="hidden" name="placementId" value={placement.id} /><input
								type="hidden"
								name="expectedUpdatedAt"
								value={placement.updatedAt}
							/><Button size="sm" variant="destructive" type="submit"
								>{m.conversation_embed_rotate_locator()}</Button
							>
						</form>
					</div>
				</article>
			{:else}<p class="rounded-xl border p-8 text-center text-sm text-muted-foreground">
					{m.conversation_embed_no_placements()}
				</p>{/each}
		</div>
	</section>

	<section class="mt-8 rounded-xl border bg-card p-6 shadow-sm">
		<h3 class="text-xl font-semibold">{m.conversation_embed_create_placement_title()}</h3>
		<form method="POST" action="?/create" class="mt-5 grid gap-4 sm:grid-cols-2">
			<div class="grid gap-2">
				<Label for="new-name">{m.conversation_embed_name_label()}</Label><Input
					id="new-name"
					name="name"
					required
					maxlength={200}
					placeholder={m.conversation_embed_placement_name_placeholder()}
				/>
			</div>
			<div class="grid gap-2">
				<Label for="new-host">{m.conversation_embed_trusted_host_optional_label()}</Label><select
					id="new-host"
					name="hostId"
					class="h-9 rounded-md border bg-background px-3 text-sm"
					><option value="">{m.conversation_embed_no_trusted_host()}</option>
					>{#each data.hosts.filter((host) => host.status === 'active') as host (host.id)}<option
							value={host.id}>{host.name}</option
						>{/each}</select
				>
			</div>
			<label class="flex items-center gap-2 text-sm sm:col-span-2"
				><input type="checkbox" name="narrowOrigins" value="yes" />
				{m.conversation_embed_narrow_new_origins()}</label
			>
			<div class="grid gap-2 sm:col-span-2">
				<Label for="new-rules">{m.conversation_embed_narrowing_origin_rules_label()}</Label
				><Textarea id="new-rules" name="originRules" rows={3} />
			</div>
			<div class="grid gap-2">
				<Label for="new-source">{m.conversation_embed_fixed_source_optional_label()}</Label><select
					id="new-source"
					name="sourceId"
					class="h-9 rounded-md border bg-background px-3 text-sm"
					><option value="">{m.conversation_embed_no_source()}</option>
					>{#each data.sources.filter((source) => source.status === 'active') as source (source.id)}<option
							value={source.id}>{source.name}</option
						>{/each}</select
				>
			</div>
			<div class="grid gap-2">
				<Label for="new-channel">{m.conversation_embed_fixed_channel_optional_label()}</Label><Input
					id="new-channel"
					name="channel"
					maxlength={200}
				/>
			</div>
			<div><Button type="submit">{m.conversation_embed_create_placement()}</Button></div>
		</form>
	</section>
</div>
