CREATE TABLE `conversation_access_grant` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`member_id` text NOT NULL,
	`access_level` text DEFAULT 'viewer' NOT NULL,
	`granted_by_user_id` text NOT NULL,
	`granted_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`revoked_by_user_id` text,
	`revoked_at` integer,
	FOREIGN KEY (`organization_id`) REFERENCES `organization_state`(`organization_id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`conversation_id`) REFERENCES `conversation`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "conversation_access_grant_access_level_check" CHECK("conversation_access_grant"."access_level" = 'viewer'),
	CONSTRAINT "conversation_access_grant_revocation_check" CHECK(("conversation_access_grant"."revoked_at" is null and "conversation_access_grant"."revoked_by_user_id" is null) or ("conversation_access_grant"."revoked_at" is not null and "conversation_access_grant"."revoked_by_user_id" is not null))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `conversation_access_grant_member_uidx` ON `conversation_access_grant` (`organization_id`,`conversation_id`,`member_id`);--> statement-breakpoint
CREATE INDEX `conversation_access_grant_member_active_idx` ON `conversation_access_grant` (`organization_id`,`member_id`,`revoked_at`,`conversation_id`);--> statement-breakpoint
CREATE INDEX `conversation_access_grant_conversation_active_idx` ON `conversation_access_grant` (`organization_id`,`conversation_id`,`revoked_at`,`member_id`);