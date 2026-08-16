ALTER TABLE `statement` ADD `original_language` text DEFAULT 'en' NOT NULL CHECK (length(`original_language`) between 2 and 35);--> statement-breakpoint
UPDATE `statement`
SET `original_language` = coalesce(
	(
		SELECT `conversation`.`default_language`
		FROM `conversation`
		WHERE `conversation`.`organization_id` = `statement`.`organization_id`
			AND `conversation`.`id` = `statement`.`conversation_id`
	),
	'en'
);
