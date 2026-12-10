CREATE TABLE "google_workspace_cache" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"gmail_snapshot" jsonb,
	"calendar_snapshot" jsonb,
	"gmail_synced_at" timestamp with time zone,
	"calendar_synced_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "google_workspace_cache" ADD CONSTRAINT "google_workspace_cache_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;

--> statement-breakpoint
ALTER TABLE "google_workspace_cache" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "google_workspace_cache" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON TABLE "google_workspace_cache" FROM PUBLIC;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "google_workspace_cache" TO "app_runtime";
--> statement-breakpoint
CREATE POLICY "google_workspace_cache_owner" ON "google_workspace_cache"
  FOR ALL TO "app_runtime"
  USING ("user_id" = public.app_current_user_id())
  WITH CHECK ("user_id" = public.app_current_user_id());
--> statement-breakpoint
CREATE TRIGGER "google_workspace_cache_before_update"
  BEFORE UPDATE ON "google_workspace_cache"
  FOR EACH ROW EXECUTE FUNCTION public.fyura_record_before_update();
