CREATE TABLE "platform_feedback" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"path" text NOT NULL,
	"body" text NOT NULL,
	"context" jsonb,
	"screenshots" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "platform_feedback_body_length_check" CHECK (char_length("platform_feedback"."body") between 1 and 4000),
	CONSTRAINT "platform_feedback_path_length_check" CHECK (char_length("platform_feedback"."path") between 1 and 2000)
);
--> statement-breakpoint
ALTER TABLE "platform_feedback" ADD CONSTRAINT "platform_feedback_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "platform_feedback_user_created_idx" ON "platform_feedback" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "platform_feedback_created_idx" ON "platform_feedback" USING btree ("created_at");