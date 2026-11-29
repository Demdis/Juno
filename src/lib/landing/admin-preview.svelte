<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ChevronsUpDownIcon from '@lucide/svelte/icons/chevrons-up-down';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import LayoutDashboardIcon from '@lucide/svelte/icons/layout-dashboard';
	import MessagesSquareIcon from '@lucide/svelte/icons/messages-square';
	import PanelLeftIcon from '@lucide/svelte/icons/panel-left';
	import SettingsIcon from '@lucide/svelte/icons/settings';
	import TagsIcon from '@lucide/svelte/icons/tags';
	import UsersIcon from '@lucide/svelte/icons/users';
	import { conversationLanguageOptions } from '$lib/conversation-languages';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import { formatNumber, reveal } from './motion';

	// A code-rendered preview of the organisation admin. It reuses the platform's own translated
	// labels, so it follows the page language. Names and numbers are illustrative demo data.
	const navigation = [
		{ label: m.organization_admin_navigation_overview, icon: LayoutDashboardIcon, active: true },
		{ label: m.organization_admin_navigation_conversations, icon: MessagesSquareIcon },
		{ label: m.organization_admin_navigation_members, icon: UsersIcon },
		{ label: m.organization_sources_navigation, icon: TagsIcon },
		{ label: m.organization_admin_navigation_settings, icon: SettingsIcon }
	];

	const tabs = [
		{ label: m.organization_admin_conversation_navigation_overview, active: true },
		{ label: m.organization_admin_conversation_navigation_statements },
		{ label: m.organization_admin_conversation_navigation_flow },
		{ label: m.organization_admin_conversation_navigation_settings },
		{ label: m.conversation_embed_navigation_distribution },
		{ label: m.conversation_admin_analysis_navigation },
		{ label: m.conversation_admin_reports_navigation },
		{ label: m.organization_admin_conversation_navigation_access },
		{ label: m.conversation_ambassador_nav_manage }
	];

	const counters = [
		{ label: m.organization_admin_table_statements, value: 138 },
		{ label: m.organization_admin_pending_review, value: 1 },
		{ label: m.organization_admin_votes, value: 30473 },
		{ label: m.conversation_admin_analysis_current_voters, value: 1114 }
	];

	const metrics = [
		{ label: m.organization_admin_activity_metric_votes, value: 30473, active: true },
		{ label: m.organization_admin_activity_metric_participants, value: 1114 },
		{ label: m.organization_admin_activity_metric_statements, value: 138 }
	];

	const series = [
		{ label: m.organization_admin_activity_series_all, value: 30473, color: '#15162e' },
		{ label: m.organization_admin_activity_series_clustered, value: 29904, color: '#3b82c4' },
		{ label: m.organization_admin_activity_series_unclustered, value: 569, color: '#e8743b' }
	];

	const language = $derived(
		conversationLanguageOptions.find((option) => option.code === getLocale())?.label ?? 'English'
	);
</script>

