CREATE TABLE `conversation_surface_content` (
	`organization_id` text NOT NULL,
	`conversation_id` text NOT NULL,
	`surface` text NOT NULL,
	`language` text NOT NULL,
	`header_markdown` text,
	`footer_markdown` text,
	CONSTRAINT `conversation_surface_content_conversation_fk` FOREIGN KEY (`organization_id`, `conversation_id`) REFERENCES `conversation` (`organization_id`, `id`) ON DELETE restrict,
	CONSTRAINT `conversation_surface_content_surface_check` CHECK (`surface` in ('voting', 'report')),
	CONSTRAINT `conversation_surface_content_language_check` CHECK (length(`language`) between 2 and 35),
	CONSTRAINT `conversation_surface_content_value_check` CHECK (`header_markdown` is not null or `footer_markdown` is not null)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `conversation_surface_content_scope_uidx` ON `conversation_surface_content` (`organization_id`,`conversation_id`,`surface`,`language`);
--> statement-breakpoint
CREATE INDEX `conversation_surface_content_lookup_idx` ON `conversation_surface_content` (`organization_id`,`conversation_id`,`surface`);
--> statement-breakpoint
INSERT INTO `conversation_surface_content` (
	`organization_id`,
	`conversation_id`,
	`surface`,
	`language`,
	`header_markdown`,
	`footer_markdown`
)
SELECT
	`organization_id`,
	`id`,
	'voting',
	`default_language`,
	`markdown_header`,
	`markdown_footer`
FROM `conversation`
WHERE `markdown_header` is not null or `markdown_footer` is not null;
