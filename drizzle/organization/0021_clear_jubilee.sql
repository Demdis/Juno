CREATE TABLE "conversation_number_sequence" (
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"subject_type" text NOT NULL,
	"last_number" integer NOT NULL,
	CONSTRAINT "conversation_number_sequence_pk" PRIMARY KEY("organization_id","conversation_id","subject_type"),
	CONSTRAINT "conversation_number_sequence_subject_type_check" CHECK ("conversation_number_sequence"."subject_type" in ('statement', 'flow-card')),
	CONSTRAINT "conversation_number_sequence_last_number_check" CHECK ("conversation_number_sequence"."last_number" >= 0)
);
--> statement-breakpoint
ALTER TABLE "statement" ADD COLUMN "number" integer;--> statement-breakpoint
ALTER TABLE "conversation_flow_card" ADD COLUMN "number" integer;--> statement-breakpoint
UPDATE "statement" AS target
SET "number" = numbered.assigned_number
FROM (
	SELECT "id", row_number() OVER (
		PARTITION BY "organization_id", "conversation_id"
		ORDER BY "created_at", "id"
	) AS assigned_number
	FROM "statement"
) AS numbered
WHERE target."id" = numbered."id";--> statement-breakpoint
UPDATE "conversation_flow_card" AS target
SET "number" = numbered.assigned_number
FROM (
	SELECT "id", row_number() OVER (
		PARTITION BY "organization_id", "conversation_id"
		ORDER BY "created_at", "id"
	) AS assigned_number
	FROM "conversation_flow_card"
) AS numbered
WHERE target."id" = numbered."id";--> statement-breakpoint
ALTER TABLE "statement" ALTER COLUMN "number" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "conversation_flow_card" ALTER COLUMN "number" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "statement" ADD CONSTRAINT "statement_conversation_number_uidx" UNIQUE("organization_id","conversation_id","number");--> statement-breakpoint
ALTER TABLE "conversation_flow_card" ADD CONSTRAINT "conversation_flow_card_conversation_number_uidx" UNIQUE("organization_id","conversation_id","number");--> statement-breakpoint
ALTER TABLE "statement" ADD CONSTRAINT "statement_number_check" CHECK ("statement"."number" >= 1);--> statement-breakpoint
ALTER TABLE "conversation_flow_card" ADD CONSTRAINT "conversation_flow_card_number_check" CHECK ("conversation_flow_card"."number" >= 1);--> statement-breakpoint
ALTER TABLE "conversation_number_sequence" ADD CONSTRAINT "conversation_number_sequence_conversation_fk" FOREIGN KEY ("organization_id","conversation_id") REFERENCES "public"."conversation"("organization_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
INSERT INTO "conversation_number_sequence" ("organization_id", "conversation_id", "subject_type", "last_number")
SELECT "organization_id", "conversation_id", 'statement', max("number")
FROM "statement"
GROUP BY "organization_id", "conversation_id";--> statement-breakpoint
INSERT INTO "conversation_number_sequence" ("organization_id", "conversation_id", "subject_type", "last_number")
SELECT "organization_id", "conversation_id", 'flow-card', max("number")
FROM "conversation_flow_card"
GROUP BY "organization_id", "conversation_id";--> statement-breakpoint
CREATE FUNCTION assign_conversation_number()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
	assigned_number integer;
BEGIN
	IF NEW.number IS NULL THEN
		-- BEFORE INSERT triggers also fire for INSERT ... ON CONFLICT. Reuse the existing number so
		-- idempotent upserts (fixtures, imports) neither consume nor change a number.
		IF TG_TABLE_NAME = 'statement' THEN
			SELECT number INTO assigned_number FROM statement WHERE id = NEW.id;
		ELSE
			SELECT number INTO assigned_number FROM conversation_flow_card WHERE id = NEW.id;
		END IF;
		IF assigned_number IS NOT NULL THEN
			NEW.number := assigned_number;
			RETURN NEW;
		END IF;
		-- The upsert row lock serializes concurrent inserts for one conversation and subject type.
		INSERT INTO conversation_number_sequence (organization_id, conversation_id, subject_type, last_number)
		VALUES (NEW.organization_id, NEW.conversation_id, TG_ARGV[0], 1)
		ON CONFLICT (organization_id, conversation_id, subject_type)
		DO UPDATE SET last_number = conversation_number_sequence.last_number + 1
		RETURNING last_number INTO assigned_number;
		NEW.number := assigned_number;
	ELSE
		-- Explicit numbers (for example, imports) advance the sequence so later inserts never collide.
		INSERT INTO conversation_number_sequence (organization_id, conversation_id, subject_type, last_number)
		VALUES (NEW.organization_id, NEW.conversation_id, TG_ARGV[0], NEW.number)
		ON CONFLICT (organization_id, conversation_id, subject_type)
		DO UPDATE SET last_number = greatest(conversation_number_sequence.last_number, EXCLUDED.last_number);
	END IF;
	RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE FUNCTION prevent_conversation_number_rewrite()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
	IF OLD.number IS DISTINCT FROM NEW.number THEN
		RAISE EXCEPTION 'conversation display numbers cannot be rewritten';
	END IF;
	RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER statement_assign_number_trigger
BEFORE INSERT ON "statement"
FOR EACH ROW EXECUTE FUNCTION assign_conversation_number('statement');--> statement-breakpoint
CREATE TRIGGER statement_number_immutable_trigger
BEFORE UPDATE OF "number" ON "statement"
FOR EACH ROW EXECUTE FUNCTION prevent_conversation_number_rewrite();--> statement-breakpoint
CREATE TRIGGER conversation_flow_card_assign_number_trigger
BEFORE INSERT ON "conversation_flow_card"
FOR EACH ROW EXECUTE FUNCTION assign_conversation_number('flow-card');--> statement-breakpoint
CREATE TRIGGER conversation_flow_card_number_immutable_trigger
BEFORE UPDATE OF "number" ON "conversation_flow_card"
FOR EACH ROW EXECUTE FUNCTION prevent_conversation_number_rewrite();
