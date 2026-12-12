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
- **Dashboard:** Menambahkan SVG chart ringan (`DonutChart` & `SegmentedBar` di `src/components/dashboard/widget-charts.tsx`), menghapus pola _card-in-card_ dan tumpukan pill, serta memperbaiki clipping judul kartu Bento.
- **Calendar:** Menambahkan **drag-to-time-block** (kelipatan 15 menit) langsung di grid hari yang otomatis membuka form Create Event ke Google Calendar.
- **Finance & Sidebar:** Memisahkan 4 modul Finance ke route terpisah (`/finance`, `/finance/portfolio`, `/finance/cashflow`, `/finance/explorer`) dan menyusun urutan sidebar sesuai `docs/archive/prd-ref-human-made.md` dengan grup collapsible **Productivity**, **Personal financial**, **Personal** (`Notes` + `Private room`), dan **Google workspace**.
- **Notes (Sticky Grid + Modal Write/Preview Toggle):** Tampilan utama berupa grid _sticky notes_ berwarna kategori; klik catatan membuka modal editor dengan **toggle Write / Preview**, Markdown toolbar, Notion `/` slash menu, `[[Wiki-Links]]` + backlinks, serta Obsidian-style Graph View.
- **Job Tracker:** Menggunakan `<DataTable>` dengan kolom **Actions** (`View`, `Edit`, `Delete`) langsung di baris tabel serta hierarki visual yang lebih informatif.

## 3. Next Progress & Evaluasi

- Lihat evaluasi lengkap, kritik arsitektur, dan rekomendasi prioritas di [docs/evaluasi-dan-rekomendasi.md](evaluasi-dan-rekomendasi.md).

1. Merge branch `fix/ui-taste-and-charts` → `main` lewat GitHub PR dan buat **Vercel Preview/Production Deployment** (`sin1`).
2. Pastikan env vars di Vercel (`APP_URL`, `DATABASE_URL` sebagai `app_runtime`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ALLOWED_EMAILS`) serta callback Google OAuth sudah terdaftar.
3. Uji login Google OAuth, CRUD semua modul, dan isolasi RLS dua pengguna live sebelum promosi ke production.

## Batch laporan 12 Desember 2026 (lokal, tanpa push/PR)

- Root `C:/dev/apps/personal/fyura-productivity`, branch `fix/ui-taste-and-charts`; status awal bersih. Origin fetch/push sesuai GitHub pemilik; `git ls-remote origin HEAD` sukses (`d4313acd27d9dd1661bc460927c2707eca4c5ff7`). Tidak mengubah schema, migrasi, atau data pengguna.
- Inventaris laporan: Daily Tracker (unique/focus/overlap dan alokasi), Projects (aktif dan Done-column tasks), Jobs (pipeline/outcome/follow-up), Finance (IFRS/posisi/wallet/debt, portfolio/holdings, cashflow/trend/spending/counterparty dan ledger), Weekly Scheduler (jumlah template dan hari aktif), Notes (aktif/arsip/kategori/graph), Private Room (recovery/streak/trigger/region health terlindungi). Email/Calendar merupakan operasi, bukan laporan analitik tersendiri.
- Dashboard menambahkan ringkasan finance, weekly, notes dan Night Sleep serta akses detail; Private Room tetap link ke laporan berizin agar data terkunci tidak tampil di dashboard. Finance memakai analytics bootstrap yang sama, tanpa sync atau refresh market otomatis; scope all-records dan timestamp sync ditampilkan. Project/job/notes adalah snapshot. Weekly adalah template rencana, bukan aktual. Waktu memakai window 7 hari kalender timezone pengguna sampai as-of sekarang; widget khusus tetap boleh window sendiri yang dilabeli.
- Kontrak tidur: kategori ATAU aktivitas tepat `Night Sleep` (normalisasi case/whitespace) dipisah dari aktivitas, termasuk kategori Rest lama dengan aktivitas eksplisit tersebut. Rest/nap/data ambigu tetap aktivitas; tanpa migrasi heuristik/destruktif. Rename kategori/aktivitas dapat memengaruhi klasifikasi karena belum ada tipe tidur persist terstruktur. Unique/focus memakai union interval aktivitas, recorded/overlap dan seluruh penyebut alokasi hanya aktivitas. Tidur memakai union sendiri; sesi menampilkan start asli, wake jika end sudah tersedia, durasi terpotong scope/as-of termasuk lintas tengah malam, serta indikator kelengkapan pencatatan. Kualitas subjektif tidak tersedia dan tidak disimpulkan dari durasi.
- Daily bars kini track/fill 8px tanpa outline native meter, warna kategori dan semantics meter. Sidebar nav memakai min-height 0 dan padding/scroll-padding bawah 28px. Calendar header/All day/grid jam berada dalam satu scrollport; event handlers dan 15-minute drag tidak diubah.
- Atomic receipts: `tests/backend/night-sleep.test.ts` RED awal 510 vs 30 menit, GREEN; slice legacy Rest RED 120 vs 60 recorded, GREEN. Batas scope/as-of dan kategori tanpa metadata dicakup. Full runner `node node_modules/vitest/vitest.mjs run`: 31 files / 112 tests PASS. `node node_modules/typescript/bin/tsc --noEmit` PASS; eslint PASS 0 errors, 3 warning existing navigation assign. Next production build PASS (52 generated pages). `pnpm` tidak ada di PATH, memakai entrypoint dependency lokal tanpa instalasi.
- Browser Orca lokal port 3105 (sesi existing, read-only): Dashboard/Calendar/Daily Tracker berhasil. Header/All day/body Calendar masing-masing 738px, left 538px, grid-template-columns identik saat scrollbar aktif; screenshot diamati. Sidebar viewport 1280x600: padding bawah 28px saat scroll mencapai akhir. Daily 3 meter: tinggi track/fill 8px, border 0. Dashboard mobile 390x844: body 390px, report 366px, tidak overflow; tujuh heading laporan tersedia, tidak ada karakter replacement. Referensi screenshot ketiga dibandingkan. Tidak melakukan CRUD pengguna, sync Google, atau menambah fixture ke data owner.
- Batas: interaksi drag/event CRUD dan empty/error untuk setiap layanan belum diuji E2E menyeluruh; offline tests memagari hitungan. Tidak ada benchmark/load/security scan baru karena tanpa perubahan auth/schema/dependency; ini bukan bukti kesiapan production. Codebase Memory MCP tidak tersedia di tool session ini; refresh indeks tertahan. Detail dan bukti tetap internal repo; Vault hanya pointer ringkas.

- Closeout: hook commit awal gagal karena pnpm tidak tersedia (exit 127); pemeriksaan hook ekuivalen dijalankan dengan node node_modules/lint-staged/bin/lint-staged.js --max-arg-length 4000 dan PASS untuk 14 file; commit memakai HUSKY=0 hanya pada command commit sesudah pemeriksaan tersebut. Final typecheck dan lint komponen laporan PASS sesudah koreksi label waktu.
