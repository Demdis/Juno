<script lang="ts">
	import CheckIcon from 'phosphor-svelte/lib/Check';
	import MinusIcon from 'phosphor-svelte/lib/Minus';
	import XIcon from 'phosphor-svelte/lib/X';
	import * as m from '$lib/paraglide/messages';

	// An interactive, local-only preview of the participant voting card. Nothing is sent anywhere.
	const statements = [
		{ text: m.landing_vote_statement_1, original: m.landing_vote_original_1 },
		{ text: m.landing_vote_statement_2, original: m.landing_vote_original_2 },
		{ text: m.landing_vote_statement_3, original: m.landing_vote_original_3 }
	];

	let voted = $state(0);
	let showOriginal = $state(false);
	let contribution = $state('');
	let sent = $state(false);

	const current = $derived(statements[voted]);
	const done = $derived(voted >= statements.length);

	const vote = () => {
		voted += 1;
		showOriginal = false;
	};

	const send = (event: SubmitEvent) => {
		event.preventDefault();
		if (!contribution.trim()) return;
		contribution = '';
		sent = true;
	};
</script>

<section class="demo" aria-label={m.landing_vote_demo_label()}>
	<div class="vote">
		<div class="card" aria-live="polite">
			{#if done}
				<p class="done-title">{m.landing_vote_done_title()}</p>
				<p class="done-text">{m.landing_vote_done_text()}</p>
				<a class="restart" href="https://www.demdis.sk/diskusie"
					>{m.landing_vote_discussions_link()}&nbsp;→</a
				>
			{:else}
				<p class="who">{m.landing_vote_who()}</p>
				{#key voted}
					<p class="statement">{showOriginal ? current.original() : current.text()}</p>
				{/key}
				<div class="meta">
					<button type="button" class="translate" onclick={() => (showOriginal = !showOriginal)}>
						{showOriginal
							? m.landing_vote_original_show_translated()
							: m.landing_vote_translated_show_original()}
					</button>
					<span class="progress">
						{m.landing_vote_progress({ count: voted, total: statements.length })}
						<i style:--done="{(voted / statements.length) * 100}%"></i>
					</span>
				</div>
			{/if}
		</div>
		<div class="buttons">
			<button type="button" class="agree" disabled={done} onclick={vote}>
				<CheckIcon weight="bold" aria-hidden="true" />{m.landing_vote_agree()}
			</button>
			<button type="button" class="pass" disabled={done} onclick={vote}>
				<MinusIcon weight="bold" aria-hidden="true" />{m.landing_vote_pass()}
			</button>
			<button type="button" class="disagree" disabled={done} onclick={vote}>
				<XIcon weight="bold" aria-hidden="true" />{m.landing_vote_disagree()}
			</button>
		</div>
	</div>
	<form class="add" onsubmit={send}>
		<p class="add-title">{m.landing_vote_missing_title()}</p>
		<p class="add-hint">{m.landing_vote_missing_hint()}</p>
		<div class="row">
			<input
				type="text"
				bind:value={contribution}
				oninput={() => (sent = false)}
				aria-label={m.landing_vote_input_label()}
				placeholder={m.landing_vote_input_placeholder()}
				maxlength="140"
			/>
			<button type="submit" disabled={!contribution.trim()}>{m.landing_vote_send()}</button>
		</div>
		{#if sent}
			<p class="sent" role="status">{m.landing_vote_sent()}</p>
		{/if}
	</form>
</section>

<style>
	.demo {
		overflow: hidden;
		border-radius: 28px 28px 28px 0;
		background: #fbfbff;
		box-shadow: 0 24px 60px rgb(59 65 148 / 0.18);
	}

	.vote {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 10px;
		background: #7b88ff;
		border-radius: 28px 28px 28px 0;
	}

	.card {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-height: 190px;
		padding: clamp(18px, 3vw, 28px);
		border-radius: 20px 20px 20px 0;
		background: #fff;
		color: #000;
	}

	.who {
		font-family: var(--font-serif-family);
		font-size: 14px;
		color: #4a4d6b;
	}

	.statement {
		font-family: var(--font-heading-family);
		font-size: clamp(1.125rem, 1rem + 0.8vw, 1.5rem);
		font-weight: 700;
		line-height: 1.2;
		animation: statement-in 0.4s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px 16px;
		margin-top: auto;
		font-size: 13px;
		color: #4a4d6b;
	}

	.translate {
		padding: 8px 0;
		border: 0;
		background: none;
		font: inherit;
		color: #3b4194;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}

	.progress {
		display: inline-flex;
		align-items: center;
		gap: 8px;
	}

	.progress i {
		display: block;
		width: 110px;
		height: 8px;
		border-radius: 8px;
		background: linear-gradient(#7b88ff, #7b88ff) 0 0 / var(--done) 100% no-repeat #dde1ff;
		transition: background-size 0.5s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.done-title {
		font-family: var(--font-heading-family);
		font-size: 1.375rem;
		font-weight: 700;
	}

	.done-text {
		font-size: 15px;
		line-height: 1.5;
		color: #34375a;
	}

	.restart {
		align-self: flex-start;
		margin-top: auto;
		font-weight: 600;
		color: #3b4194;
		text-decoration: underline;
		text-underline-offset: 4px;
	}

	.restart:hover {
		color: #15162e;
	}

	.buttons {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
	}

	.buttons button {
		min-width: 0;
		line-height: 1.15;
		text-align: center;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		padding: 12px 8px;
		border: 0;
		border-radius: 999px;
		font: inherit;
		font-size: 14px;
		font-weight: 600;
		color: #000;
		cursor: pointer;
		transition:
			transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
			filter 0.2s;
	}

	.buttons button:hover:not(:disabled) {
		transform: translateY(-2px);
		filter: brightness(0.96);
	}

	.buttons button:disabled {
		opacity: 0.5;
		cursor: default;
	}

	.agree {
		background: var(--vote-agree);
	}

	.pass {
		background: #fff;
	}

	.disagree {
		background: var(--vote-disagree);
	}

	.add {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: clamp(18px, 3vw, 28px);
		color: #15162e;
	}

	.add-title {
		font-family: var(--font-heading-family);
		font-weight: 700;
	}

	.add-hint {
		font-size: 14px;
		color: #4a4d6b;
	}

	.row {
		display: flex;
		gap: 10px;
		margin-top: 10px;
	}

	.row input {
		flex: 1;
		min-width: 0;
		padding: 10px 18px;
		border: 1px solid #c1caff;
		border-radius: 999px;
		background: #fff;
		font: inherit;
		font-size: 14px;
		color: #15162e;
	}

	.row button {
		padding: 10px 22px;
		border: 0;
		border-radius: 999px;
		background: #7b88ff;
		font: inherit;
		font-size: 14px;
		font-weight: 600;
		color: #15162e;
		cursor: pointer;
	}

	.row button:disabled {
		background: #c1caff;
		cursor: default;
	}

	.sent {
		margin-top: 10px;
		font-size: 14px;
		color: #3b4194;
	}

	.demo :is(button, input):focus-visible {
		outline: 3px solid #15162e;
		outline-offset: 2px;
	}

	@media (max-width: 480px) {
		.buttons button {
			flex-direction: column;
			gap: 2px;
			padding-inline: 4px;
			font-size: 13px;
		}
	}

	@keyframes statement-in {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.statement {
			animation: none;
		}

		.buttons button,
		.progress i {
			transition: none;
		}
	}
</style>
