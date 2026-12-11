# Fyura — Progres, Evaluasi & Rencana Lanjutan

**Checkpoint:** 10 Desember 2026 (branch `fix/ui-taste-and-charts`).

## 1. Status Produk & Verifikasi Terakhir

Seluruh modul workspace sudah terimplementasi dan terhubung:
- **Core & Foundation:** `/login`, `/settings`, `/profile`, `/foundation`, `/dashboard` (Bento canvas + SVG chart widgets).
- **Productivity:** `/daily-tracker`, `/weekly-scheduler`, `/projects`, `/jobs`.
- **Personal Financial (terpisah di sidebar):** `/finance` (Executive Overview IFRS), `/finance/portfolio`, `/finance/cashflow`, `/finance/explorer`.
- **Personal (collapsible group):** `/notes` (Markdown toolbar, Notion `/` slash commands, `[[Wiki-Links]]` + backlinks, dan Obsidian-style Graph View), `/private-room`.
- **Google Workspace:** `/email` (Gmail 10-item pagination, clean tabs/buttons), `/calendar` (Google Calendar 2-way sync + 15-minute drag time-blocking).

- **Lulus setelah revisi terakhir (11 Desember 2026):**
  - `vitest run`: **30/30 file, 109/109 tes offline lulus** (termasuk `tests/notes/markdown.test.ts` & `tests/finance/parser.test.ts`).
  - `tsc --noEmit` (`typecheck`): **lulus**.
  - `eslint .` (`lint`): **lulus (0 error, 3 warning bawaan `window.location.assign`)**.
  - Browser live (`1280×800` & `390×844`): terverifikasi CRUD, filtering, dan layout responsif di seluruh modul.

## 2. Perubahan Terbaru (`fix/ui-taste-and-charts`, 10–11 Desember 2026)

- **Reusable `<DataTable>` (`src/components/ui/data-table.tsx`, `data-table.css`):** Menyatukan seluruh tabel (`FinanceLedgerTable` & `ApplicationCollection` Job Tracker) menggunakan 1 komponen standar dengan filter popover ala Google Sheets (Sort A–Z/Z–A, checkbox searchable, numeric range), header sticky dengan `backdrop-filter: blur(14px)`, dan **Infinite Scroll 10 baris/batch** via `IntersectionObserver`.
- **Finance Parser & Chart (`src/shared/finance/parser.ts`, `service.ts`, `finance-bento-charts.tsx`):** Memastikan baris header `A1` (termasuk yang berawalan emoji seperti `💳 Wallet` dan `Year`) selalu dikecualikan dari parsing maupun cache Postgres, serta meng-upgrade `CashflowTrendChart` dengan skala sumbu-Y dan ringkasan interaktif Inflow/Outflow/Net.
- **Calendar & Email UI (`calendar-view.tsx`, `calendar.css`, `email-view.tsx`, `email.css`):** Menghapus latar abu-abu bawaan `<button>` pada tab view Calendar, mini-calendar day buttons, dan tombol star Email; Email memakai cursor-based Infinite Scroll (10 email/batch, viewport 10 baris); Calendar mendukung drag-to-time-block 15 menit dan opsi **Repeat** (`RRULE`) ke Google Calendar API.
- **Dashboard:** Menambahkan SVG chart ringan (`DonutChart` & `SegmentedBar` di `src/components/dashboard/widget-charts.tsx`), menghapus pola *card-in-card* dan tumpukan pill, serta memperbaiki clipping judul kartu Bento.
- **Calendar:** Menambahkan **drag-to-time-block** (kelipatan 15 menit) langsung di grid hari yang otomatis membuka form Create Event ke Google Calendar.
- **Finance & Sidebar:** Memisahkan 4 modul Finance ke route terpisah (`/finance`, `/finance/portfolio`, `/finance/cashflow`, `/finance/explorer`) dan menyusun urutan sidebar sesuai `docs/archive/prd-ref-human-made.md` dengan grup collapsible **Productivity**, **Personal financial**, **Personal** (`Notes` + `Private room`), dan **Google workspace**.
- **Notes (Sticky Grid + Modal Write/Preview Toggle):** Tampilan utama berupa grid *sticky notes* berwarna kategori; klik catatan membuka modal editor dengan **toggle Write / Preview**, Markdown toolbar, Notion `/` slash menu, `[[Wiki-Links]]` + backlinks, serta Obsidian-style Graph View.
- **Job Tracker:** Menggunakan `<DataTable>` dengan kolom **Actions** (`View`, `Edit`, `Delete`) langsung di baris tabel serta hierarki visual yang lebih informatif.

## 3. Next Progress & Evaluasi

- Lihat evaluasi lengkap, kritik arsitektur, dan rekomendasi prioritas di [docs/evaluasi-dan-rekomendasi.md](evaluasi-dan-rekomendasi.md).

1. Merge branch `fix/ui-taste-and-charts` → `main` lewat GitHub PR dan buat **Vercel Preview/Production Deployment** (`sin1`).
2. Pastikan env vars di Vercel (`APP_URL`, `DATABASE_URL` sebagai `app_runtime`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ALLOWED_EMAILS`) serta callback Google OAuth sudah terdaftar.
3. Uji login Google OAuth, CRUD semua modul, dan isolasi RLS dua pengguna live sebelum promosi ke production.
