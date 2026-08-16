PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_organization_event` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`conversation_id` text,
	`actor_type` text NOT NULL,
	`actor_id` text,
	`event_type` text NOT NULL,
	`subject_type` text NOT NULL,
	`subject_id` text,
	`visibility` text NOT NULL,
	`retention_class` text NOT NULL,
	`data` text NOT NULL,
	`occurred_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`organization_id`) REFERENCES `organization_state`(`organization_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`conversation_id`) REFERENCES `conversation`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "organization_event_actor_type_check" CHECK("__new_organization_event"."actor_type" in ('user', 'participant', 'system')),
	CONSTRAINT "organization_event_actor_id_check" CHECK(("__new_organization_event"."actor_type" = 'system' and "__new_organization_event"."actor_id" is null) or ("__new_organization_event"."actor_type" in ('user', 'participant') and "__new_organization_event"."actor_id" is not null)),
	CONSTRAINT "organization_event_visibility_check" CHECK("__new_organization_event"."visibility" in ('private', 'participant', 'public')),
	CONSTRAINT "organization_event_retention_class_check" CHECK("__new_organization_event"."retention_class" in ('standard', 'permanent')),
	CONSTRAINT "organization_event_subject_type_check" CHECK("__new_organization_event"."subject_type" in ('member', 'conversation', 'flow-card', 'statement'))
);
--> statement-breakpoint
INSERT INTO `__new_organization_event`("id", "organization_id", "conversation_id", "actor_type", "actor_id", "event_type", "subject_type", "subject_id", "visibility", "retention_class", "data", "occurred_at") SELECT "id", "organization_id", "conversation_id", "actor_type", "actor_id", "event_type", "subject_type", "subject_id", "visibility", "retention_class", "data", "occurred_at" FROM `organization_event`;--> statement-breakpoint
DROP TABLE `organization_event`;--> statement-breakpoint
ALTER TABLE `__new_organization_event` RENAME TO `organization_event`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `organization_event_organization_occurred_idx` ON `organization_event` (`organization_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `organization_event_conversation_occurred_idx` ON `organization_event` (`organization_id`,`conversation_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `organization_event_subject_occurred_idx` ON `organization_event` (`organization_id`,`subject_type`,`subject_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `organization_event_actor_occurred_idx` ON `organization_event` (`organization_id`,`actor_type`,`actor_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `organization_event_visibility_occurred_idx` ON `organization_event` (`organization_id`,`visibility`,`occurred_at`);--> statement-breakpoint
DROP INDEX `statement_conversation_status_position_idx`;--> statement-breakpoint
CREATE INDEX `statement_conversation_status_position_idx` ON `statement` (`organization_id`,`conversation_id`,`status`,`position`,`id`);--> statement-breakpoint
DROP INDEX `conversation_flow_card_selection_idx`;--> statement-breakpoint
CREATE INDEX `conversation_flow_card_selection_idx` ON `conversation_flow_card` (`organization_id`,`conversation_id`,`status`,`position`,`created_at`,`id`);--> statement-breakpoint
CREATE TRIGGER `organization_event_prevent_update`
BEFORE UPDATE ON `organization_event`
BEGIN
	SELECT RAISE(ABORT, 'organization events are append-only');
END;--> statement-breakpoint
CREATE TRIGGER `organization_event_prevent_delete`
BEFORE DELETE ON `organization_event`
BEGIN
	SELECT RAISE(ABORT, 'organization events are append-only');
END;