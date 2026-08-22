CREATE TABLE "conversation_ambassador_assignment" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"member_id" text NOT NULL,
	"source_id" text NOT NULL,
	"invitation_id" text NOT NULL,
	"invited_by_member_id" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"accepted_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"revoked_at" bigint,
	"revoked_by_member_id" text,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "conversation_ambassador_assignment_tenant_id_uidx" UNIQUE("organization_id","conversation_id","id"),
	CONSTRAINT "conversation_ambassador_assignment_member_uidx" UNIQUE("organization_id","conversation_id","member_id"),
	CONSTRAINT "conversation_ambassador_assignment_status_check" CHECK ("conversation_ambassador_assignment"."status" in ('active', 'revoked')),
	CONSTRAINT "conversation_ambassador_assignment_revocation_check" CHECK ((
				("conversation_ambassador_assignment"."status" = 'active' and "conversation_ambassador_assignment"."revoked_at" is null and "conversation_ambassador_assignment"."revoked_by_member_id" is null)
				or (
					"conversation_ambassador_assignment"."status" = 'revoked'
					and "conversation_ambassador_assignment"."revoked_at" is not null
					and "conversation_ambassador_assignment"."revoked_by_member_id" is not null
				)
			))
);
--> statement-breakpoint
CREATE TABLE "conversation_ambassador_invitation_acceptance" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"invitation_id" text NOT NULL,
	"member_id" text NOT NULL,
	"accepted_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "conversation_ambassador_invitation_acceptance_tenant_id_uidx" UNIQUE("organization_id","conversation_id","id"),
	CONSTRAINT "conversation_ambassador_invitation_acceptance_member_uidx" UNIQUE("organization_id","conversation_id","member_id")
);
--> statement-breakpoint
CREATE TABLE "conversation_ambassador_invitation" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"token_hash" text NOT NULL,
	"created_by_member_id" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"expires_at" bigint NOT NULL,
	"revoked_at" bigint,
	"revoked_by_member_id" text,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "conversation_ambassador_invitation_tenant_id_uidx" UNIQUE("organization_id","conversation_id","id"),
	CONSTRAINT "conversation_ambassador_invitation_token_hash_uidx" UNIQUE("token_hash"),
	CONSTRAINT "conversation_ambassador_invitation_token_hash_check" CHECK (length("conversation_ambassador_invitation"."token_hash") = 64 and "conversation_ambassador_invitation"."token_hash" ~ '^[0-9a-f]+$'),
	CONSTRAINT "conversation_ambassador_invitation_status_check" CHECK ("conversation_ambassador_invitation"."status" in ('active', 'revoked')),
	CONSTRAINT "conversation_ambassador_invitation_revocation_check" CHECK ((
				("conversation_ambassador_invitation"."status" = 'active' and "conversation_ambassador_invitation"."revoked_at" is null and "conversation_ambassador_invitation"."revoked_by_member_id" is null)
				or (
					"conversation_ambassador_invitation"."status" = 'revoked'
					and "conversation_ambassador_invitation"."revoked_at" is not null
					and "conversation_ambassador_invitation"."revoked_by_member_id" is not null
				)
			))
);
--> statement-breakpoint
CREATE TABLE "organization_member_ambassador_source" (
	"organization_id" text NOT NULL,
	"member_id" text NOT NULL,
	"source_id" text NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "organization_member_ambassador_source_pk" PRIMARY KEY("organization_id","member_id"),
	CONSTRAINT "organization_member_ambassador_source_source_uidx" UNIQUE("organization_id","source_id")
);
--> statement-breakpoint
ALTER TABLE "conversation_ambassador_assignment" ADD CONSTRAINT "conversation_ambassador_assignment_organization_id_organization_state_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization_state"("organization_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_ambassador_assignment" ADD CONSTRAINT "conversation_ambassador_assignment_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_ambassador_assignment" ADD CONSTRAINT "conversation_ambassador_assignment_source_fk" FOREIGN KEY ("organization_id","source_id") REFERENCES "public"."organization_source"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_ambassador_assignment" ADD CONSTRAINT "conversation_ambassador_assignment_invitation_fk" FOREIGN KEY ("organization_id","conversation_id","invitation_id") REFERENCES "public"."conversation_ambassador_invitation"("organization_id","conversation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_ambassador_invitation_acceptance" ADD CONSTRAINT "conversation_ambassador_invitation_acceptance_invitation_fk" FOREIGN KEY ("organization_id","conversation_id","invitation_id") REFERENCES "public"."conversation_ambassador_invitation"("organization_id","conversation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_ambassador_invitation" ADD CONSTRAINT "conversation_ambassador_invitation_organization_id_organization_state_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization_state"("organization_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_ambassador_invitation" ADD CONSTRAINT "conversation_ambassador_invitation_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_member_ambassador_source" ADD CONSTRAINT "organization_member_ambassador_source_organization_id_organization_state_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization_state"("organization_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_member_ambassador_source" ADD CONSTRAINT "organization_member_ambassador_source_source_fk" FOREIGN KEY ("organization_id","source_id") REFERENCES "public"."organization_source"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "conversation_ambassador_assignment_member_status_idx" ON "conversation_ambassador_assignment" USING btree ("organization_id","member_id","status","conversation_id");--> statement-breakpoint
CREATE INDEX "conversation_ambassador_assignment_conversation_status_idx" ON "conversation_ambassador_assignment" USING btree ("organization_id","conversation_id","status","member_id");--> statement-breakpoint
CREATE INDEX "conversation_ambassador_invitation_acceptance_invitation_idx" ON "conversation_ambassador_invitation_acceptance" USING btree ("organization_id","conversation_id","invitation_id","accepted_at");--> statement-breakpoint
CREATE INDEX "conversation_ambassador_invitation_conversation_idx" ON "conversation_ambassador_invitation" USING btree ("organization_id","conversation_id","created_at","id");