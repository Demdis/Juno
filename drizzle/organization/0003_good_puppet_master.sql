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
	CONSTRAINT "metadata_answer_kind_check" CHECK("metadata_answer"."kind" in ('single-select', 'multiple-select', 'short-text', 'long-text', 'email', 'consent')),
	CONSTRAINT "metadata_answer_json_check" CHECK(json_valid("metadata_answer"."answer_json"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `metadata_answer_tenant_id_uidx` ON `metadata_answer` (`organization_id`,`conversation_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `metadata_answer_participant_card_uidx` ON `metadata_answer` (`organization_id`,`conversation_id`,`participant_id`,`flow_card_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `metadata_answer_submission_uidx` ON `metadata_answer` (`organization_id`,`conversation_id`,`submission_id`);--> statement-breakpoint
CREATE INDEX `metadata_answer_conversation_kind_idx` ON `metadata_answer` (`organization_id`,`conversation_id`,`kind`,`answered_at`);