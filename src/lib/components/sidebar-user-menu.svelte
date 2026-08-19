<script lang="ts">
	import { resolve } from '$app/paths';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import { resolveAvatarSeed } from '$lib/avatar/seed';
	import UserAvatar from '$lib/components/user-avatar.svelte';
	import * as m from '$lib/paraglide/messages';
	import Building2Icon from '@lucide/svelte/icons/building-2';
	import ChevronsUpDownIcon from '@lucide/svelte/icons/chevrons-up-down';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import UserRoundIcon from '@lucide/svelte/icons/user-round';

	let {
		currentUser,
		accountHref,
		platformAdminHref,
		organizations = []
	}: {
		currentUser: {
			id: string;
			name: string;
			email: string;
			image: string | null;
			avatarSeed: string | null;
		};
		accountHref: '/account';
		platformAdminHref?: '/admin/organizations';
		organizations?: Array<{ id: string; name: string; href: `/o/${string}/admin` }>;
	} = $props();
</script>

<Sidebar.Menu>
	<Sidebar.MenuItem>
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Sidebar.MenuButton
						{...props}
						size="lg"
						class="group-data-[collapsible=icon]:size-12!"
						tooltipContent={currentUser.name}
					>
						<UserAvatar
							seed={resolveAvatarSeed(currentUser)}
							image={currentUser.image}
							class="size-10"
						/>
						<span class="grid flex-1 text-left text-sm leading-tight">
							<span class="truncate font-medium">{currentUser.name}</span>
							<span class="truncate text-xs text-sidebar-foreground/70">{currentUser.email}</span>
						</span>
						<ChevronsUpDownIcon class="ml-auto size-4" />
					</Sidebar.MenuButton>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content class="min-w-56 rounded-lg" align="end" side="top" sideOffset={8}>
				<DropdownMenu.Label class="text-xs text-muted-foreground">
					{currentUser.email}
				</DropdownMenu.Label>
				<DropdownMenu.Item class="gap-2 p-2">
					{#snippet child({ props })}
						<a href={resolve(accountHref)} {...props}
							><UserRoundIcon />{m.account_sidebar_menu_account()}</a
						>
					{/snippet}
				</DropdownMenu.Item>

				{#if platformAdminHref || organizations.length}
					<DropdownMenu.Separator />
				{/if}

				{#if platformAdminHref}
					<DropdownMenu.Item class="gap-2 p-2">
						{#snippet child({ props })}
							<a href={resolve(platformAdminHref)} {...props}>
								<ShieldCheckIcon />{m.platform_admin_title()}
							</a>
						{/snippet}
					</DropdownMenu.Item>
				{/if}

				{#if organizations.length}
					<DropdownMenu.Label class="text-xs text-muted-foreground">
						{m.organization_admin_switcher_menu_label()}
					</DropdownMenu.Label>
					{#each organizations as organization (organization.id)}
						<DropdownMenu.Item class="gap-2 p-2">
							{#snippet child({ props })}
								<a href={resolve(organization.href)} {...props}>
									<Building2Icon />
									<span class="truncate">{organization.name}</span>
								</a>
							{/snippet}
						</DropdownMenu.Item>
					{/each}
				{/if}
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</Sidebar.MenuItem>
</Sidebar.Menu>
