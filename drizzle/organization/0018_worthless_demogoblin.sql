CREATE TABLE "conversation_embed_host_origin" (
	"organization_id" text NOT NULL,
	"host_id" text NOT NULL,
	"origin" text NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "conversation_embed_host_origin_pk" PRIMARY KEY("organization_id","host_id","origin"),
	CONSTRAINT "conversation_embed_host_origin_organization_origin_uidx" UNIQUE("organization_id","origin"),
	CONSTRAINT "conversation_embed_host_origin_exact_check" CHECK (length("conversation_embed_host_origin"."origin") between 1 and 2048 and "conversation_embed_host_origin"."origin" = btrim("conversation_embed_host_origin"."origin"))
);
--> statement-breakpoint
CREATE TABLE "conversation_embed_host_subject_mapping" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"host_id" text NOT NULL,
	"external_subject_digest" text NOT NULL,
	"participant_id" text NOT NULL,
	"key_version" integer NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "conversation_embed_host_subject_mapping_organization_id_uidx" UNIQUE("organization_id","id"),
	CONSTRAINT "conversation_embed_host_subject_mapping_digest_uidx" UNIQUE("organization_id","host_id","key_version","external_subject_digest"),
	CONSTRAINT "conversation_embed_host_subject_mapping_digest_check" CHECK (length("conversation_embed_host_subject_mapping"."external_subject_digest") = 64 and "conversation_embed_host_subject_mapping"."external_subject_digest" ~ '^[0-9a-f]+$'),
	CONSTRAINT "conversation_embed_host_subject_mapping_key_version_check" CHECK ("conversation_embed_host_subject_mapping"."key_version" > 0)
);
--> statement-breakpoint
CREATE TABLE "conversation_embed_host" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"name" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"identity_mode" text NOT NULL,
	"created_by_user_id" text NOT NULL,
	"updated_by_user_id" text NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "conversation_embed_host_organization_id_uidx" UNIQUE("organization_id","id"),
	CONSTRAINT "conversation_embed_host_organization_name_uidx" UNIQUE("organization_id","name"),
	CONSTRAINT "conversation_embed_host_status_check" CHECK ("conversation_embed_host"."status" in ('active', 'disabled')),
	CONSTRAINT "conversation_embed_host_identity_mode_check" CHECK ("conversation_embed_host"."identity_mode" in ('juno_anonymous', 'host_provided')),
	CONSTRAINT "conversation_embed_host_name_check" CHECK (length("conversation_embed_host"."name") between 1 and 200 and "conversation_embed_host"."name" = btrim("conversation_embed_host"."name"))
);
--> statement-breakpoint
CREATE TABLE "conversation_embed_placement" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"host_id" text,
	"name" text NOT NULL,
	"locator" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"origin_rules" jsonb,
	"source_id" text,
	"channel" text,
	"security_generation" integer DEFAULT 1 NOT NULL,
	"created_by_user_id" text NOT NULL,
	"updated_by_user_id" text NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"disabled_at" bigint,
	CONSTRAINT "conversation_embed_placement_organization_id_uidx" UNIQUE("organization_id","id"),
	CONSTRAINT "conversation_embed_placement_locator_uidx" UNIQUE("locator"),
	CONSTRAINT "conversation_embed_placement_conversation_name_uidx" UNIQUE("organization_id","conversation_id","name"),
	CONSTRAINT "conversation_embed_placement_status_check" CHECK ("conversation_embed_placement"."status" in ('active', 'disabled')),
	CONSTRAINT "conversation_embed_placement_name_check" CHECK (length("conversation_embed_placement"."name") between 1 and 200 and "conversation_embed_placement"."name" = btrim("conversation_embed_placement"."name")),
	CONSTRAINT "conversation_embed_placement_locator_check" CHECK (length("conversation_embed_placement"."locator") between 16 and 200 and "conversation_embed_placement"."locator" = btrim("conversation_embed_placement"."locator")),
	CONSTRAINT "conversation_embed_placement_origin_rules_json_check" CHECK ("conversation_embed_placement"."origin_rules" is null or jsonb_typeof("conversation_embed_placement"."origin_rules") = 'array'),
	CONSTRAINT "conversation_embed_placement_channel_check" CHECK ("conversation_embed_placement"."channel" is null or (length("conversation_embed_placement"."channel") between 1 and 200 and "conversation_embed_placement"."channel" = btrim("conversation_embed_placement"."channel"))),
	CONSTRAINT "conversation_embed_placement_security_generation_check" CHECK ("conversation_embed_placement"."security_generation" > 0),
	CONSTRAINT "conversation_embed_placement_disabled_at_check" CHECK (("conversation_embed_placement"."status" = 'active' and "conversation_embed_placement"."disabled_at" is null) or ("conversation_embed_placement"."status" = 'disabled' and "conversation_embed_placement"."disabled_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "conversation_embed_policy" (
	"organization_id" text PRIMARY KEY NOT NULL,
	"mode" text DEFAULT 'disabled' NOT NULL,
	"origin_rules" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_by_user_id" text NOT NULL,
	"updated_by_user_id" text NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "conversation_embed_policy_mode_check" CHECK ("conversation_embed_policy"."mode" in ('disabled', 'allowlist', 'anywhere')),
	CONSTRAINT "conversation_embed_policy_origin_rules_json_check" CHECK (jsonb_typeof("conversation_embed_policy"."origin_rules") = 'array')
);
--> statement-breakpoint
CREATE TABLE "conversation_embed_resume_credential" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"placement_id" text NOT NULL,
	"participant_id" text NOT NULL,
	"origin" text NOT NULL,
	"credential_hash" text NOT NULL,
	"security_generation" integer NOT NULL,
	"expires_at" bigint NOT NULL,
	"revoked_at" bigint,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"last_used_at" bigint,
	CONSTRAINT "conversation_embed_resume_credential_organization_id_uidx" UNIQUE("organization_id","id"),
	CONSTRAINT "conversation_embed_resume_credential_hash_uidx" UNIQUE("credential_hash"),
	CONSTRAINT "conversation_embed_resume_credential_hash_check" CHECK (length("conversation_embed_resume_credential"."credential_hash") = 64 and "conversation_embed_resume_credential"."credential_hash" ~ '^[0-9a-f]+$'),
	CONSTRAINT "conversation_embed_resume_credential_origin_check" CHECK (length("conversation_embed_resume_credential"."origin") between 1 and 2048 and "conversation_embed_resume_credential"."origin" = btrim("conversation_embed_resume_credential"."origin")),
	CONSTRAINT "conversation_embed_resume_credential_security_generation_check" CHECK ("conversation_embed_resume_credential"."security_generation" > 0),
	CONSTRAINT "conversation_embed_resume_credential_expiry_check" CHECK ("conversation_embed_resume_credential"."expires_at" > "conversation_embed_resume_credential"."created_at"),
	CONSTRAINT "conversation_embed_resume_credential_revocation_check" CHECK ("conversation_embed_resume_credential"."revoked_at" is null or "conversation_embed_resume_credential"."revoked_at" >= "conversation_embed_resume_credential"."created_at")
);
--> statement-breakpoint
ALTER TABLE "organization_event" DROP CONSTRAINT "organization_event_event_type_check";--> statement-breakpoint
ALTER TABLE "organization_event" DROP CONSTRAINT "organization_event_subject_type_check";--> statement-breakpoint
ALTER TABLE "conversation_embed_host_origin" ADD CONSTRAINT "conversation_embed_host_origin_host_fk" FOREIGN KEY ("organization_id","host_id") REFERENCES "public"."conversation_embed_host"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_embed_host_subject_mapping" ADD CONSTRAINT "conversation_embed_host_subject_mapping_host_fk" FOREIGN KEY ("organization_id","host_id") REFERENCES "public"."conversation_embed_host"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_embed_host_subject_mapping" ADD CONSTRAINT "conversation_embed_host_subject_mapping_participant_fk" FOREIGN KEY ("organization_id","participant_id") REFERENCES "public"."participant"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_embed_host" ADD CONSTRAINT "conversation_embed_host_organization_id_organization_state_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization_state"("organization_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_embed_placement" ADD CONSTRAINT "conversation_embed_placement_organization_id_organization_state_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization_state"("organization_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_embed_placement" ADD CONSTRAINT "conversation_embed_placement_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_embed_placement" ADD CONSTRAINT "conversation_embed_placement_host_fk" FOREIGN KEY ("organization_id","host_id") REFERENCES "public"."conversation_embed_host"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_embed_placement" ADD CONSTRAINT "conversation_embed_placement_source_fk" FOREIGN KEY ("organization_id","source_id") REFERENCES "public"."organization_source"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_embed_policy" ADD CONSTRAINT "conversation_embed_policy_organization_id_organization_state_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization_state"("organization_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_embed_resume_credential" ADD CONSTRAINT "conversation_embed_resume_credential_placement_fk" FOREIGN KEY ("organization_id","placement_id") REFERENCES "public"."conversation_embed_placement"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_embed_resume_credential" ADD CONSTRAINT "conversation_embed_resume_credential_participant_fk" FOREIGN KEY ("organization_id","participant_id") REFERENCES "public"."participant"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "conversation_embed_host_subject_mapping_participant_idx" ON "conversation_embed_host_subject_mapping" USING btree ("organization_id","participant_id","host_id");--> statement-breakpoint
CREATE INDEX "conversation_embed_host_organization_status_idx" ON "conversation_embed_host" USING btree ("organization_id","status","id");--> statement-breakpoint
CREATE INDEX "conversation_embed_placement_conversation_status_idx" ON "conversation_embed_placement" USING btree ("organization_id","conversation_id","status","id");--> statement-breakpoint
CREATE INDEX "conversation_embed_placement_host_status_idx" ON "conversation_embed_placement" USING btree ("organization_id","host_id","status","id");--> statement-breakpoint
CREATE INDEX "conversation_embed_resume_credential_placement_participant_idx" ON "conversation_embed_resume_credential" USING btree ("organization_id","placement_id","participant_id","expires_at");--> statement-breakpoint
CREATE INDEX "conversation_embed_resume_credential_expiry_idx" ON "conversation_embed_resume_credential" USING btree ("organization_id","expires_at");--> statement-breakpoint
ALTER TABLE "organization_event" ADD CONSTRAINT "organization_event_event_type_check" CHECK ("organization_event"."event_type" in (
				'member.role.updated',
				'conversation.access.granted',
				'conversation.access.updated',
				'conversation.access.revoked',
				'conversation.created',
				'conversation.settings.updated',
				'conversation.flow-card.created',
				'conversation.flow-card.updated',
				'conversation.flow-card.replaced',
				'conversation.flow-card.reordered',
				'conversation.flow-card.archived',
				'conversation.opened',
				'conversation.closed',
				'conversation.returned-to-draft',
				'conversation.archived',
				'conversation.report.created',
				'conversation.report.configuration-updated',
				'conversation.report.visibility-updated',
				'conversation.report.note-updated',
				'conversation.report.deleted',
				'conversation.analysis.exploratory-run-requested',
				'conversation.embed-policy.created',
				'conversation.embed-policy.updated',
				'conversation.embed-host.created',
				'conversation.embed-host.updated',
				'conversation.embed-placement.created',
				'conversation.embed-placement.updated',
				'conversation.embed-placement.status-updated',
				'conversation.embed-placement.locator-rotated',
				'conversation.embed-placement.security-generation-advanced',
				'source.created',
				'source.updated',
				'source.enabled',
				'source.disabled',
				'source.note.updated',
				'ambassador.invitation.created',
				'ambassador.invitation.revoked',
				'ambassador.invitation.accepted',
				'ambassador.assignment.activated',
				'ambassador.assignment.revoked',
				'ambassador.source.associated',
				'statement.submitted',
				'statement.translation.saved',
				'statement.translation.deleted',
				'statement.moderation.approved',
				'statement.moderation.rejected',
				'statement.moderation.reverted',
				'statement.reworded',
				'statement.archived'
			));--> statement-breakpoint
ALTER TABLE "organization_event" ADD CONSTRAINT "organization_event_subject_type_check" CHECK ("organization_event"."subject_type" in ('member', 'conversation', 'flow-card', 'report', 'analysis-run', 'conversation-embed-policy', 'conversation-embed-host', 'conversation-embed-placement', 'source', 'statement', 'ambassador-invitation', 'ambassador-assignment'));