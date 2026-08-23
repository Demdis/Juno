CREATE TABLE "conversation_report_analysis_request" (
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"report_id" text NOT NULL,
	"window_id" text,
	"request_revision" integer NOT NULL,
	"status" text NOT NULL,
	"reason" text,
	"target_configuration_revision" integer NOT NULL,
	"target_input_version" integer NOT NULL,
	"target_vote_version" integer NOT NULL,
	"desired_algorithm_version_id" text,
	"publication_generation" integer NOT NULL,
	"eligible_at" bigint,
	"dispatched_at" bigint,
	"hatchet_run_id" text,
	"last_completed_configuration_revision" integer,
	"last_completed_input_version" integer,
	"last_completed_at" bigint,
	"last_error_code" text,
	"last_error_message" text,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "conversation_report_analysis_request_pk" PRIMARY KEY("organization_id","conversation_id","report_id"),
	CONSTRAINT "conversation_report_analysis_request_request_revision_check" CHECK ("conversation_report_analysis_request"."request_revision" >= 0),
	CONSTRAINT "conversation_report_analysis_request_status_check" CHECK ("conversation_report_analysis_request"."status" in ('idle', 'pending', 'dispatched', 'processing')),
	CONSTRAINT "conversation_report_analysis_request_reason_check" CHECK ("conversation_report_analysis_request"."reason" is null or "conversation_report_analysis_request"."reason" in ('config-edit', 'vote-window', 'reconcile')),
	CONSTRAINT "conversation_report_analysis_request_target_configuration_revision_check" CHECK ("conversation_report_analysis_request"."target_configuration_revision" > 0),
	CONSTRAINT "conversation_report_analysis_request_target_input_version_check" CHECK ("conversation_report_analysis_request"."target_input_version" >= 0),
	CONSTRAINT "conversation_report_analysis_request_target_vote_version_check" CHECK ("conversation_report_analysis_request"."target_vote_version" >= 0 and "conversation_report_analysis_request"."target_vote_version" <= "conversation_report_analysis_request"."target_input_version"),
	CONSTRAINT "conversation_report_analysis_request_publication_generation_check" CHECK ("conversation_report_analysis_request"."publication_generation" >= 0),
	CONSTRAINT "conversation_report_analysis_request_last_completed_configuration_revision_check" CHECK ("conversation_report_analysis_request"."last_completed_configuration_revision" is null or "conversation_report_analysis_request"."last_completed_configuration_revision" > 0),
	CONSTRAINT "conversation_report_analysis_request_last_completed_input_version_check" CHECK ("conversation_report_analysis_request"."last_completed_input_version" is null or "conversation_report_analysis_request"."last_completed_input_version" >= 0),
	CONSTRAINT "conversation_report_analysis_request_completion_shape_check" CHECK (("conversation_report_analysis_request"."last_completed_at" is null and "conversation_report_analysis_request"."last_completed_configuration_revision" is null and "conversation_report_analysis_request"."last_completed_input_version" is null)
				or ("conversation_report_analysis_request"."last_completed_at" is not null and "conversation_report_analysis_request"."last_completed_configuration_revision" is not null and "conversation_report_analysis_request"."last_completed_input_version" is not null)),
	CONSTRAINT "conversation_report_analysis_request_status_shape_check" CHECK ((
				("conversation_report_analysis_request"."status" = 'idle'
					and "conversation_report_analysis_request"."window_id" is null
					and "conversation_report_analysis_request"."reason" is null
					and "conversation_report_analysis_request"."eligible_at" is null
					and "conversation_report_analysis_request"."dispatched_at" is null
					and "conversation_report_analysis_request"."hatchet_run_id" is null)
				or ("conversation_report_analysis_request"."status" = 'pending'
					and "conversation_report_analysis_request"."window_id" is not null
					and "conversation_report_analysis_request"."reason" is not null
					and "conversation_report_analysis_request"."eligible_at" is not null
					and "conversation_report_analysis_request"."dispatched_at" is null
					and "conversation_report_analysis_request"."hatchet_run_id" is null)
				or ("conversation_report_analysis_request"."status" in ('dispatched', 'processing')
					and "conversation_report_analysis_request"."window_id" is not null
					and "conversation_report_analysis_request"."reason" is not null
					and "conversation_report_analysis_request"."eligible_at" is not null
					and "conversation_report_analysis_request"."dispatched_at" is not null
					and "conversation_report_analysis_request"."hatchet_run_id" is not null)
			))
);
--> statement-breakpoint
CREATE TABLE "conversation_report_publication" (
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"report_id" text NOT NULL,
	"active_result_id" text NOT NULL,
	"active_configuration_revision" integer NOT NULL,
	"revision" integer NOT NULL,
	"published_at" bigint NOT NULL,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "conversation_report_publication_pk" PRIMARY KEY("organization_id","conversation_id","report_id"),
	CONSTRAINT "conversation_report_publication_active_configuration_revision_check" CHECK ("conversation_report_publication"."active_configuration_revision" > 0),
	CONSTRAINT "conversation_report_publication_revision_check" CHECK ("conversation_report_publication"."revision" >= 0)
);
--> statement-breakpoint
CREATE TABLE "conversation_report_revision" (
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"report_id" text NOT NULL,
	"revision" integer NOT NULL,
	"schema_version" integer NOT NULL,
	"configuration" jsonb NOT NULL,
	"sha256" text NOT NULL,
	"created_by_user_id" text NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "conversation_report_revision_pk" PRIMARY KEY("organization_id","conversation_id","report_id","revision"),
	CONSTRAINT "conversation_report_revision_revision_check" CHECK ("conversation_report_revision"."revision" > 0),
	CONSTRAINT "conversation_report_revision_schema_version_check" CHECK ("conversation_report_revision"."schema_version" >= 1),
	CONSTRAINT "conversation_report_revision_configuration_check" CHECK (jsonb_typeof("conversation_report_revision"."configuration") = 'object'),
	CONSTRAINT "conversation_report_revision_sha256_check" CHECK (length("conversation_report_revision"."sha256") = 64 and "conversation_report_revision"."sha256" !~ '[^0-9a-f]')
);
--> statement-breakpoint
ALTER TABLE "analysis_job" DROP CONSTRAINT "analysis_job_domain_identity_uidx";--> statement-breakpoint
ALTER TABLE "organization_event" DROP CONSTRAINT "organization_event_event_type_check";--> statement-breakpoint
ALTER TABLE "analysis_job" ADD COLUMN "purpose" text DEFAULT 'canonical' NOT NULL;--> statement-breakpoint
ALTER TABLE "analysis_job" ADD COLUMN "report_id" text;--> statement-breakpoint
ALTER TABLE "analysis_job" ADD COLUMN "report_configuration_revision" integer;--> statement-breakpoint
ALTER TABLE "analysis_job" ADD COLUMN "configuration_sha256" text;--> statement-breakpoint
ALTER TABLE "conversation_report" ADD COLUMN "configuration_revision" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "conversation_report" ADD CONSTRAINT "conversation_report_tenant_conversation_id_uidx" UNIQUE("organization_id","conversation_id","id");--> statement-breakpoint
DO $$
BEGIN
	IF EXISTS (SELECT 1 FROM conversation_report WHERE configuration <> '{}'::jsonb) THEN
		RAISE EXCEPTION 'conversation_report contains unsupported pre-v1 configuration';
	END IF;
