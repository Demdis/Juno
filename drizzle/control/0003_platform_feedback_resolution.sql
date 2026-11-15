ALTER TABLE "platform_feedback" ADD COLUMN "resolved_at" bigint;--> statement-breakpoint
ALTER TABLE "platform_feedback" ADD COLUMN "resolved_by_user_id" text;--> statement-breakpoint
ALTER TABLE "platform_feedback" ADD CONSTRAINT "platform_feedback_resolved_by_user_id_user_id_fk" FOREIGN KEY ("resolved_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;