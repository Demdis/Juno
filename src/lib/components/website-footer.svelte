<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import * as m from '$lib/paraglide/messages';

	type FooterVariant = 'meadow' | 'mist' | 'contour';

	let {
		variant = 'meadow'
	}: {
		variant?: FooterVariant;
	} = $props();

	const links = [
		{ label: m.public_footer_about(), href: '/#about' },
		{ label: m.public_footer_how_it_works(), href: '/#how-it-works' },
		{ label: m.public_footer_privacy(), href: '/#privacy' },
		{ label: m.public_footer_contact(), href: '/#contact' }
	] as const;
</script>

<footer
	class:footer-mist={variant === 'mist'}
	class:footer-contour={variant === 'contour'}
	class="website-footer relative overflow-hidden rounded-[calc(var(--radius)+8px)] bg-brand-forest text-primary-foreground"
	aria-label={m.public_footer_aria_label()}
>
	{#if variant !== 'contour'}
		<div class="absolute inset-x-0 top-0 h-40 overflow-hidden bg-background" aria-hidden="true">
			<picture>
				<source srcset={asset('/landscapes/meadow-hills.avif')} type="image/avif" />
				<source srcset={asset('/landscapes/meadow-hills.webp')} type="image/webp" />
				<img
					class:photo-mist={variant === 'mist'}
					class="h-full w-full scale-110 object-cover object-center"
					src={asset('/landscapes/meadow-hills.webp')}
					alt=""
				/>
			</picture>
			<div class="meadow-wash absolute inset-0"></div>
		</div>
	{:else}
		<div class="contour-hills absolute inset-x-0 top-0 h-40 overflow-hidden" aria-hidden="true">
			<div class="contour-hill contour-hill-back"></div>
			<div class="contour-hill contour-hill-mid"></div>
			<div class="contour-hill contour-hill-front"></div>
		</div>
	{/if}

	<div class="relative px-6 pt-48 pb-6 sm:px-10">
		<div class="flex flex-col gap-10 sm:flex-row sm:items-end sm:justify-between">
			<div class="max-w-sm">
				<a class="text-2xl font-serif tracking-tight text-primary-foreground" href="#top">Juno</a>
				<p class="mt-3 text-sm leading-6 text-primary-foreground/75">
					{m.public_footer_tagline()}
				</p>
			</div>
			<nav aria-label={m.public_footer_navigation_aria_label()}>
				<ul class="flex flex-wrap gap-x-5 gap-y-3 text-sm font-medium">
					{#each links as link (link.href)}
						<li><a class="footer-link" href={resolve(link.href)}>{link.label}</a></li>
					{/each}
				</ul>
			</nav>
		</div>
		<div
			class="mt-10 flex flex-col gap-3 border-t border-primary-foreground/20 pt-5 text-xs text-primary-foreground/60 sm:flex-row sm:justify-between"
		>
			<span>{m.public_footer_copyright()}</span>
			<span>{m.public_footer_participation()}</span>
		</div>
	</div>
</footer>

<style>
	.website-footer {
		min-height: 360px;
	}

	.meadow-wash {
		background:
			linear-gradient(to bottom, transparent 22%, var(--brand-forest) 92%),
			linear-gradient(to right, rgb(24 58 42 / 0.16), transparent 60%);
	}

	.photo-mist {
		filter: saturate(0.65) contrast(0.9) brightness(1.08);
	}

	.footer-mist {
		background: var(--brand-river);
	}

	.footer-mist .meadow-wash {
		background:
			linear-gradient(to bottom, rgb(247 249 248 / 0.12), var(--brand-river) 94%),
			linear-gradient(to right, rgb(24 58 42 / 0.1), transparent 60%);
	}

	.contour-hills {
		background: var(--background);
	}

	.contour-hill {
		position: absolute;
		width: 130%;
		border-radius: 50% 50% 0 0;
	}

	.contour-hill-back {
		height: 110px;
		left: -25%;
		bottom: -18px;
		background: color-mix(in srgb, var(--brand-sage) 85%, var(--brand-sky));
	}

	.contour-hill-mid {
		height: 96px;
		right: -35%;
		bottom: -24px;
		background: var(--brand-river);
	}

	.contour-hill-front {
		height: 80px;
		left: -8%;
		bottom: -42px;
		background: var(--brand-forest);
	}

	.footer-link {
		color: rgb(247 249 248 / 0.78);
		text-decoration: none;
		text-underline-offset: 4px;
	}

	.footer-link:hover,
	.footer-link:focus-visible {
		color: var(--primary-foreground);
		text-decoration: underline;
	}
</style>
