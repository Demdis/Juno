CREATE TABLE "conversation_participant_attribution" (
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"participant_id" text NOT NULL,
	"source_id" text,
	"channel" text,
	"first_entered_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "conversation_participant_attribution_pk" PRIMARY KEY("organization_id","conversation_id","participant_id"),
	CONSTRAINT "conversation_participant_attribution_channel_check" CHECK ("conversation_participant_attribution"."channel" is null or (
				length("conversation_participant_attribution"."channel") between 1 and 200
				and "conversation_participant_attribution"."channel" = btrim("conversation_participant_attribution"."channel")
			))
);
--> statement-breakpoint
ALTER TABLE "statement" ADD COLUMN "source_id" text;--> statement-breakpoint
ALTER TABLE "statement" ADD COLUMN "channel" text;--> statement-breakpoint
ALTER TABLE "conversation_card_submission" ADD COLUMN "source_id" text;--> statement-breakpoint
ALTER TABLE "conversation_card_submission" ADD COLUMN "channel" text;--> statement-breakpoint
ALTER TABLE "conversation_participant_attribution" ADD CONSTRAINT "conversation_participant_attribution_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_participant_attribution" ADD CONSTRAINT "conversation_participant_attribution_participant_fk" FOREIGN KEY ("organization_id","participant_id") REFERENCES "public"."participant"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_participant_attribution" ADD CONSTRAINT "conversation_participant_attribution_source_fk" FOREIGN KEY ("organization_id","source_id") REFERENCES "public"."organization_source"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "conversation_participant_attribution_source_idx" ON "conversation_participant_attribution" USING btree ("organization_id","conversation_id","source_id","participant_id");--> statement-breakpoint
ALTER TABLE "statement" ADD CONSTRAINT "statement_source_fk" FOREIGN KEY ("organization_id","source_id") REFERENCES "public"."organization_source"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_card_submission" ADD CONSTRAINT "conversation_card_submission_source_fk" FOREIGN KEY ("organization_id","source_id") REFERENCES "public"."organization_source"("organization_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "statement_conversation_source_idx" ON "statement" USING btree ("organization_id","conversation_id","source_id","created_at");--> statement-breakpoint
CREATE FUNCTION prevent_attribution_rewrite()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
	RAISE EXCEPTION 'conversation first-touch attribution cannot be rewritten';
END;
$$;--> statement-breakpoint
CREATE TRIGGER conversation_participant_attribution_immutable_trigger
BEFORE UPDATE ON "conversation_participant_attribution"
FOR EACH ROW EXECUTE FUNCTION prevent_attribution_rewrite();--> statement-breakpoint
CREATE FUNCTION prevent_provenance_rewrite()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
	IF OLD.source_id IS DISTINCT FROM NEW.source_id OR OLD.channel IS DISTINCT FROM NEW.channel THEN
		RAISE EXCEPTION 'submission provenance cannot be rewritten';
	END IF;
	RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER conversation_card_submission_provenance_trigger
BEFORE UPDATE OF source_id, channel ON "conversation_card_submission"
FOR EACH ROW EXECUTE FUNCTION prevent_provenance_rewrite();--> statement-breakpoint
CREATE TRIGGER statement_provenance_trigger
BEFORE UPDATE OF source_id, channel ON "statement"
FOR EACH ROW EXECUTE FUNCTION prevent_provenance_rewrite();--> statement-breakpoint
CREATE INDEX "conversation_card_submission_source_idx" ON "conversation_card_submission" USING btree ("organization_id","conversation_id","source_id","submitted_at");--> statement-breakpoint
ALTER TABLE "statement" ADD CONSTRAINT "statement_channel_check" CHECK ("statement"."channel" is null or (
				length("statement"."channel") between 1 and 200 and "statement"."channel" = btrim("statement"."channel")
			));--> statement-breakpoint
ALTER TABLE "statement" ADD CONSTRAINT "statement_participant_provenance_check" CHECK ("statement"."participant_id" is not null or ("statement"."source_id" is null and "statement"."channel" is null));--> statement-breakpoint
ALTER TABLE "conversation_card_submission" ADD CONSTRAINT "conversation_card_submission_channel_check" CHECK ("conversation_card_submission"."channel" is null or (
				length("conversation_card_submission"."channel") between 1 and 200 and "conversation_card_submission"."channel" = btrim("conversation_card_submission"."channel")
			));