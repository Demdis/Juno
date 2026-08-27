<script lang="ts">
	import { browser } from '$app/environment';
	import * as m from '$lib/paraglide/messages';
	import type {
		CardSubmission,
		ConversationAnswer,
		ConversationNotice,
		ConversationValidationError,
		ConversationVotingState,
		SubmitConversationCardResult
	} from '$lib/conversation-voting/contracts';
	import { tick } from 'svelte';
	import { fade } from 'svelte/transition';
	import { animate } from 'animejs';
	import ConversationCardRenderer from './conversation-card-renderer.svelte';
	import ConversationCompletedState from './conversation-completed-state.svelte';
	import ConversationInterruptionDialog from './conversation-interruption-dialog.svelte';

	let {
		state: conversationState = $bindable(),
		disabled = false,
		onsubmit,
		onrefresh,
		onexit,
		onnotice,
		onstatechange
	}: {
		state: ConversationVotingState;
		disabled?: boolean;
		onsubmit: (submission: CardSubmission) => Promise<SubmitConversationCardResult>;
		onrefresh?: () => Promise<ConversationVotingState>;
		onexit?: () => void | Promise<void>;
		onnotice?: (notice: ConversationNotice) => void | Promise<void>;
		onstatechange?: (state: ConversationVotingState) => void | Promise<void>;
	} = $props();

	let shellElement: HTMLElement;
	let pending = $state(false);
	let cardError = $state<string | null>(null);
	let shellError = $state<string | null>(null);

	function validationMessage(error: ConversationValidationError) {
		switch (error.code) {
			case 'answer-mismatch':
				return m.conversation_validation_answer_mismatch();
			case 'single-required':
				return m.conversation_validation_single_required();
			case 'single-unavailable':
				return m.conversation_validation_single_unavailable();
			case 'multiple-duplicate':
				return m.conversation_validation_multiple_duplicate();
			case 'multiple-required':
				return m.conversation_validation_multiple_required();
			case 'multiple-limit':
				return m.conversation_validation_multiple_limit({ count: error.count ?? 0 });
			case 'multiple-unavailable':
				return m.conversation_validation_multiple_unavailable();
			case 'other-required':
				return m.conversation_validation_other_required();
			case 'other-length':
				return m.conversation_validation_other_length({ count: error.count ?? 0 });
			case 'other-unavailable':
				return m.conversation_validation_other_unavailable();
			case 'text-required':
				return m.conversation_validation_text_required();
			case 'text-length':
				return m.conversation_validation_text_length({ count: error.count ?? 0 });
			case 'email-required':
				return m.conversation_validation_email_required();
			case 'email-invalid':
				return m.conversation_form_email_invalid();
			case 'rating-required':
				return m.conversation_validation_rating_required();
			case 'rating-range':
				return m.conversation_validation_rating_range();
		}
	}

	function measureActionPositions() {
		const center = (element: HTMLElement | null) => {
			if (!element) return null;
			const bounds = element.getBoundingClientRect();
			return {
				x: bounds.left + bounds.width / 2,
				y: bounds.top + bounds.height / 2
			};
		};

		return {
			primary: center(
				shellElement.querySelector<HTMLElement>('[data-action="skip"], [data-action="continue"]')
			),
			disagree: center(shellElement.querySelector<HTMLElement>('[data-action="disagree"]')),
			agree: center(shellElement.querySelector<HTMLElement>('[data-action="agree"]'))
		};
	}

	function setActionTransitionOffsets(
		disagreeShift: { x: number; y: number },
		agreeShift: { x: number; y: number }
	) {
		document.documentElement.style.setProperty('--voting-disagree-shift-x', `${disagreeShift.x}px`);
		document.documentElement.style.setProperty('--voting-disagree-shift-y', `${disagreeShift.y}px`);
		document.documentElement.style.setProperty('--voting-agree-shift-x', `${agreeShift.x}px`);
		document.documentElement.style.setProperty('--voting-agree-shift-y', `${agreeShift.y}px`);
	}

	function clearActionTransitionOffsets() {
		document.documentElement.style.removeProperty('--voting-disagree-shift-x');
		document.documentElement.style.removeProperty('--voting-disagree-shift-y');
		document.documentElement.style.removeProperty('--voting-agree-shift-x');
		document.documentElement.style.removeProperty('--voting-agree-shift-y');
	}

	async function replaceState(next: ConversationVotingState) {
		const reduceMotion = !browser || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const resizeStatementCard =
			!reduceMotion &&
			conversationState.status === 'active' &&
			conversationState.card.kind === 'statement' &&
			next.status === 'active' &&
			next.card.kind === 'statement';
		const animateActionButtons =
			!reduceMotion &&
			!resizeStatementCard &&
			conversationState.status === 'active' &&
			next.status === 'active';

		if (resizeStatementCard) {
			const oldSurface = shellElement.querySelector<HTMLElement>('[data-statement-card-surface]');
			const oldHeight = oldSurface?.getBoundingClientRect().height;
			conversationState = next;
			await tick();

			const newSurface = shellElement.querySelector<HTMLElement>('[data-statement-card-surface]');
			if (newSurface && oldHeight) {
				const newHeight = newSurface.getBoundingClientRect().height;
				if (Math.abs(newHeight - oldHeight) > 0.5) {
					newSurface.style.height = `${oldHeight}px`;
					newSurface.style.overflow = 'hidden';
					await animate(newSurface, {
						height: { from: oldHeight, to: newHeight },
						duration: 240,
						ease: 'inOutQuad'
					});
					newSurface.style.height = '';
					newSurface.style.overflow = '';
				}
			}
		} else if (animateActionButtons) {
			const oldHasSideActions =
				conversationState.status === 'active' &&
				(conversationState.card.kind === 'statement' ||
					conversationState.card.kind === 'agreement');
			const nextHasSideActions =
				next.status === 'active' &&
				(next.card.kind === 'statement' || next.card.kind === 'agreement');
			const actionTransition =
				oldHasSideActions === nextHasSideActions ? null : oldHasSideActions ? 'collapse' : 'expand';
			const oldActionPositions = actionTransition ? measureActionPositions() : null;
			if (actionTransition) {
				document.documentElement.dataset.votingActionTransition = actionTransition;
			}

			try {
				const transition = document.startViewTransition(async () => {
					conversationState = next;
					await tick();

					if (actionTransition && oldActionPositions) {
						const newActionPositions = measureActionPositions();
						if (
							actionTransition === 'collapse' &&
							newActionPositions.primary !== null &&
							oldActionPositions.disagree !== null &&
							oldActionPositions.agree !== null
						) {
							setActionTransitionOffsets(
								{
									x: newActionPositions.primary.x - oldActionPositions.disagree.x,
									y: newActionPositions.primary.y - oldActionPositions.disagree.y
								},
								{
									x: newActionPositions.primary.x - oldActionPositions.agree.x,
									y: newActionPositions.primary.y - oldActionPositions.agree.y
								}
							);
						} else if (
							actionTransition === 'expand' &&
							oldActionPositions.primary !== null &&
							newActionPositions.disagree !== null &&
							newActionPositions.agree !== null
						) {
							setActionTransitionOffsets(
								{
									x: oldActionPositions.primary.x - newActionPositions.disagree.x,
									y: oldActionPositions.primary.y - newActionPositions.disagree.y
								},
								{
									x: oldActionPositions.primary.x - newActionPositions.agree.x,
									y: oldActionPositions.primary.y - newActionPositions.agree.y
								}
							);
						}
					}
				});
				await transition.finished;
			} finally {
				delete document.documentElement.dataset.votingActionTransition;
				clearActionTransitionOffsets();
			}
		} else {
			conversationState = next;
			await tick();
		}

		await onstatechange?.(next);
	}

	async function submitAnswer(answer: ConversationAnswer) {
		if (pending || disabled || conversationState.status !== 'active') return;

		pending = true;
		cardError = null;
		shellError = null;
		const submission: CardSubmission = {
			submissionId: crypto.randomUUID(),
			cardInstanceId: conversationState.card.cardInstanceId,
			answer
		};

		try {
			const result = await onsubmit(submission);
			await replaceState(result.state);
			cardError = result.validationError ? validationMessage(result.validationError) : null;
			if (result.notice) await onnotice?.(result.notice);
		} catch {
			shellError = m.conversation_error_submit();
		} finally {
			pending = false;
		}
	}

	async function refreshState() {
		if (pending || !onrefresh) return;
		pending = true;
		shellError = null;
		try {
			await replaceState(await onrefresh());
		} catch {
			shellError = m.conversation_error_refresh();
		} finally {
			pending = false;
		}
	}
