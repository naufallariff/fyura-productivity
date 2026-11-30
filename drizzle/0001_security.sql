-- New empty Fyura database only. Apply after 0000; no secrets are embedded.
-- app_runtime must be provisioned independently by the database administrator.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime') THEN
    RAISE EXCEPTION 'Provision app_runtime before migrating';
  END IF;
  IF current_user = 'app_runtime' OR EXISTS (
    SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tableowner = 'app_runtime'
  ) THEN
    RAISE EXCEPTION 'Use the administrator migration role; app_runtime must not own tables';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime'
             AND (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb)) THEN
    RAISE EXCEPTION 'app_runtime must not have elevated role attributes';
  END IF;
END $$;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO app_runtime;
REVOKE CREATE ON SCHEMA public FROM PUBLIC, app_runtime;
-- Undo blanket default grants from manual bootstrap for objects this role creates.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM app_runtime;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM app_runtime;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
--> statement-breakpoint
CREATE FUNCTION public.app_current_user_id() RETURNS uuid
LANGUAGE sql STABLE SET search_path = pg_catalog
AS $$ SELECT nullif(current_setting('app.user_id', true), '')::uuid $$;
REVOKE ALL ON FUNCTION public.app_current_user_id() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_current_user_id() TO app_runtime;
--> statement-breakpoint
-- Narrow bootstrap: verified Google allowlist enforcement remains in NextAuth.
-- Runtime credentials are server-only; RLS trusts the transaction identity set by withUser().
CREATE FUNCTION public.fn_upsert_user_by_email(p_email text, p_name text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog
AS $$
DECLARE v_id uuid;
BEGIN
  INSERT INTO public.users (email, name)
  VALUES (lower(btrim(p_email)), nullif(btrim(coalesce(p_name, '')), ''))
  ON CONFLICT (email) DO UPDATE
    SET name = coalesce(excluded.name, public.users.name), updated_at = now()
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.fn_upsert_user_by_email(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_upsert_user_by_email(text, text) TO app_runtime;
--> statement-breakpoint
-- users deliberately does not FORCE RLS: the owner-executed login helper needs
-- to create the row before there is an app.user_id. Runtime never owns tables.
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.users FROM PUBLIC, anon, authenticated, app_runtime;
GRANT SELECT, UPDATE ON public.users TO app_runtime;
CREATE POLICY users_self ON public.users FOR ALL TO app_runtime
USING (id = public.app_current_user_id()) WITH CHECK (id = public.app_current_user_id());
--> statement-breakpoint
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'user_preferences', 'activity_categories', 'time_blocks', 'weekly_schedule_items',
    'projects', 'project_columns', 'project_tasks', 'project_task_checklist_items',
    'project_labels', 'project_task_labels', 'job_applications', 'job_application_events',
    'dashboard_widgets', 'rate_limits'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated, app_runtime', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO app_runtime', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO app_runtime USING (user_id = public.app_current_user_id()) WITH CHECK (user_id = public.app_current_user_id())', t || '_owner', t);
  END LOOP;
END $$;
--> statement-breakpoint
-- Keep owner keys immutable, including users.id. Maintain updated_at on all writes.
CREATE FUNCTION public.fyura_record_before_update() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog
AS $$
BEGIN
  IF TG_TABLE_NAME = 'users' THEN
    IF NEW.id IS DISTINCT FROM OLD.id THEN RAISE EXCEPTION 'Cannot change user identity'; END IF;
  ELSIF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Cannot transfer record ownership';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.fyura_record_before_update() FROM PUBLIC, anon, authenticated, app_runtime;
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users', 'user_preferences', 'activity_categories', 'time_blocks', 'weekly_schedule_items',
    'projects', 'project_columns', 'project_tasks', 'project_task_checklist_items',
    'project_labels', 'job_applications', 'dashboard_widgets'
  ] LOOP
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.fyura_record_before_update()', t || '_before_update', t);
  END LOOP;
END $$;
