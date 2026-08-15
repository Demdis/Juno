CREATE TABLE `organization_state` (
	`organization_id` text PRIMARY KEY NOT NULL,
	`participant_version` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	CONSTRAINT "organization_state_participant_version_check" CHECK("organization_state"."participant_version" >= 0)
);
--> statement-breakpoint
CREATE TABLE `conversation` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`slug` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`access_mode` text DEFAULT 'public_unlisted' NOT NULL,
	`authentication_required` integer DEFAULT false NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`default_language` text DEFAULT 'en' NOT NULL,
	`initial_vote_target` integer DEFAULT 8 NOT NULL,
	`vote_version` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`organization_id`) REFERENCES `organization_state`(`organization_id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "conversation_access_mode_check" CHECK("conversation"."access_mode" in ('public_listed', 'public_unlisted', 'private')),
	CONSTRAINT "conversation_status_check" CHECK("conversation"."status" in ('draft', 'open', 'closed', 'archived')),
	CONSTRAINT "conversation_initial_vote_target_check" CHECK("conversation"."initial_vote_target" >= 0),
	CONSTRAINT "conversation_vote_version_check" CHECK("conversation"."vote_version" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `conversation_organization_id_uidx` ON `conversation` (`organization_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `conversation_organization_slug_uidx` ON `conversation` (`organization_id`,`slug`);--> statement-breakpoint
CREATE INDEX `conversation_organization_status_idx` ON `conversation` (`organization_id`,`status`);--> statement-breakpoint
CREATE INDEX `conversation_public_directory_idx` ON `conversation` (`access_mode`,`status`,`organization_id`);--> statement-breakpoint
CREATE TABLE `statement` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`body` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`position` integer,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`organization_id`,`conversation_id`) REFERENCES `conversation`(`organization_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "statement_status_check" CHECK("statement"."status" in ('draft', 'published', 'rejected', 'archived')),
	CONSTRAINT "statement_position_check" CHECK("statement"."position" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `statement_organization_conversation_id_uidx` ON `statement` (`organization_id`,`conversation_id`,`id`);--> statement-breakpoint
CREATE INDEX `statement_conversation_status_position_idx` ON `statement` (`organization_id`,`conversation_id`,`status`,`position`);--> statement-breakpoint
CREATE TABLE `conversation_card_submission` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`participant_id` text NOT NULL,
	`subject_type` text NOT NULL,
	`subject_id` text NOT NULL,
	`answer_fingerprint` text NOT NULL,
	`submitted_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`organization_id`,`conversation_id`) REFERENCES `conversation`(`organization_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`participant_id`) REFERENCES `participant`(`organization_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "conversation_card_submission_subject_type_check" CHECK("conversation_card_submission"."subject_type" in ('statement', 'flow-card'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `conversation_card_submission_tenant_id_uidx` ON `conversation_card_submission` (`organization_id`,`conversation_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `conversation_card_submission_subject_uidx` ON `conversation_card_submission` (`organization_id`,`conversation_id`,`participant_id`,`subject_type`,`subject_id`);--> statement-breakpoint
CREATE INDEX `conversation_card_submission_rate_idx` ON `conversation_card_submission` (`organization_id`,`participant_id`,`submitted_at`);--> statement-breakpoint
CREATE TABLE `conversation_flow_card` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`kind` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`position` integer,
	`config` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`organization_id`,`conversation_id`) REFERENCES `conversation`(`organization_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "conversation_flow_card_kind_check" CHECK("conversation_flow_card"."kind" in ('single-select', 'multiple-select', 'short-text', 'long-text', 'email', 'consent', 'text', 'cluster-result')),
	CONSTRAINT "conversation_flow_card_status_check" CHECK("conversation_flow_card"."status" in ('draft', 'active', 'archived')),
	CONSTRAINT "conversation_flow_card_position_check" CHECK("conversation_flow_card"."position" is null or "conversation_flow_card"."position" >= 0),
	CONSTRAINT "conversation_flow_card_config_check" CHECK(json_valid("conversation_flow_card"."config"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `conversation_flow_card_tenant_id_uidx` ON `conversation_flow_card` (`organization_id`,`conversation_id`,`id`);--> statement-breakpoint
CREATE INDEX `conversation_flow_card_selection_idx` ON `conversation_flow_card` (`organization_id`,`conversation_id`,`status`,`position`,`created_at`);--> statement-breakpoint
CREATE TABLE `participant_merge` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`source_participant_id` text NOT NULL,
	`target_participant_id` text NOT NULL,
	`participant_version` integer NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`organization_id`) REFERENCES `organization_state`(`organization_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`source_participant_id`) REFERENCES `participant`(`organization_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`target_participant_id`) REFERENCES `participant`(`organization_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "participant_merge_distinct_participants_check" CHECK("participant_merge"."source_participant_id" <> "participant_merge"."target_participant_id"),
	CONSTRAINT "participant_merge_version_check" CHECK("participant_merge"."participant_version" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `participant_merge_organization_id_uidx` ON `participant_merge` (`organization_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `participant_merge_source_uidx` ON `participant_merge` (`organization_id`,`source_participant_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `participant_merge_version_uidx` ON `participant_merge` (`organization_id`,`participant_version`);--> statement-breakpoint
CREATE TABLE `participant` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`member_id` text,
	`status` text DEFAULT 'active' NOT NULL,
	`merged_into_id` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`linked_at` integer,
	FOREIGN KEY (`organization_id`) REFERENCES `organization_state`(`organization_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`merged_into_id`) REFERENCES `participant`(`organization_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "participant_state_check" CHECK((
				("participant"."status" = 'anonymous' and "participant"."member_id" is null and "participant"."merged_into_id" is null)
				or ("participant"."status" = 'active' and "participant"."member_id" is not null and "participant"."merged_into_id" is null)
				or ("participant"."status" = 'detached' and "participant"."member_id" is null and "participant"."merged_into_id" is null)
				or ("participant"."status" = 'merged' and "participant"."member_id" is null and "participant"."merged_into_id" is not null)
			)),
	CONSTRAINT "participant_not_merged_into_self_check" CHECK("participant"."merged_into_id" is null or "participant"."merged_into_id" <> "participant"."id")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `participant_organization_id_uidx` ON `participant` (`organization_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `participant_organization_member_uidx` ON `participant` (`organization_id`,`member_id`);--> statement-breakpoint
CREATE INDEX `participant_organization_status_idx` ON `participant` (`organization_id`,`status`);--> statement-breakpoint
CREATE TABLE `vote_invalidation` (
	`vote_id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`superseded_by_vote_id` text NOT NULL,
	`participant_merge_id` text NOT NULL,
	`reason` text DEFAULT 'account_merge' NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`organization_id`,`conversation_id`,`vote_id`) REFERENCES `vote`(`organization_id`,`conversation_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`conversation_id`,`superseded_by_vote_id`) REFERENCES `vote`(`organization_id`,`conversation_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`participant_merge_id`) REFERENCES `participant_merge`(`organization_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "vote_invalidation_distinct_votes_check" CHECK("vote_invalidation"."vote_id" <> "vote_invalidation"."superseded_by_vote_id"),
	CONSTRAINT "vote_invalidation_reason_check" CHECK("vote_invalidation"."reason" = 'account_merge')
);
--> statement-breakpoint
CREATE INDEX `vote_invalidation_superseded_by_idx` ON `vote_invalidation` (`superseded_by_vote_id`);--> statement-breakpoint
CREATE TABLE `vote` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`participant_id` text NOT NULL,
	`statement_id` text NOT NULL,
	`value` text NOT NULL,
	`vote_version` integer NOT NULL,
	`idempotency_key` text NOT NULL,
	`cast_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`organization_id`,`conversation_id`) REFERENCES `conversation`(`organization_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`participant_id`) REFERENCES `participant`(`organization_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`conversation_id`,`statement_id`) REFERENCES `statement`(`organization_id`,`conversation_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "vote_value_check" CHECK("vote"."value" in ('agree', 'disagree', 'skip')),
	CONSTRAINT "vote_version_check" CHECK("vote"."vote_version" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `vote_organization_conversation_id_uidx` ON `vote` (`organization_id`,`conversation_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `vote_participant_statement_uidx` ON `vote` (`organization_id`,`conversation_id`,`participant_id`,`statement_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `vote_conversation_version_uidx` ON `vote` (`organization_id`,`conversation_id`,`vote_version`);--> statement-breakpoint
CREATE UNIQUE INDEX `vote_conversation_idempotency_uidx` ON `vote` (`organization_id`,`conversation_id`,`idempotency_key`);--> statement-breakpoint
CREATE INDEX `vote_participant_cast_idx` ON `vote` (`organization_id`,`participant_id`,`cast_at`);