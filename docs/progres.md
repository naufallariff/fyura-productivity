# Fyura — Progres, Evaluasi & Rencana Lanjutan

**Checkpoint:** 10 Desember 2026 (branch `perf/low-latency`).

## 1. Status Produk & Verifikasi Terakhir

Seluruh modul v1 in-scope sudah selesai dan terhubung: Foundation (`/login`, `/settings`, `/profile`, `/foundation`), Weekly Scheduler (`/weekly-scheduler`), Daily Tracker (`/daily-tracker`), Project Tracker (`/projects`), Job Tracker (`/jobs`), dan Dashboard (`/dashboard`).

- **Lulus setelah revisi terakhir (10 Desember 2026):**
  - `vitest run`: **21/21 file, 81/81 tes offline lulus** (termasuk kontrak baru di `tests/backend/performance-contracts.test.ts` & `tests/backend/bootstrap.test.ts`)
  - `tsc --noEmit` (`typecheck`): **lulus**
  - `eslint .` (`lint`): **lulus (0 error, 0 warning)**
  - `next build --webpack` (dengan placeholder env di sandbox): **lulus** (seluruh route terkompilasi & ter-trace).
  - `pnpm.cmd db:migrate`: **`0000`–`0007` diterapkan** (historis, 30 November 2026; tidak ada perubahan skema pada batch performa ini).
  - Preview README terkompresi di `docs/images/` (`foundation-hero.webp` 51 KB, `foundation-bento.webp` 63 KB).

## 2. Evaluasi, Kritik & Saran

- **Optimasi Performa Lanjutan (10 Desember 2026):**
  - Menambahkan `vercel.json` (`regions: ["sin1"]`) agar Vercel Functions se-region dengan Supabase Asia.
  - Menghilangkan seluruh transaksi DB dari `consumeRateLimit()` (read 300/min & write 60/min memakai in-memory limiter atau opsional Upstash Redis REST pipeline saat env diset).
  - Menambahkan TTL cache 60s pada `getAccount()` dengan invalidasi otomatis saat update profil, preferensi, atau foto agar navigasi halaman tidak mengulang query akun ke Postgres.
  - Menambahkan endpoint bootstrap tunggal untuk seluruh 5 modul (`/api/v1/projects/bootstrap`, `/api/v1/weekly-scheduler/bootstrap`, `/api/v1/job-tracker/bootstrap`) beserta prefetch otomatis saat hover/focus link sidebar.
  - Menerapkan **0ms True Optimistic UI** (tutup dialog & update cache React Query langsung, sinkron ke server di background dengan rollback otomatis bila gagal) pada Project Tasks, Checklist, Labels, Daily Time Blocks, Weekly Schedule, dan Job Applications.
  - Membersihkan file/dependensi tidak terpakai (`preview-web-video/`, `playwright.config.ts` kosong, route mati `[module]`, serta paket `@tiptap/*` & `isomorphic-dompurify`).
- **Saran lanjutan:** Merge branch `perf/low-latency` → `main` lewat GitHub PR agar CI check lulus dan Vercel Preview/Production terdeploy dengan region `sin1`, lalu jalankan `pnpm test:db` terhadap live Supabase.

## 3. Next Progress (Persiapan Rilis Vercel)

1. Push branch `refactor/v2-ui-architecture` dan buat **Vercel Preview Deployment** (jangan deploy branch `main` lama).
2. Set env vars di Vercel (`APP_URL`, `DATABASE_URL` sebagai `app_runtime`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ALLOWED_EMAILS`) serta daftarkan callback `https://<domain-vercel>/api/auth/callback/google` di Google Cloud Console.
3. Uji login Google OAuth, CRUD semua modul, dan isolasi RLS dua pengguna live sebelum promosi ke production.
