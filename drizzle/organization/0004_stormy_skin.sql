CREATE TABLE "organization_source_tag" (
	"organization_id" text NOT NULL,
	"source_id" text NOT NULL,
	"tag" text NOT NULL,
	CONSTRAINT "organization_source_tag_pk" PRIMARY KEY("organization_id","source_id","tag"),
	CONSTRAINT "organization_source_tag_value_check" CHECK (length(btrim("organization_source_tag"."tag")) > 0 and "organization_source_tag"."tag" = btrim("organization_source_tag"."tag"))
);
--> statement-breakpoint
CREATE TABLE "organization_source" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"note" text,
	"created_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	"updated_at" bigint DEFAULT (floor(extract(epoch from clock_timestamp()) * 1000)::bigint) NOT NULL,
	CONSTRAINT "organization_source_organization_id_uidx" UNIQUE("organization_id","id"),
	CONSTRAINT "organization_source_organization_slug_uidx" UNIQUE("organization_id","slug"),
	CONSTRAINT "organization_source_name_check" CHECK (length(btrim("organization_source"."name")) > 0),
	CONSTRAINT "organization_source_slug_check" CHECK ("organization_source"."slug" = lower("organization_source"."slug") and "organization_source"."slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
	CONSTRAINT "organization_source_status_check" CHECK ("organization_source"."status" in ('active', 'disabled'))
);
--> statement-breakpoint
ALTER TABLE "organization_source_tag" ADD CONSTRAINT "organization_source_tag_source_fk" FOREIGN KEY ("organization_id","source_id") REFERENCES "public"."organization_source"("organization_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_source" ADD CONSTRAINT "organization_source_organization_id_organization_state_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization_state"("organization_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "organization_source_tag_filter_idx" ON "organization_source_tag" USING btree ("organization_id","tag","source_id");--> statement-breakpoint
CREATE INDEX "organization_source_organization_status_name_idx" ON "organization_source" USING btree ("organization_id","status","name");