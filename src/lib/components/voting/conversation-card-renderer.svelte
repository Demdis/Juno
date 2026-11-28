<script lang="ts" module>
	import type { ConversationCard as SupportedConversationCard } from '$lib/conversation-voting/contracts';

	const supportedCardKinds = {
		statement: true,
		agreement: true,
		'single-select': true,
		'multiple-select': true,
		'short-text': true,
		'long-text': true,
		email: true,
		consent: true,
		text: true,
		'sign-in': true,
		'cluster-result': true,
		rating: true
	} satisfies Record<SupportedConversationCard['kind'], true>;

	export const conversationCardKinds = Object.keys(
		supportedCardKinds
	) as SupportedConversationCard['kind'][];
</script>

<script lang="ts">
	import type {
		ConversationAnswer,
		ConversationCard,
		ConversationProgress,
		ParticipantClusterResult
	} from '$lib/conversation-voting/contracts';
	import AgreementCard from './agreement-card.svelte';
	import ClusterResultCard from './cluster-result-card.svelte';
	import ConsentCard from './consent-card.svelte';
	import EmailCard from './email-card.svelte';
	import LongTextCard from './long-text-card.svelte';
	import MultipleSelectCard from './multiple-select-card.svelte';
	import ShortTextCard from './short-text-card.svelte';
	import SignInCard from './sign-in-card.svelte';
	import SingleSelectCard from './single-select-card.svelte';
	import RatingCard from './rating-card.svelte';
	import StatementVotingCard from './statement-voting-card.svelte';
	import TextCard from './text-card.svelte';
	import type { ComponentAction } from './types';

	let {
		card,
		progress,
		clusterResult,
		pending = false,
		disabled = false,
		error,
		onanswer
	}: {
		card: ConversationCard;
		progress: ConversationProgress;
		clusterResult: ParticipantClusterResult;
		pending?: boolean;
		disabled?: boolean;
		error?: string;
		onanswer?: ComponentAction<ConversationAnswer>;
	} = $props();

	const blocked = $derived(pending || disabled);
	const fieldName = $derived(`conversation-${card.kind}-${card.cardInstanceId}`);
	const showStatementProgress = $derived(
		(progress.visible ?? true) && progress.completed < progress.target
	);
</script>

<div data-slot="conversation-card-renderer" style:view-transition-name="conversation-card">
	{#key card.cardInstanceId}
		{#if card.kind === 'statement'}
			<StatementVotingCard
				statement={card.statement.text}
				attribution={card.statement.attribution}
				avatarUrl={card.statement.avatarUrl}
				translation={card.translation}
				votingButtons={card.votingButtons}
				liveCount={card.activity?.liveParticipantCount}
				showProgress={showStatementProgress}
				current={progress.completed}
				total={progress.target}
				{pending}
				disabled={blocked}
				onvote={(value) => onanswer?.({ kind: 'statement', value })}
			/>
		{:else if card.kind === 'agreement'}
			<AgreementCard
				prompt={card.prompt}
				{pending}
				disabled={blocked}
				onanswer={(value) => onanswer?.({ kind: 'agreement', value })}
			/>
		{:else if card.kind === 'single-select'}
			<SingleSelectCard
				prompt={card.prompt}
				options={card.options}
				other={card.other}
				required={card.required}
				name={fieldName}
				{error}
				{pending}
				disabled={blocked}
				oncontinue={(answer) => onanswer?.({ kind: 'single-select', ...answer })}
				onskip={() => onanswer?.({ kind: 'single-select', value: null })}
			/>
		{:else if card.kind === 'multiple-select'}
			<MultipleSelectCard
				prompt={card.prompt}
				options={card.options}
				other={card.other}
				required={card.required}
				maxSelections={card.maxSelections}
				name={fieldName}
				{error}
				{pending}
				disabled={blocked}
				oncontinue={(answer) => onanswer?.({ kind: 'multiple-select', ...answer })}
			/>
		{:else if card.kind === 'short-text'}
			<ShortTextCard
				prompt={card.prompt}
				label={card.label}
				placeholder={card.placeholder}
				hint={card.hint}
				maxLength={card.maxLength}
				required={card.required}
				name={fieldName}
				{error}
				{pending}
				disabled={blocked}
				oncontinue={(value) => onanswer?.({ kind: 'short-text', value })}
				onskip={() => onanswer?.({ kind: 'short-text', value: null })}
			/>
		{:else if card.kind === 'long-text'}
			<LongTextCard
				prompt={card.prompt}
				label={card.label}
				placeholder={card.placeholder}
				hint={card.hint}
				maxLength={card.maxLength}
				required={card.required}
				name={fieldName}
				{error}
				{pending}
				disabled={blocked}
				oncontinue={(value) => onanswer?.({ kind: 'long-text', value })}
				onskip={() => onanswer?.({ kind: 'long-text', value: null })}
			/>
		{:else if card.kind === 'email'}
			<EmailCard
				prompt={card.prompt}
				label={card.label}
				placeholder={card.placeholder}
				required={card.required}
				name={fieldName}
				{error}
				{pending}
				disabled={blocked}
				oncontinue={(value) => onanswer?.({ kind: 'email', value })}
				onskip={() => onanswer?.({ kind: 'email', value: null })}
			/>
		{:else if card.kind === 'consent'}
			<ConsentCard
				prompt={card.prompt}
				description={card.description}
				consentLabel={card.consentLabel}
				helpText={card.helpText}
				name={fieldName}
				{error}
				{pending}
				disabled={blocked}
				oncontinue={(value) => onanswer?.({ kind: 'consent', value })}
			/>
		{:else if card.kind === 'text'}
			<TextCard
				title={card.title}
				body={card.body}
				{pending}
				disabled={blocked}
				oncontinue={() => onanswer?.({ kind: 'text', value: true })}
			/>
		{:else if card.kind === 'sign-in'}
			<SignInCard
				title={card.title}
				body={card.body}
				{pending}
				disabled={blocked}
				onskip={() => onanswer?.({ kind: 'sign-in', value: 'skip' })}
			/>
		{:else if card.kind === 'rating'}
			<RatingCard
				prompt={card.prompt}
				ratingType={card.ratingType}
				min={card.min}
				max={card.max}
				lowLabel={card.lowLabel}
				highLabel={card.highLabel}
				required={card.required}
				name={fieldName}
				{error}
				{pending}
				disabled={blocked}
				oncontinue={(value) => onanswer?.({ kind: 'rating', value })}
				onskip={() => onanswer?.({ kind: 'rating', value: null })}
			/>
		{:else}
			<ClusterResultCard
				title={card.title}
				body={card.body}
				result={clusterResult}
				{pending}
				disabled={blocked}
				oncontinue={() => onanswer?.({ kind: 'cluster-result', value: true })}
			/>
		{/if}
	{/key}
</div>
