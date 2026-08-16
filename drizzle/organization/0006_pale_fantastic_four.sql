CREATE TABLE `analysis_algorithm_version` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`version` text NOT NULL,
	`publication_generation` integer NOT NULL,
	`input_schema_version` integer NOT NULL,
	`output_schema_version` integer NOT NULL,
	`selection_strategy_version` text NOT NULL,
	`worker_image_digest` text NOT NULL,
	`configuration` text,
	`configuration_sha256` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`retired_at` integer,
	CONSTRAINT "analysis_algorithm_version_kind_check" CHECK("analysis_algorithm_version"."kind" = 'clustering'),
	CONSTRAINT "analysis_algorithm_version_publication_generation_check" CHECK("analysis_algorithm_version"."publication_generation" >= 0),
	CONSTRAINT "analysis_algorithm_version_configuration_json_check" CHECK("analysis_algorithm_version"."configuration" is null or json_valid("analysis_algorithm_version"."configuration")),
	CONSTRAINT "analysis_algorithm_version_configuration_sha256_check" CHECK(length("analysis_algorithm_version"."configuration_sha256") = 64 and "analysis_algorithm_version"."configuration_sha256" not glob '*[^0-9a-f]*')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `analysis_algorithm_version_kind_version_uidx` ON `analysis_algorithm_version` (`kind`,`version`);--> statement-breakpoint
