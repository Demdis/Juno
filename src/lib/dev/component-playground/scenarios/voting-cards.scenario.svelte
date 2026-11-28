<script module lang="ts">
	import { getScenarioDefinition } from '../catalog';

	export const scenario = getScenarioDefinition('voting-cards');
</script>

<script lang="ts">
	import PreviewSection from '../preview-section.svelte';
	import { conversationLanguageOptions } from '$lib/conversation-languages';
	import type { ParticipantClusterResult } from '$lib/conversation-voting/contracts';
	import {
		AgreementCard,
		ClusterResultCard,
		ConsentCard,
		EmailCard,
		LongTextCard,
		MultipleSelectCard,
		ParticipantStatementComposer,
		RatingCard,
		ShortTextCard,
		SingleSelectCard,
		StatementVotingCard,
		TextCard,
		VotingLanguageSelector
	} from '$lib/components/voting';

	let { state }: { state: string } = $props();

	const locationOptions = [
		{ value: 'city', label: 'A large city' },
		{ value: 'town', label: 'A town or suburb' },
		{ value: 'rural', label: 'A village or rural area' },
		{ value: 'private', label: 'I prefer not to say' }
	];
	const processingResult: ParticipantClusterResult = {
		status: 'processing',
		requestedVoteVersion: 148
	};
	const readyResult: ParticipantClusterResult = {
		status: 'ready',
		voteVersion: 148,
		generatedAt: '2026-08-15T10:00:00.000Z',
		cluster: {
			id: 'pragmatic-localists',
			label: 'Pragmatic localists',
			summary:
				'Your responses align most closely with participants who favour practical local action and stronger public institutions.',
			participantCount: 126
		}
	};
	const topicOptions = [
		{ value: 'education', label: 'Education and media literacy' },
		{ value: 'services', label: 'Local public services' },
		{ value: 'trust', label: 'Trust in institutions' },
		{ value: 'environment', label: 'Environment and public space' }
	];
</script>

<PreviewSection id="card">
	<div
		class="flex h-full w-full items-start justify-center overflow-auto bg-muted p-4 sm:items-center sm:p-12"
	>
		{#key state}
			{#if state === 'language-selector'}
				<VotingLanguageSelector
					languages={conversationLanguageOptions}
					currentLanguage="en"
					onchange={() => Promise.resolve()}
				/>
			{:else if state === 'perspective-empty'}
				<ParticipantStatementComposer onsubmit={() => Promise.resolve()} />
			{:else if state.startsWith('statement-')}
				<StatementVotingCard
					statement="The most effective way to counter misinformation is to strengthen media literacy in schools."
					attribution="DemDis"
					liveCount={24}
					current={12}
					total={47}
					initialVote={state === 'statement-agree' ? 'agree' : null}
					disabled={state === 'statement-disabled'}
				/>
			{:else if state === 'agreement'}
				<AgreementCard prompt="Public transport should be free for everyone." />
			{:else if state.startsWith('single-')}
				<SingleSelectCard
					prompt="Which area best describes where you live?"
					options={locationOptions}
					other={{
						label: 'Somewhere else',
						placeholder: 'Describe where you live',
						maxLength: 120
					}}
					initialValue={state === 'single-selected' ? 'town' : null}
					initialOtherText={state === 'single-other' ? 'A small island' : undefined}
					onskip={() => {}}
				/>
			{:else if state.startsWith('multiple-')}
				<MultipleSelectCard
					prompt="Which topics matter most to you?"
					options={topicOptions}
					other={{ label: 'Another topic', placeholder: 'Name the topic', maxLength: 120 }}
					maxSelections={3}
					initialValues={state === 'multiple-selected' ? ['education', 'trust'] : []}
					initialOtherText={state === 'multiple-other' ? 'Affordable housing' : undefined}
					error={state === 'multiple-error' ? 'Choose at least one option to continue.' : undefined}
				/>
			{:else if state.startsWith('short-')}
				<ShortTextCard
					prompt="What is the name of your neighbourhood?"
					label="Neighbourhood name"
					hint="Do not include personal contact information."
					initialValue={state === 'short-filled' ? 'Kreuzberg' : ''}
					onskip={() => {}}
				/>
			{:else if state.startsWith('long-')}
				<LongTextCard
					prompt="What should decision-makers understand about this issue?"
					label="Your response"
					hint="Be specific, respectful, and avoid personal details."
					initialValue={state === 'long-filled'
						? 'Local libraries and schools need long-term support for media literacy programmes.'
						: ''}
					error={state === 'long-error' ? 'Enter a response to continue.' : undefined}
				/>
			{:else if state.startsWith('email-')}
				<EmailCard
					prompt="Where should we send conversation updates?"
					initialValue={state === 'email-filled'
						? 'alex@example.com'
						: state === 'email-error'
							? 'alex@'
							: ''}
					error={state === 'email-error'
						? 'Enter a valid email address, for example name@example.com.'
						: undefined}
					onskip={() => {}}
				/>
			{:else if state.startsWith('rating-')}
				<RatingCard
					prompt="How important is this issue to you personally?"
					ratingType="stars"
					min={0}
					max={5}
					required={state === 'rating-required'}
					initialValue={state === 'rating-selected' ? 4 : null}
					onskip={state === 'rating-required' ? undefined : () => {}}
				/>
			{:else if state.startsWith('consent-')}
				<ConsentCard
					prompt="May we use your responses for research and reporting?"
					description="Your responses may be combined with those of other participants to understand shared priorities and prepare public reports. We will not publish your email address or direct contact details."
					consentLabel="I consent to the use of my responses as described above."
					helpText="I understand that I can withdraw my consent later."
					initialValue={state === 'consent-selected'}
					error={state === 'consent-error' ? 'Consent is required to continue.' : undefined}
				/>
			{:else if state === 'text'}
				<TextCard
					title="A quick introduction"
					body="You will respond to a small selection of statements. Afterward, we will show where your responses fit within the conversation."
				/>
			{:else}
				<ClusterResultCard result={state === 'cluster-ready' ? readyResult : processingResult} />
			{/if}
		{/key}
	</div>
</PreviewSection>
