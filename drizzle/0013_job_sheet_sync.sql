CREATE TABLE "job_sheet_sync" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"spreadsheet_id" text NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"baseline" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"conflicts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"last_attempt_at" timestamp with time zone,
	"last_synced_at" timestamp with time zone,
	"lease_token" uuid,
	"lease_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "job_sheet_sync_baseline_chk" CHECK (jsonb_typeof("job_sheet_sync"."baseline") = 'object'),
	CONSTRAINT "job_sheet_sync_conflicts_chk" CHECK (jsonb_typeof("job_sheet_sync"."conflicts") = 'array')
);
--> statement-breakpoint
ALTER TABLE "job_sheet_sync" ADD CONSTRAINT "job_sheet_sync_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "job_sheet_sync_workbook_uq" ON "job_sheet_sync" USING btree ("spreadsheet_id");
--> statement-breakpoint
ALTER TABLE public.job_sheet_sync ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_sheet_sync FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.job_sheet_sync FROM PUBLIC, anon, authenticated, app_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.job_sheet_sync TO app_runtime;
CREATE POLICY job_sheet_sync_owner ON public.job_sheet_sync FOR ALL TO app_runtime
USING (user_id = public.app_current_user_id()) WITH CHECK (user_id = public.app_current_user_id());
CREATE TRIGGER job_sheet_sync_before_update BEFORE UPDATE ON public.job_sheet_sync
FOR EACH ROW EXECUTE FUNCTION public.fyura_record_before_update();
