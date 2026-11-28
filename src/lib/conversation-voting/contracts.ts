import type { VotingButtonConfiguration } from './voting-buttons';

export type VoteValue = 'agree' | 'disagree' | 'skip';

export interface ConversationLocator {
	organizationSlug: string;
	conversationSlug: string;
}

export interface ConversationSummary {
	id: string;
	title: string;
}

export type ParticipantClusterResult =
	| { status: 'unavailable'; message?: string }
	| { status: 'processing'; requestedVoteVersion?: number; message?: string }
	| {
			status: 'ready';
			voteVersion: number;
			generatedAt: string;
			cluster: {
				id: string;
				label: string;
				summary?: string;
				participantCount?: number;
			};
	  }
	| { status: 'failed'; message: string };

export interface ConversationClusterMapPoint {
	x: number;
	y: number;
	clusterId: string;
}

export interface ConversationClusterMapCluster {
	id: string;
	label: string;
	centerX: number;
	centerY: number;
}

/** Browser-safe published map. Other participants have no ids. */
export interface ConversationClusterMap {
	resultId: string;
	voteVersion: number;
	generatedAt: string;
	clusters: ConversationClusterMapCluster[];
	points: ConversationClusterMapPoint[];
	me: ConversationClusterMapPoint | null;
}

export interface ClusterStatementGroupStat {
	clusterId: string;
	label: string;
	percentage: number;
	skipPercentage?: number;
}

/** Absolute votes behind one group's statement percentages, for count displays. */
export interface ClusterStatementGroupVoteCounts {
	clusterId: string;
	agree: number;
	disagree: number;
	skip: number;
	/** Group members, the denominator of the skip share. */
	participants: number;
}

export interface ConsensusStatementResult {
	statementId: string;
	text: string;
	originalLanguage?: string;
	translations?: Array<{ language: string; text: string }>;
	meanAgreementPercentage: number;
	consensusPoints: number;
	groups: ClusterStatementGroupStat[];
}

export interface GroupDefiningStatementResult {
	statementId: string;
	text: string;
	originalLanguage?: string;
	translations?: Array<{ language: string; text: string }>;
	agreementPercentage: number;
	skipPercentage?: number;
	agreementCoefficient: number;
	disagreementCoefficient: number;
	skipCoefficient?: number;
	groups: ClusterStatementGroupStat[];
}

export interface ClusterDefiningStatementGroup {
	clusterId: string;
	label: string;
	statements: GroupDefiningStatementResult[];
}

/** Browser-safe published consensus and group-defining statements. */
export interface ConversationClusterStatementResults {
	resultId: string;
	voteVersion: number;
	generatedAt: string;
	clusters: Array<{ id: string; label: string }>;
	consensusStatements: ConsensusStatementResult[];
	groups: ClusterDefiningStatementGroup[];
}

export type ConversationLiveUsersEvent = {
	type: 'live-users';
	count: number;
	asOf: string;
};

export type ConversationClusterMapEvent = ConversationClusterMap & {
	type: 'cluster-map';
	statementResults: ConversationClusterStatementResults | null;
};

export type ConversationLiveEvent = ConversationLiveUsersEvent | ConversationClusterMapEvent;

/** A transport snapshot from the per-conversation live coordinator. */
export interface ConversationLiveSnapshot {
	revision: number;
	asOf: string;
	/** Null until a clustering result has been published. */
	clusterResult: ParticipantClusterResult | null;
	activeParticipantCount: number;
	clusterMap: ConversationClusterMap | null;
	clusterStatementResults: ConversationClusterStatementResults | null;
}

export interface ConversationLiveMessage {
	type: 'snapshot';
	snapshot: ConversationLiveSnapshot;
}

/** Statement-voting progress from the latest server snapshot. */
export interface ConversationProgress {
	completed: number;
	/** Display progress only during the conversation's initial cutover stage. */
	visible?: boolean;
	/** The effective UI target, capped by what is currently available. */
	target: number;
	/** Published statements currently available to this participant. */
	available: number;
}

export interface ConversationOption {
	value: string;
	label: string;
	disabled?: boolean;
}

export interface ConversationOtherOption {
	label: string;
	placeholder?: string;
	maxLength: number;
}

interface CardBase {
	cardInstanceId: string;
}

export interface StatementConversationCard extends CardBase {
	kind: 'statement';
	statement: {
		text: string;
		attribution: string;
		avatarUrl?: string;
	};
	translation?: {
		displayedLanguage: string;
		originalLanguage: string;
		languages: Array<{
			language: string;
			label: string;
			text: string;
			isOriginal?: boolean;
		}>;
	};
	activity?: {
		liveParticipantCount: number;
		asOf: string;
	};
	votingButtons?: VotingButtonConfiguration & { defaultLanguage: string };
}

