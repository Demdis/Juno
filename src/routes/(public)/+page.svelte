<script lang="ts">
	import { resolve } from '$app/paths';
	import { HeroPattern, JunoLogo, SiteFooter } from '$lib/components/brand';
	import VotingLanguageSelector from '$lib/components/voting/voting-language-selector.svelte';
	import { conversationLanguageOptions } from '$lib/conversation-languages';
	import FormatsChart from '$lib/landing/formats-chart.svelte';
	import { countUp, formatNumber, live, reveal } from '$lib/landing/motion';
	import SplitText from '$lib/landing/split-text.svelte';
	import StepArt from '$lib/landing/step-art.svelte';
	import TrustChart from '$lib/landing/trust-chart.svelte';
	import AdminPreview from '$lib/landing/admin-preview.svelte';
	import OpinionMap from '$lib/landing/opinion-map.svelte';
	import VoteDemo from '$lib/landing/vote-demo.svelte';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';

	let { data } = $props();

	const requestOrganisation = resolve('/account/organizations/new');
	const signIn = resolve('/auth/sign-in');
	const methodology = 'https://www.demdis.sk/metodika/';
	const github = 'https://github.com/Demdis/Juno';
	const forumReport =
		'https://www.demdis.sk/sprava-o-vysledkoch-a-dopade-fora-slovensko-2025-2026/';
	// Sources for the opinion map, as published on demdis.sk/metodika.
	const junoReport =
		'https://juno.demdis.sk/o/demdis/c/fc35b11e-6560-4b51-a75d-437d38deb2d4/report';
	const ydfResults =
		'https://www.demdis.sk/how-does-misinformation-impact-us-and-what-can-actually-do-about-it-results-of-the-youth-dialogue-forum-2025/';

	// The server stores the language and redirects back, then renders every translation.
	const chooseLanguage = async (language: string) => {
		window.location.assign(`${resolve('/')}?lang=${encodeURIComponent(language)}`);
	};

	let menuOpen = $state(false);

	const steps = [
		{ number: '01', art: 'votes', title: m.landing_step_1_title, text: m.landing_step_1_text },
		{ number: '02', art: 'statement', title: m.landing_step_2_title, text: m.landing_step_2_text },
		{ number: '03', art: 'clusters', title: m.landing_step_3_title, text: m.landing_step_3_text }
	] as const;

	const reasons = [
		{ title: m.landing_why_1_title, text: m.landing_why_1_text },
		{ title: m.landing_why_2_title, text: m.landing_why_2_text },
		{ title: m.landing_why_3_title, text: m.landing_why_3_text, link: m.landing_why_3_link }
	];

	const places = [
		{
			scope: m.landing_where_1_scope,
			title: m.landing_where_1_title,
			text: m.landing_where_1_text
		},
		{
			scope: m.landing_where_2_scope,
			title: m.landing_where_2_title,
			text: m.landing_where_2_text
		},
		{ scope: m.landing_where_3_scope, title: m.landing_where_3_title, text: m.landing_where_3_text }
	];

	const stats = [
		{ value: 80000, label: m.landing_stat_people },
		{ value: 90, label: m.landing_stat_conversations },
		{ value: 1400, label: m.landing_stat_consensus }
	];

	const organiserFeatures = [
		m.landing_org_feature_1,
		m.landing_org_feature_2,
		m.landing_org_feature_3,
		m.landing_org_feature_4,
		m.landing_org_feature_5
	];
</script>

<svelte:head>
	<title>{m.landing_meta_title()}</title>
	<meta name="description" content={m.landing_meta_description()} />
	<link
		rel="preload"
		href="/landing/inter-latin.woff2"
		as="font"
		type="font/woff2"
		crossorigin="anonymous"
	/>
</svelte:head>

