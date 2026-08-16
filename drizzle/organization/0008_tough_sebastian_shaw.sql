CREATE TABLE `organization_event` (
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
	CONSTRAINT "organization_event_actor_type_check" CHECK("organization_event"."actor_type" in ('user', 'participant', 'system')),
	CONSTRAINT "organization_event_actor_id_check" CHECK(("organization_event"."actor_type" = 'system' and "organization_event"."actor_id" is null) or ("organization_event"."actor_type" in ('user', 'participant') and "organization_event"."actor_id" is not null)),
	CONSTRAINT "organization_event_visibility_check" CHECK("organization_event"."visibility" in ('private', 'participant', 'public')),
	CONSTRAINT "organization_event_retention_class_check" CHECK("organization_event"."retention_class" in ('standard', 'permanent')),
	CONSTRAINT "organization_event_subject_type_check" CHECK("organization_event"."subject_type" in ('conversation', 'flow-card', 'statement'))
);
--> statement-breakpoint
CREATE INDEX `organization_event_organization_occurred_idx` ON `organization_event` (`organization_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `organization_event_conversation_occurred_idx` ON `organization_event` (`organization_id`,`conversation_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `organization_event_subject_occurred_idx` ON `organization_event` (`organization_id`,`subject_type`,`subject_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `organization_event_actor_occurred_idx` ON `organization_event` (`organization_id`,`actor_type`,`actor_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `organization_event_visibility_occurred_idx` ON `organization_event` (`organization_id`,`visibility`,`occurred_at`);--> statement-breakpoint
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