import type { LocalizedAmbassadorScoreboardText } from '$lib/ambassador-scoreboard';
import type { LocalizedConversationSurfaceContent } from '$lib/conversation-surface-content';
import type { VotingButtonConfiguration } from '$lib/conversation-voting/voting-buttons';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	organizationEvents,
	type OrganizationEventActorType,
	type OrganizationEventRetentionClass,
	type OrganizationEventSubjectType,
	type OrganizationEventType,
	type OrganizationEventVisibility
} from '$lib/server/db/organization/events.schema';

const eventPolicy: Record<
	OrganizationEventType,
	{ visibility: OrganizationEventVisibility; retentionClass: OrganizationEventRetentionClass }
> = {
	'member.role.updated': { visibility: 'private', retentionClass: 'permanent' },
	'conversation.access.granted': { visibility: 'private', retentionClass: 'permanent' },
	'conversation.access.updated': { visibility: 'private', retentionClass: 'permanent' },
	'conversation.access.revoked': { visibility: 'private', retentionClass: 'permanent' },
	'conversation.created': { visibility: 'private', retentionClass: 'permanent' },
	'conversation.settings.updated': { visibility: 'private', retentionClass: 'standard' },
	'conversation.flow-card.created': { visibility: 'private', retentionClass: 'standard' },
	'conversation.flow-card.updated': { visibility: 'private', retentionClass: 'standard' },
	'conversation.flow-card.replaced': { visibility: 'private', retentionClass: 'standard' },
	'conversation.flow-card.reordered': { visibility: 'private', retentionClass: 'standard' },
	'conversation.flow-card.archived': { visibility: 'private', retentionClass: 'standard' },
	'conversation.opened': { visibility: 'public', retentionClass: 'permanent' },
	'conversation.closed': { visibility: 'public', retentionClass: 'permanent' },
	'conversation.returned-to-draft': { visibility: 'public', retentionClass: 'permanent' },
	'conversation.archived': { visibility: 'public', retentionClass: 'permanent' },
	'conversation.report.created': { visibility: 'private', retentionClass: 'permanent' },
	'conversation.report.configuration-updated': {
		visibility: 'private',
		retentionClass: 'permanent'
	},
	'conversation.report.visibility-updated': {
		visibility: 'private',
		retentionClass: 'permanent'
	},
	'conversation.report.presentation-updated': {
		visibility: 'private',
		retentionClass: 'permanent'
	},
	'conversation.report.note-updated': { visibility: 'private', retentionClass: 'permanent' },
	'conversation.report.deleted': { visibility: 'private', retentionClass: 'permanent' },
	'conversation.analysis.exploratory-run-requested': {
		visibility: 'private',
		retentionClass: 'permanent'
	},
	'conversation.embed-policy.created': { visibility: 'private', retentionClass: 'permanent' },
	'conversation.embed-policy.updated': { visibility: 'private', retentionClass: 'permanent' },
	'conversation.embed-host.created': { visibility: 'private', retentionClass: 'permanent' },
	'conversation.embed-host.updated': { visibility: 'private', retentionClass: 'permanent' },
	'conversation.embed-placement.created': { visibility: 'private', retentionClass: 'permanent' },
	'conversation.embed-placement.updated': { visibility: 'private', retentionClass: 'permanent' },
	'conversation.embed-placement.status-updated': {
		visibility: 'private',
		retentionClass: 'permanent'
	},
	'conversation.embed-placement.locator-rotated': {
		visibility: 'private',
		retentionClass: 'permanent'
	},
	'conversation.embed-placement.security-generation-advanced': {
		visibility: 'private',
		retentionClass: 'permanent'
	},
	'source.created': { visibility: 'private', retentionClass: 'permanent' },
	'source.updated': { visibility: 'private', retentionClass: 'permanent' },
	'source.enabled': { visibility: 'private', retentionClass: 'permanent' },
	'source.disabled': { visibility: 'private', retentionClass: 'permanent' },
	'source.note.updated': { visibility: 'private', retentionClass: 'permanent' },
	'ambassador.invitation.created': { visibility: 'private', retentionClass: 'permanent' },
	'ambassador.invitation.revoked': { visibility: 'private', retentionClass: 'permanent' },
	'ambassador.invitation.accepted': { visibility: 'private', retentionClass: 'permanent' },
	'ambassador.assignment.activated': { visibility: 'private', retentionClass: 'permanent' },
	'ambassador.assignment.revoked': { visibility: 'private', retentionClass: 'permanent' },
	'ambassador.source.associated': { visibility: 'private', retentionClass: 'permanent' },
	'ambassador.scoreboard.created': { visibility: 'private', retentionClass: 'standard' },
	'ambassador.scoreboard.updated': { visibility: 'private', retentionClass: 'standard' },
	'statement.submitted': { visibility: 'private', retentionClass: 'permanent' },
	'statement.translation.saved': { visibility: 'private', retentionClass: 'permanent' },
	'statement.translation.deleted': { visibility: 'private', retentionClass: 'permanent' },
	'statement.moderation.assessed': { visibility: 'private', retentionClass: 'standard' },
	'statement.moderation.assessment-failed': { visibility: 'private', retentionClass: 'standard' },
	'statement.moderation.approved': { visibility: 'public', retentionClass: 'permanent' },
	'statement.moderation.rejected': {
		visibility: 'participant',
		retentionClass: 'permanent'
	},
	'statement.moderation.reverted': { visibility: 'participant', retentionClass: 'permanent' },
	'statement.reworded': { visibility: 'public', retentionClass: 'permanent' },
	'statement.archived': { visibility: 'public', retentionClass: 'permanent' }
};

