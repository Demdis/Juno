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
	const policyOriginExample = 'https://example.org\nhttps://*.partner.example.org';
	const hostOriginExample = 'https://www.example.org\nhttps://app.example.org';
</script>

<svelte:head>
	<title
		>{m.conversation_embed_organization_page_title({ organization: data.organization.name })}</title
	>
</svelte:head>

<div class="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">
			{m.conversation_embed_organization_settings()}
		</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">
			{m.conversation_embed_organization_title()}
		</h1>
		<p class="mt-2 max-w-3xl text-sm text-muted-foreground">
			{m.conversation_embed_organization_description()}
		</p>
	</header>

	{#if form?.error}
		<Alert.Root variant="destructive" class="mt-6"
			><Alert.Title>{m.conversation_embed_settings_save_error_title()}</Alert.Title
			><Alert.Description
				>{form.error === 'stale'
					? m.conversation_embed_settings_error_stale()
					: form.error === 'invalid-origin-policy'
						? m.conversation_embed_settings_error_invalid_origin_policy()
						: form.error === 'conflict'
							? m.conversation_embed_settings_error_conflict()
							: m.conversation_embed_settings_error_invalid()}</Alert.Description
			></Alert.Root
		>
	{:else if data.notice}
		<p class="mt-6 rounded-lg border bg-muted/40 p-3 text-sm" role="status">
			{m.conversation_embed_settings_saved()}
		</p>
	{/if}

	<Alert.Root class="mt-8">
		<Alert.Title>{m.conversation_embed_security_title()}</Alert.Title>
		<Alert.Description>{m.conversation_embed_security_description()}</Alert.Description>
	</Alert.Root>

	<section class="mt-8 rounded-xl border bg-card p-6 shadow-sm">
		<h2 class="text-xl font-semibold">{m.conversation_embed_organization_policy_title()}</h2>
		<form method="POST" action="?/updatePolicy" class="mt-5 grid gap-4">
			<input type="hidden" name="expectedUpdatedAt" value={data.policy?.updatedAt ?? ''} />
			<div class="grid gap-2">
				<Label for="policy-mode">{m.conversation_embed_policy_label()}</Label>
				<select
					id="policy-mode"
					name="mode"
					value={data.policy?.mode ?? 'disabled'}
					class="h-9 rounded-md border bg-background px-3 text-sm"
				>
					<option value="disabled">{m.conversation_embed_policy_disabled()}</option><option
						value="allowlist">{m.conversation_embed_policy_allowlisted()}</option
					><option value="anywhere">{m.conversation_embed_policy_anywhere()}</option>
				</select>
			</div>
			<div class="grid gap-2">
				<Label for="policy-origins">{m.conversation_embed_allowed_origin_rules_label()}</Label>
				<Textarea
					id="policy-origins"
					name="originRules"
					rows={6}
					value={data.policy?.originRules.join('\n') ?? ''}
					placeholder={policyOriginExample}
				/>
				<p class="text-xs text-muted-foreground">
					{m.conversation_embed_allowed_origin_rules_hint()}
				</p>
			</div>
			<div><Button type="submit">{m.conversation_embed_save_policy()}</Button></div>
		</form>
	</section>

	<section class="mt-8">
		<h2 class="text-xl font-semibold">{m.conversation_embed_trusted_hosts_title()}</h2>
		<p class="mt-1 text-sm text-muted-foreground">
			{m.conversation_embed_trusted_hosts_description()}
		</p>
		<div class="mt-5 grid gap-5">
			{#each data.hosts as host (host.id)}
				<article class="rounded-xl border bg-card p-5 shadow-sm">
					<div class="flex items-center justify-between gap-3">
						<h3 class="font-semibold">{host.name}</h3>
						<Badge variant={host.status === 'active' ? 'default' : 'secondary'}
							>{host.status === 'active'
								? m.conversation_embed_status_active()
								: m.conversation_embed_status_disabled()}</Badge
						>
					</div>
					<form method="POST" action="?/updateHost" class="mt-4 grid gap-3 sm:grid-cols-2">
						<input type="hidden" name="hostId" value={host.id} /><input
							type="hidden"
							name="expectedUpdatedAt"
							value={host.updatedAt}
						/><input type="hidden" name="status" value={host.status} />
						<div class="grid gap-2">
							<Label for={`host-name-${host.id}`}>{m.conversation_embed_name_label()}</Label><Input
								id={`host-name-${host.id}`}
								name="name"
								value={host.name}
								required
								maxlength={200}
							/>
						</div>
						<div class="grid gap-2">
							<Label for={`identity-${host.id}`}>{m.conversation_embed_identity_mode_label()}</Label
							><select
								id={`identity-${host.id}`}
								name="identityMode"
								value={host.identityMode}
								class="h-9 rounded-md border bg-background px-3 text-sm"
								><option value="juno_anonymous"
									>{m.conversation_embed_identity_juno_anonymous()}</option
								><option value="host_provided"
									>{m.conversation_embed_identity_host_provided()}</option
								></select
							>
						</div>
						<div class="grid gap-2 sm:col-span-2">
							<Label for={`origins-${host.id}`}>{m.conversation_embed_exact_origins_label()}</Label
							><Textarea
								id={`origins-${host.id}`}
								name="exactOrigins"
								rows={4}
								value={host.exactOrigins.join('\n')}
								required
							/>
						</div>
						<div><Button type="submit" size="sm">{m.conversation_embed_save_host()}</Button></div>
					</form>
					<form method="POST" action="?/setHostStatus" class="mt-3">
						<input type="hidden" name="hostId" value={host.id} /><input
							type="hidden"
							name="expectedUpdatedAt"
							value={host.updatedAt}
						/><input
							type="hidden"
							name="status"
							value={host.status === 'active' ? 'disabled' : 'active'}
						/><Button type="submit" size="sm" variant="outline"
							>{host.status === 'active'
								? m.conversation_embed_disable_host()
								: m.conversation_embed_enable_host()}</Button
						>
					</form>
				</article>
			{/each}
		</div>
	</section>

	<section class="mt-8 rounded-xl border bg-card p-6 shadow-sm">
		<h2 class="text-xl font-semibold">{m.conversation_embed_create_trusted_host_title()}</h2>
		<form method="POST" action="?/createHost" class="mt-5 grid gap-4 sm:grid-cols-2">
			<div class="grid gap-2">
				<Label for="new-host-name">{m.conversation_embed_name_label()}</Label><Input
					id="new-host-name"
					name="name"
					required
					maxlength={200}
				/>
			</div>
			<div class="grid gap-2">
				<Label for="new-identity">{m.conversation_embed_identity_mode_label()}</Label><select
					id="new-identity"
					name="identityMode"
					class="h-9 rounded-md border bg-background px-3 text-sm"
					><option value="juno_anonymous">{m.conversation_embed_identity_juno_anonymous()}</option
					><option value="host_provided">{m.conversation_embed_identity_host_provided()}</option
					></select
				>
			</div>
			<div class="grid gap-2 sm:col-span-2">
				<Label for="new-origins">{m.conversation_embed_exact_origins_label()}</Label><Textarea
					id="new-origins"
					name="exactOrigins"
					rows={4}
					placeholder={hostOriginExample}
					required
				/>
			</div>
			<div><Button type="submit">{m.conversation_embed_create_host()}</Button></div>
		</form>
	</section>
</div>
