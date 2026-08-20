CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" bigint,
	"refresh_token_expires_at" bigint,
	"scope" text,
	"password" text,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"updated_at" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invitation" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"email" text NOT NULL,
	"role" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"expires_at" bigint NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"inviter_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "member" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"user_id" text NOT NULL,
	"role" text DEFAULT 'member' NOT NULL,
	"created_at" bigint NOT NULL,
	CONSTRAINT "member_organization_user_uidx" UNIQUE("organization_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "organization" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"logo" text,
	"created_at" bigint NOT NULL,
	"metadata" text,
	CONSTRAINT "organization_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" bigint NOT NULL,
	"token" text NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"updated_at" bigint NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"impersonated_by" text,
	"active_organization_id" text,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"role" text,
	"banned" boolean DEFAULT false,
	"ban_reason" text,
	"ban_expires" bigint,
	"is_anonymous" boolean DEFAULT false,
	"avatar_seed" text,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" bigint NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "control_audit_event" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text,
	"actor_user_id" text,
	"action" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" text,
	"metadata" jsonb,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "identity_link_operation" (
	"id" text PRIMARY KEY NOT NULL,
	"anonymous_user_id" text NOT NULL,
	"target_user_id" text NOT NULL,
	"status" text DEFAULT 'pending_confirmation' NOT NULL,
	"confirmed_at" bigint,
	"completed_at" bigint,
	"last_error_code" text,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "identity_link_operation_users_uidx" UNIQUE("anonymous_user_id","target_user_id"),
	CONSTRAINT "identity_link_operation_distinct_users_check" CHECK ("identity_link_operation"."anonymous_user_id" <> "identity_link_operation"."target_user_id"),
	CONSTRAINT "identity_link_operation_status_check" CHECK ("identity_link_operation"."status" in ('pending_confirmation', 'processing', 'completed', 'cancelled', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "organization_domain" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"domain" text NOT NULL,
	"verified_at" bigint,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "organization_domain_organization_domain_uidx" UNIQUE("organization_id","domain")
);
--> statement-breakpoint
CREATE TABLE "organization_registration_request" (
	"id" text PRIMARY KEY NOT NULL,
	"applicant_user_id" text NOT NULL,
	"proposed_name" text NOT NULL,
	"proposed_slug" text NOT NULL,
	"contact_email" text NOT NULL,
	"message" text,
	"logo" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"reviewed_by_user_id" text,
	"reviewed_at" bigint,
	"decision_note" text,
	"organization_id" text,
	"last_error_code" text,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "organization_registration_request_status_check" CHECK ("organization_registration_request"."status" in ('pending', 'provisioning', 'approved', 'rejected', 'failed')),
	CONSTRAINT "organization_registration_request_state_check" CHECK ((
				("organization_registration_request"."status" = 'pending' and "organization_registration_request"."reviewed_by_user_id" is null and "organization_registration_request"."reviewed_at" is null and "organization_registration_request"."organization_id" is null)
				or ("organization_registration_request"."status" in ('provisioning', 'failed') and "organization_registration_request"."reviewed_by_user_id" is not null and "organization_registration_request"."reviewed_at" is not null)
				or ("organization_registration_request"."status" = 'approved' and "organization_registration_request"."reviewed_by_user_id" is not null and "organization_registration_request"."reviewed_at" is not null and "organization_registration_request"."organization_id" is not null)
				or ("organization_registration_request"."status" = 'rejected' and "organization_registration_request"."reviewed_by_user_id" is not null and "organization_registration_request"."reviewed_at" is not null and "organization_registration_request"."organization_id" is null)
			))
);
--> statement-breakpoint
CREATE TABLE "platform_bootstrap" (
	"id" text PRIMARY KEY NOT NULL,
	"root_user_id" text NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "platform_bootstrap_root_user_id_unique" UNIQUE("root_user_id"),
	CONSTRAINT "platform_bootstrap_id_check" CHECK ("platform_bootstrap"."id" = 'root-administrator')
);
--> statement-breakpoint
CREATE TABLE "user_preference" (
	"user_id" text PRIMARY KEY NOT NULL,
	"preferred_language" text NOT NULL,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "user_preference_language_check" CHECK (length("user_preference"."preferred_language") between 2 and 35)
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_inviter_id_user_id_fk" FOREIGN KEY ("inviter_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_domain" ADD CONSTRAINT "organization_domain_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_registration_request" ADD CONSTRAINT "organization_registration_request_applicant_user_id_user_id_fk" FOREIGN KEY ("applicant_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_registration_request" ADD CONSTRAINT "organization_registration_request_reviewed_by_user_id_user_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_registration_request" ADD CONSTRAINT "organization_registration_request_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform_bootstrap" ADD CONSTRAINT "platform_bootstrap_root_user_id_user_id_fk" FOREIGN KEY ("root_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_preference" ADD CONSTRAINT "user_preference_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "invitation_organizationId_idx" ON "invitation" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "invitation_email_idx" ON "invitation" USING btree ("email");--> statement-breakpoint
CREATE INDEX "member_organizationId_idx" ON "member" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "member_userId_idx" ON "member" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "control_audit_event_organization_created_idx" ON "control_audit_event" USING btree ("organization_id","created_at");--> statement-breakpoint
CREATE INDEX "control_audit_event_actor_created_idx" ON "control_audit_event" USING btree ("actor_user_id","created_at");--> statement-breakpoint
CREATE INDEX "identity_link_operation_status_idx" ON "identity_link_operation" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "organization_domain_domain_idx" ON "organization_domain" USING btree ("domain");--> statement-breakpoint
CREATE UNIQUE INDEX "organization_registration_request_active_slug_uidx" ON "organization_registration_request" USING btree ("proposed_slug") WHERE "organization_registration_request"."status" in ('pending', 'provisioning', 'failed');--> statement-breakpoint
CREATE INDEX "organization_registration_request_status_created_idx" ON "organization_registration_request" USING btree ("status","created_at");