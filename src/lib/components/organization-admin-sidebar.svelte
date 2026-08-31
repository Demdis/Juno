<script lang="ts">
	import { resolve } from '$app/paths';
	import * as Avatar from '$lib/components/ui/avatar';
	import SidebarUserMenu from '$lib/components/sidebar-user-menu.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import * as m from '$lib/paraglide/messages';
	import CheckIcon from '@lucide/svelte/icons/check';
	import ChevronsUpDownIcon from '@lucide/svelte/icons/chevrons-up-down';
	import LayoutDashboardIcon from '@lucide/svelte/icons/layout-dashboard';
	import MessagesSquareIcon from '@lucide/svelte/icons/messages-square';
	import PanelsTopLeftIcon from '@lucide/svelte/icons/panels-top-left';
	import SettingsIcon from '@lucide/svelte/icons/settings';
	import TagsIcon from '@lucide/svelte/icons/tags';
	import UsersIcon from '@lucide/svelte/icons/users';

	let {
		currentPath,
		currentUser,
		organization,
		organizations,
		isPlatformAdministrator,
		permissions
	}: {
		currentPath: string;
		currentUser: {
			id: string;
			name: string;
			email: string;
			image: string | null;
			avatarSeed: string | null;
		};
		organization: { id: string; name: string; slug: string; logo: string | null };
		organizations: Array<{
			id: string;
			name: string;
			slug: string;
			logo: string | null;
		}>;
		isPlatformAdministrator: boolean;
		permissions: {
			canReadWorkspace: boolean;
			canManageMembers: boolean;
			canUpdateOrganization: boolean;
			canReadSources: boolean;
		};
	} = $props();

	const organizationPath = $derived(
		`/o/${encodeURIComponent(organization.slug)}` as `/o/${string}`
	);
	const overviewHref = $derived(`${organizationPath}/admin` as `/o/${string}/admin`);
	const conversationsHref = $derived(
		`${organizationPath}/admin/conversations` as `/o/${string}/admin/conversations`
	);
	const membersHref = $derived(`${organizationPath}/admin/members` as `/o/${string}/admin/members`);
	const sourcesHref = $derived(`${organizationPath}/admin/sources` as `/o/${string}/admin/sources`);
	const settingsHref = $derived(
		`${organizationPath}/admin/settings` as `/o/${string}/admin/settings`
	);
	const embedsHref = $derived(
		`${organizationPath}/admin/settings/embeds` as `/o/${string}/admin/settings/embeds`
	);
	const homeHref = $derived(permissions.canReadWorkspace ? overviewHref : conversationsHref);
	const switchOrganizationAction = $derived(`${resolve(overviewHref)}?/switchOrganization`);
	const navigation = $derived([
		...(permissions.canReadWorkspace
			? [
					{
						href: overviewHref,
						label: m.organization_admin_navigation_overview(),
						icon: LayoutDashboardIcon,
						exact: true
					}
				]
			: []),
		{
			href: conversationsHref,
			label: m.organization_admin_navigation_conversations(),
			icon: MessagesSquareIcon,
			exact: false
		},
		...(permissions.canManageMembers
			? [
					{
						href: membersHref,
						label: m.organization_admin_navigation_members(),
						icon: UsersIcon,
						exact: false
					}
				]
			: []),
		...(permissions.canReadSources
			? [
					{
						href: sourcesHref,
						label: m.organization_sources_navigation(),
						icon: TagsIcon,
						exact: false
					}
				]
			: []),
		...(permissions.canUpdateOrganization
			? [
					{
						href: settingsHref,
						label: m.organization_admin_navigation_settings(),
						icon: SettingsIcon,
						exact: true
					},
					{
						href: embedsHref,
						label: m.conversation_embed_navigation_iframe(),
						icon: PanelsTopLeftIcon,
						exact: false
					}
				]
			: [])
	]);

	const isActive = (item: (typeof navigation)[number]) =>
		item.exact ? currentPath === item.href : currentPath.startsWith(item.href);
	const initialsFor = (name: string) =>
		name
			.split(/\s+/)
			.slice(0, 2)
			.map((part) => part[0])
			.join('')
			.toUpperCase();
	const organizationInitials = $derived(initialsFor(organization.name));
