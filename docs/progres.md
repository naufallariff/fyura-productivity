# Fyura — Progres, Evaluasi & Rencana Lanjutan

**Checkpoint:** 10 Desember 2026 (branch `fix/ui-taste-and-charts`).

## 1. Status Produk & Verifikasi Terakhir

Seluruh modul workspace sudah terimplementasi dan terhubung:
- **Core & Foundation:** `/login`, `/settings`, `/profile`, `/foundation`, `/dashboard` (Bento canvas + SVG chart widgets).
- **Productivity:** `/daily-tracker`, `/weekly-scheduler`, `/projects`, `/jobs`.
- **Personal Financial (terpisah di sidebar):** `/finance` (Executive Overview IFRS), `/finance/portfolio`, `/finance/cashflow`, `/finance/explorer`.
- **Personal (collapsible group):** `/notes` (Markdown toolbar, Notion `/` slash commands, `[[Wiki-Links]]` + backlinks, dan Obsidian-style Graph View), `/private-room`.
- **Google Workspace:** `/email` (Gmail 10-item pagination, clean tabs/buttons), `/calendar` (Google Calendar 2-way sync + 15-minute drag time-blocking).

- **Lulus setelah revisi terakhir (10 Desember 2026):**
  - `vitest run`: **30/30 file, 108/108 tes offline lulus** (termasuk `tests/notes/markdown.test.ts`).
  - `tsc --noEmit` (`typecheck`): **lulus**.
  - `eslint .` (`lint`): **lulus (0 error, 3 warning bawaan `window.location.assign`)**.
  - Browser live (`1280×800` & `390×844`): terverifikasi CRUD, filtering, dan layout responsif di seluruh modul.

## 2. Perubahan Terbaru (`fix/ui-taste-and-charts`, 10 Desember 2026)

- **Dashboard:** Menambahkan SVG chart ringan (`DonutChart` & `SegmentedBar` di `src/components/dashboard/widget-charts.tsx`), menghapus pola *card-in-card* dan tumpukan pill, serta memperbaiki clipping judul kartu Bento.
- **Email:** Memperbaiki latar tombol abu-abu pada folder/tab, menyembunyikan scrollbar horizontal tab kategori agar responsif, dan membatasi fetch Gmail ke **10 email/halaman** dengan paginasi `Prev` / `Next`.
- **Calendar:** Menambahkan **drag-to-time-block** (kelipatan 15 menit) langsung di grid hari yang otomatis membuka form Create Event ke Google Calendar.
- **Finance & Sidebar:** Memisahkan 4 modul Finance ke route terpisah (`/finance`, `/finance/portfolio`, `/finance/cashflow`, `/finance/explorer`) dan menyusun urutan sidebar sesuai `docs/archive/prd-ref-human-made.md` dengan grup collapsible **Productivity**, **Personal financial**, **Personal** (`Notes` + `Private room`), dan **Google workspace**.
- **Notes:** Mengubah `handleDeleteCategory` menjadi optimistic UI, menyamakan tinggi split-pane, serta menambahkan Markdown formatting toolbar, Notion `/` slash menu, `[[Wiki-Links]]` + backlinks, dan Obsidian-style Graph View.
- **Job Tracker:** Menambahkan kolom **Actions** (`View`, `Edit`, `Delete`) langsung di tabel serta memperjelas hierarki visual baris (`Stage` dot, CV/Recruiter sub-meta, dan tag `Overdue`).

## 3. Next Progress (Persiapan Rilis Vercel)

1. Merge branch `fix/ui-taste-and-charts` → `main` lewat GitHub PR dan buat **Vercel Preview/Production Deployment** (`sin1`).
2. Pastikan env vars di Vercel (`APP_URL`, `DATABASE_URL` sebagai `app_runtime`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ALLOWED_EMAILS`) serta callback Google OAuth sudah terdaftar.
3. Uji login Google OAuth, CRUD semua modul, dan isolasi RLS dua pengguna live sebelum promosi ke production.
