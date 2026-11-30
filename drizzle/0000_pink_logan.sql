CREATE TABLE "activity_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"color" text DEFAULT '#38bdf8' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"is_focus" boolean DEFAULT false NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "activity_categories_name_chk" CHECK (char_length(btrim("activity_categories"."name")) between 1 and 80),
	CONSTRAINT "activity_categories_color_chk" CHECK ("activity_categories"."color" ~ '^#[0-9a-fA-F]{6}$'),
	CONSTRAINT "activity_categories_position_chk" CHECK ("activity_categories"."position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "dashboard_widgets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"widget_key" text NOT NULL,
	"grid_x" integer NOT NULL,
	"grid_y" integer NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"config" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "dashboard_widgets_key_chk" CHECK (char_length(btrim("dashboard_widgets"."widget_key")) between 1 and 80),
	CONSTRAINT "dashboard_widgets_grid_chk" CHECK ("dashboard_widgets"."grid_x" >= 0 and "dashboard_widgets"."grid_y" >= 0 and "dashboard_widgets"."width" between 1 and 12 and "dashboard_widgets"."height" > 0 and "dashboard_widgets"."grid_x" + "dashboard_widgets"."width" <= 12),
	CONSTRAINT "dashboard_widgets_config_chk" CHECK (jsonb_typeof("dashboard_widgets"."config") = 'object')
);
--> statement-breakpoint
CREATE TABLE "job_application_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"application_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"from_status" text,
	"to_status" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "job_application_events_kind_chk" CHECK ("job_application_events"."kind" in ('APPLICATION_SUBMITTED', 'STATUS_CHANGED', 'FOLLOW_UP', 'NOTE')),
	CONSTRAINT "job_application_events_status_chk" CHECK (("job_application_events"."from_status" is null or char_length(btrim("job_application_events"."from_status")) between 1 and 80) and ("job_application_events"."to_status" is null or char_length(btrim("job_application_events"."to_status")) between 1 and 80) and ("job_application_events"."kind" <> 'STATUS_CHANGED' or ("job_application_events"."to_status" is not null and "job_application_events"."from_status" is distinct from "job_application_events"."to_status"))),
	CONSTRAINT "job_application_events_notes_chk" CHECK ("job_application_events"."notes" is null or char_length("job_application_events"."notes") <= 10000)
);
--> statement-breakpoint
CREATE TABLE "job_applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"company" text NOT NULL,
	"role" text NOT NULL,
	"work_arrangement" text,
	"location" text,
	"listing_url" text,
	"description_archive_url" text,
	"cv_version" text,
	"expected_salary" text,
	"status" text NOT NULL,
	"applied_on" date,
	"follow_up_on" date,
	"recruiter_name" text,
	"recruiter_contact" text,
	"notes" text,
	"post_mortem" text,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "job_applications_company_chk" CHECK (char_length(btrim("job_applications"."company")) between 1 and 160),
	CONSTRAINT "job_applications_role_chk" CHECK (char_length(btrim("job_applications"."role")) between 1 and 160),
	CONSTRAINT "job_applications_status_chk" CHECK (char_length(btrim("job_applications"."status")) between 1 and 80),
	CONSTRAINT "job_applications_listing_url_chk" CHECK ("job_applications"."listing_url" is null or ("job_applications"."listing_url" like 'https://%' and char_length("job_applications"."listing_url") <= 2000)),
	CONSTRAINT "job_applications_archive_url_chk" CHECK ("job_applications"."description_archive_url" is null or ("job_applications"."description_archive_url" like 'https://%' and char_length("job_applications"."description_archive_url") <= 2000)),
	CONSTRAINT "job_applications_notes_chk" CHECK (("job_applications"."notes" is null or char_length("job_applications"."notes") <= 20000) and ("job_applications"."post_mortem" is null or char_length("job_applications"."post_mortem") <= 20000))
);
--> statement-breakpoint
CREATE TABLE "project_columns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"title" text NOT NULL,
	"position" integer NOT NULL,
	"is_done" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_columns_title_chk" CHECK (char_length(btrim("project_columns"."title")) between 1 and 80),
	CONSTRAINT "project_columns_position_chk" CHECK ("project_columns"."position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "project_labels" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"name" text NOT NULL,
	"color" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_labels_name_chk" CHECK (char_length(btrim("project_labels"."name")) between 1 and 40),
	CONSTRAINT "project_labels_color_chk" CHECK ("project_labels"."color" ~ '^#[0-9a-fA-F]{6}$')
);
--> statement-breakpoint
CREATE TABLE "project_task_checklist_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"task_id" uuid NOT NULL,
	"title" text NOT NULL,
	"position" integer NOT NULL,
	"is_done" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_task_checklist_title_chk" CHECK (char_length(btrim("project_task_checklist_items"."title")) between 1 and 200),
	CONSTRAINT "project_task_checklist_position_chk" CHECK ("project_task_checklist_items"."position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "project_task_labels" (
	"user_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"task_id" uuid NOT NULL,
	"label_id" uuid NOT NULL,
	CONSTRAINT "project_task_labels_task_id_label_id_pk" PRIMARY KEY("task_id","label_id")
);
--> statement-breakpoint
CREATE TABLE "project_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"column_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"position" integer NOT NULL,
	"due_on" date,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_tasks_title_chk" CHECK (char_length(btrim("project_tasks"."title")) between 1 and 200),
	CONSTRAINT "project_tasks_position_chk" CHECK ("project_tasks"."position" >= 0),
	CONSTRAINT "project_tasks_description_chk" CHECK ("project_tasks"."description" is null or char_length("project_tasks"."description") <= 20000)
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"color" text DEFAULT '#818cf8' NOT NULL,
	"starred" boolean DEFAULT false NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "projects_title_chk" CHECK (char_length(btrim("projects"."title")) between 1 and 120),
	CONSTRAINT "projects_description_chk" CHECK ("projects"."description" is null or char_length("projects"."description") <= 20000),
	CONSTRAINT "projects_color_chk" CHECK ("projects"."color" ~ '^#[0-9a-fA-F]{6}$')
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"user_id" uuid NOT NULL,
	"bucket" text NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "rate_limits_user_id_bucket_pk" PRIMARY KEY("user_id","bucket"),
	CONSTRAINT "rate_limits_count_chk" CHECK ("rate_limits"."count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "time_blocks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"activity" text NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "time_blocks_activity_chk" CHECK (char_length(btrim("time_blocks"."activity")) between 1 and 500),
	CONSTRAINT "time_blocks_range_chk" CHECK ("time_blocks"."ended_at" > "time_blocks"."started_at")
);
--> statement-breakpoint
CREATE TABLE "user_preferences" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"theme_mode" text DEFAULT 'light' NOT NULL,
	"theme_bundle" text DEFAULT 'ocean' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_preferences_mode_chk" CHECK ("user_preferences"."theme_mode" in ('light', 'dark', 'system')),
	CONSTRAINT "user_preferences_bundle_chk" CHECK (char_length(btrim("user_preferences"."theme_bundle")) between 1 and 64)
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"name" text,
	"locale" text DEFAULT 'en' NOT NULL,
	"timezone" text DEFAULT 'Asia/Jakarta' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_normalized_chk" CHECK ("users"."email" = lower(btrim("users"."email")) and char_length("users"."email") between 3 and 320)
);
--> statement-breakpoint
CREATE TABLE "weekly_schedule_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"weekday" integer NOT NULL,
	"title" text NOT NULL,
	"start_minute" integer NOT NULL,
	"end_minute" integer NOT NULL,
	"end_day_offset" integer DEFAULT 0 NOT NULL,
	"category_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "weekly_schedule_title_chk" CHECK (char_length(btrim("weekly_schedule_items"."title")) between 1 and 200),
	CONSTRAINT "weekly_schedule_weekday_chk" CHECK ("weekly_schedule_items"."weekday" between 1 and 7),
	CONSTRAINT "weekly_schedule_time_chk" CHECK ("weekly_schedule_items"."start_minute" between 0 and 1439 and "weekly_schedule_items"."end_minute" between 0 and 1440 and "weekly_schedule_items"."end_day_offset" in (0, 1) and ("weekly_schedule_items"."end_minute" + "weekly_schedule_items"."end_day_offset" * 1440 - "weekly_schedule_items"."start_minute") between 1 and 1440)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "activity_categories_id_owner_uq" ON "activity_categories" USING btree ("id","user_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "activity_categories_name_uq" ON "activity_categories" USING btree ("user_id",lower("name"));
--> statement-breakpoint
CREATE INDEX "dashboard_widgets_owner_idx" ON "dashboard_widgets" USING btree ("user_id");
--> statement-breakpoint
CREATE INDEX "job_application_events_timeline_idx" ON "job_application_events" USING btree ("user_id","application_id","occurred_at","id");
--> statement-breakpoint
CREATE INDEX "job_application_events_activity_idx" ON "job_application_events" USING btree ("user_id","occurred_at");
--> statement-breakpoint
CREATE UNIQUE INDEX "job_applications_id_owner_uq" ON "job_applications" USING btree ("id","user_id");
--> statement-breakpoint
CREATE INDEX "job_applications_owner_status_idx" ON "job_applications" USING btree ("user_id","status","updated_at","id");
--> statement-breakpoint
CREATE INDEX "job_applications_follow_up_idx" ON "job_applications" USING btree ("user_id","follow_up_on");
--> statement-breakpoint
CREATE UNIQUE INDEX "project_columns_id_project_owner_uq" ON "project_columns" USING btree ("id","project_id","user_id");
--> statement-breakpoint
CREATE INDEX "project_columns_order_idx" ON "project_columns" USING btree ("user_id","project_id","position");
--> statement-breakpoint
CREATE UNIQUE INDEX "project_labels_id_project_owner_uq" ON "project_labels" USING btree ("id","project_id","user_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "project_labels_name_uq" ON "project_labels" USING btree ("user_id","project_id",lower("name"));
--> statement-breakpoint
CREATE INDEX "project_task_checklist_order_idx" ON "project_task_checklist_items" USING btree ("user_id","task_id","position");
--> statement-breakpoint
CREATE INDEX "project_task_labels_label_idx" ON "project_task_labels" USING btree ("user_id","label_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "project_tasks_id_project_owner_uq" ON "project_tasks" USING btree ("id","project_id","user_id");
--> statement-breakpoint
CREATE INDEX "project_tasks_order_idx" ON "project_tasks" USING btree ("user_id","column_id","position","id");
--> statement-breakpoint
CREATE INDEX "project_tasks_due_idx" ON "project_tasks" USING btree ("user_id","due_on");
--> statement-breakpoint
CREATE UNIQUE INDEX "projects_id_owner_uq" ON "projects" USING btree ("id","user_id");
--> statement-breakpoint
CREATE INDEX "projects_owner_updated_idx" ON "projects" USING btree ("user_id","updated_at","id");
--> statement-breakpoint
CREATE INDEX "time_blocks_owner_start_idx" ON "time_blocks" USING btree ("user_id","started_at","id");
--> statement-breakpoint
CREATE INDEX "time_blocks_owner_end_idx" ON "time_blocks" USING btree ("user_id","ended_at");
--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_uq" ON "users" USING btree ("email");
--> statement-breakpoint
CREATE INDEX "weekly_schedule_owner_day_idx" ON "weekly_schedule_items" USING btree ("user_id","weekday","start_minute","id");
--> statement-breakpoint
ALTER TABLE "activity_categories" ADD CONSTRAINT "activity_categories_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "dashboard_widgets" ADD CONSTRAINT "dashboard_widgets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "job_application_events" ADD CONSTRAINT "job_application_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "job_application_events" ADD CONSTRAINT "job_application_events_owner_fk" FOREIGN KEY ("application_id","user_id") REFERENCES "public"."job_applications"("id","user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "job_applications" ADD CONSTRAINT "job_applications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "project_columns" ADD CONSTRAINT "project_columns_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "project_columns" ADD CONSTRAINT "project_columns_project_owner_fk" FOREIGN KEY ("project_id","user_id") REFERENCES "public"."projects"("id","user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "project_labels" ADD CONSTRAINT "project_labels_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "project_labels" ADD CONSTRAINT "project_labels_project_owner_fk" FOREIGN KEY ("project_id","user_id") REFERENCES "public"."projects"("id","user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "project_task_checklist_items" ADD CONSTRAINT "project_task_checklist_items_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "project_task_checklist_items" ADD CONSTRAINT "project_task_checklist_owner_fk" FOREIGN KEY ("task_id","project_id","user_id") REFERENCES "public"."project_tasks"("id","project_id","user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "project_task_labels" ADD CONSTRAINT "project_task_labels_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "project_task_labels" ADD CONSTRAINT "project_task_labels_task_owner_fk" FOREIGN KEY ("task_id","project_id","user_id") REFERENCES "public"."project_tasks"("id","project_id","user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "project_task_labels" ADD CONSTRAINT "project_task_labels_label_owner_fk" FOREIGN KEY ("label_id","project_id","user_id") REFERENCES "public"."project_labels"("id","project_id","user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "project_tasks" ADD CONSTRAINT "project_tasks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "project_tasks" ADD CONSTRAINT "project_tasks_column_owner_fk" FOREIGN KEY ("column_id","project_id","user_id") REFERENCES "public"."project_columns"("id","project_id","user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "rate_limits" ADD CONSTRAINT "rate_limits_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "time_blocks" ADD CONSTRAINT "time_blocks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "time_blocks" ADD CONSTRAINT "time_blocks_category_owner_fk" FOREIGN KEY ("category_id","user_id") REFERENCES "public"."activity_categories"("id","user_id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "weekly_schedule_items" ADD CONSTRAINT "weekly_schedule_items_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "weekly_schedule_items" ADD CONSTRAINT "weekly_schedule_category_owner_fk" FOREIGN KEY ("category_id","user_id") REFERENCES "public"."activity_categories"("id","user_id") ON DELETE no action ON UPDATE no action;
