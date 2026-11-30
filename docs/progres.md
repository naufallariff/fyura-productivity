# Fyura — Progres dan handoff lanjutan

**Checkpoint:** 30 November 2026 (branch `refactor/v2-ui-architecture`). Catatan ini adalah ringkasan status terakhir; selalu verifikasi ulang `git status`, source, dan environment sebelum mengambil keputusan rilis.

## Status produk

- **Selesai:** Foundation (`/login`, `/settings`, `/profile`, `/foundation`), Weekly Scheduler (`/weekly-scheduler`), Daily Tracker (`/daily-tracker`), Project Tracker (`/projects`), Job Tracker (`/jobs`), dan Dashboard (`/dashboard`).
- **Di luar scope ("coming soon"):** Finance, personal notes/learning/tadabur, private room, dan Google Workspace.
- **Revisi terbaru (30 November 2026):**
  - **Dashboard (`/dashboard`):** KPI strip default di atas, Bento Grid 12 kolom dengan **drag di mana saja pada card** (tanpa tombol grip 6-titik) dan **resize di 8 sisi/sudut** (throttled `requestAnimationFrame` tanpa lag), label ukuran `"4×1 bento"` dihapus, dan **Widget Builder Drawer** di sisi kanan dengan live mini preview.
  - **Profile (`/profile`):** 1 avatar melingkar besar (`124px`) di hero `dark-lime` (`#3b5808`) teks putih; kartu `Account access` memakai aksen biru dengan seluruh teks putih.
  - **Foundation (`/foundation`):** dibersihkan dari preview Weekly Scheduler yang tertinggal (hanya Settings studio + Component studio).
  - **Overview cards semua halaman:** seluruh kartu overview memakai background hitam (`tone="ink"`) + teks putih dengan variasi aksen cincin/orbit SVG unik per halaman (`HeroOrbits`).
  - **Searchbar:** focus ring dipindahkan ke kontainer pill `.command-input:focus-within` sehingga tidak muncul kotak fokus tajam di dalam input.
  - **Weekly Scheduler (`/weekly-scheduler`):** 7 warna dark curated Apple-clean dengan teks putih.
  - **Project Tracker (`/projects`):** drag-and-drop card aktif di seluruh permukaan kartu (tanpa tombol grip 6-titik), alignment `Add column` sejajar `Show tasks`, dan optimistic state + serial background queue (`0ms` update KPI tanpa loading kejut).
  - **Job Tracker (`/jobs`):** seluruh field opsional (`company`/`role`/`status` kosong menjadi `"-"`, URL menerima teks bebas/kosong, skema berbahaya tetap ditolak). Migrasi `drizzle/0007_previous_spot.sql` telah diterapkan via `pnpm.cmd db:migrate` (melonggarkan constraint URL & mencabut `EXECUTE` `PUBLIC`/`anon`/`authenticated` pada `public.rls_auto_enable()` bila ada).
  - **Session:** `src/server/auth/auth.ts` menambahkan rolling refresh `updateAge: 86400` pada sesi JWT 30 hari dan cookie flags eksplisit (`httpOnly`, `sameSite: "lax"`, `secure` untuk HTTPS).

## Verifikasi & gap menuju Vercel

- **Lulus:** `pnpm.cmd test` (71/71 tes offline), `pnpm.cmd typecheck`, `pnpm.cmd lint`, `pnpm.cmd build` (Next.js 16.4.5 production build penuh, 21 routes), `pnpm.cmd db:migrate` (`0007`), dan redirect anonim `http://localhost:3000/dashboard` → `/login`. Folder `test-results/` sudah dihapus.
- **Belum terverifikasi:** uji browser terautentikasi Google login nyata untuk seluruh interaksi terbaru, uji RLS dua pengguna live, pemindaian secret menyeluruh pada riwayat repo GitHub publik, dan preview deployment Vercel. Jangan push atau deploy sebelum verifikasi live selesai.
