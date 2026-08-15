<!-- Adapted from the official shadcn-svelte sidebar-07 block. -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import * as Avatar from '$lib/components/ui/avatar';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import Building2Icon from '@lucide/svelte/icons/building-2';
	import ClipboardListIcon from '@lucide/svelte/icons/clipboard-list';
	import PlusCircleIcon from '@lucide/svelte/icons/plus-circle';
	import UserRoundIcon from '@lucide/svelte/icons/user-round';

	let {
		currentPath,
		currentUser,
		canCreateOrganizationApplication
	}: {
		currentPath: string;
		currentUser: { name: string; email: string };
		canCreateOrganizationApplication: boolean;
	} = $props();

	const navigation = [
		{ href: '/account', label: 'Overview', icon: UserRoundIcon, exact: true },
		{
			href: '/account/organizations/new',
			label: 'Create organization',
			icon: PlusCircleIcon,
			exact: false,
			requiresOrganizationApplicationCapability: true
		},
		{
			href: '/account/organization-applications',
			label: 'Applications',
			icon: ClipboardListIcon,
			exact: false,
			requiresOrganizationApplicationCapability: true
		}
	] as const;

	const isActive = (item: (typeof navigation)[number]) =>
		item.exact ? currentPath === item.href : currentPath.startsWith(item.href);
	const initials = $derived(
		currentUser.name
			.split(/\s+/)
			.slice(0, 2)
			.map((part) => part[0])
			.join('')
			.toUpperCase()
	);
</script>

<Sidebar.Root collapsible="icon" variant="inset">
	<Sidebar.Header>
		<Sidebar.Menu>
			<Sidebar.MenuItem>
				<Sidebar.MenuButton size="lg" tooltipContent="Juno account">
					{#snippet child({ props })}
						<a href={resolve('/account')} {...props}>
							<span
								class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
							>
								<Building2Icon />
							</span>
							<span class="grid flex-1 text-left text-sm leading-tight">
								<span class="truncate font-semibold">Juno</span>
								<span class="truncate text-xs">Account</span>
							</span>
						</a>
					{/snippet}
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	</Sidebar.Header>

	<Sidebar.Content>
		<Sidebar.Group>
			<Sidebar.GroupLabel>Account</Sidebar.GroupLabel>
			<Sidebar.GroupContent>
				<Sidebar.Menu>
					{#each navigation as item (item.href)}
						{#if !('requiresOrganizationApplicationCapability' in item) || canCreateOrganizationApplication}
							<Sidebar.MenuItem>
								<Sidebar.MenuButton isActive={isActive(item)} tooltipContent={item.label}>
									{#snippet child({ props })}
										<a href={resolve(item.href)} {...props}>
											<item.icon />
											<span>{item.label}</span>
										</a>
									{/snippet}
								</Sidebar.MenuButton>
							</Sidebar.MenuItem>
						{/if}
					{/each}
				</Sidebar.Menu>
			</Sidebar.GroupContent>
		</Sidebar.Group>
	</Sidebar.Content>

	<Sidebar.Footer>
		<Sidebar.Menu>
			<Sidebar.MenuItem>
				<Sidebar.MenuButton size="lg" tooltipContent={currentUser.name}>
					<Avatar.Root class="size-8 rounded-lg">
						<Avatar.Fallback class="rounded-lg">{initials}</Avatar.Fallback>
					</Avatar.Root>
					<span class="grid flex-1 text-left text-sm leading-tight">
						<span class="truncate font-medium">{currentUser.name}</span>
						<span class="truncate text-xs">{currentUser.email}</span>
					</span>
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	</Sidebar.Footer>
	<Sidebar.Rail />
</Sidebar.Root>
