<script lang="ts">
	import { resolve } from '$app/paths';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import { resolveAvatarSeed } from '$lib/avatar/seed';
	import UserAvatar from '$lib/components/user-avatar.svelte';
	import * as m from '$lib/paraglide/messages';
	import { getLocale, isLocale, locales, setLocale, type Locale } from '$lib/paraglide/runtime';
	import Building2Icon from '@lucide/svelte/icons/building-2';
	import ChevronsUpDownIcon from '@lucide/svelte/icons/chevrons-up-down';
	import GlobeIcon from '@lucide/svelte/icons/globe';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import MessageSquareWarningIcon from '@lucide/svelte/icons/message-square-warning';
	import { openFeedback } from '$lib/feedback/feedback-mode.svelte';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import UserRoundIcon from '@lucide/svelte/icons/user-round';

	function nativeLanguageLabel(locale: Locale) {
		const name = new Intl.DisplayNames([locale], { type: 'language' }).of(locale);
		if (!name) return locale;
		return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
	}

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
		organizations?: Array<{
			id: string;
			name: string;
			href: `/o/${string}/admin` | `/o/${string}/admin/conversations`;
		}>;
	} = $props();

	function chooseLocale(locale: string) {
		if (!isLocale(locale) || locale === getLocale()) return;
		void setLocale(locale);
	}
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
							class="size-8"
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
				<DropdownMenu.Sub>
					<DropdownMenu.SubTrigger class="gap-2 p-2">
						<GlobeIcon />{m.common_language_menu()}
					</DropdownMenu.SubTrigger>
					<DropdownMenu.SubContent class="min-w-44">
						<DropdownMenu.RadioGroup value={getLocale()}>
							{#each locales as locale (locale)}
								<DropdownMenu.RadioItem value={locale} onclick={() => chooseLocale(locale)}>
									<span lang={locale}>{nativeLanguageLabel(locale)}</span>
								</DropdownMenu.RadioItem>
							{/each}
						</DropdownMenu.RadioGroup>
					</DropdownMenu.SubContent>
				</DropdownMenu.Sub>

				<DropdownMenu.Item class="gap-2 p-2" onSelect={openFeedback}>
					<MessageSquareWarningIcon />{m.feedback_menu_send()}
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

				<DropdownMenu.Separator />
				<form method="POST" action={resolve('/auth/sign-out')}>
					<DropdownMenu.Item class="w-full gap-2 p-2" closeOnSelect={false}>
						{#snippet child({ props })}
							<button {...props} type="submit">
								<LogOutIcon />{m.auth_sign_out_action()}
							</button>
						{/snippet}
					</DropdownMenu.Item>
				</form>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</Sidebar.MenuItem>
</Sidebar.Menu>