</script>

<Sidebar.Root collapsible="icon" variant="inset">
	<Sidebar.Header>
		<Sidebar.Menu>
			<Sidebar.MenuItem>
				{#if organizations.length > 1}
					<DropdownMenu.Root>
						<DropdownMenu.Trigger>
							{#snippet child({ props })}
								<Sidebar.MenuButton
									{...props}
									size="lg"
									tooltipContent={m.organization_admin_switcher_label()}
									aria-label={m.organization_admin_switcher_accessible_label({
										organization: organization.name
									})}
								>
									<Avatar.Root class="size-8 overflow-hidden rounded-lg">
										{#if organization.logo}
											<Avatar.Image src={organization.logo} alt="" class="rounded-lg" />
										{/if}
										<Avatar.Fallback
											class="rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
										>
											{organizationInitials || 'ORG'}
										</Avatar.Fallback>
									</Avatar.Root>
									<span class="grid flex-1 text-left text-sm leading-tight">
										<span class="truncate font-semibold">{organization.name}</span>
										<span class="truncate text-xs">{m.organization_admin_chrome_description()}</span
										>
									</span>
									<ChevronsUpDownIcon class="ml-auto" />
								</Sidebar.MenuButton>
							{/snippet}
						</DropdownMenu.Trigger>
						<DropdownMenu.Content
							class="min-w-56 rounded-lg"
							align="start"
							side="right"
							sideOffset={4}
						>
							<DropdownMenu.Label class="text-xs text-muted-foreground">
								{m.organization_admin_switcher_menu_label()}
							</DropdownMenu.Label>
							{#each organizations as option (option.id)}
								<form class="contents" method="POST" action={switchOrganizationAction}>
									<input type="hidden" name="organizationId" value={option.id} />
									<DropdownMenu.Item class="w-full gap-2 p-2">
										{#snippet child({ props })}
											<button {...props} type="submit">
												<Avatar.Root class="size-6 overflow-hidden rounded-sm">
													{#if option.logo}
														<Avatar.Image src={option.logo} alt="" class="rounded-sm" />
													{/if}
													<Avatar.Fallback class="rounded-sm text-[0.625rem] font-medium">
														{initialsFor(option.name) || 'ORG'}
													</Avatar.Fallback>
												</Avatar.Root>
												<span class="min-w-0 flex-1 truncate text-left">{option.name}</span>
												{#if option.id === organization.id}
													<CheckIcon class="ml-auto" aria-hidden="true" />
													<span class="sr-only">{m.organization_admin_switcher_current()}</span>
												{/if}
											</button>
										{/snippet}
									</DropdownMenu.Item>
								</form>
							{/each}
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				{:else}
					<Sidebar.MenuButton size="lg" tooltipContent={organization.name}>
						{#snippet child({ props })}
							<a href={resolve(homeHref)} {...props}>
								<Avatar.Root class="size-8 overflow-hidden rounded-lg">
									{#if organization.logo}
										<Avatar.Image src={organization.logo} alt="" class="rounded-lg" />
									{/if}
									<Avatar.Fallback
										class="rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
									>
										{organizationInitials || 'ORG'}
									</Avatar.Fallback>
								</Avatar.Root>
								<span class="grid flex-1 text-left text-sm leading-tight">
									<span class="truncate font-semibold">{organization.name}</span>
									<span class="truncate text-xs">{m.organization_admin_chrome_description()}</span>
								</span>
							</a>
						{/snippet}
					</Sidebar.MenuButton>
				{/if}
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	</Sidebar.Header>

	<Sidebar.Content>
		<Sidebar.Group>
			<Sidebar.GroupLabel>{m.organization_admin_navigation_workspace()}</Sidebar.GroupLabel>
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
			platformAdminHref={isPlatformAdministrator ? '/admin/organizations' : undefined}
			{currentUser}
			organizations={organizations.map((option) => ({
				id: option.id,
				name: option.name,
				href: `/o/${option.slug}/admin` as `/o/${string}/admin`
			}))}
		/>
	</Sidebar.Footer>
	<Sidebar.Rail />
</Sidebar.Root>
