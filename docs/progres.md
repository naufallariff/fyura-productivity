# Fyura — Progres, Evaluasi & Rencana Lanjutan

**Checkpoint:** 10 Desember 2026 (branch `perf/low-latency`).

## 1. Status Produk & Verifikasi Terakhir

Seluruh modul v1 in-scope sudah selesai dan terhubung: Foundation (`/login`, `/settings`, `/profile`, `/foundation`), Weekly Scheduler (`/weekly-scheduler`), Daily Tracker (`/daily-tracker`), Project Tracker (`/projects`), Job Tracker (`/jobs`), dan Dashboard (`/dashboard`).

- **Lulus setelah revisi terakhir (10 Desember 2026):**
  - `vitest run`: **21/21 file, 84/84 tes offline lulus** (termasuk kontrak rate-limit production/Redis di `tests/backend/performance-contracts.test.ts` & follow-up overdue di `tests/job-tracker/model.test.ts`)
  - `tsc --noEmit` (`typecheck`): **lulus**
  - `eslint .` (`lint`): **lulus (0 error, 0 warning)**
  - `next build --webpack` (dengan placeholder env di sandbox): **lulus** (seluruh route terkompilasi & ter-trace).
  - `pnpm.cmd db:migrate`: **`0000`–`0007` diterapkan** (historis, 30 November 2026; tidak ada perubahan skema pada batch performa ini).
  - Preview README terkompresi di `docs/images/` (`foundation-hero.webp` 51 KB, `foundation-bento.webp` 63 KB).

## 2. Evaluasi, Kritik & Saran

- **Optimasi Performa & Audit UI/Keamanan (10 Desember 2026):**
  - Menambahkan `vercel.json` (`regions: ["sin1"]`) agar Vercel Functions se-region dengan Supabase Asia.
  - Rate limit `consumeRateLimit()`: mendukung Upstash Redis REST pipeline (fail-closed `503 SERVICE_UNAVAILABLE` bila tidak terjangkau), `read` 300/min in-memory, dan `write` 60/min memakai shared DB `rate_limits` di `production` bila Redis belum diset (tetap 0ms di UI karena mutasi berjalan optimistic di background).
  - Menambahkan TTL cache 60s pada `getAccount()` dengan invalidasi otomatis saat update profil, preferensi, atau foto agar navigasi halaman tidak mengulang query akun ke Postgres.
  - Menambahkan endpoint bootstrap tunggal untuk seluruh 5 modul beserta hover/focus prefetch di `WorkspaceShell` (prefetch Projects dihapus agar tidak menimpa data terbaru di cache).
  - Menerapkan **0ms True Optimistic UI** dengan error feedback akurat pada Project Tasks/Checklist/Labels, Daily Time Blocks, Weekly Schedule, dan Job Applications.
  - Perbaikan UI, aksesibilitas & logika domain: modal `<dialog>` dengan focus trap pada `WidgetDrawer`, grip drag button terpisah tanpa nested interactive control pada Kanban `board.tsx`, pengecualian status `unsuccessful`/`withdrawn` dari hitungan follow-up overdue di Jobs & Dashboard, serta layout mobile `320px`/`390px` untuk Login, Settings tabs, dan tabel Jobs.
  - Membersihkan file/dependensi tidak terpakai (`preview-web-video/`, `playwright.config.ts` kosong, route mati `[module]`, serta paket `@tiptap/*` & `isomorphic-dompurify`).
- **Saran lanjutan:** Merge branch `perf/low-latency` → `main` lewat GitHub PR agar CI check lulus dan Vercel Preview/Production terdeploy dengan region `sin1`, lalu jalankan `pnpm test:db` terhadap live Supabase.

## 3. Next Progress (Persiapan Rilis Vercel)

1. Push branch `refactor/v2-ui-architecture` dan buat **Vercel Preview Deployment** (jangan deploy branch `main` lama).
2. Set env vars di Vercel (`APP_URL`, `DATABASE_URL` sebagai `app_runtime`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ALLOWED_EMAILS`) serta daftarkan callback `https://<domain-vercel>/api/auth/callback/google` di Google Cloud Console.
3. Uji login Google OAuth, CRUD semua modul, dan isolasi RLS dua pengguna live sebelum promosi ke production.
