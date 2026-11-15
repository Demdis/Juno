CREATE TABLE "platform_feedback_comment" (
	"id" text PRIMARY KEY NOT NULL,
	"feedback_id" text NOT NULL,
	"author_user_id" text,
	"body" text NOT NULL,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "platform_feedback_comment_body_length_check" CHECK (char_length("platform_feedback_comment"."body") between 1 and 4000)
);
--> statement-breakpoint
ALTER TABLE "platform_feedback" ADD COLUMN "status" text DEFAULT 'open' NOT NULL;--> statement-breakpoint
ALTER TABLE "platform_feedback" ADD COLUMN "status_updated_at" bigint;--> statement-breakpoint
ALTER TABLE "platform_feedback" ADD COLUMN "status_updated_by_user_id" text;--> statement-breakpoint
ALTER TABLE "platform_feedback_comment" ADD CONSTRAINT "platform_feedback_comment_feedback_id_platform_feedback_id_fk" FOREIGN KEY ("feedback_id") REFERENCES "public"."platform_feedback"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform_feedback_comment" ADD CONSTRAINT "platform_feedback_comment_author_user_id_user_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "platform_feedback_comment_feedback_created_idx" ON "platform_feedback_comment" USING btree ("feedback_id","created_at");--> statement-breakpoint
ALTER TABLE "platform_feedback" ADD CONSTRAINT "platform_feedback_status_updated_by_user_id_user_id_fk" FOREIGN KEY ("status_updated_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform_feedback" ADD CONSTRAINT "platform_feedback_status_check" CHECK ("platform_feedback"."status" in ('open', 'done', 'rejected'));