export interface AgreementConversationCard extends CardBase {
	kind: 'agreement';
	prompt: string;
}

export interface SingleSelectConversationCard extends CardBase {
	kind: 'single-select';
	prompt: string;
	options: ConversationOption[];
	other?: ConversationOtherOption;
	required: boolean;
}

export interface MultipleSelectConversationCard extends CardBase {
	kind: 'multiple-select';
	prompt: string;
	options: ConversationOption[];
	other?: ConversationOtherOption;
	required: boolean;
	maxSelections?: number;
}

export interface ShortTextConversationCard extends CardBase {
	kind: 'short-text';
	prompt: string;
	label: string;
	placeholder?: string;
	hint?: string;
	maxLength: number;
	required: boolean;
}

export interface LongTextConversationCard extends CardBase {
	kind: 'long-text';
	prompt: string;
	label: string;
	placeholder?: string;
	hint?: string;
	maxLength: number;
	required: boolean;
}

export interface EmailConversationCard extends CardBase {
	kind: 'email';
	prompt: string;
	label?: string;
	placeholder?: string;
	required: boolean;
}

export interface ConsentConversationCard extends CardBase {
	kind: 'consent';
	prompt: string;
	description: string;
	consentLabel: string;
	helpText?: string;
}

export interface TextConversationCard extends CardBase {
	kind: 'text';
	title: string;
	body: string;
}

export interface SignInConversationCard extends CardBase {
	kind: 'sign-in';
	title: string;
	body: string;
}

export interface ClusterResultConversationCard extends CardBase {
	kind: 'cluster-result';
	title: string;
	body?: string;
}

export type RatingType = 'stars';

export interface RatingConversationCard extends CardBase {
	kind: 'rating';
	prompt: string;
	ratingType: RatingType;
	min: number;
	max: number;
	lowLabel?: string;
	highLabel?: string;
	required: boolean;
}

export type ConversationCard =
	| StatementConversationCard
	| AgreementConversationCard
	| SingleSelectConversationCard
	| MultipleSelectConversationCard
	| ShortTextConversationCard
	| LongTextConversationCard
	| EmailConversationCard
	| ConsentConversationCard
	| TextConversationCard
	| SignInConversationCard
	| ClusterResultConversationCard
	| RatingConversationCard;

export interface ServerInterruption {
	reason: 'rate-limited' | 'spam-protection';
	title: string;
	message: string;
	retryAt?: string;
	action: 'retry' | 'exit';
}

export type ConversationVotingState =
	| {
			status: 'active';
			conversation: ConversationSummary;
			progress: ConversationProgress;
			clusterResult: ParticipantClusterResult;
			card: ConversationCard;
	  }
	| {
			status: 'completed';
			conversation: ConversationSummary;
			progress: ConversationProgress;
			clusterResult: ParticipantClusterResult;
			reason: 'answered-all' | 'conversation-closed' | 'no-cards-available';
	  }
	| {
			status: 'interrupted';
			conversation: ConversationSummary;
			progress: ConversationProgress;
			clusterResult: ParticipantClusterResult;
			interruption: ServerInterruption;
	  };

export type ConversationAnswer =
	| { kind: 'statement'; value: VoteValue }
	| { kind: 'agreement'; value: VoteValue }
	| { kind: 'single-select'; value: string | null; otherText?: string }
	| { kind: 'multiple-select'; values: string[]; otherText?: string }
	| { kind: 'short-text'; value: string | null }
	| { kind: 'long-text'; value: string | null }
	| { kind: 'email'; value: string | null }
	| { kind: 'consent'; value: true }
	| { kind: 'text'; value: true }
	| { kind: 'sign-in'; value: 'skip' }
	| { kind: 'cluster-result'; value: true }
	| { kind: 'rating'; value: number | null };

export interface CardSubmission {
	submissionId: string;
	cardInstanceId: string;
	answer: ConversationAnswer;
}

export type SubmitConversationCardInput = ConversationLocator & CardSubmission;

export interface ConversationNotice {
	code: 'stale-card' | 'card-removed' | 'already-answered' | 'no-card-available';
	tone: 'info' | 'warning';
	message: string;
}

export type ConversationValidationError = {
	code:
		| 'answer-mismatch'
		| 'single-required'
		| 'single-unavailable'
		| 'multiple-duplicate'
		| 'multiple-required'
		| 'multiple-limit'
		| 'multiple-unavailable'
		| 'other-required'
		| 'other-length'
		| 'other-unavailable'
		| 'text-required'
		| 'text-length'
		| 'email-required'
		| 'email-invalid'
		| 'rating-required'
		| 'rating-range';
	message: string;
	count?: number;
};

export interface SubmitConversationCardResult {
	state: ConversationVotingState;
	disposition: 'accepted' | 'replayed' | 'recovered';
	notice?: ConversationNotice;
	validationError?: ConversationValidationError;
}
