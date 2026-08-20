CREATE TABLE "organization_state" (
	"organization_id" text PRIMARY KEY NOT NULL,
	"participant_version" integer DEFAULT 0 NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "organization_state_participant_version_check" CHECK ("organization_state"."participant_version" >= 0)
);
--> statement-breakpoint
CREATE TABLE "organization_event" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text,
	"actor_type" text NOT NULL,
	"actor_id" text,
	"event_type" text NOT NULL,
	"subject_type" text NOT NULL,
	"subject_id" text,
	"visibility" text NOT NULL,
	"retention_class" text NOT NULL,
	"data" jsonb NOT NULL,
	"occurred_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "organization_event_actor_type_check" CHECK ("organization_event"."actor_type" in ('user', 'participant', 'system')),
	CONSTRAINT "organization_event_actor_id_check" CHECK (("organization_event"."actor_type" = 'system' and "organization_event"."actor_id" is null) or ("organization_event"."actor_type" in ('user', 'participant') and "organization_event"."actor_id" is not null)),
	CONSTRAINT "organization_event_visibility_check" CHECK ("organization_event"."visibility" in ('private', 'participant', 'public')),
	CONSTRAINT "organization_event_retention_class_check" CHECK ("organization_event"."retention_class" in ('standard', 'permanent')),
	CONSTRAINT "organization_event_subject_type_check" CHECK ("organization_event"."subject_type" in ('member', 'conversation', 'flow-card', 'statement'))
);
--> statement-breakpoint
CREATE TABLE "analysis_algorithm_version" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"version" text NOT NULL,
	"publication_generation" integer NOT NULL,
	"input_schema_version" integer NOT NULL,
	"output_schema_version" integer NOT NULL,
	"selection_strategy_version" text NOT NULL,
	"worker_image_digest" text NOT NULL,
	"configuration" jsonb,
	"configuration_sha256" text NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"retired_at" bigint,
	CONSTRAINT "analysis_algorithm_version_kind_version_uidx" UNIQUE("kind","version"),
	CONSTRAINT "analysis_algorithm_version_generation_uidx" UNIQUE("publication_generation"),
	CONSTRAINT "analysis_algorithm_version_kind_check" CHECK ("analysis_algorithm_version"."kind" = 'clustering'),
	CONSTRAINT "analysis_algorithm_version_publication_generation_check" CHECK ("analysis_algorithm_version"."publication_generation" >= 0),
	CONSTRAINT "analysis_algorithm_version_configuration_json_check" CHECK ("analysis_algorithm_version"."configuration" is null or jsonb_typeof("analysis_algorithm_version"."configuration") is not null),
	CONSTRAINT "analysis_algorithm_version_configuration_sha256_check" CHECK (length("analysis_algorithm_version"."configuration_sha256") = 64 and "analysis_algorithm_version"."configuration_sha256" !~ '[^0-9a-f]')
);
--> statement-breakpoint
CREATE TABLE "analysis_artifact" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"job_id" text NOT NULL,
	"attempt_id" text,
	"kind" text NOT NULL,
	"object_key" text NOT NULL,
	"schema_version" integer NOT NULL,
	"media_type" text NOT NULL,
	"content_encoding" text,
	"byte_size" integer NOT NULL,
	"sha256" text NOT NULL,
	"etag" text,
	"row_count" integer,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"verified_at" bigint,
	CONSTRAINT "analysis_artifact_object_key_uidx" UNIQUE("object_key"),
	CONSTRAINT "analysis_artifact_tenant_job_id_uidx" UNIQUE("organization_id","conversation_id","job_id","id"),
	CONSTRAINT "analysis_artifact_kind_check" CHECK ("analysis_artifact"."kind" in ('input-data', 'input-manifest', 'result-data', 'result-manifest', 'diagnostics')),
	CONSTRAINT "analysis_artifact_schema_version_check" CHECK ("analysis_artifact"."schema_version" >= 0),
	CONSTRAINT "analysis_artifact_byte_size_check" CHECK ("analysis_artifact"."byte_size" >= 0),
	CONSTRAINT "analysis_artifact_sha256_check" CHECK (length("analysis_artifact"."sha256") = 64 and "analysis_artifact"."sha256" !~ '[^0-9a-f]'),
	CONSTRAINT "analysis_artifact_row_count_check" CHECK ("analysis_artifact"."row_count" is null or "analysis_artifact"."row_count" >= 0),
	CONSTRAINT "analysis_artifact_attempt_shape_check" CHECK ((
				("analysis_artifact"."kind" in ('input-data', 'input-manifest') and "analysis_artifact"."attempt_id" is null)
				or ("analysis_artifact"."kind" in ('result-data', 'result-manifest', 'diagnostics') and "analysis_artifact"."attempt_id" is not null)
			))
);
--> statement-breakpoint
CREATE TABLE "analysis_job_attempt" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"job_id" text NOT NULL,
	"attempt_number" integer NOT NULL,
	"status" text NOT NULL,
	"fencing_token_sha256" text NOT NULL,
	"lease_expires_at" bigint NOT NULL,
	"claimed_at" bigint NOT NULL,
	"heartbeat_at" bigint NOT NULL,
	"completed_at" bigint,
	"error_code" text,
	"error_message" text,
	CONSTRAINT "analysis_job_attempt_tenant_job_id_uidx" UNIQUE("organization_id","conversation_id","job_id","id"),
	CONSTRAINT "analysis_job_attempt_number_uidx" UNIQUE("organization_id","conversation_id","job_id","attempt_number"),
	CONSTRAINT "analysis_job_attempt_number_check" CHECK ("analysis_job_attempt"."attempt_number" > 0),
	CONSTRAINT "analysis_job_attempt_status_check" CHECK ("analysis_job_attempt"."status" in ('active', 'succeeded', 'failed', 'expired', 'cancelled')),
	CONSTRAINT "analysis_job_attempt_fencing_token_sha256_check" CHECK (length("analysis_job_attempt"."fencing_token_sha256") = 64 and "analysis_job_attempt"."fencing_token_sha256" !~ '[^0-9a-f]')
);
--> statement-breakpoint
CREATE TABLE "analysis_job" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"window_id" text NOT NULL,
	"request_revision" integer NOT NULL,
	"analysis_input_version" integer NOT NULL,
	"source_vote_version" integer NOT NULL,
	"algorithm_version_id" text NOT NULL,
	"publication_generation" integer NOT NULL,
	"status" text NOT NULL,
	"hatchet_run_id" text,
	"started_at" bigint,
	"completed_at" bigint,
	"error_code" text,
	"error_message" text,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "analysis_job_tenant_id_uidx" UNIQUE("organization_id","conversation_id","id"),
	CONSTRAINT "analysis_job_domain_identity_uidx" UNIQUE("organization_id","conversation_id","analysis_input_version","algorithm_version_id","publication_generation"),
	CONSTRAINT "analysis_job_request_revision_check" CHECK ("analysis_job"."request_revision" >= 0),
	CONSTRAINT "analysis_job_analysis_input_version_check" CHECK ("analysis_job"."analysis_input_version" >= 0),
	CONSTRAINT "analysis_job_source_vote_version_check" CHECK ("analysis_job"."source_vote_version" >= 0 and "analysis_job"."source_vote_version" <= "analysis_job"."analysis_input_version"),
	CONSTRAINT "analysis_job_publication_generation_check" CHECK ("analysis_job"."publication_generation" >= 0),
	CONSTRAINT "analysis_job_status_check" CHECK ("analysis_job"."status" in ('queued', 'running', 'succeeded', 'insufficient-data', 'failed', 'cancelled', 'superseded'))
);
--> statement-breakpoint
CREATE TABLE "analysis_result" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"job_id" text NOT NULL,
	"attempt_id" text NOT NULL,
	"status" text NOT NULL,
	"analysis_input_version" integer NOT NULL,
	"source_vote_version" integer NOT NULL,
	"algorithm_version_id" text NOT NULL,
	"publication_generation" integer NOT NULL,
	"result_artifact_id" text NOT NULL,
	"result_manifest_artifact_id" text NOT NULL,
	"participant_count" integer NOT NULL,
	"participants_clustered" integer NOT NULL,
	"vote_count" integer NOT NULL,
	"statement_count" integer NOT NULL,
	"cluster_count" integer NOT NULL,
	"expected_cluster_projection_count" integer NOT NULL,
	"expected_participant_projection_count" integer NOT NULL,
	"expected_statement_projection_count" integer NOT NULL,
	"expected_cluster_statement_projection_count" integer NOT NULL,
	"last_vote_at" bigint,
	"generated_at" bigint NOT NULL,
	"validated_at" bigint,
	"projection_verified_at" bigint,
	"rejection_code" text,
	"rejection_message" text,
	"retention_class" text DEFAULT 'standard' NOT NULL,
	"pinned_at" bigint,
	"superseded_at" bigint,
	"delete_after" bigint,
	CONSTRAINT "analysis_result_tenant_id_uidx" UNIQUE("organization_id","conversation_id","id"),
	CONSTRAINT "analysis_result_job_attempt_uidx" UNIQUE("organization_id","conversation_id","job_id","attempt_id"),
	CONSTRAINT "analysis_result_status_check" CHECK ("analysis_result"."status" in ('staging', 'ready', 'rejected')),
	CONSTRAINT "analysis_result_analysis_input_version_check" CHECK ("analysis_result"."analysis_input_version" >= 0),
	CONSTRAINT "analysis_result_source_vote_version_check" CHECK ("analysis_result"."source_vote_version" >= 0 and "analysis_result"."source_vote_version" <= "analysis_result"."analysis_input_version"),
	CONSTRAINT "analysis_result_publication_generation_check" CHECK ("analysis_result"."publication_generation" >= 0),
	CONSTRAINT "analysis_result_counts_check" CHECK ("analysis_result"."participant_count" >= 0
				and "analysis_result"."participants_clustered" >= 0
				and "analysis_result"."participants_clustered" <= "analysis_result"."participant_count"
				and "analysis_result"."vote_count" >= 0
				and "analysis_result"."statement_count" >= 0
				and "analysis_result"."cluster_count" >= 0
				and "analysis_result"."expected_cluster_projection_count" >= 0
				and "analysis_result"."expected_participant_projection_count" >= 0
				and "analysis_result"."expected_statement_projection_count" >= 0
				and "analysis_result"."expected_cluster_statement_projection_count" >= 0),
	CONSTRAINT "analysis_result_retention_class_check" CHECK ("analysis_result"."retention_class" in ('transient', 'standard', 'milestone', 'final')),
	CONSTRAINT "analysis_result_ready_shape_check" CHECK ("analysis_result"."status" <> 'ready' or ("analysis_result"."validated_at" is not null and "analysis_result"."projection_verified_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "cluster_result_cluster_statement" (
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"result_id" text NOT NULL,
	"cluster_id" text NOT NULL,
	"statement_id" text NOT NULL,
	"agreement_count" integer NOT NULL,
	"disagreement_count" integer NOT NULL,
	"skip_count" integer NOT NULL,
	"unseen_count" integer NOT NULL,
	"agreement_percentage" real NOT NULL,
	"cluster_defining_pos_coefficient" real NOT NULL,
	"cluster_defining_neg_coefficient" real NOT NULL,
	"cluster_defining_skip_coefficient" real NOT NULL,
	"selection_score" real NOT NULL,
	"selection_rank" integer NOT NULL,
	CONSTRAINT "cluster_result_cluster_statement_pk" PRIMARY KEY("organization_id","conversation_id","result_id","cluster_id","statement_id"),
	CONSTRAINT "cluster_result_cluster_statement_selection_rank_uidx" UNIQUE("organization_id","conversation_id","result_id","cluster_id","selection_rank"),
	CONSTRAINT "cluster_result_cluster_statement_vote_counts_check" CHECK ("cluster_result_cluster_statement"."agreement_count" >= 0 and "cluster_result_cluster_statement"."disagreement_count" >= 0 and "cluster_result_cluster_statement"."skip_count" >= 0 and "cluster_result_cluster_statement"."unseen_count" >= 0),
	CONSTRAINT "cluster_result_cluster_statement_agreement_percentage_check" CHECK ("cluster_result_cluster_statement"."agreement_percentage" >= 0 and "cluster_result_cluster_statement"."agreement_percentage" <= 1),
	CONSTRAINT "cluster_result_cluster_statement_selection_rank_check" CHECK ("cluster_result_cluster_statement"."selection_rank" > 0)
);
--> statement-breakpoint
CREATE TABLE "cluster_result_cluster" (
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"result_id" text NOT NULL,
	"cluster_id" text NOT NULL,
	"label" text NOT NULL,
	"summary" text,
	"participant_count" integer NOT NULL,
	"center_x" real NOT NULL,
	"center_y" real NOT NULL,
	CONSTRAINT "cluster_result_cluster_pk" PRIMARY KEY("organization_id","conversation_id","result_id","cluster_id"),
	CONSTRAINT "cluster_result_cluster_participant_count_check" CHECK ("cluster_result_cluster"."participant_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "cluster_result_participant" (
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"result_id" text NOT NULL,
	"participant_id" text NOT NULL,
	"cluster_id" text NOT NULL,
	"x" real NOT NULL,
	"y" real NOT NULL,
	CONSTRAINT "cluster_result_participant_pk" PRIMARY KEY("organization_id","conversation_id","result_id","participant_id")
);
--> statement-breakpoint
CREATE TABLE "cluster_result_statement" (
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"result_id" text NOT NULL,
	"statement_id" text NOT NULL,
	"mean_agreement_percentage" real NOT NULL,
	"consensus_points" integer NOT NULL,
	"polarization_measurement" real NOT NULL,
	"consensus_rank" integer NOT NULL,
	"polarization_rank" integer NOT NULL,
	"global_selection_score" real NOT NULL,
	"global_selection_rank" integer NOT NULL,
	CONSTRAINT "cluster_result_statement_pk" PRIMARY KEY("organization_id","conversation_id","result_id","statement_id"),
	CONSTRAINT "cluster_result_statement_consensus_rank_uidx" UNIQUE("organization_id","conversation_id","result_id","consensus_rank"),
	CONSTRAINT "cluster_result_statement_polarization_rank_uidx" UNIQUE("organization_id","conversation_id","result_id","polarization_rank"),
	CONSTRAINT "cluster_result_statement_global_selection_rank_uidx" UNIQUE("organization_id","conversation_id","result_id","global_selection_rank"),
	CONSTRAINT "cluster_result_statement_mean_agreement_percentage_check" CHECK ("cluster_result_statement"."mean_agreement_percentage" >= 0 and "cluster_result_statement"."mean_agreement_percentage" <= 1),
	CONSTRAINT "cluster_result_statement_consensus_points_check" CHECK ("cluster_result_statement"."consensus_points" >= 0),
	CONSTRAINT "cluster_result_statement_polarization_measurement_check" CHECK ("cluster_result_statement"."polarization_measurement" >= 0),
	CONSTRAINT "cluster_result_statement_consensus_rank_check" CHECK ("cluster_result_statement"."consensus_rank" > 0),
	CONSTRAINT "cluster_result_statement_polarization_rank_check" CHECK ("cluster_result_statement"."polarization_rank" > 0),
	CONSTRAINT "cluster_result_statement_global_selection_rank_check" CHECK ("cluster_result_statement"."global_selection_rank" > 0)
);
--> statement-breakpoint
CREATE TABLE "conversation_analysis_publication" (
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"active_result_id" text NOT NULL,
	"revision" integer NOT NULL,
	"published_at" bigint NOT NULL,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "conversation_analysis_publication_pk" PRIMARY KEY("organization_id","conversation_id"),
	CONSTRAINT "conversation_analysis_publication_revision_check" CHECK ("conversation_analysis_publication"."revision" >= 0)
);
--> statement-breakpoint
CREATE TABLE "conversation_analysis_request" (
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"window_id" text,
	"request_revision" integer NOT NULL,
	"status" text NOT NULL,
	"reason" text,
	"target_input_version" integer NOT NULL,
	"target_vote_version" integer NOT NULL,
	"desired_algorithm_version_id" text,
	"publication_generation" integer NOT NULL,
	"eligible_at" bigint,
	"dispatched_at" bigint,
	"hatchet_run_id" text,
	"last_completed_input_version" integer,
	"last_completed_at" bigint,
	"last_error_code" text,
	"last_error_message" text,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "conversation_analysis_request_pk" PRIMARY KEY("organization_id","conversation_id"),
	CONSTRAINT "conversation_analysis_request_request_revision_check" CHECK ("conversation_analysis_request"."request_revision" >= 0),
	CONSTRAINT "conversation_analysis_request_status_check" CHECK ("conversation_analysis_request"."status" in ('idle', 'pending', 'dispatched', 'processing')),
	CONSTRAINT "conversation_analysis_request_reason_check" CHECK ("conversation_analysis_request"."reason" is null or "conversation_analysis_request"."reason" in ('vote-window', 'manual', 'closure', 'algorithm-upgrade', 'reconcile')),
	CONSTRAINT "conversation_analysis_request_target_input_version_check" CHECK ("conversation_analysis_request"."target_input_version" >= 0),
	CONSTRAINT "conversation_analysis_request_target_vote_version_check" CHECK ("conversation_analysis_request"."target_vote_version" >= 0 and "conversation_analysis_request"."target_vote_version" <= "conversation_analysis_request"."target_input_version"),
	CONSTRAINT "conversation_analysis_request_publication_generation_check" CHECK ("conversation_analysis_request"."publication_generation" >= 0),
	CONSTRAINT "conversation_analysis_request_last_completed_input_version_check" CHECK ("conversation_analysis_request"."last_completed_input_version" is null or "conversation_analysis_request"."last_completed_input_version" >= 0),
	CONSTRAINT "conversation_analysis_request_status_shape_check" CHECK ((
				("conversation_analysis_request"."status" = 'idle'
					and "conversation_analysis_request"."window_id" is null
					and "conversation_analysis_request"."reason" is null
					and "conversation_analysis_request"."eligible_at" is null
					and "conversation_analysis_request"."dispatched_at" is null
					and "conversation_analysis_request"."hatchet_run_id" is null)
				or ("conversation_analysis_request"."status" = 'pending'
					and "conversation_analysis_request"."window_id" is not null
					and "conversation_analysis_request"."reason" is not null
					and "conversation_analysis_request"."eligible_at" is not null
					and "conversation_analysis_request"."dispatched_at" is null
					and "conversation_analysis_request"."hatchet_run_id" is null)
				or ("conversation_analysis_request"."status" in ('dispatched', 'processing')
					and "conversation_analysis_request"."window_id" is not null
					and "conversation_analysis_request"."reason" is not null
					and "conversation_analysis_request"."eligible_at" is not null
					and "conversation_analysis_request"."dispatched_at" is not null
					and "conversation_analysis_request"."hatchet_run_id" is not null)
			))
);
--> statement-breakpoint
CREATE TABLE "conversation" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"markdown_header" text,
	"markdown_footer" text,
	"access_mode" text DEFAULT 'public_unlisted' NOT NULL,
	"authentication_required" boolean DEFAULT false NOT NULL,
	"participant_statements_enabled" boolean DEFAULT false NOT NULL,
	"pending_statements_visible" boolean DEFAULT true NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"default_language" text DEFAULT 'en' NOT NULL,
	"additional_languages" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"voting_buttons" jsonb,
	"initial_vote_target" integer DEFAULT 8 NOT NULL,
	"vote_version" integer DEFAULT 0 NOT NULL,
	"analysis_input_version" integer DEFAULT 0 NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "conversation_organization_id_uidx" UNIQUE("organization_id","id"),
	CONSTRAINT "conversation_organization_slug_uidx" UNIQUE("organization_id","slug"),
	CONSTRAINT "conversation_access_mode_check" CHECK ("conversation"."access_mode" in ('public_listed', 'public_unlisted', 'private')),
	CONSTRAINT "conversation_status_check" CHECK ("conversation"."status" in ('draft', 'open', 'closed', 'archived')),
	CONSTRAINT "conversation_additional_languages_json_check" CHECK (jsonb_typeof("conversation"."additional_languages") = 'array'),
	CONSTRAINT "conversation_voting_buttons_json_check" CHECK ("conversation"."voting_buttons" is null or (jsonb_typeof("conversation"."voting_buttons") = 'object')),
	CONSTRAINT "conversation_initial_vote_target_check" CHECK ("conversation"."initial_vote_target" >= 0),
	CONSTRAINT "conversation_vote_version_check" CHECK ("conversation"."vote_version" >= 0),
	CONSTRAINT "conversation_analysis_input_version_check" CHECK ("conversation"."analysis_input_version" >= 0)
);
--> statement-breakpoint
CREATE TABLE "statement" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"participant_id" text,
	"body" text NOT NULL,
	"original_language" text DEFAULT 'en' NOT NULL,
	"author_name" text,
	"author_avatar_url" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"rejection_comment" text,
	"rejection_type" text,
	"moderated_by_user_id" text,
	"moderated_at" bigint,
	"position" integer,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "statement_organization_conversation_id_uidx" UNIQUE("organization_id","conversation_id","id"),
	CONSTRAINT "statement_status_check" CHECK ("statement"."status" in ('draft', 'published', 'rejected', 'archived')),
	CONSTRAINT "statement_original_language_check" CHECK (length("statement"."original_language") between 2 and 35),
	CONSTRAINT "statement_position_check" CHECK ("statement"."position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "conversation_access_grant" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"member_id" text NOT NULL,
	"access_level" text DEFAULT 'viewer' NOT NULL,
	"granted_by_user_id" text NOT NULL,
	"granted_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"revoked_by_user_id" text,
	"revoked_at" bigint,
	CONSTRAINT "conversation_access_grant_member_uidx" UNIQUE("organization_id","conversation_id","member_id"),
	CONSTRAINT "conversation_access_grant_access_level_check" CHECK ("conversation_access_grant"."access_level" in ('viewer', 'moderator')),
	CONSTRAINT "conversation_access_grant_revocation_check" CHECK (("conversation_access_grant"."revoked_at" is null and "conversation_access_grant"."revoked_by_user_id" is null) or ("conversation_access_grant"."revoked_at" is not null and "conversation_access_grant"."revoked_by_user_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "conversation_card_submission" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"participant_id" text NOT NULL,
	"subject_type" text NOT NULL,
	"subject_id" text NOT NULL,
	"answer_fingerprint" text NOT NULL,
	"submitted_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "conversation_card_submission_tenant_id_uidx" UNIQUE("organization_id","conversation_id","id"),
	CONSTRAINT "conversation_card_submission_subject_uidx" UNIQUE("organization_id","conversation_id","participant_id","subject_type","subject_id"),
	CONSTRAINT "conversation_card_submission_subject_type_check" CHECK ("conversation_card_submission"."subject_type" in ('statement', 'flow-card'))
);
--> statement-breakpoint
CREATE TABLE "conversation_flow_card" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"kind" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"position" integer,
	"config" jsonb NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "conversation_flow_card_tenant_id_uidx" UNIQUE("organization_id","conversation_id","id"),
	CONSTRAINT "conversation_flow_card_kind_check" CHECK ("conversation_flow_card"."kind" in ('agreement', 'single-select', 'multiple-select', 'short-text', 'long-text', 'email', 'consent', 'text', 'cluster-result')),
	CONSTRAINT "conversation_flow_card_status_check" CHECK ("conversation_flow_card"."status" in ('draft', 'active', 'archived')),
	CONSTRAINT "conversation_flow_card_position_check" CHECK ("conversation_flow_card"."position" is null or "conversation_flow_card"."position" >= 0),
	CONSTRAINT "conversation_flow_card_config_check" CHECK (jsonb_typeof("conversation_flow_card"."config") is not null)
);
--> statement-breakpoint
CREATE TABLE "conversation_cluster_state" (
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"status" text DEFAULT 'unavailable' NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	"target_vote_version" integer,
	"published_vote_version" integer,
	"started_at" bigint,
	"completed_at" bigint,
	"error_message" text,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "conversation_cluster_state_pk" PRIMARY KEY("organization_id","conversation_id"),
	CONSTRAINT "conversation_cluster_state_status_check" CHECK ("conversation_cluster_state"."status" in ('unavailable', 'processing', 'ready', 'failed')),
	CONSTRAINT "conversation_cluster_state_revision_check" CHECK ("conversation_cluster_state"."revision" >= 0),
	CONSTRAINT "conversation_cluster_state_target_version_check" CHECK ("conversation_cluster_state"."target_vote_version" is null or "conversation_cluster_state"."target_vote_version" >= 0),
	CONSTRAINT "conversation_cluster_state_published_version_check" CHECK ("conversation_cluster_state"."published_vote_version" is null or "conversation_cluster_state"."published_vote_version" >= 0)
);
--> statement-breakpoint
CREATE TABLE "conversation_participant_activity" (
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"participant_id" text NOT NULL,
	"last_voted_at" bigint NOT NULL,
	"expires_at" bigint NOT NULL,
	CONSTRAINT "conversation_participant_activity_pk" PRIMARY KEY("organization_id","conversation_id","participant_id"),
	CONSTRAINT "conversation_participant_activity_expiry_check" CHECK ("conversation_participant_activity"."expires_at" > "conversation_participant_activity"."last_voted_at")
);
--> statement-breakpoint
CREATE TABLE "participant_cluster_assignment" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"participant_id" text NOT NULL,
	"vote_version" integer NOT NULL,
	"cluster_id" text NOT NULL,
	"cluster_label" text NOT NULL,
	"cluster_summary" text,
	"participant_count" integer,
	"generated_at" bigint NOT NULL,
	CONSTRAINT "participant_cluster_assignment_tenant_id_uidx" UNIQUE("organization_id","conversation_id","id"),
	CONSTRAINT "participant_cluster_assignment_participant_uidx" UNIQUE("organization_id","conversation_id","participant_id"),
	CONSTRAINT "participant_cluster_assignment_vote_version_check" CHECK ("participant_cluster_assignment"."vote_version" >= 0),
	CONSTRAINT "participant_cluster_assignment_count_check" CHECK ("participant_cluster_assignment"."participant_count" is null or "participant_cluster_assignment"."participant_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "conversation_surface_content" (
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"surface" text NOT NULL,
	"language" text NOT NULL,
	"header_markdown" text,
	"footer_markdown" text,
	CONSTRAINT "conversation_surface_content_scope_uidx" UNIQUE("organization_id","conversation_id","surface","language"),
	CONSTRAINT "conversation_surface_content_surface_check" CHECK ("conversation_surface_content"."surface" in ('voting', 'report')),
	CONSTRAINT "conversation_surface_content_language_check" CHECK (length("conversation_surface_content"."language") between 2 and 35),
	CONSTRAINT "conversation_surface_content_value_check" CHECK ("conversation_surface_content"."header_markdown" is not null or "conversation_surface_content"."footer_markdown" is not null)
);
--> statement-breakpoint
CREATE TABLE "metadata_answer" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"participant_id" text NOT NULL,
	"flow_card_id" text NOT NULL,
	"submission_id" text NOT NULL,
	"kind" text NOT NULL,
	"answer_json" jsonb NOT NULL,
	"answered_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "metadata_answer_tenant_id_uidx" UNIQUE("organization_id","conversation_id","id"),
	CONSTRAINT "metadata_answer_participant_card_uidx" UNIQUE("organization_id","conversation_id","participant_id","flow_card_id"),
	CONSTRAINT "metadata_answer_submission_uidx" UNIQUE("organization_id","conversation_id","submission_id"),
	CONSTRAINT "metadata_answer_kind_check" CHECK ("metadata_answer"."kind" in ('agreement', 'single-select', 'multiple-select', 'short-text', 'long-text', 'email', 'consent')),
	CONSTRAINT "metadata_answer_json_check" CHECK (jsonb_typeof("metadata_answer"."answer_json") is not null)
);
--> statement-breakpoint
CREATE TABLE "participant_merge" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"source_participant_id" text NOT NULL,
	"target_participant_id" text NOT NULL,
	"participant_version" integer NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "participant_merge_organization_id_uidx" UNIQUE("organization_id","id"),
	CONSTRAINT "participant_merge_source_uidx" UNIQUE("organization_id","source_participant_id"),
	CONSTRAINT "participant_merge_version_uidx" UNIQUE("organization_id","participant_version"),
	CONSTRAINT "participant_merge_distinct_participants_check" CHECK ("participant_merge"."source_participant_id" <> "participant_merge"."target_participant_id"),
	CONSTRAINT "participant_merge_version_check" CHECK ("participant_merge"."participant_version" > 0)
);
--> statement-breakpoint
CREATE TABLE "participant" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"member_id" text,
	"status" text DEFAULT 'active' NOT NULL,
	"merged_into_id" text,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"linked_at" bigint,
	CONSTRAINT "participant_organization_id_uidx" UNIQUE("organization_id","id"),
	CONSTRAINT "participant_organization_member_uidx" UNIQUE("organization_id","member_id"),
	CONSTRAINT "participant_state_check" CHECK ((
				("participant"."status" = 'anonymous' and "participant"."member_id" is null and "participant"."merged_into_id" is null)
				or ("participant"."status" = 'active' and "participant"."member_id" is not null and "participant"."merged_into_id" is null)
				or ("participant"."status" = 'detached' and "participant"."member_id" is null and "participant"."merged_into_id" is null)
				or ("participant"."status" = 'merged' and "participant"."member_id" is null and "participant"."merged_into_id" is not null)
			)),
	CONSTRAINT "participant_not_merged_into_self_check" CHECK ("participant"."merged_into_id" is null or "participant"."merged_into_id" <> "participant"."id")
);
--> statement-breakpoint
CREATE TABLE "statement_translation" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"statement_id" text NOT NULL,
	"language" text NOT NULL,
	"label" text NOT NULL,
	"body" text NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "statement_translation_statement_language_uidx" UNIQUE("organization_id","conversation_id","statement_id","language"),
	CONSTRAINT "statement_translation_language_check" CHECK (length("statement_translation"."language") between 2 and 35),
	CONSTRAINT "statement_translation_label_check" CHECK (length("statement_translation"."label") between 1 and 100),
	CONSTRAINT "statement_translation_body_check" CHECK (length("statement_translation"."body") > 0)
);
--> statement-breakpoint
CREATE TABLE "vote_abuse_incident" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"participant_id" text NOT NULL,
	"kind" text NOT NULL,
	"detected_at" bigint NOT NULL,
	"blocked_until" bigint NOT NULL,
	CONSTRAINT "vote_abuse_incident_organization_id_uidx" UNIQUE("organization_id","id"),
	CONSTRAINT "vote_abuse_incident_kind_check" CHECK ("vote_abuse_incident"."kind" = 'rapid_voting'),
	CONSTRAINT "vote_abuse_incident_window_check" CHECK ("vote_abuse_incident"."blocked_until" > "vote_abuse_incident"."detected_at")
);
--> statement-breakpoint
CREATE TABLE "vote_invalidation" (
	"vote_id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"superseded_by_vote_id" text,
	"participant_merge_id" text,
	"abuse_incident_id" text,
	"reason" text NOT NULL,
	"analysis_input_version" integer DEFAULT 0 NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "vote_invalidation_distinct_votes_check" CHECK ("vote_invalidation"."superseded_by_vote_id" is null or "vote_invalidation"."vote_id" <> "vote_invalidation"."superseded_by_vote_id"),
	CONSTRAINT "vote_invalidation_analysis_input_version_check" CHECK ("vote_invalidation"."analysis_input_version" >= 0),
	CONSTRAINT "vote_invalidation_reason_check" CHECK ((
				("vote_invalidation"."reason" = 'account_merge'
					and "vote_invalidation"."superseded_by_vote_id" is not null
					and "vote_invalidation"."participant_merge_id" is not null
					and "vote_invalidation"."abuse_incident_id" is null)
				or ("vote_invalidation"."reason" = 'rapid_voting'
					and "vote_invalidation"."superseded_by_vote_id" is null
					and "vote_invalidation"."participant_merge_id" is null
					and "vote_invalidation"."abuse_incident_id" is not null)
			))
);
--> statement-breakpoint
CREATE TABLE "vote" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"participant_id" text NOT NULL,
	"statement_id" text NOT NULL,
	"value" text NOT NULL,
	"vote_version" integer NOT NULL,
	"idempotency_key" text NOT NULL,
	"cast_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "vote_organization_conversation_id_uidx" UNIQUE("organization_id","conversation_id","id"),
	CONSTRAINT "vote_participant_statement_uidx" UNIQUE("organization_id","conversation_id","participant_id","statement_id"),
	CONSTRAINT "vote_conversation_version_uidx" UNIQUE("organization_id","conversation_id","vote_version"),
	CONSTRAINT "vote_conversation_idempotency_uidx" UNIQUE("organization_id","conversation_id","idempotency_key"),
	CONSTRAINT "vote_value_check" CHECK ("vote"."value" in ('agree', 'disagree', 'skip')),
	CONSTRAINT "vote_version_check" CHECK ("vote"."vote_version" > 0)
);
--> statement-breakpoint
ALTER TABLE "organization_event" ADD CONSTRAINT "organization_event_organization_id_organization_state_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization_state"("organization_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_event" ADD CONSTRAINT "organization_event_conversation_id_conversation_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysis_artifact" ADD CONSTRAINT "analysis_artifact_job_fk" FOREIGN KEY ("organization_id","conversation_id","job_id") REFERENCES "public"."analysis_job"("organization_id","conversation_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysis_artifact" ADD CONSTRAINT "analysis_artifact_attempt_fk" FOREIGN KEY ("organization_id","conversation_id","job_id","attempt_id") REFERENCES "public"."analysis_job_attempt"("organization_id","conversation_id","job_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysis_job_attempt" ADD CONSTRAINT "analysis_job_attempt_job_fk" FOREIGN KEY ("organization_id","conversation_id","job_id") REFERENCES "public"."analysis_job"("organization_id","conversation_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysis_job" ADD CONSTRAINT "analysis_job_algorithm_version_id_analysis_algorithm_version_id_fk" FOREIGN KEY ("algorithm_version_id") REFERENCES "public"."analysis_algorithm_version"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysis_job" ADD CONSTRAINT "analysis_job_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysis_result" ADD CONSTRAINT "analysis_result_algorithm_version_id_analysis_algorithm_version_id_fk" FOREIGN KEY ("algorithm_version_id") REFERENCES "public"."analysis_algorithm_version"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysis_result" ADD CONSTRAINT "analysis_result_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysis_result" ADD CONSTRAINT "analysis_result_job_fk" FOREIGN KEY ("organization_id","conversation_id","job_id") REFERENCES "public"."analysis_job"("organization_id","conversation_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysis_result" ADD CONSTRAINT "analysis_result_attempt_fk" FOREIGN KEY ("organization_id","conversation_id","job_id","attempt_id") REFERENCES "public"."analysis_job_attempt"("organization_id","conversation_id","job_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysis_result" ADD CONSTRAINT "analysis_result_data_artifact_fk" FOREIGN KEY ("organization_id","conversation_id","job_id","result_artifact_id") REFERENCES "public"."analysis_artifact"("organization_id","conversation_id","job_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysis_result" ADD CONSTRAINT "analysis_result_manifest_artifact_fk" FOREIGN KEY ("organization_id","conversation_id","job_id","result_manifest_artifact_id") REFERENCES "public"."analysis_artifact"("organization_id","conversation_id","job_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cluster_result_cluster_statement" ADD CONSTRAINT "cluster_result_cluster_statement_cluster_fk" FOREIGN KEY ("organization_id","conversation_id","result_id","cluster_id") REFERENCES "public"."cluster_result_cluster"("organization_id","conversation_id","result_id","cluster_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cluster_result_cluster_statement" ADD CONSTRAINT "cluster_result_cluster_statement_statement_fk" FOREIGN KEY ("organization_id","conversation_id","statement_id") REFERENCES "public"."statement"("organization_id","conversation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cluster_result_cluster" ADD CONSTRAINT "cluster_result_cluster_result_fk" FOREIGN KEY ("organization_id","conversation_id","result_id") REFERENCES "public"."analysis_result"("organization_id","conversation_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cluster_result_participant" ADD CONSTRAINT "cluster_result_participant_result_fk" FOREIGN KEY ("organization_id","conversation_id","result_id") REFERENCES "public"."analysis_result"("organization_id","conversation_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cluster_result_participant" ADD CONSTRAINT "cluster_result_participant_participant_fk" FOREIGN KEY ("organization_id","participant_id") REFERENCES "public"."participant"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cluster_result_participant" ADD CONSTRAINT "cluster_result_participant_cluster_fk" FOREIGN KEY ("organization_id","conversation_id","result_id","cluster_id") REFERENCES "public"."cluster_result_cluster"("organization_id","conversation_id","result_id","cluster_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cluster_result_statement" ADD CONSTRAINT "cluster_result_statement_result_fk" FOREIGN KEY ("organization_id","conversation_id","result_id") REFERENCES "public"."analysis_result"("organization_id","conversation_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cluster_result_statement" ADD CONSTRAINT "cluster_result_statement_statement_fk" FOREIGN KEY ("organization_id","conversation_id","statement_id") REFERENCES "public"."statement"("organization_id","conversation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_analysis_publication" ADD CONSTRAINT "conversation_analysis_publication_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_analysis_publication" ADD CONSTRAINT "conversation_analysis_publication_active_result_fk" FOREIGN KEY ("organization_id","conversation_id","active_result_id") REFERENCES "public"."analysis_result"("organization_id","conversation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_analysis_request" ADD CONSTRAINT "conversation_analysis_request_desired_algorithm_version_id_analysis_algorithm_version_id_fk" FOREIGN KEY ("desired_algorithm_version_id") REFERENCES "public"."analysis_algorithm_version"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_analysis_request" ADD CONSTRAINT "conversation_analysis_request_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation" ADD CONSTRAINT "conversation_organization_id_organization_state_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization_state"("organization_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "statement" ADD CONSTRAINT "statement_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "statement" ADD CONSTRAINT "statement_participant_fk" FOREIGN KEY ("organization_id","participant_id") REFERENCES "public"."participant"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_access_grant" ADD CONSTRAINT "conversation_access_grant_organization_id_organization_state_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization_state"("organization_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_access_grant" ADD CONSTRAINT "conversation_access_grant_conversation_id_conversation_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_card_submission" ADD CONSTRAINT "conversation_card_submission_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_card_submission" ADD CONSTRAINT "conversation_card_submission_participant_fk" FOREIGN KEY ("organization_id","participant_id") REFERENCES "public"."participant"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_flow_card" ADD CONSTRAINT "conversation_flow_card_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_cluster_state" ADD CONSTRAINT "conversation_cluster_state_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_participant_activity" ADD CONSTRAINT "conversation_participant_activity_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_participant_activity" ADD CONSTRAINT "conversation_participant_activity_participant_fk" FOREIGN KEY ("organization_id","participant_id") REFERENCES "public"."participant"("organization_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participant_cluster_assignment" ADD CONSTRAINT "participant_cluster_assignment_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participant_cluster_assignment" ADD CONSTRAINT "participant_cluster_assignment_participant_fk" FOREIGN KEY ("organization_id","participant_id") REFERENCES "public"."participant"("organization_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_surface_content" ADD CONSTRAINT "conversation_surface_content_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "metadata_answer" ADD CONSTRAINT "metadata_answer_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "metadata_answer" ADD CONSTRAINT "metadata_answer_participant_fk" FOREIGN KEY ("organization_id","participant_id") REFERENCES "public"."participant"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "metadata_answer" ADD CONSTRAINT "metadata_answer_flow_card_fk" FOREIGN KEY ("organization_id","conversation_id","flow_card_id") REFERENCES "public"."conversation_flow_card"("organization_id","conversation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "metadata_answer" ADD CONSTRAINT "metadata_answer_submission_fk" FOREIGN KEY ("organization_id","conversation_id","submission_id") REFERENCES "public"."conversation_card_submission"("organization_id","conversation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participant_merge" ADD CONSTRAINT "participant_merge_organization_id_organization_state_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization_state"("organization_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participant_merge" ADD CONSTRAINT "participant_merge_source_fk" FOREIGN KEY ("organization_id","source_participant_id") REFERENCES "public"."participant"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participant_merge" ADD CONSTRAINT "participant_merge_target_fk" FOREIGN KEY ("organization_id","target_participant_id") REFERENCES "public"."participant"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participant" ADD CONSTRAINT "participant_organization_id_organization_state_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization_state"("organization_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participant" ADD CONSTRAINT "participant_merged_into_fk" FOREIGN KEY ("organization_id","merged_into_id") REFERENCES "public"."participant"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "statement_translation" ADD CONSTRAINT "statement_translation_statement_fk" FOREIGN KEY ("organization_id","conversation_id","statement_id") REFERENCES "public"."statement"("organization_id","conversation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vote_abuse_incident" ADD CONSTRAINT "vote_abuse_incident_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vote_abuse_incident" ADD CONSTRAINT "vote_abuse_incident_participant_fk" FOREIGN KEY ("organization_id","participant_id") REFERENCES "public"."participant"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vote_invalidation" ADD CONSTRAINT "vote_invalidation_vote_fk" FOREIGN KEY ("organization_id","conversation_id","vote_id") REFERENCES "public"."vote"("organization_id","conversation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vote_invalidation" ADD CONSTRAINT "vote_invalidation_superseded_by_vote_fk" FOREIGN KEY ("organization_id","conversation_id","superseded_by_vote_id") REFERENCES "public"."vote"("organization_id","conversation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vote_invalidation" ADD CONSTRAINT "vote_invalidation_participant_merge_fk" FOREIGN KEY ("organization_id","participant_merge_id") REFERENCES "public"."participant_merge"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vote_invalidation" ADD CONSTRAINT "vote_invalidation_abuse_incident_fk" FOREIGN KEY ("organization_id","abuse_incident_id") REFERENCES "public"."vote_abuse_incident"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vote" ADD CONSTRAINT "vote_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vote" ADD CONSTRAINT "vote_participant_fk" FOREIGN KEY ("organization_id","participant_id") REFERENCES "public"."participant"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vote" ADD CONSTRAINT "vote_statement_fk" FOREIGN KEY ("organization_id","conversation_id","statement_id") REFERENCES "public"."statement"("organization_id","conversation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "organization_event_organization_occurred_idx" ON "organization_event" USING btree ("organization_id","occurred_at");--> statement-breakpoint
CREATE INDEX "organization_event_conversation_occurred_idx" ON "organization_event" USING btree ("organization_id","conversation_id","occurred_at");--> statement-breakpoint
CREATE INDEX "organization_event_subject_occurred_idx" ON "organization_event" USING btree ("organization_id","subject_type","subject_id","occurred_at");--> statement-breakpoint
CREATE INDEX "organization_event_actor_occurred_idx" ON "organization_event" USING btree ("organization_id","actor_type","actor_id","occurred_at");--> statement-breakpoint
CREATE INDEX "organization_event_visibility_occurred_idx" ON "organization_event" USING btree ("organization_id","visibility","occurred_at");--> statement-breakpoint
CREATE UNIQUE INDEX "analysis_artifact_input_kind_uidx" ON "analysis_artifact" USING btree ("organization_id","conversation_id","job_id","kind") WHERE "analysis_artifact"."attempt_id" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "analysis_artifact_attempt_kind_uidx" ON "analysis_artifact" USING btree ("organization_id","conversation_id","job_id","attempt_id","kind") WHERE "analysis_artifact"."attempt_id" is not null;--> statement-breakpoint
CREATE INDEX "analysis_job_attempt_lease_reconciliation_idx" ON "analysis_job_attempt" USING btree ("status","lease_expires_at","organization_id","conversation_id","job_id");--> statement-breakpoint
CREATE INDEX "analysis_job_history_idx" ON "analysis_job" USING btree ("organization_id","conversation_id","created_at");--> statement-breakpoint
CREATE INDEX "analysis_job_status_idx" ON "analysis_job" USING btree ("status","updated_at","organization_id","conversation_id");--> statement-breakpoint
CREATE INDEX "analysis_job_hatchet_run_idx" ON "analysis_job" USING btree ("hatchet_run_id");--> statement-breakpoint
CREATE INDEX "analysis_result_history_idx" ON "analysis_result" USING btree ("organization_id","conversation_id","generated_at");--> statement-breakpoint
CREATE INDEX "analysis_result_retention_idx" ON "analysis_result" USING btree ("retention_class","delete_after","organization_id","conversation_id");--> statement-breakpoint
CREATE INDEX "cluster_result_cluster_statement_next_idx" ON "cluster_result_cluster_statement" USING btree ("organization_id","conversation_id","result_id","cluster_id","selection_rank","statement_id");--> statement-breakpoint
CREATE INDEX "cluster_result_participant_lookup_idx" ON "cluster_result_participant" USING btree ("organization_id","participant_id","conversation_id","result_id");--> statement-breakpoint
CREATE INDEX "cluster_result_participant_cluster_scan_idx" ON "cluster_result_participant" USING btree ("organization_id","conversation_id","result_id","cluster_id","participant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "conversation_analysis_request_window_uidx" ON "conversation_analysis_request" USING btree ("organization_id","window_id") WHERE "conversation_analysis_request"."window_id" is not null;--> statement-breakpoint
CREATE INDEX "conversation_analysis_request_eligible_reconciliation_idx" ON "conversation_analysis_request" USING btree ("status","eligible_at","organization_id","conversation_id");--> statement-breakpoint
CREATE INDEX "conversation_analysis_request_stale_reconciliation_idx" ON "conversation_analysis_request" USING btree ("status","updated_at","organization_id","conversation_id");--> statement-breakpoint
CREATE INDEX "conversation_organization_status_idx" ON "conversation" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "conversation_public_directory_idx" ON "conversation" USING btree ("access_mode","status","organization_id");--> statement-breakpoint
CREATE INDEX "statement_conversation_status_position_idx" ON "statement" USING btree ("organization_id","conversation_id","status","position","id");--> statement-breakpoint
CREATE INDEX "statement_conversation_participant_idx" ON "statement" USING btree ("organization_id","conversation_id","participant_id");--> statement-breakpoint
CREATE INDEX "conversation_access_grant_member_active_idx" ON "conversation_access_grant" USING btree ("organization_id","member_id","revoked_at","conversation_id");--> statement-breakpoint
CREATE INDEX "conversation_access_grant_conversation_active_idx" ON "conversation_access_grant" USING btree ("organization_id","conversation_id","revoked_at","member_id");--> statement-breakpoint
CREATE INDEX "conversation_card_submission_rate_idx" ON "conversation_card_submission" USING btree ("organization_id","participant_id","submitted_at");--> statement-breakpoint
CREATE INDEX "conversation_flow_card_selection_idx" ON "conversation_flow_card" USING btree ("organization_id","conversation_id","status","position","created_at","id");--> statement-breakpoint
CREATE INDEX "conversation_participant_activity_expiry_idx" ON "conversation_participant_activity" USING btree ("organization_id","conversation_id","expires_at");--> statement-breakpoint
CREATE INDEX "participant_cluster_assignment_cluster_idx" ON "participant_cluster_assignment" USING btree ("organization_id","conversation_id","cluster_id");--> statement-breakpoint
CREATE INDEX "conversation_surface_content_lookup_idx" ON "conversation_surface_content" USING btree ("organization_id","conversation_id","surface");--> statement-breakpoint
CREATE INDEX "metadata_answer_conversation_kind_idx" ON "metadata_answer" USING btree ("organization_id","conversation_id","kind","answered_at");--> statement-breakpoint
CREATE INDEX "participant_organization_status_idx" ON "participant" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "statement_translation_conversation_language_idx" ON "statement_translation" USING btree ("organization_id","conversation_id","language");--> statement-breakpoint
CREATE INDEX "vote_abuse_incident_active_idx" ON "vote_abuse_incident" USING btree ("organization_id","conversation_id","participant_id","blocked_until");--> statement-breakpoint
CREATE INDEX "vote_invalidation_superseded_by_idx" ON "vote_invalidation" USING btree ("superseded_by_vote_id");--> statement-breakpoint
CREATE INDEX "vote_invalidation_abuse_incident_idx" ON "vote_invalidation" USING btree ("organization_id","abuse_incident_id");--> statement-breakpoint
CREATE INDEX "vote_participant_cast_idx" ON "vote" USING btree ("organization_id","participant_id","cast_at");