<div class="landing">
	<header class="header">
		<nav class="container nav" aria-label={m.landing_nav_label()}>
			<a href={resolve('/')} aria-label="Juno" class="logo-link">
				<JunoLogo class="h-12 w-auto text-white" />
			</a>
			<button
				type="button"
				class="menu-toggle"
				aria-expanded={menuOpen}
				aria-controls="landing-nav-links"
				onclick={() => (menuOpen = !menuOpen)}
			>
				{m.landing_nav_menu()}
			</button>
			<div id="landing-nav-links" class="nav-links" class:open={menuOpen}>
				<a href="#how-it-works" onclick={() => (menuOpen = false)}>{m.landing_nav_how()}</a>
				<a href="#why" onclick={() => (menuOpen = false)}>{m.landing_nav_why()}</a>
				<a href="#where" onclick={() => (menuOpen = false)}>{m.landing_nav_where()}</a>
				<a href="#open" onclick={() => (menuOpen = false)}>{m.landing_nav_open()}</a>
				<a href={signIn} class="login">{m.landing_nav_login()}</a>
				<VotingLanguageSelector
					languages={conversationLanguageOptions}
					currentLanguage={getLocale()}
					onchange={chooseLanguage}
				/>
			</div>
		</nav>
	</header>

	<main>
		<section id="top" class="hero-section" use:live>
			<div class="container hero">
				<div class="hero-copy">
					<p class="eyebrow on-dark rise" style:--i={0}>{m.landing_hero_eyebrow()}</p>
					<SplitText
						as="h1"
						load
						parts={[
							{ text: m.landing_hero_title_before() },
							{ text: m.landing_hero_title_hand(), hand: true },
							{ text: m.landing_hero_title_after(), breakBefore: true }
						]}
					/>
					<p class="lead rise" style:--i={2}>{m.landing_hero_lead()}</p>
					<div class="actions rise" style:--i={3}>
						<a href={requestOrganisation} class="button primary">{m.landing_hero_cta()}</a>
						<a href="#how-it-works" class="button ghost">{m.landing_hero_see_how()}</a>
					</div>
				</div>
				<div class="hero-art rise" style:--i={2} aria-hidden="true">
					<JunoLogo class="mb-5 ml-auto h-auto w-[44%] text-white" />
					<HeroPattern
						seed={data.heroPatternSeed}
						columns={4}
						cell="4.75rem"
						class="ml-auto h-[31rem]"
					/>
				</div>
			</div>
		</section>

		<div class="sheet light">
			<section id="try" class="container section try">
				<div class="try-copy">
					<p class="eyebrow">{m.landing_try_eyebrow()}</p>
					<SplitText parts={[{ text: m.landing_try_title() }]} />
					<p class="try-text" use:reveal>{m.landing_try_text()}</p>
				</div>
				<div class="try-demo" use:reveal>
					<VoteDemo />
				</div>
			</section>

			<section id="how-it-works" class="container section how">
				<p class="eyebrow">{m.landing_how_eyebrow()}</p>
				<SplitText parts={[{ text: m.landing_how_title() }]} />
				<div class="cards">
					{#each steps as step, index (step.number)}
						<div class="card step" use:reveal style:--i={index}>
							<StepArt kind={step.art} />
							<p class="step-number">{step.number}</p>
							<h3>{step.title()}</h3>
							<p>{step.text()}</p>
						</div>
					{/each}
				</div>
			</section>

			<section id="why" class="container section why" use:live>
				<div class="map-wrap">
					<OpinionMap />
					<p class="map-caption">{m.landing_map_caption()}</p>
					<p class="map-caption">
						{m.landing_map_source_label()}
						<a href={junoReport}>{m.landing_map_source_report()}</a>
						· {m.landing_map_full_process()}
						<a href={ydfResults}>{m.landing_map_source_results()}</a>
					</p>
				</div>
				<div class="reasons">
					<p class="eyebrow">{m.landing_why_eyebrow()}</p>
					{#each reasons as reason, index (index)}
						<div class="reason" use:reveal style:--i={index}>
							<h3>{reason.title()}</h3>
							<p>{reason.text()}</p>
							{#if reason.link}
								<a href={forumReport} class="method-link">{reason.link()}&nbsp;→</a>
							{/if}
						</div>
					{/each}
					<a href={methodology} class="method-link">{m.landing_why_method_link()}&nbsp;→</a>
				</div>
			</section>

			<div class="container charts" use:live>
				<FormatsChart />
				<TrustChart />
			</div>
		</div>

		<section id="where" class="sheet band-dark">
			<div class="container where">
				<p class="eyebrow on-dark">{m.landing_where_eyebrow()}</p>
				<SplitText parts={[{ text: m.landing_where_title() }]} />
				<div class="cards">
					{#each places as place, index (index)}
						<div class="card place" use:reveal style:--i={index}>
							<p class="scope">{place.scope()}</p>
							<h3>{place.title()}</h3>
							<p>{place.text()}</p>
						</div>
					{/each}
				</div>
				<div class="stats" use:reveal>
					{#each stats as stat (stat.value)}
						<div>
							<p class="stat-value">
								<span aria-hidden="true" use:countUp={{ to: stat.value, suffix: '+' }}>
									{formatNumber(stat.value)}+
								</span>
								<span class="sr-only">{formatNumber(stat.value)}+</span>
							</p>
							<p class="stat-label">{stat.label()}</p>
						</div>
					{/each}
				</div>
			</div>
		</section>

		<div class="sheet light last">
			<section class="container section organisers">
				<div class="organisers-copy">
					<p class="eyebrow">{m.landing_org_eyebrow()}</p>
					<SplitText parts={[{ text: m.landing_org_title() }]} />
					<ul use:reveal>
						{#each organiserFeatures as feature (feature)}
							<li>{feature()}</li>
						{/each}
					</ul>
				</div>
				<AdminPreview />
			</section>

			<section id="open" class="container open">
				<div class="cta" use:reveal>
					<div class="cta-copy">
						<SplitText parts={[{ text: m.landing_open_title() }]} />
						<p>{m.landing_open_text()}</p>
						<a href={github} class="github-link">{m.landing_open_github()}&nbsp;→</a>
					</div>
					<a href={requestOrganisation} class="button dark">{m.landing_cta_request()}</a>
				</div>
			</section>
		</div>
	</main>

	<SiteFooter>
		{#snippet links()}
			<a href={methodology} class="py-2 hover:underline">{m.landing_footer_methodology()}</a>
			<a href="https://www.demdis.sk" class="py-2 hover:underline">demdis.sk</a>
			<a href={github} class="py-2 hover:underline">{m.landing_footer_github()}</a>
		{/snippet}
	</SiteFooter>
</div>

<style>
	@font-face {
		font-family: 'Inter Landing';
		font-style: normal;
		font-weight: 400 600;
		font-display: swap;
		src: url('/landing/inter-latin.woff2') format('woff2');
	}

	.landing {
		--ink: #15162e;
		--ink-soft: #34375a;
		--ink-muted: #4a4d6b;
		--accent: #4f5bd5;
		--purple: #7b88ff;
		--soft: #f0f2ff;
		--line: #dde1ff;
		--page: #fbfbff;
		--bubble: 24px 24px 24px 0;
		--ease: cubic-bezier(0.22, 1, 0.36, 1);
		--sheet: clamp(28px, 4vw, 56px);

		font-family: 'Inter Landing', var(--font-sans-family);
		color: var(--ink);
		background: var(--page);
	}

	.landing :where(h3, p, ul) {
		margin: 0;
	}

	.landing :where(a) {
		color: inherit;
	}

	.landing :is(h3, .eyebrow, .step-number, .scope, .stat-value) {
		font-family: var(--font-heading-family);
	}

	.landing :focus-visible {
		outline: 3px solid var(--ink);
		outline-offset: 3px;
	}

	.container {
		max-width: 1200px;
		margin: 0 auto;
		padding-inline: 32px;
	}

	.band-dark {
		background: var(--ink);
		color: var(--soft);
	}

	.band-dark :focus-visible {
		outline-color: #fff;
	}

	.eyebrow {
		font-size: 14px;
		font-weight: 600;
		letter-spacing: 3px;
		text-transform: uppercase;
		color: var(--accent);
	}

	.eyebrow.on-dark {
		color: #a6b0ff;
	}

	.section {
		padding-block: 80px;
	}

	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
		gap: 20px;
		margin-top: 40px;
	}

	.card {
		display: flex;
		flex-direction: column;
		padding: 32px;
		border-radius: var(--bubble);
	}

	.card:hover {
		transform: translateY(-4px);
		box-shadow: 0 10px 0 -2px #c1caff;
		transition-delay: 0s;
	}

	.place:hover {
		box-shadow: 0 10px 0 -2px #3b4194;
	}

	/* Scroll reveal: set by the reveal action, absent with reduced motion. */
	.landing :global([data-reveal]) {
		transition:
			opacity 0.9s var(--ease),
			transform 0.9s var(--ease),
			box-shadow 0.4s var(--ease);
		transition-delay: calc(var(--i, 0) * 80ms);
	}

	.landing :global([data-reveal='pending']) {
		opacity: 0;
		transform: translateY(32px);
	}

	/* Hero content rises on page load without waiting for scripts. */
	.rise {
		animation: rise 1s var(--ease) both;
		animation-delay: calc(var(--i, 0) * 80ms + 200ms);
	}

	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(32px);
		}
	}

	/* Rounded sheets slide over the section above, as on demdis.sk/metodika. */
	.sheet {
		position: relative;
		margin-top: calc(-1 * var(--sheet));
		padding-bottom: var(--sheet);
		border-radius: var(--sheet) var(--sheet) 0 0;
	}

	.sheet.light {
		background: var(--page);
	}

	.sheet.last {
		padding-bottom: 0;
	}

	/* Header */
	.header {
		background: var(--ink);
		color: #fff;
	}

	.nav {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding-block: 20px;
	}

	.logo-link {
		display: block;
		border-radius: 8px;
	}

	.menu-toggle {
		display: none;
		padding: 10px 18px;
		border: 2px solid #fff;
		border-radius: 14px 14px 14px 0;
		background: none;
		font: inherit;
		font-weight: 600;
		color: #fff;
		cursor: pointer;
	}

	.nav-links {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 28px;
	}

	.nav-links a {
		text-decoration: none;
		color: rgb(255 255 255 / 0.82);
	}

	.nav-links a:hover {
		color: #fff;
	}

	.nav-links .login {
		color: #fff;
		font-weight: 600;
		padding: 12px 20px;
		border: 2px solid #fff;
		border-radius: 14px 14px 14px 0;
		transition:
			background-color 0.2s,
			color 0.2s;
	}

	.nav-links .login:hover {
		background: #fff;
		color: var(--ink);
	}

	/* The language button is a quiet outline so the Log in button stays the main action. */
	.nav-links :global([data-slot='voting-language-selector'] button) {
		color: rgb(255 255 255 / 0.82);
		background: transparent;
		border: 1px solid rgb(255 255 255 / 0.28);
		font-weight: 500;
		transition:
			background-color 0.2s,
			color 0.2s;
	}

	.nav-links :global([data-slot='voting-language-selector'] button:hover),
	.nav-links :global([data-slot='voting-language-selector'] button[aria-expanded='true']) {
		color: #fff;
		background: rgb(255 255 255 / 0.12);
	}

	.header :focus-visible,
	.hero-section :focus-visible {
		outline-color: #fff;
	}

	/* Hero */
	.hero-section {
		overflow: hidden;
		padding-bottom: var(--sheet);
		color: #fff;
		background: var(--ink);
	}

	.hero {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 64px;
		padding-block: 72px 80px;
	}

	.hero-copy {
		flex: 1 1 440px;
		display: flex;
		flex-direction: column;
		gap: 28px;
	}

	/* The Juno logo and the brand pattern, which reshuffles under the pointer as on the conversation page. */
	.hero-art {
		flex: 0 1 20.5rem;
		min-width: 0;
		margin-left: auto;
	}

	.lead {
		font-size: 20px;
		line-height: 1.5;
		color: rgb(255 255 255 / 0.82);
		max-width: 520px;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 16px;
	}

	/* Buttons lift on hover and cast a hard shadow, as on demdis.sk. */
	.button {
		--bg: var(--ink);
		--fg: #fff;
		--bd: var(--ink);
		display: inline-block;
		text-decoration: none;
		font-family: var(--font-heading-family);
		font-weight: 600;
		font-size: 16px;
		padding: 16px 22px;
		border: 2px solid var(--bd);
		border-radius: 16px 16px 16px 0;
		background: var(--bg);
		color: var(--fg);
		box-shadow: 0 0 0 0 var(--bd);
		transition:
			transform 0.32s cubic-bezier(0.33, 1, 0.68, 1),
			box-shadow 0.32s cubic-bezier(0.33, 1, 0.68, 1);
	}

	.button:hover,
	.button:focus-visible {
		transform: translate3d(0, -3px, 0);
		box-shadow: 0 4px 0 0 var(--bd);
	}

	.button:active {
		transform: translate3d(0, -1px, 0);
		box-shadow: 0 1px 0 0 var(--bd);
		transition-duration: 0.1s;
	}

	.landing .button.primary {
		--bg: #ffd000;
		--fg: var(--ink);
		--bd: #ffd000;
	}

	.landing .button.ghost {
		--bg: transparent;
		--fg: #fff;
		--bd: #fff;
	}

	.landing .button.dark {
		--bg: var(--ink);
		--fg: #fff;
		--bd: var(--ink);
		padding: 18px 28px;
	}

	/* How it works */
	/* Try it */
	.try {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 56px;
		padding-block: 96px 24px;
	}

	.try-copy {
		flex: 1 1 360px;
		display: flex;
		flex-direction: column;
		gap: 18px;
	}

	.try-text {
		max-width: 480px;
		font-size: 18px;
		line-height: 1.55;
		color: var(--ink-soft);
	}

	.try-demo {
		flex: 1 1 480px;
		min-width: 0;
		max-width: 620px;
	}

	.how {
		padding-block: 72px 40px;
	}

	.how .eyebrow {
		margin-bottom: 14px;
	}

	.step {
		background: var(--soft);
		gap: 12px;
	}

	.step-number {
		font-size: 32px;
		font-weight: 700;
		color: var(--purple);
	}

	.step h3 {
		font-size: 22px;
	}

	.step p:last-child {
		font-size: 17px;
		line-height: 1.55;
		color: var(--ink-soft);
	}

	/* Why Juno */
	.why {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 56px;
	}

	.map-wrap {
		flex: 1 1 420px;
		min-width: 0;
		max-width: 540px;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.map-caption {
		font-size: 14px;
		line-height: 1.5;
		color: var(--ink-muted);
	}

	.map-caption a {
		color: #3b4194;
		text-underline-offset: 3px;
	}

	.reasons {
		flex: 1 1 420px;
		display: flex;
		flex-direction: column;
		gap: 32px;
	}

	.reason {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.reason h3 {
		font-size: 24px;
	}

	.reason p {
		font-size: 17px;
		line-height: 1.55;
		color: var(--ink-soft);
	}

	.method-link {
		font-size: 15px;
		line-height: 1.5;
		color: var(--ink-muted);
		text-underline-offset: 4px;
	}

	.method-link:hover {
		color: var(--ink);
	}

	.charts {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
		gap: 24px;
		align-items: stretch;
		padding-bottom: 24px;
	}

	/* Where it works */
	.where {
		padding-block: 96px;
	}

	.where .eyebrow {
		margin-bottom: 14px;
	}

	.place {
		background: #23254a;
		gap: 10px;
	}

	.scope {
		font-size: 13px;
		font-weight: 600;
		letter-spacing: 2px;
		text-transform: uppercase;
		color: #ffda24;
	}

	.place h3 {
		font-size: 22px;
	}

	.place p:last-child {
		font-size: 16px;
		line-height: 1.55;
		color: #c1caff;
	}

	.stats {
		display: flex;
		flex-wrap: wrap;
		gap: 32px 48px;
		margin-top: 64px;
		padding-top: 40px;
		border-top: 1px solid #3b4194;
	}

	.stat-value {
		font-size: 44px;
		font-weight: 700;
		color: #ffda24;
		font-variant-numeric: tabular-nums;
	}

	.stat-label {
		font-size: 15px;
		color: #c1caff;
	}

	/* For organisers */
	.organisers {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 56px;
		padding-block: 96px 48px;
	}

	.organisers-copy {
		flex: 1 1 380px;
		display: flex;
		flex-direction: column;
		gap: 18px;
	}

	.organisers-copy ul {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding-left: 20px;
		margin-top: 8px;
		font-size: 17px;
		line-height: 1.5;
		color: var(--ink-soft);
		list-style: disc;
	}

	.organisers :global(.admin-preview) {
		flex: 1 1 520px;
		min-width: 0;
		max-width: 680px;
	}

	/* Call to action */
	.open {
		padding-block: 48px 104px;
	}

	.cta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 32px;
		padding: clamp(28px, 5vw, 56px);
		background: var(--purple);
		border-radius: 32px 32px 32px 0;
	}

	.cta-copy {
		flex: 1 1 460px;
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.cta p {
		font-size: 18px;
		line-height: 1.55;
		max-width: 560px;
	}

	.github-link {
		align-self: flex-start;
		padding-block: 10px;
		font-weight: 600;
		text-underline-offset: 4px;
	}

	@media (max-width: 900px) {
		.charts {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (max-width: 760px) {
		.hero-art {
			display: none;
		}

		.try {
			padding-block: 56px 16px;
			gap: 32px;
		}

		.container {
			padding-inline: 20px;
		}

		.menu-toggle {
			display: inline-block;
		}

		.nav-links {
			display: none;
			flex-basis: 100%;
			flex-direction: column;
			align-items: stretch;
			gap: 4px;
		}

		.nav-links.open {
			display: flex;
		}

		.nav-links a {
			padding: 10px 0;
		}

		.nav-links .login {
			text-align: center;
		}

		.hero {
			padding-block: 48px 56px;
			gap: 40px;
		}

		.section {
			padding-block: 56px;
		}

		.how {
			padding-block: 64px 24px;
		}

		.where {
			padding-block: 64px;
		}

		.card {
			padding: 24px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.landing :global([data-reveal]),
		.button {
			transition: none;
		}

		.rise {
			animation: none;
		}
	}
</style>