</script>

<section
	bind:this={shellElement}
	data-slot="conversation-voting-shell"
	class="relative grid w-full grid-cols-1 justify-items-center"
	aria-busy={pending}
>
	<div
		class="col-start-1 row-start-1 w-full max-w-[600px]"
		data-butterfly-anchor="active-voting-card"
	>
		{#if conversationState.status === 'active'}
			{#if shellError}
				<p
					class="mb-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
					role="alert"
				>
					{shellError}
				</p>
			{/if}
			{#key conversationState.card.cardInstanceId}
				<ConversationCardRenderer
					card={conversationState.card}
					progress={conversationState.progress}
					clusterResult={conversationState.clusterResult}
					{pending}
					{disabled}
					error={cardError ?? undefined}
					onanswer={submitAnswer}
				/>
			{/key}
		{:else if conversationState.status === 'completed'}
			<div transition:fade={{ duration: 160 }}>
				<ConversationCompletedState
					title={conversationState.conversation.title}
					progress={conversationState.progress}
					reason={conversationState.reason}
				/>
			</div>
		{:else}
			<ConversationInterruptionDialog
				interruption={conversationState.interruption}
				{pending}
				error={shellError ?? undefined}
				onretry={refreshState}
				{onexit}
			/>
		{/if}
	</div>
</section>

<style>
	:global(::view-transition-old(root)),
	:global(::view-transition-new(root)) {
		animation: none;
	}

	:global(::view-transition-group(conversation-card)),
	:global(::view-transition-group(conversation-action-agree)),
	:global(::view-transition-group(conversation-action-disagree)),
	:global(::view-transition-group(conversation-action-primary)),
	:global(::view-transition-group(conversation-progress-block)) {
		animation-duration: 220ms;
		animation-timing-function: cubic-bezier(0.2, 0, 0, 1);
	}

	:global(::view-transition-group(conversation-action-primary)) {
		z-index: 2;
	}

	:global(::view-transition-group(conversation-action-agree)),
	:global(::view-transition-group(conversation-action-disagree)) {
		z-index: 1;
	}

	:global(
		html[data-voting-action-transition='collapse']::view-transition-old(
				conversation-action-disagree
			)
	) {
		animation: voting-side-left-out 240ms cubic-bezier(0.4, 0, 1, 1) both;
	}

	:global(
		html[data-voting-action-transition='collapse']::view-transition-old(conversation-action-agree)
	) {
		animation: voting-side-right-out 240ms cubic-bezier(0.4, 0, 1, 1) both;
	}

	:global(
		html[data-voting-action-transition='expand']::view-transition-new(conversation-action-disagree)
	) {
		animation: voting-side-left-in 240ms cubic-bezier(0, 0, 0.2, 1) both;
	}

	:global(
		html[data-voting-action-transition='expand']::view-transition-new(conversation-action-agree)
	) {
		animation: voting-side-right-in 240ms cubic-bezier(0, 0, 0.2, 1) both;
	}

	@keyframes voting-side-left-out {
		to {
			opacity: 0;
			transform: translate(
				var(--voting-disagree-shift-x, 104px),
				var(--voting-disagree-shift-y, 0px)
			);
		}
	}

	@keyframes voting-side-right-out {
		to {
			opacity: 0;
			transform: translate(var(--voting-agree-shift-x, -104px), var(--voting-agree-shift-y, 0px));
		}
	}

	@keyframes voting-side-left-in {
		from {
			opacity: 0;
			transform: translate(
				var(--voting-disagree-shift-x, 104px),
				var(--voting-disagree-shift-y, 0px)
			);
		}
	}

	@keyframes voting-side-right-in {
		from {
			opacity: 0;
			transform: translate(var(--voting-agree-shift-x, -104px), var(--voting-agree-shift-y, 0px));
		}
	}
</style>
