CREATE TABLE `vote_abuse_incident` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`participant_id` text NOT NULL,
	`kind` text NOT NULL,
	`detected_at` integer NOT NULL,
	`blocked_until` integer NOT NULL,
	FOREIGN KEY (`organization_id`,`conversation_id`) REFERENCES `conversation`(`organization_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`participant_id`) REFERENCES `participant`(`organization_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "vote_abuse_incident_kind_check" CHECK("vote_abuse_incident"."kind" = 'rapid_voting'),
	CONSTRAINT "vote_abuse_incident_window_check" CHECK("vote_abuse_incident"."blocked_until" > "vote_abuse_incident"."detected_at")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `vote_abuse_incident_organization_id_uidx` ON `vote_abuse_incident` (`organization_id`,`id`);--> statement-breakpoint
CREATE INDEX `vote_abuse_incident_active_idx` ON `vote_abuse_incident` (`organization_id`,`conversation_id`,`participant_id`,`blocked_until`);--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_vote_invalidation` (
	`vote_id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`superseded_by_vote_id` text,
	`participant_merge_id` text,
	`abuse_incident_id` text,
	`reason` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`organization_id`,`conversation_id`,`vote_id`) REFERENCES `vote`(`organization_id`,`conversation_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`conversation_id`,`superseded_by_vote_id`) REFERENCES `vote`(`organization_id`,`conversation_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`participant_merge_id`) REFERENCES `participant_merge`(`organization_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`,`abuse_incident_id`) REFERENCES `vote_abuse_incident`(`organization_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "vote_invalidation_distinct_votes_check" CHECK("__new_vote_invalidation"."superseded_by_vote_id" is null or "__new_vote_invalidation"."vote_id" <> "__new_vote_invalidation"."superseded_by_vote_id"),
	CONSTRAINT "vote_invalidation_reason_check" CHECK((
				("__new_vote_invalidation"."reason" = 'account_merge'
					and "__new_vote_invalidation"."superseded_by_vote_id" is not null
					and "__new_vote_invalidation"."participant_merge_id" is not null
					and "__new_vote_invalidation"."abuse_incident_id" is null)
				or ("__new_vote_invalidation"."reason" = 'rapid_voting'
					and "__new_vote_invalidation"."superseded_by_vote_id" is null
					and "__new_vote_invalidation"."participant_merge_id" is null
					and "__new_vote_invalidation"."abuse_incident_id" is not null)
			))
);
--> statement-breakpoint
INSERT INTO `__new_vote_invalidation`("vote_id", "organization_id", "conversation_id", "superseded_by_vote_id", "participant_merge_id", "abuse_incident_id", "reason", "created_at") SELECT "vote_id", "organization_id", "conversation_id", "superseded_by_vote_id", "participant_merge_id", NULL, "reason", "created_at" FROM `vote_invalidation`;--> statement-breakpoint
DROP TABLE `vote_invalidation`;--> statement-breakpoint
ALTER TABLE `__new_vote_invalidation` RENAME TO `vote_invalidation`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `vote_invalidation_superseded_by_idx` ON `vote_invalidation` (`superseded_by_vote_id`);--> statement-breakpoint
CREATE INDEX `vote_invalidation_abuse_incident_idx` ON `vote_invalidation` (`organization_id`,`abuse_incident_id`);