CREATE TABLE `statement_translation` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`statement_id` text NOT NULL,
	`language` text NOT NULL,
	`label` text NOT NULL,
	`body` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`organization_id`,`conversation_id`,`statement_id`) REFERENCES `statement`(`organization_id`,`conversation_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "statement_translation_language_check" CHECK(length("statement_translation"."language") between 2 and 35),
	CONSTRAINT "statement_translation_label_check" CHECK(length("statement_translation"."label") between 1 and 100),
	CONSTRAINT "statement_translation_body_check" CHECK(length("statement_translation"."body") > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `statement_translation_statement_language_uidx` ON `statement_translation` (`organization_id`,`conversation_id`,`statement_id`,`language`);--> statement-breakpoint
CREATE INDEX `statement_translation_conversation_language_idx` ON `statement_translation` (`organization_id`,`conversation_id`,`language`);