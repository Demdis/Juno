PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__metadata_answer_backup` AS SELECT * FROM `metadata_answer`;--> statement-breakpoint
DROP TABLE `metadata_answer`;--> statement-breakpoint
CREATE TABLE `__new_conversation_flow_card` (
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
	CONSTRAINT "conversation_flow_card_kind_check" CHECK("__new_conversation_flow_card"."kind" in ('agreement', 'single-select', 'multiple-select', 'short-text', 'long-text', 'email', 'consent', 'text', 'cluster-result')),
	CONSTRAINT "conversation_flow_card_status_check" CHECK("__new_conversation_flow_card"."status" in ('draft', 'active', 'archived')),
	CONSTRAINT "conversation_flow_card_position_check" CHECK("__new_conversation_flow_card"."position" is null or "__new_conversation_flow_card"."position" >= 0),
	CONSTRAINT "conversation_flow_card_config_check" CHECK(json_valid("__new_conversation_flow_card"."config"))
);--> statement-breakpoint
INSERT INTO `__new_conversation_flow_card`("id", "organization_id", "conversation_id", "kind", "status", "position", "config", "created_at", "updated_at") SELECT "id", "organization_id", "conversation_id", "kind", "status", "position", "config", "created_at", "updated_at" FROM `conversation_flow_card`;--> statement-breakpoint
DROP TABLE `conversation_flow_card`;--> statement-breakpoint
ALTER TABLE `__new_conversation_flow_card` RENAME TO `conversation_flow_card`;--> statement-breakpoint
CREATE UNIQUE INDEX `conversation_flow_card_tenant_id_uidx` ON `conversation_flow_card` (`organization_id`,`conversation_id`,`id`);--> statement-breakpoint
CREATE INDEX `conversation_flow_card_selection_idx` ON `conversation_flow_card` (`organization_id`,`conversation_id`,`status`,`position`,`created_at`,`id`);--> statement-breakpoint
CREATE TABLE `metadata_answer` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`participant_id` text NOT NULL,
	`flow_card_id` text NOT NULL,
	`submission_id` text NOT NULL,
	`kind` text NOT NULL,
	`answer_json` text NOT NULL,
	`answered_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`organization_id`,`conversation_id`) REFERENCES `conversation`(`organization_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`participant_id`) REFERENCES `participant`(`organization_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`conversation_id`,`flow_card_id`) REFERENCES `conversation_flow_card`(`organization_id`,`conversation_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`conversation_id`,`submission_id`) REFERENCES `conversation_card_submission`(`organization_id`,`conversation_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "metadata_answer_kind_check" CHECK("metadata_answer"."kind" in ('agreement', 'single-select', 'multiple-select', 'short-text', 'long-text', 'email', 'consent')),
	CONSTRAINT "metadata_answer_json_check" CHECK(json_valid("metadata_answer"."answer_json"))
);--> statement-breakpoint
INSERT INTO `metadata_answer`("id", "organization_id", "conversation_id", "participant_id", "flow_card_id", "submission_id", "kind", "answer_json", "answered_at") SELECT "id", "organization_id", "conversation_id", "participant_id", "flow_card_id", "submission_id", "kind", "answer_json", "answered_at" FROM `__metadata_answer_backup`;--> statement-breakpoint
DROP TABLE `__metadata_answer_backup`;--> statement-breakpoint
CREATE UNIQUE INDEX `metadata_answer_tenant_id_uidx` ON `metadata_answer` (`organization_id`,`conversation_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `metadata_answer_participant_card_uidx` ON `metadata_answer` (`organization_id`,`conversation_id`,`participant_id`,`flow_card_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `metadata_answer_submission_uidx` ON `metadata_answer` (`organization_id`,`conversation_id`,`submission_id`);--> statement-breakpoint
CREATE INDEX `metadata_answer_conversation_kind_idx` ON `metadata_answer` (`organization_id`,`conversation_id`,`kind`,`answered_at`);--> statement-breakpoint
PRAGMA foreign_keys=ON;