type AmbassadorScoreboardEventSnapshot = {
	highlightedCount: number;
	content: LocalizedAmbassadorScoreboardText;
};

type OrganizationEventActor =
	| { actorType: Exclude<OrganizationEventActorType, 'system'>; actorId: string }
	| { actorType: 'system'; actorId?: null };

type ConversationSettingsSnapshot = {
	title: string;
	description: string | null;
	coverImage: string | null;
	votingContent: LocalizedConversationSurfaceContent;
	reportContent: LocalizedConversationSurfaceContent;
	defaultLanguage: string;
	additionalLanguages: string[];
	accessMode: 'public_listed' | 'public_unlisted' | 'private';
	authenticationRequired: boolean;
	participantStatementsEnabled: boolean;
	pendingStatementsVisible: boolean;
	butterflyEnabled: boolean;
	votingButtons: VotingButtonConfiguration | null;
};

type SourceEventSnapshot = {
	name: string;
	slug: string;
	status: 'active' | 'disabled';
	tags: string[];
};

type EmbedPolicyEventSnapshot = {
	mode: 'disabled' | 'allowlist' | 'anywhere';
	originRules: Record<string, unknown>;
};

type EmbedHostEventSnapshot = {
	name: string;
	status: 'active' | 'disabled';
	identityMode: 'juno_anonymous' | 'host_provided';
	exactOrigins: string[];
};

type EmbedPlacementEventSnapshot = {
	name: string;
	hostId: string | null;
	status: 'active' | 'disabled';
	originRules: Record<string, unknown> | null;
	sourceId: string | null;
	channel: string | null;
	securityGeneration: number;
};

