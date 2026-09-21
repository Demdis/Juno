import { z } from 'zod';
import { statementBodySchema } from '../statement-content';
import { votingButtonIconIds } from './voting-buttons';
import type {
	CardSubmission,
	ConversationAnswer,
	ConversationCard,
	ConversationLiveEvent,
	ConversationLiveMessage,
	ConversationClusterStatementResults,
	ConversationLiveSnapshot,
	ConversationLocator,
	ConversationVotingState,
	ParticipantClusterResult,
	SubmitConversationCardInput
} from './contracts';

export const conversationRouteSlugSchema = z
	.string()
	.trim()
	.min(1)
	.max(100)
	// Imported legacy conversations can have a trailing hyphen in their persisted slug.
	// Keep accepting those route locators while new slugs remain canonically generated.
	.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*-?$/);
const opaqueId = z.string().min(1).max(256);
const optionalText = z.string().max(2_000).optional();
const votingButtonLabelsSchema = z
	.object({
		agree: z.string().min(1).max(80),
		disagree: z.string().min(1).max(80),
		skip: z.string().min(1).max(80)
	})
	.strict();

export const conversationLocatorSchema: z.ZodType<ConversationLocator> = z
	.object({
		organizationSlug: conversationRouteSlugSchema,
		conversationSlug: conversationRouteSlugSchema
	})
	.strict();

export const conversationLanguagePreferenceInputSchema = z
	.object({
		organizationSlug: conversationRouteSlugSchema,
		conversationSlug: conversationRouteSlugSchema,
		language: z.string().min(2).max(35)
	})
	.strict();

export const participantStatementInputSchema = z
	.object({
		organizationSlug: conversationRouteSlugSchema,
		conversationSlug: conversationRouteSlugSchema,
		body: statementBodySchema
	})
	.strict();

const conversationOptionSchema = z
	.object({
		value: z.string().min(1).max(200),
		label: z.string().min(1).max(500),
		disabled: z.boolean().optional()
	})
	.strict();
const conversationOtherOptionSchema = z
	.object({
		label: z.string().min(1).max(500),
		placeholder: optionalText,
		maxLength: z.number().int().positive().max(10_000)
	})
	.strict();

export const conversationCardSchema: z.ZodType<ConversationCard> = z.discriminatedUnion('kind', [
	z
		.object({
			kind: z.literal('statement'),
			cardInstanceId: opaqueId,
			statement: z
				.object({
					text: z.string().min(1).max(20_000),
					attribution: z.string().min(1).max(300),
					avatarUrl: z.string().max(2_000).optional()
				})
				.strict(),
			translation: z
				.object({
					displayedLanguage: z.string().min(2).max(35),
					originalLanguage: z.string().min(2).max(35),
					languages: z
						.array(
							z
								.object({
									language: z.string().min(2).max(35),
									label: z.string().min(1).max(100),
									text: z.string().min(1).max(20_000)
								})
								.strict()
						)
						.min(2)
						.max(50)
				})
				.strict()
				.optional(),
			activity: z
				.object({
					liveParticipantCount: z.number().int().nonnegative(),
					asOf: z.iso.datetime()
				})
				.strict()
				.optional(),
			votingButtons: z
				.object({
					defaultLanguage: z.string().min(2).max(35),
					icons: z
						.object({
							agree: z.enum(votingButtonIconIds),
							disagree: z.enum(votingButtonIconIds),
							skip: z.enum(votingButtonIconIds)
						})
						.strict(),
					translations: z.record(z.string().min(2).max(35), votingButtonLabelsSchema)
				})
				.strict()
				.optional()
		})
		.strict(),
	z
		.object({
			kind: z.literal('agreement'),
			cardInstanceId: opaqueId,
			prompt: z.string().min(1).max(2_000)
		})
		.strict(),
	z
		.object({
			kind: z.literal('single-select'),
			cardInstanceId: opaqueId,
			prompt: z.string().min(1).max(2_000),
			options: z.array(conversationOptionSchema).min(1).max(100),
			other: conversationOtherOptionSchema.optional(),
			required: z.boolean()
		})
		.strict(),
	z
		.object({
			kind: z.literal('multiple-select'),
			cardInstanceId: opaqueId,
			prompt: z.string().min(1).max(2_000),
			options: z.array(conversationOptionSchema).min(1).max(100),
			other: conversationOtherOptionSchema.optional(),
			required: z.boolean(),
			maxSelections: z.number().int().positive().max(100).optional()
		})
		.strict(),
	z
		.object({
			kind: z.literal('short-text'),
			cardInstanceId: opaqueId,
			prompt: z.string().min(1).max(2_000),
			label: z.string().min(1).max(500),
			placeholder: optionalText,
			hint: optionalText,
			maxLength: z.number().int().positive().max(10_000),
			required: z.boolean()
		})
		.strict(),
	z
		.object({
			kind: z.literal('long-text'),
			cardInstanceId: opaqueId,
			prompt: z.string().min(1).max(2_000),
			label: z.string().min(1).max(500),
			placeholder: optionalText,
			hint: optionalText,
			maxLength: z.number().int().positive().max(100_000),
			required: z.boolean()
		})
		.strict(),
	z
		.object({
			kind: z.literal('email'),
			cardInstanceId: opaqueId,
			prompt: z.string().min(1).max(2_000),
			label: z.string().min(1).max(500).optional(),
			placeholder: optionalText,
			required: z.boolean()
		})
		.strict(),
	z
		.object({
			kind: z.literal('consent'),
			cardInstanceId: opaqueId,
			prompt: z.string().min(1).max(2_000),
			description: z.string().min(1).max(10_000),
			consentLabel: z.string().min(1).max(2_000),
			helpText: optionalText
		})
		.strict(),
	z
		.object({
			kind: z.literal('text'),
			cardInstanceId: opaqueId,
			title: z.string().min(1).max(2_000),
			body: z.string().min(1).max(20_000)
		})
		.strict(),
	z
		.object({
			kind: z.literal('sign-in'),
			cardInstanceId: opaqueId,
			title: z.string().min(1).max(2_000),
			body: z.string().min(1).max(20_000)
		})
		.strict(),
	z
		.object({
			kind: z.literal('cluster-result'),
			cardInstanceId: opaqueId,
			title: z.string().min(1).max(2_000),
			body: z.string().max(20_000).optional()
		})
		.strict(),
	z
		.object({
			kind: z.literal('rating'),
			cardInstanceId: opaqueId,
			prompt: z.string().min(1).max(2_000),
			ratingType: z.enum(['stars']),
			min: z.number().int().min(0).max(10),
			max: z.number().int().min(1).max(10),
			lowLabel: optionalText,
			highLabel: optionalText,
			required: z.boolean()
		})
		.strict()
]);

