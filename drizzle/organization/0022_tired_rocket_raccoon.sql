CREATE TABLE "cluster_result_card_output" (
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"result_id" text NOT NULL,
	"flow_card_id" text NOT NULL,
	"aggregate" jsonb NOT NULL,
	CONSTRAINT "cluster_result_card_output_pk" PRIMARY KEY("organization_id","conversation_id","result_id","flow_card_id"),
	CONSTRAINT "cluster_result_card_output_version_check" CHECK (jsonb_typeof("cluster_result_card_output"."aggregate") = 'object' and "cluster_result_card_output"."aggregate" @> '{"schemaVersion": 1}'::jsonb and coalesce("cluster_result_card_output"."aggregate"->'card'->>'id' = "cluster_result_card_output"."flow_card_id", false))
);
--> statement-breakpoint
ALTER TABLE "conversation_embed_placement" DROP CONSTRAINT "conversation_embed_placement_conversation_name_uidx";--> statement-breakpoint
ALTER TABLE "organization_event" DROP CONSTRAINT "organization_event_event_type_check";--> statement-breakpoint
ALTER TABLE "conversation_embed_placement" DROP CONSTRAINT "conversation_embed_placement_name_check";--> statement-breakpoint
DROP INDEX "conversation_exploratory_analysis_run_active_uidx";--> statement-breakpoint
ALTER TABLE "conversation_embed_placement" ADD COLUMN "authorization_mode" text DEFAULT 'legacy' NOT NULL;--> statement-breakpoint
ALTER TABLE "conversation_report" ADD COLUMN "name" text;--> statement-breakpoint
ALTER TABLE "conversation_report" ADD COLUMN "output_card_ids" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "cluster_result_card_output" ADD CONSTRAINT "cluster_result_card_output_result_fk" FOREIGN KEY ("organization_id","conversation_id","result_id") REFERENCES "public"."analysis_result"("organization_id","conversation_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cluster_result_card_output" ADD CONSTRAINT "cluster_result_card_output_card_fk" FOREIGN KEY ("organization_id","conversation_id","flow_card_id") REFERENCES "public"."conversation_flow_card"("organization_id","conversation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "conversation_exploratory_analysis_run_actor_active_uidx" ON "conversation_exploratory_analysis_run" USING btree ("organization_id","conversation_id","requested_by_user_id") WHERE "conversation_exploratory_analysis_run"."status" in ('pending', 'dispatched', 'processing');--> statement-breakpoint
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
				'conversation.report.presentation-updated',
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
				'statement.moderation.assessed',
	'statement.moderation.assessment-failed',
	'statement.moderation.approved',
				'statement.moderation.rejected',
				'statement.moderation.reverted',
				'statement.reworded',
				'statement.archived'
			));--> statement-breakpoint
ALTER TABLE "conversation_embed_placement" ADD CONSTRAINT "conversation_embed_placement_authorization_mode_check" CHECK ("conversation_embed_placement"."authorization_mode" in ('legacy', 'conversation'));--> statement-breakpoint
ALTER TABLE "conversation_embed_placement" ADD CONSTRAINT "conversation_embed_placement_conversation_authorization_check" CHECK ("conversation_embed_placement"."authorization_mode" <> 'conversation' or ("conversation_embed_placement"."source_id" is not null and "conversation_embed_placement"."host_id" is null and "conversation_embed_placement"."origin_rules" is not null and jsonb_array_length("conversation_embed_placement"."origin_rules") > 0));--> statement-breakpoint
ALTER TABLE "conversation_embed_placement" ADD CONSTRAINT "conversation_embed_placement_name_check" CHECK (length("conversation_embed_placement"."name") <= 200 and "conversation_embed_placement"."name" = btrim("conversation_embed_placement"."name"));--> statement-breakpoint
ALTER TABLE "conversation_report" ADD CONSTRAINT "conversation_report_name_check" CHECK ("conversation_report"."name" is null or char_length("conversation_report"."name") <= 200);--> statement-breakpoint
ALTER TABLE "conversation_report" ADD CONSTRAINT "conversation_report_output_card_ids_check" CHECK (jsonb_typeof("conversation_report"."output_card_ids") = 'array');