type OrganizationEventDataMap = {
	'member.role.updated': {
		member: {
			roleBefore: string;
			roleAfter: 'owner' | 'admin' | 'moderator' | 'viewer' | 'participant';
		};
	};
	'conversation.access.granted': {
		conversationAccess: { memberId: string; accessLevel: 'viewer' | 'moderator' };
	};
	'conversation.access.updated': {
		conversationAccess: { memberId: string; accessLevel: 'viewer' | 'moderator' };
	};
	'conversation.access.revoked': {
		conversationAccess: { memberId: string; accessLevel: 'viewer' | 'moderator' };
	};
	'conversation.created': {
		conversation: {
			title: string;
			description: string | null;
			coverImage: string | null;
			votingContent: LocalizedConversationSurfaceContent;
			defaultLanguage: string;
			additionalLanguages: string[];
			status: 'draft';
		};
	};
	'conversation.settings.updated': {
		conversation: { before: ConversationSettingsSnapshot; after: ConversationSettingsSnapshot };
	};
	'conversation.flow-card.created': {
		flowCard: {
			kind: string;
			position: number | null;
			config: Record<string, unknown>;
			status: 'active';
		};
	};
	'conversation.flow-card.updated': {
		flowCard: {
			before: {
				kind: string;
				position: number | null;
				config: Record<string, unknown>;
				status: 'active';
			};
			after: {
				kind: string;
				position: number | null;
				config: Record<string, unknown>;
				status: 'active';
			};
		};
	};
	'conversation.flow-card.replaced': {
		flowCard: {
			replacementId: string;
			before: {
				kind: string;
				position: number | null;
				config: Record<string, unknown>;
				status: 'active';
			};
			after: {
				kind: string;
				position: number | null;
				config: Record<string, unknown>;
				status: 'active';
			};
		};
	};
	'conversation.flow-card.reordered': {
		flowCard: {
			positionBefore: number;
			positionAfter: number;
			swappedWithCardId: string;
		};
	};
	'conversation.flow-card.archived': {
		flowCard: {
			kind: string;
			position: number | null;
			config: Record<string, unknown>;
			statusBefore: 'active';
			statusAfter: 'archived';
		};
	};
	'conversation.opened': {
		conversation: { statusBefore: 'draft' | 'closed'; statusAfter: 'open' };
	};
	'conversation.closed': {
		conversation: { statusBefore: 'draft' | 'open'; statusAfter: 'closed' };
	};
	'conversation.returned-to-draft': {
		conversation: { statusBefore: 'open'; statusAfter: 'draft' };
	};
	'conversation.archived': {
		conversation: { statusBefore: 'closed'; statusAfter: 'archived' };
	};
	'conversation.report.created': {
		report: {
			visibility: 'public' | 'private';
			hasInternalNote: boolean;
			configurationSchemaVersion: number;
		};
	};
	'conversation.report.configuration-updated': {
		report: {
			revisionBefore: number;
			revisionAfter: number;
			wasCanonicalAlias: boolean;
			isCanonicalAlias: boolean;
			selectedSourceCount: number;
			statementWeightCount: number;
			cardAnswerFilterCount?: number;
			configurationSchemaVersion: number;
			configurationSha256: string;
		};
	};
	'conversation.report.visibility-updated': {
		report: {
			visibilityBefore: 'public' | 'private';
			visibilityAfter: 'public' | 'private';
		};
	};
	'conversation.report.presentation-updated': {
		report: {
			visibilityBefore: 'public' | 'private';
			visibilityAfter: 'public' | 'private';
			hadName: boolean;
			hasName: boolean;
			nameChanged: boolean;
			outputCardsChanged: boolean;
			outputCardCountBefore: number;
			outputCardCountAfter: number;
		};
	};
	'conversation.report.note-updated': {
		report: { hadInternalNote: boolean; hasInternalNote: boolean };
	};
	'conversation.report.deleted': {
		report: { visibility: 'public' | 'private'; hadInternalNote: boolean };
	};
	'conversation.analysis.exploratory-run-requested': {
		analysisRun: {
			configurationSchemaVersion: number;
			configurationSha256: string;
			selectedSourceCount: number;
			statementWeightCount: number;
			cardAnswerFilterCount?: number;
			inputVersion: number;
			voteVersion: number;
		};
	};
	'conversation.embed-policy.created': { embedPolicy: EmbedPolicyEventSnapshot };
	'conversation.embed-policy.updated': {
		embedPolicy: { before: EmbedPolicyEventSnapshot; after: EmbedPolicyEventSnapshot };
	};
	'conversation.embed-host.created': { embedHost: EmbedHostEventSnapshot };
	'conversation.embed-host.updated': {
		embedHost: { before: EmbedHostEventSnapshot; after: EmbedHostEventSnapshot };
	};
	'conversation.embed-placement.created': { embedPlacement: EmbedPlacementEventSnapshot };
	'conversation.embed-placement.updated': {
		embedPlacement: { before: EmbedPlacementEventSnapshot; after: EmbedPlacementEventSnapshot };
	};
	'conversation.embed-placement.status-updated': {
		embedPlacement: {
			statusBefore: 'active' | 'disabled';
			statusAfter: 'active' | 'disabled';
		};
	};
	'conversation.embed-placement.locator-rotated': {
		embedPlacement: { securityGeneration: number };
	};
	'conversation.embed-placement.security-generation-advanced': {
		embedPlacement: { generationBefore: number; generationAfter: number };
	};
	'source.created': { source: SourceEventSnapshot };
	'source.updated': { source: { before: SourceEventSnapshot; after: SourceEventSnapshot } };
	'source.enabled': { source: { statusBefore: 'disabled'; statusAfter: 'active' } };
	'source.disabled': { source: { statusBefore: 'active'; statusAfter: 'disabled' } };
	'source.note.updated': { sourceNote: { before: string | null; after: string | null } };
	'ambassador.invitation.created': {
		invitation: { createdByMemberId: string; expiresAt: string };
	};
	'ambassador.invitation.revoked': {
		invitation: { createdByMemberId: string; revokedByMemberId: string };
	};
	'ambassador.invitation.accepted': {
		invitation: { invitationId: string; memberId: string };
	};
	'ambassador.assignment.activated': {
		assignment: { memberId: string; sourceId: string; invitationId: string };
	};
	'ambassador.assignment.revoked': {
		assignment: { memberId: string; sourceId: string; revokedByMemberId: string };
	};
	'ambassador.source.associated': {
		source: { sourceId: string; memberId: string; slug: string; reused: boolean };
	};
	'ambassador.scoreboard.created': { scoreboard: AmbassadorScoreboardEventSnapshot };
	'ambassador.scoreboard.updated': {
		scoreboard: {
			before: AmbassadorScoreboardEventSnapshot;
			after: AmbassadorScoreboardEventSnapshot;
		};
	};
	'statement.submitted': {
		statement: {
			body: string;
			originalLanguage: string;
			translationLanguages: string[];
			status: 'draft';
		};
	};
	'statement.translation.saved': {
		statementTranslation: {
			language: string;
			bodyBefore: string | null;
			bodyAfter: string;
		};
	};
	'statement.translation.deleted': {
		statementTranslation: { language: string; bodyBefore: string };
	};
	'statement.moderation.assessment-failed': {
		moderationAssessment: { error: string | null };
	};
	'statement.moderation.assessed': {
		moderationAssessment: {
			verdict: string;
			reasons: string[];
			confidence: number | null;
			model: string;
		};
	};
	'statement.moderation.approved': {
		statement: {
			body: string;
			statusBefore: 'draft';
			statusAfter: 'published';
			rejectionCommentBefore: string | null;
			rejectionCommentAfter: null;
			rejectionTypeBefore: string | null;
			rejectionTypeAfter: null;
		};
	};
	'statement.moderation.rejected': {
		statement: {
			body: string;
			statusBefore: 'draft' | 'published';
			statusAfter: 'rejected';
			rejectionCommentBefore: string | null;
			rejectionCommentAfter: string;
			rejectionTypeBefore: string | null;
			rejectionTypeAfter: string;
		};
	};
	'statement.moderation.reverted': {
		statement: {
			body: string;
			statusBefore: 'published' | 'rejected';
			statusAfter: 'draft';
			rejectionCommentBefore: string | null;
			rejectionCommentAfter: null;
			rejectionTypeBefore: string | null;
			rejectionTypeAfter: null;
		};
	};
	'statement.reworded': { statement: { bodyBefore: string; bodyAfter: string; reason: string } };
	'statement.archived': {
		statement: { body: string; statusBefore: 'published' | 'rejected'; statusAfter: 'archived' };
	};
};

