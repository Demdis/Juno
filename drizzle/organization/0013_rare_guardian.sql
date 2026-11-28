CREATE TABLE "conversation_exploratory_analysis_run_result" (
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"run_id" text NOT NULL,
	"result_id" text NOT NULL,
	"attached_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "conversation_exploratory_analysis_run_result_pk" PRIMARY KEY("organization_id","conversation_id","run_id"),
	CONSTRAINT "conversation_exploratory_analysis_run_result_result_uidx" UNIQUE("organization_id","conversation_id","result_id")
);
--> statement-breakpoint
CREATE TABLE "conversation_exploratory_analysis_run" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"requested_by_user_id" text NOT NULL,
	"configuration" jsonb NOT NULL,
	"configuration_schema_version" integer NOT NULL,
	"configuration_sha256" text NOT NULL,
	"target_input_version" integer NOT NULL,
	"target_vote_version" integer NOT NULL,
	"desired_algorithm_version_id" text,
	"publication_generation" integer NOT NULL,
	"status" text NOT NULL,
	"hatchet_run_id" text,
	"error_code" text,
	"error_message" text,
	"requested_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"dispatched_at" bigint,
	"started_at" bigint,
	"completed_at" bigint,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"expires_at" bigint NOT NULL,
	CONSTRAINT "conversation_exploratory_analysis_run_tenant_id_uidx" UNIQUE("organization_id","conversation_id","id"),
	CONSTRAINT "conversation_exploratory_analysis_run_configuration_json_check" CHECK (jsonb_typeof("conversation_exploratory_analysis_run"."configuration") = 'object'),
	CONSTRAINT "conversation_exploratory_analysis_run_configuration_schema_version_check" CHECK ("conversation_exploratory_analysis_run"."configuration_schema_version" > 0),
	CONSTRAINT "conversation_exploratory_analysis_run_configuration_sha256_check" CHECK (length("conversation_exploratory_analysis_run"."configuration_sha256") = 64 and "conversation_exploratory_analysis_run"."configuration_sha256" !~ '[^0-9a-f]'),
	CONSTRAINT "conversation_exploratory_analysis_run_target_input_version_check" CHECK ("conversation_exploratory_analysis_run"."target_input_version" >= 0),
	CONSTRAINT "conversation_exploratory_analysis_run_target_vote_version_check" CHECK ("conversation_exploratory_analysis_run"."target_vote_version" >= 0 and "conversation_exploratory_analysis_run"."target_vote_version" <= "conversation_exploratory_analysis_run"."target_input_version"),
	CONSTRAINT "conversation_exploratory_analysis_run_publication_generation_check" CHECK ("conversation_exploratory_analysis_run"."publication_generation" >= 0),
	CONSTRAINT "conversation_exploratory_analysis_run_status_check" CHECK ("conversation_exploratory_analysis_run"."status" in ('pending', 'dispatched', 'processing', 'succeeded', 'insufficient-data', 'failed')),
	CONSTRAINT "conversation_exploratory_analysis_run_completion_shape_check" CHECK (("conversation_exploratory_analysis_run"."status" in ('pending', 'dispatched', 'processing') and "conversation_exploratory_analysis_run"."completed_at" is null)
				or ("conversation_exploratory_analysis_run"."status" in ('succeeded', 'insufficient-data', 'failed') and "conversation_exploratory_analysis_run"."completed_at" is not null)),
	CONSTRAINT "conversation_exploratory_analysis_run_expiry_check" CHECK ("conversation_exploratory_analysis_run"."expires_at" > "conversation_exploratory_analysis_run"."requested_at")
);
--> statement-breakpoint
ALTER TABLE "organization_event" DROP CONSTRAINT "organization_event_event_type_check";--> statement-breakpoint
ALTER TABLE "organization_event" DROP CONSTRAINT "organization_event_subject_type_check";--> statement-breakpoint
ALTER TABLE "analysis_job" DROP CONSTRAINT "analysis_job_purpose_check";--> statement-breakpoint
ALTER TABLE "analysis_job" DROP CONSTRAINT "analysis_job_purpose_shape_check";--> statement-breakpoint
ALTER TABLE "analysis_job" ADD COLUMN "exploratory_run_id" text;--> statement-breakpoint
ALTER TABLE "conversation_exploratory_analysis_run_result" ADD CONSTRAINT "conversation_exploratory_analysis_run_result_run_fk" FOREIGN KEY ("organization_id","conversation_id","run_id") REFERENCES "public"."conversation_exploratory_analysis_run"("organization_id","conversation_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_exploratory_analysis_run_result" ADD CONSTRAINT "conversation_exploratory_analysis_run_result_result_fk" FOREIGN KEY ("organization_id","conversation_id","result_id") REFERENCES "public"."analysis_result"("organization_id","conversation_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_exploratory_analysis_run" ADD CONSTRAINT "conversation_exploratory_analysis_run_desired_algorithm_version_id_analysis_algorithm_version_id_fk" FOREIGN KEY ("desired_algorithm_version_id") REFERENCES "public"."analysis_algorithm_version"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_exploratory_analysis_run" ADD CONSTRAINT "conversation_exploratory_analysis_run_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "conversation_exploratory_analysis_run_active_uidx" ON "conversation_exploratory_analysis_run" USING btree ("organization_id","conversation_id") WHERE "conversation_exploratory_analysis_run"."status" in ('pending', 'dispatched', 'processing');--> statement-breakpoint
CREATE INDEX "conversation_exploratory_analysis_run_history_idx" ON "conversation_exploratory_analysis_run" USING btree ("organization_id","conversation_id","requested_at","id");--> statement-breakpoint
CREATE INDEX "conversation_exploratory_analysis_run_reconciliation_idx" ON "conversation_exploratory_analysis_run" USING btree ("status","updated_at","organization_id","conversation_id");--> statement-breakpoint
CREATE INDEX "conversation_exploratory_analysis_run_retention_idx" ON "conversation_exploratory_analysis_run" USING btree ("status","expires_at");--> statement-breakpoint
ALTER TABLE "analysis_job" ADD CONSTRAINT "analysis_job_exploratory_run_fk" FOREIGN KEY ("organization_id","conversation_id","exploratory_run_id") REFERENCES "public"."conversation_exploratory_analysis_run"("organization_id","conversation_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "analysis_job_exploratory_run_uidx" ON "analysis_job" USING btree ("organization_id","conversation_id","exploratory_run_id") WHERE "analysis_job"."purpose" = 'exploratory';--> statement-breakpoint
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
ALTER TABLE "organization_event" ADD CONSTRAINT "organization_event_subject_type_check" CHECK ("organization_event"."subject_type" in ('member', 'conversation', 'flow-card', 'report', 'analysis-run', 'source', 'statement', 'ambassador-invitation', 'ambassador-assignment'));--> statement-breakpoint
ALTER TABLE "analysis_job" ADD CONSTRAINT "analysis_job_purpose_check" CHECK ("analysis_job"."purpose" in ('canonical', 'report', 'exploratory'));--> statement-breakpoint
ALTER TABLE "analysis_job" ADD CONSTRAINT "analysis_job_purpose_shape_check" CHECK ((
				("analysis_job"."purpose" = 'canonical'
					and "analysis_job"."report_id" is null
					and "analysis_job"."report_configuration_revision" is null
					and "analysis_job"."exploratory_run_id" is null
					and "analysis_job"."configuration_sha256" is null)
				or ("analysis_job"."purpose" = 'report'
					and "analysis_job"."report_id" is not null
					and "analysis_job"."report_configuration_revision" is not null
					and "analysis_job"."exploratory_run_id" is null
					and "analysis_job"."configuration_sha256" is not null)
				or ("analysis_job"."purpose" = 'exploratory'
					and "analysis_job"."report_id" is null
					and "analysis_job"."report_configuration_revision" is null
					and "analysis_job"."exploratory_run_id" is not null
					and "analysis_job"."configuration_sha256" is not null)
			));
--> statement-breakpoint
CREATE OR REPLACE FUNCTION enforce_exploratory_analysis_run_immutability()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
	IF OLD.id IS DISTINCT FROM NEW.id
		OR OLD.organization_id IS DISTINCT FROM NEW.organization_id
		OR OLD.conversation_id IS DISTINCT FROM NEW.conversation_id
		OR OLD.requested_by_user_id IS DISTINCT FROM NEW.requested_by_user_id
		OR OLD.configuration IS DISTINCT FROM NEW.configuration
		OR OLD.configuration_schema_version IS DISTINCT FROM NEW.configuration_schema_version
		OR OLD.configuration_sha256 IS DISTINCT FROM NEW.configuration_sha256
		OR OLD.target_input_version IS DISTINCT FROM NEW.target_input_version
		OR OLD.target_vote_version IS DISTINCT FROM NEW.target_vote_version
		OR OLD.desired_algorithm_version_id IS DISTINCT FROM NEW.desired_algorithm_version_id
		OR OLD.publication_generation IS DISTINCT FROM NEW.publication_generation
		OR OLD.requested_at IS DISTINCT FROM NEW.requested_at
		OR OLD.expires_at IS DISTINCT FROM NEW.expires_at THEN
		RAISE EXCEPTION 'exploratory analysis run input is immutable';
	END IF;
	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER conversation_exploratory_analysis_run_immutable_input
BEFORE UPDATE ON conversation_exploratory_analysis_run
FOR EACH ROW EXECUTE FUNCTION enforce_exploratory_analysis_run_immutability();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION enforce_exploratory_analysis_result_attachment()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
	IF NOT EXISTS (
		SELECT 1
		FROM analysis_result result
		JOIN analysis_job job
			ON job.organization_id = result.organization_id
			AND job.conversation_id = result.conversation_id
			AND job.id = result.job_id
		WHERE result.organization_id = NEW.organization_id
			AND result.conversation_id = NEW.conversation_id
			AND result.id = NEW.result_id
			AND result.status = 'ready'
			AND job.purpose = 'exploratory'
			AND job.exploratory_run_id = NEW.run_id
	) THEN
		RAISE EXCEPTION 'exploratory result must belong to the matching exploratory run';
	END IF;
	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER conversation_exploratory_analysis_run_result_guard
BEFORE INSERT OR UPDATE ON conversation_exploratory_analysis_run_result
FOR EACH ROW EXECUTE FUNCTION enforce_exploratory_analysis_result_attachment();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION reject_exploratory_analysis_run_result_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
	RAISE EXCEPTION 'conversation_exploratory_analysis_run_result is immutable';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER conversation_exploratory_analysis_run_result_no_update
BEFORE UPDATE ON conversation_exploratory_analysis_run_result
FOR EACH ROW EXECUTE FUNCTION reject_exploratory_analysis_run_result_mutation();