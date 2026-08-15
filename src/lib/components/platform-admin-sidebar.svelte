<script lang="ts">
	import { resolve } from '$app/paths';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
	import Building2Icon from '@lucide/svelte/icons/building-2';
	import ClipboardListIcon from '@lucide/svelte/icons/clipboard-list';
	import LayoutDashboardIcon from '@lucide/svelte/icons/layout-dashboard';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import UsersIcon from '@lucide/svelte/icons/users';

	let {
		currentPath,
		currentUser
	}: {
		currentPath: string;
		currentUser: { name: string; email: string };
	} = $props();

	const navigation = [
		{ href: '/admin', label: 'Overview', icon: LayoutDashboardIcon, exact: true },
		{ href: '/admin/users', label: 'Users', icon: UsersIcon, exact: false },
		{
			href: '/admin/applications',
			label: 'Applications',
			icon: ClipboardListIcon,
			exact: false
		},
		{
			href: '/admin/organizations',
			label: 'Organizations',
			icon: Building2Icon,
			exact: false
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
				<Sidebar.MenuButton size="lg" tooltipContent="Juno platform administration">
					{#snippet child({ props })}
						<a href={resolve('/admin')} {...props}>
							<span
								class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
							>
								<ShieldCheckIcon />
							</span>
							<span class="grid flex-1 text-left text-sm leading-tight">
								<span class="truncate font-semibold">Juno</span>
								<span class="truncate text-xs">Platform administration</span>
							</span>
						</a>
					{/snippet}
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	</Sidebar.Header>

	<Sidebar.Content>
		<Sidebar.Group>
			<Sidebar.GroupLabel>Manage</Sidebar.GroupLabel>
			<Sidebar.GroupContent>
				<Sidebar.Menu>
					{#each navigation as item (item.href)}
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
					{/each}
				</Sidebar.Menu>
			</Sidebar.GroupContent>
		</Sidebar.Group>
	</Sidebar.Content>

	<Sidebar.Footer>
		<Sidebar.Menu>
			<Sidebar.MenuItem>
				<Sidebar.MenuButton size="lg" tooltipContent={currentUser.name}>
					<span
						class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-accent text-xs font-semibold text-sidebar-accent-foreground"
					>
						{initials}
					</span>
					<span class="grid flex-1 text-left text-sm leading-tight">
						<span class="truncate font-medium">{currentUser.name}</span>
						<span class="truncate text-xs text-sidebar-foreground/70">{currentUser.email}</span>
					</span>
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	</Sidebar.Footer>
	<Sidebar.Rail />
</Sidebar.Root>