END
$$;--> statement-breakpoint
INSERT INTO "conversation_report_revision" (
	"organization_id", "conversation_id", "report_id", "revision", "schema_version",
	"configuration", "sha256", "created_by_user_id", "created_at"
)
SELECT
	"organization_id", "conversation_id", "id", 1, "configuration_schema_version",
	"configuration", '44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a',
	"created_by_user_id", "created_at"
FROM "conversation_report";--> statement-breakpoint
ALTER TABLE "conversation_report_analysis_request" ADD CONSTRAINT "conversation_report_analysis_request_desired_algorithm_version_id_analysis_algorithm_version_id_fk" FOREIGN KEY ("desired_algorithm_version_id") REFERENCES "public"."analysis_algorithm_version"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_report_analysis_request" ADD CONSTRAINT "conversation_report_analysis_request_report_fk" FOREIGN KEY ("organization_id","conversation_id","report_id") REFERENCES "public"."conversation_report"("organization_id","conversation_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_report_analysis_request" ADD CONSTRAINT "conversation_report_analysis_request_target_revision_fk" FOREIGN KEY ("organization_id","conversation_id","report_id","target_configuration_revision") REFERENCES "public"."conversation_report_revision"("organization_id","conversation_id","report_id","revision") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_report_analysis_request" ADD CONSTRAINT "conversation_report_analysis_request_last_completed_revision_fk" FOREIGN KEY ("organization_id","conversation_id","report_id","last_completed_configuration_revision") REFERENCES "public"."conversation_report_revision"("organization_id","conversation_id","report_id","revision") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_report_publication" ADD CONSTRAINT "conversation_report_publication_report_fk" FOREIGN KEY ("organization_id","conversation_id","report_id") REFERENCES "public"."conversation_report"("organization_id","conversation_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_report_publication" ADD CONSTRAINT "conversation_report_publication_active_result_fk" FOREIGN KEY ("organization_id","conversation_id","active_result_id") REFERENCES "public"."analysis_result"("organization_id","conversation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_report_publication" ADD CONSTRAINT "conversation_report_publication_active_revision_fk" FOREIGN KEY ("organization_id","conversation_id","report_id","active_configuration_revision") REFERENCES "public"."conversation_report_revision"("organization_id","conversation_id","report_id","revision") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_report_revision" ADD CONSTRAINT "conversation_report_revision_report_fk" FOREIGN KEY ("organization_id","conversation_id","report_id") REFERENCES "public"."conversation_report"("organization_id","conversation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "conversation_report_analysis_request_window_uidx" ON "conversation_report_analysis_request" USING btree ("organization_id","window_id") WHERE "conversation_report_analysis_request"."window_id" is not null;--> statement-breakpoint
CREATE INDEX "conversation_report_analysis_request_eligible_reconciliation_idx" ON "conversation_report_analysis_request" USING btree ("status","eligible_at","organization_id","conversation_id","report_id");--> statement-breakpoint
CREATE INDEX "conversation_report_analysis_request_stale_reconciliation_idx" ON "conversation_report_analysis_request" USING btree ("status","updated_at","organization_id","conversation_id","report_id");--> statement-breakpoint
ALTER TABLE "analysis_job" ADD CONSTRAINT "analysis_job_report_revision_fk" FOREIGN KEY ("organization_id","conversation_id","report_id","report_configuration_revision") REFERENCES "public"."conversation_report_revision"("organization_id","conversation_id","report_id","revision") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "analysis_job_canonical_domain_identity_uidx" ON "analysis_job" USING btree ("organization_id","conversation_id","analysis_input_version","algorithm_version_id","publication_generation") WHERE "analysis_job"."purpose" = 'canonical';--> statement-breakpoint
CREATE UNIQUE INDEX "analysis_job_report_domain_identity_uidx" ON "analysis_job" USING btree ("organization_id","conversation_id","report_id","report_configuration_revision","analysis_input_version","algorithm_version_id","publication_generation") WHERE "analysis_job"."purpose" = 'report';--> statement-breakpoint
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
ALTER TABLE "analysis_job" ADD CONSTRAINT "analysis_job_purpose_check" CHECK ("analysis_job"."purpose" in ('canonical', 'report'));--> statement-breakpoint
ALTER TABLE "analysis_job" ADD CONSTRAINT "analysis_job_purpose_shape_check" CHECK ((
				("analysis_job"."purpose" = 'canonical'
					and "analysis_job"."report_id" is null
					and "analysis_job"."report_configuration_revision" is null
					and "analysis_job"."configuration_sha256" is null)
				or ("analysis_job"."purpose" = 'report'
					and "analysis_job"."report_id" is not null
					and "analysis_job"."report_configuration_revision" is not null
					and "analysis_job"."configuration_sha256" is not null)
			));--> statement-breakpoint
ALTER TABLE "analysis_job" ADD CONSTRAINT "analysis_job_configuration_sha256_check" CHECK ("analysis_job"."configuration_sha256" is null or (length("analysis_job"."configuration_sha256") = 64 and "analysis_job"."configuration_sha256" !~ '[^0-9a-f]'));--> statement-breakpoint
ALTER TABLE "conversation_report" ADD CONSTRAINT "conversation_report_configuration_revision_check" CHECK ("conversation_report"."configuration_revision" > 0);
--> statement-breakpoint
CREATE OR REPLACE FUNCTION reject_conversation_report_revision_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
	RAISE EXCEPTION 'conversation_report_revision is immutable';
END;
$$;--> statement-breakpoint
CREATE TRIGGER conversation_report_revision_immutable_update
BEFORE UPDATE ON conversation_report_revision
FOR EACH ROW EXECUTE FUNCTION reject_conversation_report_revision_mutation();--> statement-breakpoint
CREATE TRIGGER conversation_report_revision_immutable_delete
BEFORE DELETE ON conversation_report_revision
FOR EACH ROW EXECUTE FUNCTION reject_conversation_report_revision_mutation();--> statement-breakpoint
CREATE OR REPLACE FUNCTION enforce_analysis_publication_purpose()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
	job_purpose text;
	job_report_id text;
	job_report_revision integer;
BEGIN
	SELECT j.purpose, j.report_id, j.report_configuration_revision
	INTO job_purpose, job_report_id, job_report_revision
	FROM analysis_result r
	JOIN analysis_job j
	  ON j.organization_id = r.organization_id
	 AND j.conversation_id = r.conversation_id
	 AND j.id = r.job_id
	WHERE r.organization_id = NEW.organization_id
	  AND r.conversation_id = NEW.conversation_id
	  AND r.id = NEW.active_result_id;

	IF TG_TABLE_NAME = 'conversation_analysis_publication' THEN
		IF job_purpose IS DISTINCT FROM 'canonical' THEN
			RAISE EXCEPTION 'canonical publication requires a canonical analysis result';
		END IF;
	ELSE
		IF job_purpose IS DISTINCT FROM 'report'
			OR job_report_id IS DISTINCT FROM NEW.report_id
			OR job_report_revision IS DISTINCT FROM NEW.active_configuration_revision THEN
			RAISE EXCEPTION 'report publication requires a matching report analysis result';
		END IF;
	END IF;
	RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER conversation_analysis_publication_purpose_guard
BEFORE INSERT OR UPDATE OF active_result_id ON conversation_analysis_publication
FOR EACH ROW EXECUTE FUNCTION enforce_analysis_publication_purpose();--> statement-breakpoint
CREATE TRIGGER conversation_report_publication_purpose_guard
BEFORE INSERT OR UPDATE OF active_result_id, active_configuration_revision ON conversation_report_publication
FOR EACH ROW EXECUTE FUNCTION enforce_analysis_publication_purpose();--> statement-breakpoint
CREATE OR REPLACE FUNCTION request_configured_report_analysis()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
	now_ms bigint := floor(extract(epoch from clock_timestamp()) * 1000)::bigint;
BEGIN
	INSERT INTO conversation_report_analysis_request (
		organization_id, conversation_id, report_id, window_id, request_revision, status, reason,
		target_configuration_revision, target_input_version, target_vote_version,
		desired_algorithm_version_id, publication_generation, eligible_at, updated_at
	)
	SELECT
		r.organization_id, r.conversation_id, r.id, gen_random_uuid()::text, 1, 'pending',
		'vote-window', r.configuration_revision, NEW.target_input_version, NEW.target_vote_version,
		NEW.desired_algorithm_version_id, NEW.publication_generation, now_ms + 60000, now_ms
	FROM conversation_report r
	WHERE r.organization_id = NEW.organization_id
	  AND r.conversation_id = NEW.conversation_id
	  AND r.deleted_at IS NULL
	  AND r.configuration <> '{}'::jsonb
	ON CONFLICT (organization_id, conversation_id, report_id) DO UPDATE SET
		window_id = CASE
			WHEN conversation_report_analysis_request.status = 'idle' THEN EXCLUDED.window_id
			ELSE conversation_report_analysis_request.window_id
		END,
		request_revision = conversation_report_analysis_request.request_revision + 1,
		status = CASE
			WHEN conversation_report_analysis_request.status = 'idle' THEN 'pending'
			ELSE conversation_report_analysis_request.status
		END,
		reason = CASE
			WHEN conversation_report_analysis_request.status = 'idle' THEN 'vote-window'
			ELSE conversation_report_analysis_request.reason
		END,
		target_configuration_revision = EXCLUDED.target_configuration_revision,
		target_input_version = greatest(
			conversation_report_analysis_request.target_input_version,
			EXCLUDED.target_input_version
		),
		target_vote_version = greatest(
			conversation_report_analysis_request.target_vote_version,
			EXCLUDED.target_vote_version
		),
		desired_algorithm_version_id = coalesce(
			EXCLUDED.desired_algorithm_version_id,
			conversation_report_analysis_request.desired_algorithm_version_id
		),
		publication_generation = greatest(
			conversation_report_analysis_request.publication_generation,
			EXCLUDED.publication_generation
		),
		eligible_at = CASE
			WHEN conversation_report_analysis_request.status = 'idle' THEN EXCLUDED.eligible_at
			ELSE conversation_report_analysis_request.eligible_at
		END,
		dispatched_at = CASE
			WHEN conversation_report_analysis_request.status = 'idle' THEN NULL
			ELSE conversation_report_analysis_request.dispatched_at
		END,
		hatchet_run_id = CASE
			WHEN conversation_report_analysis_request.status = 'idle' THEN NULL
			ELSE conversation_report_analysis_request.hatchet_run_id
		END,
		updated_at = now_ms;
	RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER conversation_analysis_request_configured_reports
AFTER INSERT OR UPDATE OF target_input_version, target_vote_version ON conversation_analysis_request
FOR EACH ROW EXECUTE FUNCTION request_configured_report_analysis();
