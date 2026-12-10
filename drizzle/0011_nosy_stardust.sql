CREATE TABLE "note_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"color" text DEFAULT '#06d6c6' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "note_categories_name_chk" CHECK (char_length(btrim("note_categories"."name")) between 1 and 80),
	CONSTRAINT "note_categories_color_chk" CHECK ("note_categories"."color" ~ '^#[0-9a-fA-F]{6}$')
);
--> statement-breakpoint
CREATE TABLE "notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"category_id" uuid,
	"title" text DEFAULT '' NOT NULL,
	"content" text DEFAULT '' NOT NULL,
	"pinned" boolean DEFAULT false NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notes_title_chk" CHECK (char_length("notes"."title") <= 240),
	CONSTRAINT "notes_content_chk" CHECK (char_length("notes"."content") <= 50000)
);
--> statement-breakpoint
ALTER TABLE "note_categories" ADD CONSTRAINT "note_categories_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_category_id_note_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."note_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "note_categories_owner_pos_idx" ON "note_categories" USING btree ("user_id","position","id");--> statement-breakpoint
CREATE INDEX "notes_owner_updated_idx" ON "notes" USING btree ("user_id","pinned","updated_at","id");

--> statement-breakpoint
ALTER TABLE "note_categories" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "note_categories" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON TABLE "note_categories" FROM PUBLIC;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "note_categories" TO "app_runtime";
--> statement-breakpoint
CREATE POLICY "note_categories_owner" ON "note_categories"
  FOR ALL TO "app_runtime"
  USING ("user_id" = public.app_current_user_id())
  WITH CHECK ("user_id" = public.app_current_user_id());
--> statement-breakpoint
CREATE TRIGGER "note_categories_before_update"
  BEFORE UPDATE ON "note_categories"
  FOR EACH ROW EXECUTE FUNCTION public.fyura_record_before_update();
--> statement-breakpoint
ALTER TABLE "notes" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "notes" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON TABLE "notes" FROM PUBLIC;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "notes" TO "app_runtime";
--> statement-breakpoint
CREATE POLICY "notes_owner" ON "notes"
  FOR ALL TO "app_runtime"
  USING ("user_id" = public.app_current_user_id())
  WITH CHECK ("user_id" = public.app_current_user_id());
--> statement-breakpoint
CREATE TRIGGER "notes_before_update"
  BEFORE UPDATE ON "notes"
  FOR EACH ROW EXECUTE FUNCTION public.fyura_record_before_update();