export const conversationAnswerSchema: z.ZodType<ConversationAnswer> = z.discriminatedUnion(
	'kind',
	[
		z
			.object({ kind: z.literal('statement'), value: z.enum(['agree', 'disagree', 'skip']) })
			.strict(),
		z
			.object({ kind: z.literal('agreement'), value: z.enum(['agree', 'disagree', 'skip']) })
			.strict(),
		z
			.object({
				kind: z.literal('single-select'),
				value: z.string().max(200).nullable(),
				otherText: z.string().max(10_000).optional()
			})
			.strict(),
		z
			.object({
				kind: z.literal('multiple-select'),
				values: z.array(z.string().max(200)).max(100),
				otherText: z.string().max(10_000).optional()
			})
			.strict(),
		z.object({ kind: z.literal('short-text'), value: z.string().max(10_000).nullable() }).strict(),
		z.object({ kind: z.literal('long-text'), value: z.string().max(100_000).nullable() }).strict(),
		z.object({ kind: z.literal('email'), value: z.string().max(2_000).nullable() }).strict(),
		z.object({ kind: z.literal('consent'), value: z.literal(true) }).strict(),
		z.object({ kind: z.literal('text'), value: z.literal(true) }).strict(),
		z.object({ kind: z.literal('sign-in'), value: z.literal('skip') }).strict(),
		z.object({ kind: z.literal('cluster-result'), value: z.literal(true) }).strict(),
		z.object({ kind: z.literal('rating'), value: z.number().int().nullable() }).strict()
	]
);

export const cardSubmissionSchema: z.ZodType<CardSubmission> = z
	.object({
		submissionId: z.uuid(),
		cardInstanceId: opaqueId,
		answer: conversationAnswerSchema
	})
	.strict();

export const submitConversationCardInputSchema: z.ZodType<SubmitConversationCardInput> = z
	.object({
		organizationSlug: conversationRouteSlugSchema,
		conversationSlug: conversationRouteSlugSchema,
		submissionId: z.uuid(),
		cardInstanceId: opaqueId,
		answer: conversationAnswerSchema
	})
	.strict();

const conversationSummarySchema = z
	.object({ id: opaqueId, title: z.string().min(1).max(500) })
	.strict();
const progressSchema = z
	.object({
		completed: z.number().int().nonnegative(),
		visible: z.boolean().optional(),
		target: z.number().int().nonnegative(),
		available: z.number().int().nonnegative()
	})
	.strict();

export const participantClusterResultSchema: z.ZodType<ParticipantClusterResult> =
	z.discriminatedUnion('status', [
		z.object({ status: z.literal('unavailable'), message: optionalText }).strict(),
		z
			.object({
				status: z.literal('processing'),
				requestedVoteVersion: z.number().int().nonnegative().optional(),
				message: optionalText
			})
			.strict(),
		z
			.object({
				status: z.literal('ready'),
				voteVersion: z.number().int().nonnegative(),
				generatedAt: z.iso.datetime(),
				cluster: z
					.object({
						id: opaqueId,
						label: z.string().min(1).max(500),
						summary: z.string().max(10_000).optional(),
						participantCount: z.number().int().nonnegative().optional()
					})
					.strict()
			})
			.strict(),
		z.object({ status: z.literal('failed'), message: z.string().min(1).max(2_000) }).strict()
	]);

const conversationClusterMapPointSchema = z
	.object({
		x: z.number().finite(),
		y: z.number().finite(),
		clusterId: z.string().min(1).max(200)
	})
	.strict();

