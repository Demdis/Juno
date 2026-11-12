<script lang="ts">
	import { resolve } from '$app/paths';
	import SidebarUserMenu from '$lib/components/sidebar-user-menu.svelte';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
	import * as m from '$lib/paraglide/messages';
	import Building2Icon from '@lucide/svelte/icons/building-2';
	import ClipboardListIcon from '@lucide/svelte/icons/clipboard-list';
	import MessageSquareWarningIcon from '@lucide/svelte/icons/message-square-warning';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import UsersIcon from '@lucide/svelte/icons/users';

	let {
		currentPath,
		currentUser,
		organizations
	}: {
		currentPath: string;
		currentUser: {
			id: string;
			name: string;
			email: string;
			image: string | null;
			avatarSeed: string | null;
		};
		organizations: Array<{ id: string; name: string; slug: string }>;
	} = $props();

	const navigation = $derived([
		{ href: '/admin/users', label: m.platform_admin_registered_users(), icon: UsersIcon },
		{
			href: '/admin/organizations',
			label: m.platform_admin_organizations(),
			icon: Building2Icon
		},
		{
			href: '/admin/applications',
			label: m.platform_admin_organization_requests(),
			icon: ClipboardListIcon
		},
		{ href: '/admin/feedback', label: m.platform_admin_feedback(), icon: MessageSquareWarningIcon }
	] as const);

	const isActive = (item: (typeof navigation)[number]) => currentPath.startsWith(item.href);
</script>

<Sidebar.Root collapsible="icon" variant="inset">
	<Sidebar.Header>
		<Sidebar.Menu>
			<Sidebar.MenuItem>
				<Sidebar.MenuButton size="lg" tooltipContent={m.platform_admin_title()}>
					{#snippet child({ props })}
						<a href={resolve('/admin/users')} {...props}>
							<span
								class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
							>
								<ShieldCheckIcon />
							</span>
							<span class="grid flex-1 text-left text-sm leading-tight">
								<span class="truncate font-semibold">Juno</span>
								<span class="truncate text-xs">{m.platform_admin_title()}</span>
							</span>
						</a>
					{/snippet}
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	</Sidebar.Header>

	<Sidebar.Content>
		<Sidebar.Group>
			<Sidebar.GroupLabel>{m.platform_admin_manage()}</Sidebar.GroupLabel>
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
		<SidebarUserMenu
			accountHref="/account"
			platformAdminHref="/admin/organizations"
			{currentUser}
			organizations={organizations.map((organization) => ({
				id: organization.id,
				name: organization.name,
				href: `/o/${organization.slug}/admin` as `/o/${string}/admin`
			}))}
		/>
	</Sidebar.Footer>
	<Sidebar.Rail />
</Sidebar.Root>
