ALTER TABLE "users" ADD COLUMN "photo_data" "bytea";--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "photo_version" uuid;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_photo_size_chk" CHECK ("users"."photo_data" IS NULL OR octet_length("users"."photo_data") <= 65536);--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_photo_pair_chk" CHECK (("users"."photo_data" IS NULL) = ("users"."photo_version" IS NULL));