CREATE TABLE `conversation_cluster_state` (
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`status` text DEFAULT 'unavailable' NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`target_vote_version` integer,
	`published_vote_version` integer,
	`started_at` integer,
	`completed_at` integer,
	`error_message` text,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	PRIMARY KEY(`organization_id`, `conversation_id`),
	FOREIGN KEY (`organization_id`,`conversation_id`) REFERENCES `conversation`(`organization_id`,`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "conversation_cluster_state_status_check" CHECK("conversation_cluster_state"."status" in ('unavailable', 'processing', 'ready', 'failed')),
	CONSTRAINT "conversation_cluster_state_revision_check" CHECK("conversation_cluster_state"."revision" >= 0),
	CONSTRAINT "conversation_cluster_state_target_version_check" CHECK("conversation_cluster_state"."target_vote_version" is null or "conversation_cluster_state"."target_vote_version" >= 0),
	CONSTRAINT "conversation_cluster_state_published_version_check" CHECK("conversation_cluster_state"."published_vote_version" is null or "conversation_cluster_state"."published_vote_version" >= 0)
);
--> statement-breakpoint
CREATE TABLE `conversation_participant_activity` (
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`participant_id` text NOT NULL,
	`last_voted_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	PRIMARY KEY(`organization_id`, `conversation_id`, `participant_id`),
	FOREIGN KEY (`organization_id`,`conversation_id`) REFERENCES `conversation`(`organization_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`organization_id`,`participant_id`) REFERENCES `participant`(`organization_id`,`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "conversation_participant_activity_expiry_check" CHECK("conversation_participant_activity"."expires_at" > "conversation_participant_activity"."last_voted_at")
);
--> statement-breakpoint
CREATE INDEX `conversation_participant_activity_expiry_idx` ON `conversation_participant_activity` (`organization_id`,`conversation_id`,`expires_at`);--> statement-breakpoint
CREATE TABLE `participant_cluster_assignment` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`participant_id` text NOT NULL,
	`vote_version` integer NOT NULL,
	`cluster_id` text NOT NULL,
	`cluster_label` text NOT NULL,
	`cluster_summary` text,
	`participant_count` integer,
	`generated_at` integer NOT NULL,
	FOREIGN KEY (`organization_id`,`conversation_id`) REFERENCES `conversation`(`organization_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`organization_id`,`participant_id`) REFERENCES `participant`(`organization_id`,`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "participant_cluster_assignment_vote_version_check" CHECK("participant_cluster_assignment"."vote_version" >= 0),
	CONSTRAINT "participant_cluster_assignment_count_check" CHECK("participant_cluster_assignment"."participant_count" is null or "participant_cluster_assignment"."participant_count" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `participant_cluster_assignment_tenant_id_uidx` ON `participant_cluster_assignment` (`organization_id`,`conversation_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `participant_cluster_assignment_participant_uidx` ON `participant_cluster_assignment` (`organization_id`,`conversation_id`,`participant_id`);--> statement-breakpoint
CREATE INDEX `participant_cluster_assignment_cluster_idx` ON `participant_cluster_assignment` (`organization_id`,`conversation_id`,`cluster_id`);