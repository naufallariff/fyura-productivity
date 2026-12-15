CREATE TABLE "agent_grants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"name" text NOT NULL,
	"can_write" boolean DEFAULT false NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agent_grants_hash_chk" CHECK ("agent_grants"."token_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "agent_grants_name_chk" CHECK (char_length("agent_grants"."name") between 1 and 80)
);
--> statement-breakpoint
CREATE TABLE "agent_pairings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"code_hash" text NOT NULL,
	"challenge" text NOT NULL,
	"callback" text NOT NULL,
	"name" text NOT NULL,
	"can_write" boolean DEFAULT false NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agent_pairings_hash_chk" CHECK ("agent_pairings"."code_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "agent_pairings_proof_chk" CHECK ("agent_pairings"."challenge" ~ '^[A-Za-z0-9_-]{43}$')
);
--> statement-breakpoint
ALTER TABLE "agent_grants" ADD CONSTRAINT "agent_grants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_pairings" ADD CONSTRAINT "agent_pairings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "agent_grants_hash_uq" ON "agent_grants" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "agent_grants_owner_idx" ON "agent_grants" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "agent_pairings_hash_uq" ON "agent_pairings" USING btree ("code_hash");--> statement-breakpoint
CREATE INDEX "agent_pairings_owner_idx" ON "agent_pairings" USING btree ("user_id");
--> statement-breakpoint
ALTER TABLE public.agent_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_grants FORCE ROW LEVEL SECURITY;
ALTER TABLE public.agent_pairings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_pairings FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.agent_grants, public.agent_pairings FROM PUBLIC, anon, authenticated, app_runtime;
GRANT SELECT, DELETE ON public.agent_grants TO app_runtime;
GRANT UPDATE (revoked_at) ON public.agent_grants TO app_runtime;
GRANT SELECT, INSERT, DELETE ON public.agent_pairings TO app_runtime;
CREATE POLICY agent_grants_owner ON public.agent_grants FOR ALL TO app_runtime
USING (user_id = public.app_current_user_id()) WITH CHECK (user_id = public.app_current_user_id());
CREATE POLICY agent_pairings_owner ON public.agent_pairings FOR ALL TO app_runtime
USING (user_id = public.app_current_user_id()) WITH CHECK (user_id = public.app_current_user_id());
CREATE TRIGGER agent_grants_before_update BEFORE UPDATE ON public.agent_grants FOR EACH ROW EXECUTE FUNCTION public.fyura_record_before_update();
--> statement-breakpoint
-- Unknown credential owner is resolved only by high-entropy hashed proof; no table-wide bypass grant.
CREATE FUNCTION public.fyura_lookup_agent_grant(p_hash text)
RETURNS SETOF public.agent_grants LANGUAGE sql SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$ SELECT g.* FROM public.agent_grants g WHERE g.token_hash=p_hash AND p_hash ~ '^[0-9a-f]{64}$'
AND g.revoked_at IS NULL AND g.expires_at > now() LIMIT 1 $$;
REVOKE ALL ON FUNCTION public.fyura_lookup_agent_grant(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fyura_lookup_agent_grant(text) TO app_runtime;
--> statement-breakpoint
CREATE FUNCTION public.fyura_redeem_agent_pairing(p_code text,p_challenge text,p_callback text,p_id uuid,p_token text)
RETURNS SETOF public.agent_grants LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE p public.agent_pairings%ROWTYPE; owner_id uuid;
BEGIN
 IF p_code !~ '^[0-9a-f]{64}$' OR p_token !~ '^[0-9a-f]{64}$' THEN RETURN; END IF;
 SELECT user_id INTO owner_id FROM public.agent_pairings WHERE code_hash=p_code;
 IF owner_id IS NULL THEN RETURN; END IF;
 PERFORM id FROM public.users WHERE id=owner_id FOR UPDATE;
 SELECT * INTO p FROM public.agent_pairings WHERE code_hash=p_code FOR UPDATE;
 IF NOT FOUND OR p.expires_at<=now() OR p.challenge<>p_challenge OR p.callback<>p_callback THEN RETURN; END IF;
 IF (SELECT count(*) FROM public.agent_grants WHERE user_id=p.user_id)>=100 THEN RETURN; END IF;
 DELETE FROM public.agent_pairings WHERE id=p.id;
 RETURN QUERY INSERT INTO public.agent_grants(id,user_id,token_hash,name,can_write,expires_at)
 VALUES(p_id,p.user_id,p_token,p.name,p.can_write,now()+interval '7 days') RETURNING *;
END $$;
REVOKE ALL ON FUNCTION public.fyura_redeem_agent_pairing(text,text,text,uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fyura_redeem_agent_pairing(text,text,text,uuid,text) TO app_runtime;