export const conversationClusterMapSchema = z
	.object({
		resultId: opaqueId,
		voteVersion: z.number().int().nonnegative(),
		generatedAt: z.iso.datetime(),
		clusters: z.array(
			z
				.object({
					id: z.string().min(1).max(200),
					label: z.string().min(1).max(200),
					centerX: z.number().finite(),
					centerY: z.number().finite()
				})
				.strict()
		),
		points: z.array(conversationClusterMapPointSchema),
		me: conversationClusterMapPointSchema.nullable()
	})
	.strict();

const clusterStatementGroupStatSchema = z
	.object({
		clusterId: z.string().min(1).max(200),
		label: z.string().min(1).max(200),
		percentage: z.number().finite().min(0).max(1),
		skipPercentage: z.number().finite().min(0).max(1).optional()
	})
	.strict();

export const conversationClusterStatementResultsSchema: z.ZodType<ConversationClusterStatementResults> =
	z
		.object({
			resultId: opaqueId,
			voteVersion: z.number().int().nonnegative(),
			generatedAt: z.iso.datetime(),
			clusters: z.array(
				z.object({ id: z.string().min(1).max(200), label: z.string().min(1).max(200) }).strict()
			),
			consensusStatements: z.array(
				z
					.object({
						statementId: opaqueId,
						text: z.string().min(1).max(2_000),
						originalLanguage: z.string().min(2).max(35).optional(),
						translations: z
							.array(
								z
									.object({
										language: z.string().min(2).max(35),
										text: z.string().min(1).max(2_000)
									})
									.strict()
							)
							.optional(),
						meanAgreementPercentage: z.number().finite().min(0).max(1),
						consensusPoints: z.number().int().nonnegative(),
						groups: z.array(clusterStatementGroupStatSchema)
					})
					.strict()
			),
			groups: z.array(
				z
					.object({
						clusterId: z.string().min(1).max(200),
						label: z.string().min(1).max(200),
						statements: z.array(
							z
								.object({
									statementId: opaqueId,
									text: z.string().min(1).max(2_000),
									originalLanguage: z.string().min(2).max(35).optional(),
									translations: z
										.array(
											z
												.object({
													language: z.string().min(2).max(35),
													text: z.string().min(1).max(2_000)
												})
												.strict()
										)
										.optional(),
									agreementPercentage: z.number().finite().min(0).max(1),
									skipPercentage: z.number().finite().min(0).max(1).optional(),
									agreementCoefficient: z.number().finite(),
									disagreementCoefficient: z.number().finite(),
									skipCoefficient: z.number().finite().optional(),
									groups: z.array(clusterStatementGroupStatSchema)
								})
								.strict()
						)
					})
					.strict()
			)
		})
		.strict();

export const conversationLiveSnapshotSchema: z.ZodType<ConversationLiveSnapshot> = z
	.object({
		revision: z.number().int().nonnegative(),
		asOf: z.iso.datetime(),
		clusterResult: participantClusterResultSchema.nullable(),
		activeParticipantCount: z.number().int().nonnegative(),
		clusterMap: conversationClusterMapSchema.nullable(),
		clusterStatementResults: conversationClusterStatementResultsSchema.nullable()
	})
	.strict();

export const conversationLiveEventSchema: z.ZodType<ConversationLiveEvent> = z.discriminatedUnion(
	'type',
	[
		z
			.object({
				type: z.literal('live-users'),
				count: z.number().int().nonnegative(),
				asOf: z.iso.datetime()
			})
			.strict(),
		conversationClusterMapSchema
			.extend({
				type: z.literal('cluster-map'),
				statementResults: conversationClusterStatementResultsSchema.nullable()
			})
			.strict()
	]
);

export const conversationLiveMessageSchema: z.ZodType<ConversationLiveMessage> = z
	.object({
		type: z.literal('snapshot'),
		snapshot: conversationLiveSnapshotSchema
	})
	.strict();

export const conversationVotingStateSchema: z.ZodType<ConversationVotingState> =
	z.discriminatedUnion('status', [
		z
			.object({
				status: z.literal('active'),
				conversation: conversationSummarySchema,
				progress: progressSchema,
				clusterResult: participantClusterResultSchema,
				card: conversationCardSchema
			})
			.strict(),
		z
			.object({
				status: z.literal('completed'),
				conversation: conversationSummarySchema,
				progress: progressSchema,
				clusterResult: participantClusterResultSchema,
				reason: z.enum(['answered-all', 'conversation-closed', 'no-cards-available'])
			})
			.strict(),
		z
			.object({
				status: z.literal('interrupted'),
				conversation: conversationSummarySchema,
				progress: progressSchema,
				clusterResult: participantClusterResultSchema,
				interruption: z
					.object({
						reason: z.enum(['rate-limited', 'spam-protection']),
						title: z.string().min(1).max(500),
						message: z.string().min(1).max(2_000),
						retryAt: z.iso.datetime().optional(),
						action: z.enum(['retry', 'exit'])
					})
					.strict()
			})
			.strict()
	]);
