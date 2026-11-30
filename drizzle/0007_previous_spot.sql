ALTER TABLE "job_applications" DROP CONSTRAINT "job_applications_listing_url_chk";--> statement-breakpoint
ALTER TABLE "job_applications" DROP CONSTRAINT "job_applications_archive_url_chk";--> statement-breakpoint
ALTER TABLE "job_applications" ADD CONSTRAINT "job_applications_listing_url_chk" CHECK ("job_applications"."listing_url" is null or char_length("job_applications"."listing_url") <= 2000);--> statement-breakpoint
ALTER TABLE "job_applications" ADD CONSTRAINT "job_applications_archive_url_chk" CHECK ("job_applications"."description_archive_url" is null or char_length("job_applications"."description_archive_url") <= 2000);--> statement-breakpoint
DO $$
BEGIN
  IF to_regprocedure('public.rls_auto_enable()') IS NOT NULL THEN
    REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
  END IF;
END $$;