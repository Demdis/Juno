CREATE TABLE `account` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` text NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`password` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `account_userId_idx` ON `account` (`user_id`);--> statement-breakpoint
CREATE TABLE `invitation` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`email` text NOT NULL,
	`role` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`inviter_id` text NOT NULL,
	FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`inviter_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `invitation_organizationId_idx` ON `invitation` (`organization_id`);--> statement-breakpoint
CREATE INDEX `invitation_email_idx` ON `invitation` (`email`);--> statement-breakpoint
CREATE TABLE `member` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`user_id` text NOT NULL,
	`role` text DEFAULT 'member' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `member_organizationId_idx` ON `member` (`organization_id`);--> statement-breakpoint
CREATE INDEX `member_userId_idx` ON `member` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `member_organization_user_uidx` ON `member` (`organization_id`,`user_id`);--> statement-breakpoint
CREATE TABLE `organization` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`logo` text,
	`created_at` integer NOT NULL,
	`metadata` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `organization_slug_unique` ON `organization` (`slug`);--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`expires_at` integer NOT NULL,
	`token` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`user_id` text NOT NULL,
	`impersonated_by` text,
	`active_organization_id` text,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_unique` ON `session` (`token`);--> statement-breakpoint
CREATE INDEX `session_userId_idx` ON `session` (`user_id`);--> statement-breakpoint
CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`email_verified` integer DEFAULT false NOT NULL,
	`image` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`role` text,
	`banned` integer DEFAULT false,
	`ban_reason` text,
	`ban_expires` integer,
	`is_anonymous` integer DEFAULT false
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_email_unique` ON `user` (`email`);--> statement-breakpoint
CREATE TABLE `verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);--> statement-breakpoint
CREATE TABLE `control_audit_event` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text,
	`actor_user_id` text,
	`action` text NOT NULL,
	`target_type` text NOT NULL,
	`target_id` text,
	`metadata` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `control_audit_event_organization_created_idx` ON `control_audit_event` (`organization_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `control_audit_event_actor_created_idx` ON `control_audit_event` (`actor_user_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `identity_link_operation` (
	`id` text PRIMARY KEY NOT NULL,
	`anonymous_user_id` text NOT NULL,
	`target_user_id` text NOT NULL,
	`status` text DEFAULT 'pending_confirmation' NOT NULL,
	`confirmed_at` integer,
	`completed_at` integer,
	`last_error_code` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	CONSTRAINT "identity_link_operation_distinct_users_check" CHECK("identity_link_operation"."anonymous_user_id" <> "identity_link_operation"."target_user_id"),
	CONSTRAINT "identity_link_operation_status_check" CHECK("identity_link_operation"."status" in ('pending_confirmation', 'processing', 'completed', 'cancelled', 'failed'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `identity_link_operation_users_uidx` ON `identity_link_operation` (`anonymous_user_id`,`target_user_id`);--> statement-breakpoint
CREATE INDEX `identity_link_operation_status_idx` ON `identity_link_operation` (`status`,`created_at`);--> statement-breakpoint
CREATE TABLE `organization_domain` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`domain` text NOT NULL,
	`verified_at` integer,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `organization_domain_organization_domain_uidx` ON `organization_domain` (`organization_id`,`domain`);--> statement-breakpoint
CREATE INDEX `organization_domain_domain_idx` ON `organization_domain` (`domain`);--> statement-breakpoint
CREATE TABLE `organization_registration_request` (
	`id` text PRIMARY KEY NOT NULL,
	`applicant_user_id` text NOT NULL,
	`proposed_name` text NOT NULL,
	`proposed_slug` text NOT NULL,
	`contact_email` text NOT NULL,
	`message` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`reviewed_by_user_id` text,
	`reviewed_at` integer,
	`decision_note` text,
	`organization_id` text,
	`last_error_code` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`applicant_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`reviewed_by_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "organization_registration_request_status_check" CHECK("organization_registration_request"."status" in ('pending', 'provisioning', 'approved', 'rejected', 'failed')),
	CONSTRAINT "organization_registration_request_state_check" CHECK((
				("organization_registration_request"."status" = 'pending' and "organization_registration_request"."reviewed_by_user_id" is null and "organization_registration_request"."reviewed_at" is null and "organization_registration_request"."organization_id" is null)
				or ("organization_registration_request"."status" in ('provisioning', 'failed') and "organization_registration_request"."reviewed_by_user_id" is not null and "organization_registration_request"."reviewed_at" is not null)
				or ("organization_registration_request"."status" = 'approved' and "organization_registration_request"."reviewed_by_user_id" is not null and "organization_registration_request"."reviewed_at" is not null and "organization_registration_request"."organization_id" is not null)
				or ("organization_registration_request"."status" = 'rejected' and "organization_registration_request"."reviewed_by_user_id" is not null and "organization_registration_request"."reviewed_at" is not null and "organization_registration_request"."organization_id" is null)
			))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `organization_registration_request_active_slug_uidx` ON `organization_registration_request` (`proposed_slug`) WHERE "organization_registration_request"."status" in ('pending', 'provisioning', 'failed');--> statement-breakpoint
CREATE INDEX `organization_registration_request_status_created_idx` ON `organization_registration_request` (`status`,`created_at`);--> statement-breakpoint
CREATE TABLE `platform_bootstrap` (
	`id` text PRIMARY KEY NOT NULL,
	`root_user_id` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`root_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "platform_bootstrap_id_check" CHECK("platform_bootstrap"."id" = 'root-administrator')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `platform_bootstrap_root_user_id_unique` ON `platform_bootstrap` (`root_user_id`);