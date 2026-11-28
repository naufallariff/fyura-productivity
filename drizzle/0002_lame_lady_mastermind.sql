ALTER TABLE "user_preferences" ADD COLUMN "background_style" text DEFAULT 'aurora' NOT NULL;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD COLUMN "background_color" text DEFAULT '#f6f9ff' NOT NULL;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD COLUMN "font_family" text DEFAULT 'inter' NOT NULL;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD COLUMN "font_scale" integer DEFAULT 100 NOT NULL;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD COLUMN "density" text DEFAULT 'comfortable' NOT NULL;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD COLUMN "reduce_motion" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD COLUMN "reduce_transparency" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_background_style_chk" CHECK ("user_preferences"."background_style" in ('aurora', 'mist', 'solid'));--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_background_color_chk" CHECK ("user_preferences"."background_color" ~ '^#[0-9a-fA-F]{6}$');--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_font_family_chk" CHECK ("user_preferences"."font_family" in ('inter', 'system'));--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_font_scale_chk" CHECK ("user_preferences"."font_scale" between 90 and 120);--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_density_chk" CHECK ("user_preferences"."density" in ('comfortable', 'compact'));