<figure class="admin-preview" role="img" aria-label={m.landing_admin_demo_label()} use:reveal>
	<div class="app" aria-hidden="true">
		<aside class="sidebar">
			<div class="switcher">
				<span class="avatar">D</span>
				<span class="who">
					<b>demdis.sk</b>
					<small>{m.organization_admin_chrome_description()}</small>
				</span>
				<ChevronsUpDownIcon class="chevrons" />
			</div>
			<p class="group">{m.organization_admin_navigation_workspace()}</p>
			{#each navigation as item (item.icon)}
				<span class="nav-item" class:active={item.active}>
					<item.icon class="icon" />{item.label()}
				</span>
			{/each}
			<div class="switcher user">
				<span class="avatar face">·· </span>
				<span class="who">
					<b>Jana Nováková</b>
					<small>jana@demdis.sk</small>
				</span>
				<ChevronsUpDownIcon class="chevrons" />
			</div>
		</aside>

		<div class="main">
			<div class="topbar">
				<PanelLeftIcon class="icon" />
				<span class="crumb">demdis.sk</span>
				<span class="slash">/</span>
				<b>{m.organization_admin_navigation_conversations()}</b>
			</div>
			<div class="content">
				<p class="back"><ArrowLeftIcon class="icon" />{m.organization_admin_conversation_back()}</p>
				<div class="heading">
					<div>
						<p class="status">
							<span class="badge">{m.organization_admin_status_open()}</span>
							<span class="lang">{language}</span>
						</p>
						<h3>{m.landing_admin_demo_title()}</h3>
					</div>
					<div class="header-links">
						<span class="pill"
							>{m.conversation_report_view_public()}<ExternalLinkIcon class="icon" /></span
						>
						<span class="pill"
							>{m.organization_admin_conversation_preview()}<ExternalLinkIcon class="icon" /></span
						>
					</div>
				</div>

				<div class="tabs">
					{#each tabs as tab (tab.label)}
						<span class:active={tab.active}>{tab.label()}</span>
					{/each}
				</div>

				<div class="actions">
					<span class="pill primary"
						>{m.conversation_admin_overview_open_voting()}<ExternalLinkIcon class="icon" /></span
					>
					<span class="pill"
						><CopyIcon class="icon" />{m.conversation_admin_link_copy_action()}</span
					>
					<span class="pill"
						>{m.conversation_report_view_public()}<ExternalLinkIcon class="icon" /></span
					>
					<span class="pill">{m.conversation_admin_link_title()}</span>
				</div>

				<div class="card">
					<b>{m.conversation_admin_lifecycle_title()}</b>
					<p>{m.conversation_admin_lifecycle_open_description()}</p>
					<div class="buttons">
						<span class="pill soft">{m.conversation_admin_lifecycle_close_action()}</span>
						<span class="pill soft">{m.conversation_admin_lifecycle_draft_action()}</span>
					</div>
				</div>

				<div class="card counters">
					{#each counters as counter (counter.label)}
						<div>
							<small>{counter.label()}</small>
							<strong>{formatNumber(counter.value)}</strong>
						</div>
					{/each}
				</div>

				<div class="card">
					<b>{m.organization_admin_activity_title()}</b>
					<p>{m.organization_admin_activity_description()}</p>
					<div class="metrics">
						<div class="segmented">
							{#each metrics as metric (metric.label)}
								<span class:active={metric.active}>
									{metric.label()}
									<small>{formatNumber(metric.value)}</small>
								</span>
							{/each}
						</div>
						<div class="series">
							{#each series as item (item.label)}
								<span class="pill">
									<i style:--color={item.color}></i>{item.label()}
									<small>{formatNumber(item.value)}</small>
								</span>
							{/each}
						</div>
					</div>
					<p class="help">{m.organization_admin_activity_breakdown_help()}</p>
				</div>
			</div>
		</div>
	</div>
</figure>

<style>
	.admin-preview {
		container-type: inline-size;
		margin: 0;
		overflow: hidden;
		border-radius: 24px 24px 24px 0;
		background: #dadfff;
		box-shadow: 0 20px 50px rgb(59 65 148 / 0.16);
		/* Taller than wide, so the bottom crops like a screenshot of a longer page. */
		aspect-ratio: 1.75 / 1;
	}

	/* Everything inside is sized in em so the whole preview scales with its container. */
	.app {
		display: grid;
		grid-template-columns: 15em 1fr;
		height: 100%;
		font-size: 1.3cqw;
		line-height: 1.3;
		color: #000;
		text-align: left;
	}

	.app :global(.icon) {
		width: 1.15em;
		height: 1.15em;
		flex: none;
	}

	.app :global(.chevrons) {
		width: 1em;
		height: 1em;
		margin-left: auto;
		flex: none;
	}

	.sidebar {
		display: flex;
		flex-direction: column;
		gap: 0.45em;
		padding: 0.9em;
		background: #f0f2ff;
	}

	.switcher {
		display: flex;
		align-items: center;
		gap: 0.6em;
		padding: 0.6em;
		border-radius: 0.9em;
		background: #c1caff;
	}

	.switcher.user {
		margin-top: auto;
	}

	.avatar {
		display: grid;
		place-items: center;
		width: 2em;
		height: 2em;
		border-radius: 50%;
		background: #788bff;
		font-weight: 600;
		flex: none;
	}

	.avatar.face {
		background: #dadfff;
		font-size: 0.7em;
	}

	.who {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.who b,
	.who small {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.who small {
		font-size: 0.85em;
	}

	.group {
		margin: 0.5em 0.4em 0;
		font-size: 0.85em;
		color: #4a4d60;
	}

	.nav-item {
		display: flex;
		align-items: center;
		gap: 0.6em;
		padding: 0.6em 0.7em;
		border-radius: 0.9em;
		background: #c1caff;
		font-weight: 500;
	}

	.main {
		display: flex;
		flex-direction: column;
		min-width: 0;
		background: #dadfff;
	}

	.topbar {
		display: flex;
		align-items: center;
		gap: 0.6em;
		padding: 0.9em 1.2em;
		border-bottom: 1px solid #c1caff;
	}

	.crumb,
	.slash {
		color: #4a4d60;
	}

	.content {
		display: flex;
		flex-direction: column;
		gap: 0.9em;
		padding: 1.5em 1.5em 0;
		min-width: 0;
	}

	.back {
		display: flex;
		align-items: center;
		gap: 0.5em;
		margin: 0;
		color: #4a4d60;
	}

	.heading {
		display: flex;
		justify-content: space-between;
		gap: 1.5em;
	}

	.status {
		display: flex;
		align-items: center;
		gap: 0.6em;
		margin: 0 0 0.3em;
		font-size: 0.9em;
	}

	.badge {
		padding: 0.15em 0.7em;
		border-radius: 999px;
		background: #788bff;
		font-weight: 600;
	}

	.lang {
		color: #4a4d60;
	}

	h3 {
		margin: 0;
		font-family: var(--font-heading-family);
		font-size: 2em;
		line-height: 1.1;
		letter-spacing: -0.02em;
	}

	.header-links {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.5em;
		flex: none;
	}

	.pill {
		display: inline-flex;
		align-items: center;
		gap: 0.5em;
		padding: 0.5em 0.9em;
		border: 1px solid #c1caff;
		border-radius: 999px;
		background: #f0f2ff;
		font-weight: 500;
		white-space: nowrap;
	}

	.pill.primary {
		border-color: #788bff;
		background: #788bff;
	}

	.pill.soft {
		background: #dadfff;
	}

	.pill small,
	.segmented small {
		color: #4a4d60;
		font-weight: 400;
	}

	.tabs {
		display: flex;
		gap: 1.6em;
		overflow: hidden;
		padding-bottom: 0.6em;
		border-bottom: 1px solid #c1caff;
		color: #4a4d60;
		white-space: nowrap;
	}

	.tabs .active {
		color: #000;
		font-weight: 600;
		box-shadow: 0 0.65em 0 -0.55em #3f51d9;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6em;
	}

	.card {
		display: flex;
		flex-direction: column;
		gap: 0.5em;
		padding: 1.1em 1.3em;
		border: 1px solid #c1caff;
		border-radius: 1.6em;
		background: #f0f2ff;
	}

	.card p {
		margin: 0;
		color: #4a4d60;
	}

	.card b {
		font-size: 1.15em;
	}

	.buttons {
		display: flex;
		gap: 0.6em;
	}

	.counters {
		flex-direction: row;
		justify-content: space-between;
	}

	.counters div {
		display: flex;
		flex: 1;
		flex-direction: column;
	}

	.counters small {
		color: #4a4d60;
	}

	.counters strong {
		font-family: var(--font-heading-family);
		font-size: 1.7em;
	}

	.metrics {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.6em;
		margin-top: 0.4em;
	}

	.segmented,
	.series {
		display: flex;
		gap: 0.6em;
	}

	.segmented {
		padding: 0.3em;
		border: 1px solid #c1caff;
		border-radius: 999px;
		background: #fff;
	}

	.segmented span {
		padding: 0.35em 0.9em;
		border-radius: 999px;
	}

	.segmented .active {
		background: #dadfff;
		font-weight: 600;
	}

	.series i {
		width: 1em;
		height: 0.18em;
		background: var(--color);
	}

	.card .help {
		font-size: 0.9em;
	}

	/* Narrow screens: drop the sidebar and enlarge the type so the preview stays legible. */
	@container (max-width: 520px) {
		.app {
			grid-template-columns: 1fr;
			font-size: 2.6cqw;
		}

		.sidebar,
		.header-links,
		.tabs {
			display: none;
		}
	}
</style>
