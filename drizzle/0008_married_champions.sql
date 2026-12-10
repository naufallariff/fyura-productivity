CREATE TABLE "private_room_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"logged_on" date NOT NULL,
	"entry_kind" text NOT NULL,
	"intensity" integer,
	"state_tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"cue_trigger" text,
	"strategy" text,
	"notes" text,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "private_room_entries_kind_chk" CHECK ("private_room_entries"."entry_kind" in ('clean_day', 'urge_resisted', 'lapse')),
	CONSTRAINT "private_room_entries_intensity_chk" CHECK ("private_room_entries"."intensity" is null or ("private_room_entries"."intensity" between 1 and 10)),
	CONSTRAINT "private_room_entries_tags_chk" CHECK (jsonb_typeof("private_room_entries"."state_tags") = 'array'),
	CONSTRAINT "private_room_entries_text_chk" CHECK (("private_room_entries"."cue_trigger" is null or char_length("private_room_entries"."cue_trigger") <= 300) and ("private_room_entries"."strategy" is null or char_length("private_room_entries"."strategy") <= 500) and ("private_room_entries"."notes" is null or char_length("private_room_entries"."notes") <= 10000))
);
--> statement-breakpoint
CREATE TABLE "private_room_settings" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"pin_hash" text,
	"blur_mode" boolean DEFAULT true NOT NULL,
	"target_release_days" integer DEFAULT 180 NOT NULL,
	"target_full_days" integer DEFAULT 365 NOT NULL,
	"started_on" date DEFAULT CURRENT_DATE NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "private_room_settings_targets_chk" CHECK ("private_room_settings"."target_release_days" between 30 and 365 and "private_room_settings"."target_full_days" between 60 and 1095 and "private_room_settings"."target_full_days" >= "private_room_settings"."target_release_days")
);
--> statement-breakpoint
ALTER TABLE "private_room_entries" ADD CONSTRAINT "private_room_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "private_room_settings" ADD CONSTRAINT "private_room_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "private_room_entries_owner_date_idx" ON "private_room_entries" USING btree ("user_id","logged_on","occurred_at","id");

--> statement-breakpoint
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['private_room_entries', 'private_room_settings'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated, app_runtime', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO app_runtime', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO app_runtime USING (user_id = public.app_current_user_id()) WITH CHECK (user_id = public.app_current_user_id())', t || '_owner', t);
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.fyura_record_before_update()', t || '_before_update', t);
  END LOOP;
END $$;
