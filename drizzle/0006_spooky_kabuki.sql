CREATE TABLE "job_statuses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"outcome" text DEFAULT 'open' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "job_statuses_name_chk" CHECK (char_length(btrim("job_statuses"."name")) between 1 and 80),
	CONSTRAINT "job_statuses_outcome_chk" CHECK ("job_statuses"."outcome" in ('open', 'successful', 'unsuccessful', 'withdrawn')),
	CONSTRAINT "job_statuses_position_chk" CHECK ("job_statuses"."position" >= 0)
);
--> statement-breakpoint
ALTER TABLE "job_statuses" ADD CONSTRAINT "job_statuses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "job_statuses_owner_name_uq" ON "job_statuses" USING btree ("user_id","name");
--> statement-breakpoint
ALTER TABLE public.job_statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_statuses FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.job_statuses FROM PUBLIC, anon, authenticated, app_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.job_statuses TO app_runtime;
CREATE POLICY job_statuses_owner ON public.job_statuses FOR ALL TO app_runtime
USING (user_id = public.app_current_user_id()) WITH CHECK (user_id = public.app_current_user_id());
CREATE TRIGGER job_statuses_before_update BEFORE UPDATE ON public.job_statuses
FOR EACH ROW EXECUTE FUNCTION public.fyura_record_before_update();
