<!-- Adapted from the official shadcn-svelte sidebar-07 block. -->
<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import { resolve } from '$app/paths';
	import SidebarUserMenu from '$lib/components/sidebar-user-menu.svelte';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import Building2Icon from '@lucide/svelte/icons/building-2';
	import ClipboardListIcon from '@lucide/svelte/icons/clipboard-list';
	import PlusCircleIcon from '@lucide/svelte/icons/plus-circle';
	import SettingsIcon from '@lucide/svelte/icons/settings';
	import UserRoundIcon from '@lucide/svelte/icons/user-round';

	let {
		currentPath,
		currentUser,
		canCreateOrganizationApplication,
		isPlatformAdministrator,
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
		organizations: Array<{ id: string; name: string; slug: string }>;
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
			href: '/account/organizations/new',
			label: m.account_nav_create_organization(),
			icon: PlusCircleIcon,
			exact: false,
			requiresOrganizationApplicationCapability: true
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
		item.exact ? currentPath === item.href : currentPath.startsWith(item.href);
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
		<SidebarUserMenu
			accountHref="/account"
			platformAdminHref={isPlatformAdministrator ? '/admin/organizations' : undefined}
			{currentUser}
			organizations={organizations.map((organization) => ({
				id: organization.id,
				name: organization.name,
				href: `/o/${organization.slug}/admin` as `/o/${string}/admin`
			}))}
		/>
	</Sidebar.Footer>
	<Sidebar.Rail aria-label={m.account_toggle_sidebar()} title={m.account_toggle_sidebar()} />
</Sidebar.Root>
