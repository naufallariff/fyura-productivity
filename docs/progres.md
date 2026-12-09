# Fyura — Progres, Evaluasi & Rencana Lanjutan

**Checkpoint:** 9 Desember 2026 (optimasi latensi, server prefetch, dan React Query cache pada working copy dari `main`).

## 1. Status Produk & Verifikasi Terakhir

Seluruh modul v1 in-scope sudah selesai dan terhubung: Foundation (`/login`, `/settings`, `/profile`, `/foundation`), Weekly Scheduler (`/weekly-scheduler`), Daily Tracker (`/daily-tracker`), Project Tracker (`/projects`), Job Tracker (`/jobs`), dan Dashboard (`/dashboard`).

- **Lulus setelah revisi terakhir (9 Desember 2026):**
  - `vitest run`: **21/21 file, 78/78 tes offline lulus** (termasuk `tests/backend/performance-contracts.test.ts` & `tests/backend/bootstrap.test.ts`)
  - `tsc --noEmit` (`typecheck`): **lulus**
  - `eslint .` (`lint`): **lulus (0 error, 0 warning)**
  - `next build --webpack` (dengan placeholder env di sandbox): **lulus** (seluruh route terkompilasi & ter-trace; build Turbopack default perlu dijalankan di luar sandbox karena pembatasan symlink/junction Windows pada `sharp`).
  - `pnpm.cmd db:migrate`: **`0000`–`0007` diterapkan** (historis, 30 November 2026; tidak ada perubahan skema pada batch performa ini).
  - Preview README terkompresi di `docs/images/` (`foundation-hero.webp` 51 KB, `foundation-bento.webp` 63 KB).

## 2. Evaluasi, Kritik & Saran

- **Optimasi Performa (9 Desember 2026):**
  - Meng-cache pengecekan `pg_roles` di `withUser()` sekali per proses, memindahkan rate-limit `GET` (`read`) ke in-memory fixed-window bucket (0 DB RTT) sambil menjaga DB rate limit untuk `write`, memperbesar pool (`max: 8/10` + `idle_timeout` + `connect_timeout`), mem-pipeline query `getAccount`, `readOverview`, dan `board-operations` (`Promise.all` + skip update posisi tak berubah), serta mengizinkan cache privat browser untuk avatar ber-versi (`?v=`).
  - Menghilangkan client waterfall dengan server bootstrap (`<Suspense>` + `initialData`) serta endpoint bootstrap tunggal (`/api/v1/dashboard/bootstrap`, `/api/v1/daily-tracker/bootstrap`, `/api/v1/projects/[id]/board`).
  - Mengaktifkan `@tanstack/react-query` (`staleTime: 60s`, `refetchOnWindowFocus: false`) untuk navigasi instan antar modul, optimistic updates pada Daily/Dashboard/Weekly/Project, memoization lookup Kanban, dan menonaktifkan `backdrop-filter` saat drag/resize Dashboard.
- **Saran lanjutan:** Pastikan region deployment Vercel dan database Supabase berada di region yang sama (mis. Singapore) agar baseline RTT tetap minimal, jalankan `pnpm build` (Turbopack) dan `pnpm test:db` di luar sandbox, serta lakukan uji browser terautentikasi di Vercel Preview sebelum promosi ke production.

## 3. Next Progress (Persiapan Rilis Vercel)

1. Push branch `refactor/v2-ui-architecture` dan buat **Vercel Preview Deployment** (jangan deploy branch `main` lama).
2. Set env vars di Vercel (`APP_URL`, `DATABASE_URL` sebagai `app_runtime`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ALLOWED_EMAILS`) serta daftarkan callback `https://<domain-vercel>/api/auth/callback/google` di Google Cloud Console.
3. Uji login Google OAuth, CRUD semua modul, dan isolasi RLS dua pengguna live sebelum promosi ke production.
