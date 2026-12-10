CREATE TABLE "finance_snapshots" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"spreadsheet_id" text DEFAULT '16k0Yl8cFwwGRDE9m3dNZGTs0dlaVjLPwvYYOq4-y0yQ' NOT NULL,
	"spreadsheet_title" text,
	"last_synced_at" timestamp with time zone,
	"sync_error" text,
	"snapshot" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "finance_snapshots_sheet_id_chk" CHECK (char_length(btrim("finance_snapshots"."spreadsheet_id")) between 10 and 128)
);
--> statement-breakpoint
CREATE TABLE "google_connections" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"google_email" text,
	"scopes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"access_token_encrypted" text NOT NULL,
	"refresh_token_encrypted" text,
	"expires_at" timestamp with time zone,
	"status" text DEFAULT 'connected' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "google_connections_status_chk" CHECK ("google_connections"."status" in ('connected', 'needs_reconnect')),
	CONSTRAINT "google_connections_scopes_chk" CHECK (jsonb_typeof("google_connections"."scopes") = 'array')
);
--> statement-breakpoint
ALTER TABLE "finance_snapshots" ADD CONSTRAINT "finance_snapshots_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "google_connections" ADD CONSTRAINT "google_connections_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;

--> statement-breakpoint
ALTER TABLE "finance_snapshots" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "finance_snapshots" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON TABLE "finance_snapshots" FROM PUBLIC;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "finance_snapshots" TO "app_runtime";
--> statement-breakpoint
CREATE POLICY "finance_snapshots_owner" ON "finance_snapshots"
  FOR ALL TO "app_runtime"
  USING ("user_id" = public.app_current_user_id())
  WITH CHECK ("user_id" = public.app_current_user_id());
--> statement-breakpoint
CREATE TRIGGER "finance_snapshots_before_update"
  BEFORE UPDATE ON "finance_snapshots"
  FOR EACH ROW EXECUTE FUNCTION public.fyura_record_before_update();
--> statement-breakpoint
ALTER TABLE "google_connections" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "google_connections" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON TABLE "google_connections" FROM PUBLIC;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "google_connections" TO "app_runtime";
--> statement-breakpoint
CREATE POLICY "google_connections_owner" ON "google_connections"
  FOR ALL TO "app_runtime"
  USING ("user_id" = public.app_current_user_id())
  WITH CHECK ("user_id" = public.app_current_user_id());
--> statement-breakpoint
CREATE TRIGGER "google_connections_before_update"
  BEFORE UPDATE ON "google_connections"
  FOR EACH ROW EXECUTE FUNCTION public.fyura_record_before_update();
