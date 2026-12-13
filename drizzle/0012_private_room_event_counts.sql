ALTER TABLE "private_room_entries" ADD COLUMN "occurrence_count" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "private_room_entries" ADD COLUMN "happened_minute" integer;--> statement-breakpoint
ALTER TABLE "private_room_entries" ADD CONSTRAINT "private_room_entries_count_chk" CHECK ("private_room_entries"."occurrence_count" between 1 and 999);--> statement-breakpoint
ALTER TABLE "private_room_entries" ADD CONSTRAINT "private_room_entries_minute_chk" CHECK ("private_room_entries"."happened_minute" is null or "private_room_entries"."happened_minute" between 0 and 1439);