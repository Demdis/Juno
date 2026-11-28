<!-- Adapted from the official shadcn-svelte sidebar-07 block. -->
<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import { resolve } from '$app/paths';
	import SidebarUserMenu from '$lib/components/sidebar-user-menu.svelte';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import Building2Icon from '@lucide/svelte/icons/building-2';
	import ClipboardListIcon from '@lucide/svelte/icons/clipboard-list';
	import SettingsIcon from '@lucide/svelte/icons/settings';
	import UserRoundIcon from '@lucide/svelte/icons/user-round';

	let {
		currentPath,
		currentUser,
		canCreateOrganizationApplication,
		isPlatformAdministrator,
		hasOrganizations,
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
		canCreateOrganizationApplication: boolean;
		isPlatformAdministrator: boolean;
		hasOrganizations: boolean;
		organizations: Array<{ id: string; name: string; destination: string | null }>;
	} = $props();

	const navigation = $derived([
		{ href: '/account', label: m.account_overview_title(), icon: UserRoundIcon, exact: true },
		{
			href: '/account/settings',
			label: m.account_nav_settings(),
			icon: SettingsIcon,
			exact: false
		},
		{
			href: '/account/organization-applications',
			label: m.account_nav_applications(),
			icon: ClipboardListIcon,
			exact: false,
			requiresOrganizationApplicationCapability: true
		}
	] as const);

	const isActive = (item: (typeof navigation)[number]) =>
		item.exact
			? currentPath === item.href
			: currentPath.startsWith(item.href) ||
				(item.href === '/account/organization-applications' &&
					currentPath.startsWith('/account/organizations/new'));
</script>

<Sidebar.Root collapsible="icon" variant="inset">
	<Sidebar.Header>
		<Sidebar.Menu>
			<Sidebar.MenuItem>
				<Sidebar.MenuButton size="lg" tooltipContent={m.account_sidebar_tooltip()}>
					{#snippet child({ props })}
						<a href={resolve('/account')} {...props}>
							<span
								class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
							>
								<Building2Icon />
							</span>
							<span class="grid flex-1 text-left text-sm leading-tight">
								<span class="truncate font-semibold">Juno</span>
								<span class="truncate text-xs">{m.account_sidebar_menu_account()}</span>
							</span>
						</a>
					{/snippet}
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	</Sidebar.Header>

	<Sidebar.Content>
		<Sidebar.Group>
			<Sidebar.GroupLabel>{m.account_sidebar_menu_account()}</Sidebar.GroupLabel>
			<Sidebar.GroupContent>
				<Sidebar.Menu>
					{#each navigation as item (item.href)}
						{#if !('requiresOrganizationApplicationCapability' in item) || canCreateOrganizationApplication}
							<Sidebar.MenuItem>
								<Sidebar.MenuButton
									isActive={isActive(item)}
									tooltipContent={item.label}
									class={item.href === '/account/organization-applications' && !hasOrganizations
										? 'bg-sidebar-primary font-semibold text-sidebar-primary-foreground hover:bg-sidebar-primary/90 hover:text-sidebar-primary-foreground data-active:bg-sidebar-primary data-active:text-sidebar-primary-foreground'
										: undefined}
								>
									{#snippet child({ props })}
										<a
											href={resolve(item.href)}
											aria-current={isActive(item) ? 'page' : undefined}
											{...props}
										>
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
		<SidebarUserMenu
			accountHref="/account"
			platformAdminHref={isPlatformAdministrator ? '/admin/organizations' : undefined}
			{currentUser}
			organizations={organizations.map((organization) => ({
				id: organization.id,
				name: organization.name,
				href: organization.destination as `/o/${string}/admin` | `/o/${string}/admin/conversations`
			}))}
		/>
	</Sidebar.Footer>
	<Sidebar.Rail aria-label={m.account_toggle_sidebar()} title={m.account_toggle_sidebar()} />
</Sidebar.Root>