type OrganizationEventDetails = {
	[EventType in OrganizationEventType]: {
		eventType: EventType;
		data: OrganizationEventDataMap[EventType];
	};
}[OrganizationEventType];

export type OrganizationEventInput = OrganizationEventActor &
	OrganizationEventDetails & {
		organizationId: string;
		conversationId?: string | null;
		subjectType: OrganizationEventSubjectType;
		subjectId?: string | null;
		occurredAt?: Date;
	};

/** Builds the canonical, policy-enriched row used by every organization event insert. */
export const createOrganizationEventRecord = (input: OrganizationEventInput) => {
	const policy = eventPolicy[input.eventType];
	return {
		id: crypto.randomUUID(),
		organizationId: input.organizationId,
		conversationId: input.conversationId ?? null,
		actorType: input.actorType,
		actorId: input.actorType === 'system' ? null : input.actorId,
		eventType: input.eventType,
		subjectType: input.subjectType,
		subjectId: input.subjectId ?? null,
		visibility: policy.visibility,
		retentionClass: policy.retentionClass,
		data: input.data,
		occurredAt: input.occurredAt ?? new Date()
	};
};

/** Builds the one canonical insert used by repositories and atomic transactions. */
export const createOrganizationEventInsert = (
	database: OrganizationDb,
	input: OrganizationEventInput
) => database.insert(organizationEvents).values(createOrganizationEventRecord(input));

export const appendOrganizationEvent = async (
	database: OrganizationDb,
	input: OrganizationEventInput
) => createOrganizationEventInsert(database, input);