CREATE UNIQUE INDEX `analysis_algorithm_version_generation_uidx` ON `analysis_algorithm_version` (`publication_generation`);--> statement-breakpoint
CREATE TABLE `analysis_artifact` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`job_id` text NOT NULL,
	`attempt_id` text,
	`kind` text NOT NULL,
	`object_key` text NOT NULL,
	`schema_version` integer NOT NULL,
	`media_type` text NOT NULL,
	`content_encoding` text,
	`byte_size` integer NOT NULL,
	`sha256` text NOT NULL,
	`etag` text,
	`row_count` integer,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`verified_at` integer,
	FOREIGN KEY (`organization_id`,`conversation_id`,`job_id`) REFERENCES `analysis_job`(`organization_id`,`conversation_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`organization_id`,`conversation_id`,`job_id`,`attempt_id`) REFERENCES `analysis_job_attempt`(`organization_id`,`conversation_id`,`job_id`,`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "analysis_artifact_kind_check" CHECK("analysis_artifact"."kind" in ('input-data', 'input-manifest', 'result-data', 'result-manifest', 'diagnostics')),
	CONSTRAINT "analysis_artifact_schema_version_check" CHECK("analysis_artifact"."schema_version" >= 0),
	CONSTRAINT "analysis_artifact_byte_size_check" CHECK("analysis_artifact"."byte_size" >= 0),
	CONSTRAINT "analysis_artifact_sha256_check" CHECK(length("analysis_artifact"."sha256") = 64 and "analysis_artifact"."sha256" not glob '*[^0-9a-f]*'),
	CONSTRAINT "analysis_artifact_row_count_check" CHECK("analysis_artifact"."row_count" is null or "analysis_artifact"."row_count" >= 0),
	CONSTRAINT "analysis_artifact_attempt_shape_check" CHECK((
				("analysis_artifact"."kind" in ('input-data', 'input-manifest') and "analysis_artifact"."attempt_id" is null)
				or ("analysis_artifact"."kind" in ('result-data', 'result-manifest', 'diagnostics') and "analysis_artifact"."attempt_id" is not null)
			))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `analysis_artifact_object_key_uidx` ON `analysis_artifact` (`object_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `analysis_artifact_tenant_job_id_uidx` ON `analysis_artifact` (`organization_id`,`conversation_id`,`job_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `analysis_artifact_input_kind_uidx` ON `analysis_artifact` (`organization_id`,`conversation_id`,`job_id`,`kind`) WHERE "analysis_artifact"."attempt_id" is null;--> statement-breakpoint
CREATE UNIQUE INDEX `analysis_artifact_attempt_kind_uidx` ON `analysis_artifact` (`organization_id`,`conversation_id`,`job_id`,`attempt_id`,`kind`) WHERE "analysis_artifact"."attempt_id" is not null;--> statement-breakpoint
CREATE TABLE `analysis_job_attempt` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`job_id` text NOT NULL,
	`attempt_number` integer NOT NULL,
	`status` text NOT NULL,
	`fencing_token_sha256` text NOT NULL,
	`lease_expires_at` integer NOT NULL,
	`claimed_at` integer NOT NULL,
	`heartbeat_at` integer NOT NULL,
	`completed_at` integer,
	`error_code` text,
	`error_message` text,
	FOREIGN KEY (`organization_id`,`conversation_id`,`job_id`) REFERENCES `analysis_job`(`organization_id`,`conversation_id`,`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "analysis_job_attempt_number_check" CHECK("analysis_job_attempt"."attempt_number" > 0),
	CONSTRAINT "analysis_job_attempt_status_check" CHECK("analysis_job_attempt"."status" in ('active', 'succeeded', 'failed', 'expired', 'cancelled')),
	CONSTRAINT "analysis_job_attempt_fencing_token_sha256_check" CHECK(length("analysis_job_attempt"."fencing_token_sha256") = 64 and "analysis_job_attempt"."fencing_token_sha256" not glob '*[^0-9a-f]*')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `analysis_job_attempt_tenant_job_id_uidx` ON `analysis_job_attempt` (`organization_id`,`conversation_id`,`job_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `analysis_job_attempt_number_uidx` ON `analysis_job_attempt` (`organization_id`,`conversation_id`,`job_id`,`attempt_number`);--> statement-breakpoint
CREATE INDEX `analysis_job_attempt_lease_reconciliation_idx` ON `analysis_job_attempt` (`status`,`lease_expires_at`,`organization_id`,`conversation_id`,`job_id`);--> statement-breakpoint
CREATE TABLE `analysis_job` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`window_id` text NOT NULL,
	`request_revision` integer NOT NULL,
	`analysis_input_version` integer NOT NULL,
	`source_vote_version` integer NOT NULL,
	`algorithm_version_id` text NOT NULL,
	`publication_generation` integer NOT NULL,
	`status` text NOT NULL,
	`hatchet_run_id` text,
	`started_at` integer,
	`completed_at` integer,
	`error_code` text,
	`error_message` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`algorithm_version_id`) REFERENCES `analysis_algorithm_version`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`conversation_id`) REFERENCES `conversation`(`organization_id`,`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "analysis_job_request_revision_check" CHECK("analysis_job"."request_revision" >= 0),
	CONSTRAINT "analysis_job_analysis_input_version_check" CHECK("analysis_job"."analysis_input_version" >= 0),
	CONSTRAINT "analysis_job_source_vote_version_check" CHECK("analysis_job"."source_vote_version" >= 0 and "analysis_job"."source_vote_version" <= "analysis_job"."analysis_input_version"),
	CONSTRAINT "analysis_job_publication_generation_check" CHECK("analysis_job"."publication_generation" >= 0),
	CONSTRAINT "analysis_job_status_check" CHECK("analysis_job"."status" in ('queued', 'running', 'succeeded', 'insufficient-data', 'failed', 'cancelled', 'superseded'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `analysis_job_tenant_id_uidx` ON `analysis_job` (`organization_id`,`conversation_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `analysis_job_domain_identity_uidx` ON `analysis_job` (`organization_id`,`conversation_id`,`analysis_input_version`,`algorithm_version_id`,`publication_generation`);--> statement-breakpoint
CREATE INDEX `analysis_job_history_idx` ON `analysis_job` (`organization_id`,`conversation_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `analysis_job_status_idx` ON `analysis_job` (`status`,`updated_at`,`organization_id`,`conversation_id`);--> statement-breakpoint
CREATE INDEX `analysis_job_hatchet_run_idx` ON `analysis_job` (`hatchet_run_id`);--> statement-breakpoint
CREATE TABLE `analysis_result` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`job_id` text NOT NULL,
	`attempt_id` text NOT NULL,
	`status` text NOT NULL,
	`analysis_input_version` integer NOT NULL,
	`source_vote_version` integer NOT NULL,
	`algorithm_version_id` text NOT NULL,
	`publication_generation` integer NOT NULL,
	`result_artifact_id` text NOT NULL,
	`result_manifest_artifact_id` text NOT NULL,
	`participant_count` integer NOT NULL,
	`participants_clustered` integer NOT NULL,
	`vote_count` integer NOT NULL,
	`statement_count` integer NOT NULL,
	`cluster_count` integer NOT NULL,
	`expected_cluster_projection_count` integer NOT NULL,
	`expected_participant_projection_count` integer NOT NULL,
	`expected_statement_projection_count` integer NOT NULL,
	`expected_cluster_statement_projection_count` integer NOT NULL,
	`last_vote_at` integer,
	`generated_at` integer NOT NULL,
	`validated_at` integer,
	`projection_verified_at` integer,
	`rejection_code` text,
	`rejection_message` text,
	`retention_class` text DEFAULT 'standard' NOT NULL,
	`pinned_at` integer,
	`superseded_at` integer,
	`delete_after` integer,
	FOREIGN KEY (`algorithm_version_id`) REFERENCES `analysis_algorithm_version`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`conversation_id`) REFERENCES `conversation`(`organization_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`organization_id`,`conversation_id`,`job_id`) REFERENCES `analysis_job`(`organization_id`,`conversation_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`organization_id`,`conversation_id`,`job_id`,`attempt_id`) REFERENCES `analysis_job_attempt`(`organization_id`,`conversation_id`,`job_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`organization_id`,`conversation_id`,`job_id`,`result_artifact_id`) REFERENCES `analysis_artifact`(`organization_id`,`conversation_id`,`job_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`conversation_id`,`job_id`,`result_manifest_artifact_id`) REFERENCES `analysis_artifact`(`organization_id`,`conversation_id`,`job_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "analysis_result_status_check" CHECK("analysis_result"."status" in ('staging', 'ready', 'rejected')),
	CONSTRAINT "analysis_result_analysis_input_version_check" CHECK("analysis_result"."analysis_input_version" >= 0),
	CONSTRAINT "analysis_result_source_vote_version_check" CHECK("analysis_result"."source_vote_version" >= 0 and "analysis_result"."source_vote_version" <= "analysis_result"."analysis_input_version"),
	CONSTRAINT "analysis_result_publication_generation_check" CHECK("analysis_result"."publication_generation" >= 0),
	CONSTRAINT "analysis_result_counts_check" CHECK("analysis_result"."participant_count" >= 0
				and "analysis_result"."participants_clustered" >= 0
				and "analysis_result"."participants_clustered" <= "analysis_result"."participant_count"
				and "analysis_result"."vote_count" >= 0
				and "analysis_result"."statement_count" >= 0
				and "analysis_result"."cluster_count" >= 0
				and "analysis_result"."expected_cluster_projection_count" >= 0
				and "analysis_result"."expected_participant_projection_count" >= 0
				and "analysis_result"."expected_statement_projection_count" >= 0
				and "analysis_result"."expected_cluster_statement_projection_count" >= 0),
	CONSTRAINT "analysis_result_retention_class_check" CHECK("analysis_result"."retention_class" in ('transient', 'standard', 'milestone', 'final')),
	CONSTRAINT "analysis_result_ready_shape_check" CHECK("analysis_result"."status" <> 'ready' or ("analysis_result"."validated_at" is not null and "analysis_result"."projection_verified_at" is not null))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `analysis_result_tenant_id_uidx` ON `analysis_result` (`organization_id`,`conversation_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `analysis_result_job_attempt_uidx` ON `analysis_result` (`organization_id`,`conversation_id`,`job_id`,`attempt_id`);--> statement-breakpoint
CREATE INDEX `analysis_result_history_idx` ON `analysis_result` (`organization_id`,`conversation_id`,`generated_at`);--> statement-breakpoint
CREATE INDEX `analysis_result_retention_idx` ON `analysis_result` (`retention_class`,`delete_after`,`organization_id`,`conversation_id`);--> statement-breakpoint
CREATE TABLE `cluster_result_cluster_statement` (
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`result_id` text NOT NULL,
	`cluster_id` text NOT NULL,
	`statement_id` text NOT NULL,
	`agreement_count` integer NOT NULL,
	`disagreement_count` integer NOT NULL,
	`skip_count` integer NOT NULL,
	`unseen_count` integer NOT NULL,
	`agreement_percentage` real NOT NULL,
	`cluster_defining_pos_coefficient` real NOT NULL,
	`cluster_defining_neg_coefficient` real NOT NULL,
	`cluster_defining_skip_coefficient` real NOT NULL,
	`selection_score` real NOT NULL,
	`selection_rank` integer NOT NULL,
	PRIMARY KEY(`organization_id`, `conversation_id`, `result_id`, `cluster_id`, `statement_id`),
	FOREIGN KEY (`organization_id`,`conversation_id`,`result_id`,`cluster_id`) REFERENCES `cluster_result_cluster`(`organization_id`,`conversation_id`,`result_id`,`cluster_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`organization_id`,`conversation_id`,`statement_id`) REFERENCES `statement`(`organization_id`,`conversation_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "cluster_result_cluster_statement_vote_counts_check" CHECK("cluster_result_cluster_statement"."agreement_count" >= 0 and "cluster_result_cluster_statement"."disagreement_count" >= 0 and "cluster_result_cluster_statement"."skip_count" >= 0 and "cluster_result_cluster_statement"."unseen_count" >= 0),
	CONSTRAINT "cluster_result_cluster_statement_agreement_percentage_check" CHECK("cluster_result_cluster_statement"."agreement_percentage" >= 0 and "cluster_result_cluster_statement"."agreement_percentage" <= 1),
	CONSTRAINT "cluster_result_cluster_statement_selection_rank_check" CHECK("cluster_result_cluster_statement"."selection_rank" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cluster_result_cluster_statement_selection_rank_uidx` ON `cluster_result_cluster_statement` (`organization_id`,`conversation_id`,`result_id`,`cluster_id`,`selection_rank`);--> statement-breakpoint
CREATE INDEX `cluster_result_cluster_statement_next_idx` ON `cluster_result_cluster_statement` (`organization_id`,`conversation_id`,`result_id`,`cluster_id`,`selection_rank`,`statement_id`);--> statement-breakpoint
CREATE TABLE `cluster_result_cluster` (
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`result_id` text NOT NULL,
	`cluster_id` text NOT NULL,
	`label` text NOT NULL,
	`summary` text,
	`participant_count` integer NOT NULL,
	`center_x` real NOT NULL,
	`center_y` real NOT NULL,
	PRIMARY KEY(`organization_id`, `conversation_id`, `result_id`, `cluster_id`),
	FOREIGN KEY (`organization_id`,`conversation_id`,`result_id`) REFERENCES `analysis_result`(`organization_id`,`conversation_id`,`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "cluster_result_cluster_participant_count_check" CHECK("cluster_result_cluster"."participant_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE `cluster_result_participant` (
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`result_id` text NOT NULL,
	`participant_id` text NOT NULL,
	`cluster_id` text NOT NULL,
	`x` real NOT NULL,
	`y` real NOT NULL,
	PRIMARY KEY(`organization_id`, `conversation_id`, `result_id`, `participant_id`),
	FOREIGN KEY (`organization_id`,`conversation_id`,`result_id`) REFERENCES `analysis_result`(`organization_id`,`conversation_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`organization_id`,`participant_id`) REFERENCES `participant`(`organization_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`conversation_id`,`result_id`,`cluster_id`) REFERENCES `cluster_result_cluster`(`organization_id`,`conversation_id`,`result_id`,`cluster_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `cluster_result_participant_lookup_idx` ON `cluster_result_participant` (`organization_id`,`participant_id`,`conversation_id`,`result_id`);--> statement-breakpoint
CREATE INDEX `cluster_result_participant_cluster_scan_idx` ON `cluster_result_participant` (`organization_id`,`conversation_id`,`result_id`,`cluster_id`,`participant_id`);--> statement-breakpoint
CREATE TABLE `cluster_result_statement` (
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`result_id` text NOT NULL,
	`statement_id` text NOT NULL,
	`mean_agreement_percentage` real NOT NULL,
	`consensus_points` integer NOT NULL,
	`polarization_measurement` real NOT NULL,
	`consensus_rank` integer NOT NULL,
	`polarization_rank` integer NOT NULL,
	`global_selection_score` real NOT NULL,
	`global_selection_rank` integer NOT NULL,
	PRIMARY KEY(`organization_id`, `conversation_id`, `result_id`, `statement_id`),
	FOREIGN KEY (`organization_id`,`conversation_id`,`result_id`) REFERENCES `analysis_result`(`organization_id`,`conversation_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`organization_id`,`conversation_id`,`statement_id`) REFERENCES `statement`(`organization_id`,`conversation_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "cluster_result_statement_mean_agreement_percentage_check" CHECK("cluster_result_statement"."mean_agreement_percentage" >= 0 and "cluster_result_statement"."mean_agreement_percentage" <= 1),
	CONSTRAINT "cluster_result_statement_consensus_points_check" CHECK("cluster_result_statement"."consensus_points" >= 0),
	CONSTRAINT "cluster_result_statement_polarization_measurement_check" CHECK("cluster_result_statement"."polarization_measurement" >= 0),
	CONSTRAINT "cluster_result_statement_consensus_rank_check" CHECK("cluster_result_statement"."consensus_rank" > 0),
	CONSTRAINT "cluster_result_statement_polarization_rank_check" CHECK("cluster_result_statement"."polarization_rank" > 0),
	CONSTRAINT "cluster_result_statement_global_selection_rank_check" CHECK("cluster_result_statement"."global_selection_rank" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cluster_result_statement_consensus_rank_uidx` ON `cluster_result_statement` (`organization_id`,`conversation_id`,`result_id`,`consensus_rank`);--> statement-breakpoint
CREATE UNIQUE INDEX `cluster_result_statement_polarization_rank_uidx` ON `cluster_result_statement` (`organization_id`,`conversation_id`,`result_id`,`polarization_rank`);--> statement-breakpoint
CREATE UNIQUE INDEX `cluster_result_statement_global_selection_rank_uidx` ON `cluster_result_statement` (`organization_id`,`conversation_id`,`result_id`,`global_selection_rank`);--> statement-breakpoint
CREATE TABLE `conversation_analysis_publication` (
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`active_result_id` text NOT NULL,
	`revision` integer NOT NULL,
	`published_at` integer NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	PRIMARY KEY(`organization_id`, `conversation_id`),
	FOREIGN KEY (`organization_id`,`conversation_id`) REFERENCES `conversation`(`organization_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`organization_id`,`conversation_id`,`active_result_id`) REFERENCES `analysis_result`(`organization_id`,`conversation_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "conversation_analysis_publication_revision_check" CHECK("conversation_analysis_publication"."revision" >= 0)
);
--> statement-breakpoint
CREATE TABLE `conversation_analysis_request` (
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`window_id` text,
	`request_revision` integer NOT NULL,
	`status` text NOT NULL,
	`reason` text,
	`target_input_version` integer NOT NULL,
	`target_vote_version` integer NOT NULL,
	`desired_algorithm_version_id` text,
	`publication_generation` integer NOT NULL,
	`eligible_at` integer,
	`dispatched_at` integer,
	`hatchet_run_id` text,
	`last_completed_input_version` integer,
	`last_completed_at` integer,
	`last_error_code` text,
	`last_error_message` text,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	PRIMARY KEY(`organization_id`, `conversation_id`),
	FOREIGN KEY (`desired_algorithm_version_id`) REFERENCES `analysis_algorithm_version`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`conversation_id`) REFERENCES `conversation`(`organization_id`,`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "conversation_analysis_request_request_revision_check" CHECK("conversation_analysis_request"."request_revision" >= 0),
	CONSTRAINT "conversation_analysis_request_status_check" CHECK("conversation_analysis_request"."status" in ('idle', 'pending', 'dispatched', 'processing')),
	CONSTRAINT "conversation_analysis_request_reason_check" CHECK("conversation_analysis_request"."reason" is null or "conversation_analysis_request"."reason" in ('vote-window', 'manual', 'closure', 'algorithm-upgrade', 'reconcile')),
	CONSTRAINT "conversation_analysis_request_target_input_version_check" CHECK("conversation_analysis_request"."target_input_version" >= 0),
	CONSTRAINT "conversation_analysis_request_target_vote_version_check" CHECK("conversation_analysis_request"."target_vote_version" >= 0 and "conversation_analysis_request"."target_vote_version" <= "conversation_analysis_request"."target_input_version"),
	CONSTRAINT "conversation_analysis_request_publication_generation_check" CHECK("conversation_analysis_request"."publication_generation" >= 0),
	CONSTRAINT "conversation_analysis_request_last_completed_input_version_check" CHECK("conversation_analysis_request"."last_completed_input_version" is null or "conversation_analysis_request"."last_completed_input_version" >= 0),
	CONSTRAINT "conversation_analysis_request_status_shape_check" CHECK((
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
CREATE UNIQUE INDEX `conversation_analysis_request_window_uidx` ON `conversation_analysis_request` (`organization_id`,`window_id`) WHERE "conversation_analysis_request"."window_id" is not null;--> statement-breakpoint
CREATE INDEX `conversation_analysis_request_eligible_reconciliation_idx` ON `conversation_analysis_request` (`status`,`eligible_at`,`organization_id`,`conversation_id`);--> statement-breakpoint
CREATE INDEX `conversation_analysis_request_stale_reconciliation_idx` ON `conversation_analysis_request` (`status`,`updated_at`,`organization_id`,`conversation_id`);--> statement-breakpoint
ALTER TABLE `conversation` ADD `participant_statements_enabled` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `conversation` ADD `analysis_input_version` integer DEFAULT 0 NOT NULL CHECK (`analysis_input_version` >= 0);--> statement-breakpoint
ALTER TABLE `statement` ADD `participant_id` text;--> statement-breakpoint
CREATE INDEX `statement_conversation_participant_idx` ON `statement` (`organization_id`,`conversation_id`,`participant_id`);--> statement-breakpoint
ALTER TABLE `vote_invalidation` ADD `analysis_input_version` integer DEFAULT 0 NOT NULL CHECK (`analysis_input_version` >= 0);
