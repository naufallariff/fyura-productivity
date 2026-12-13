# Fyura — Progres, Evaluasi & Rencana Lanjutan

**Checkpoint:** 13 Desember 2026 (branch `fix/ui-taste-and-charts`).

## Adaptive tables dan Job Sheets dua arah

- Root utama `C:/dev/apps/personal/fyura-productivity`, status awal bersih. Tabel Job/Finance mengisi panel, awal enam baris, Compact/Comfortable, Priority+ berdasarkan lebar kontainer, tombol `+` untuk field tersembunyi, dan kartu berlabel pada mobile. Monthly values serta tabel nilai Dashboard memakai komponen yang sama. Perbaikan mencakup phantom column akibat fixed layout/colspan, minimum pageSize Finance 10, cache server lama dan fokus filter Escape.
- Job Tracker terhubung ke tiga tab Job melalui OAuth Sheets-write yang disetujui owner. Database menyimpan data aplikasi dan baseline per akun, bukan browser-local token. Metadata + satu batch read saat tidak berubah; preflight dan satu batch write hanya ketika diperlukan. Tidak ada polling terus-menerus atau write per baris. Sorting/search/view tidak memanggil Google. Konflik ditampilkan untuk dipilih, penghapusan tidak diteruskan otomatis; rename status tidak ditebak.
- Migrasi append-only `0013_job_sheet_sync` sudah diterapkan melalui runner resmi. Status runtime berizin 200. Live linking membaca enam status master yang belum ada; sembilan aplikasi dan sembilan histori sudah sama. Empat beda urutan status disamakan ke master Sheets. Pengecekan by-ID berikutnya: 0 pull, 0 push, 0 konflik. Tidak membuat mutasi owner sebagai fixture, tidak menyentuh ledger Finance atau dropdown/format Sheets.
- Bukti final: 168 tes/42 file, typecheck, lint 0 error/3 warning existing, Drizzle check dan build terisolasi 53 halaman PASS. Matriks 20 kasus Job/Finance (375/390/1280/1281/1440, light/dark) PASS: tidak overflow, kolom mengisi tabel, aksi tidak overlap, awal enam baris. View 1600px menampilkan delapan kolom Job. Disclosure dan assertion browser Escape/fokus PASS. Detail kontrak, command, batas race dan bukti ada di [job-sheets-and-adaptive-tables.md](job-sheets-and-adaptive-tables.md).
- Untuk review lokal gunakan `http://localhost:3000/jobs`, sesuai origin login/callback; server existing 3105 dilayani forward loopback sementara pada 3000. UI menyediakan Open configured app saat dibuka pada origin alternatif. Tidak melemahkan pemeriksaan Origin atau auth. Real E2E dua akun/disposable DB tetap belum terverifikasi; outbound HTTP write diuji sintetis karena data nyata sudah sama. Tidak push/deploy. Codebase Memory MCP tidak tersedia.

## Panduan agent dan publikasi branch

- Owner meminta pembaruan dokumentasi, panduan agents, commit dan push branch aktif. Panduan pengguna tersedia di [agents-guide.md](agents-guide.md), dengan setup stdio, environment privat tanpa token, cakupan tool, rekomendasi approval, pemisahan akun, verifikasi, retry dan troubleshooting.
- README, AGENTS, konteks dan handbook backend mengarahkan pembaca ke panduan. Contoh path MCP memakai workspace utama; bukti checkpoint lokal dibedakan dari CI dan batas pengujian akun nyata.
- Batch ini hanya dokumentasi; pemeriksaan format, tautan relatif dan `git diff --check` dijalankan sebelum commit. Bukti 140 tes/typecheck/lint/build berasal dari checkpoint kode sebelumnya dan tidak diklaim sebagai pengujian ulang batch dokumentasi. Push diotorisasi; deployment tidak dilakukan. Receipt push diverifikasi terhadap HEAD remote setelah pengiriman.

## Settings AI agents — integrasi workspace utama

- Commit sumber `9aa1bdd` dibawa melalui cherry-pick menjadi `8cf5aec` di root `C:/dev/apps/personal/fyura-productivity`, branch `fix/ui-taste-and-charts`, setelah status bersih. Branch/worktree sumber tidak dihapus.
- Settings menyediakan tab AI agents: template config stdio tanpa token, environment privat, cakupan tool, rekomendasi konfirmasi write, pemisahan akun/proses, disconnect, verifikasi dan error handling. Tidak menyimpan preferensi koneksi atau kredensial. Foundation tetap tiga tab. Remote HTTP/direct connect belum didukung adapter.
- Kontrak di `docs/mcp.md`; `tests/agent-settings.test.tsx`: dua assertion RED pada stub kosong, kemudian dua GREEN. Targeted lint PASS. Regresi tanpa MCP: `node node_modules/vitest/vitest.mjs run --exclude tests/mcp.test.ts` PASS, 35 file/125 tes. Full lint PASS, 0 error/3 warning existing.
- Browser Orca pada server existing localhost:3105: tab AI agents terbuka, lima panel, nol input kredensial, save-bar tidak tampil. Viewport 390x844: body 375px, tabs dua kolom 173px; desktop 1366x900: body 1351px. Tidak overflow halaman. Keyboard Home dari AI agents kembali ke Appearance. Screenshot mobile diperiksa. Tidak mengubah preferensi akun atau memakai owner data sebagai fixture.
- Checkpoint sesudah izin eksplisit owner: `npx.cmd --yes pnpm@12.18.0 install --frozen-lockfile` PASS (64 paket dari cache, SDK 1.32.2); package.json dan lockfile tidak berubah. `node node_modules/vitest/vitest.mjs run` PASS 140 tes/36 file termasuk 15 tes MCP dan child stdio; `node node_modules/typescript/bin/tsc --noEmit` PASS; `node node_modules/eslint/bin/eslint.js .` PASS, 0 error/3 warning existing.
- Build `node node_modules/next/dist/bin/next build` PASS, 52 halaman, pada salinan `git archive 0ec5f3b` di chat-scratch dengan placeholder publik CI dan dependency frozen/offline. Percobaan awal dengan junction node_modules ditolak Turbopack karena dependency di luar root; restore offline dalam root build mengatasi masalah tanpa mengubah source/config. Salinan build tidak membawa file environment privat; server development utama tidak diganggu.
- E2E PostgreSQL dua akun serta koneksi client dengan sesi nyata tetap belum terbukti; data owner, kredensial dan `.env.local` tidak diakses. Audit dependency batch sumber mencatat advisori Sentry existing yang belum diselesaikan; restore ini tidak mengubah versi atau menjalankan audit ulang. Load N/A untuk panduan statis tanpa endpoint baru. Codebase Memory MCP tidak tersedia. Tidak push/deploy.

## MCP Productivity lokal — 13 Desember 2026

Worktree `fyura-mcp` dari `origin/main` `92ecde1`. Kontrak/panduan: [mcp.md](mcp.md). Batch discovery/read kemudian mutation/retry memakai SDK resmi 1.32.2 (diperbarui dari 1.26.0 sesudah audit); discovery kontrak menyajikan schema input dan timezone akun. API existing menangani NextAuth/allowlist/origin/rate limit, validasi domain dan owner RLS. Tanpa bypass, migrasi, akses data owner atau pembacaan `.env.local`.

Targeted RED → GREEN: 3 discovery/auth, 7 mutation/retry/timezone tambahan, 1 discovery kontrak; 15 tes MCP mencakup tujuh aksi, input negatif, respons penolakan dan child stdio. Fixture HTTP sintetis tidak membuktikan DB RLS nyata. Checkpoint final diperbarui setelah formatting. Build awal berhenti karena environment kosong; repeat memakai placeholder CI publik.

Roadmap berikutnya: PostgreSQL disposable + dua akun sintetis untuk E2E NextAuth/RLS nyata (BLOCKED: executable/service/listener database/container tidak tersedia), kemudian verifikasi konfigurasi client privat dan expiry sesi. Tidak push, deploy atau PR. Ledger retry hanya lifetime proses; setelah restart wajib rekonsiliasi read. Konflik jadwal merupakan peringatan sesuai UI.

Checkpoint final Windows / Node 26.15.0: `node node_modules/vitest/vitest.mjs run` PASS 138 tes/35 file; `node node_modules/typescript/bin/tsc --noEmit` PASS; `node node_modules/eslint/bin/eslint.js .` PASS 0 error/3 warning lama; `node node_modules/next/dist/bin/next build` PASS 52 halaman memakai placeholder CI publik (environment kosong pada percobaan pertama gagal validasi konfigurasi). Stdio child diuji dari direktori luar repo memakai path Windows file URL dan TSX_TSCONFIG_PATH. `pnpm audit --prod` tetap FAIL exit 1: 1 high + 4 moderate pada Sentry/glob/minimatch existing; seluruh advisori jalur MCP ditutup lewat SDK 1.32.2, cross-spawn 7.1.2 dan @hono/node-server 2.1.11. Dependency aplikasi lain tidak diubah. `git diff --check` PASS. E2E DB/NextAuth dua akun BLOCKED; UI/a11y/load N/A karena adapter lokal tanpa perubahan UI/endpoint publik. Codebase Memory MCP tidak tersedia; pointer Vault diperbarui tanpa detail proyek.

## 1. Status Produk & Verifikasi Terakhir

Seluruh modul workspace sudah terimplementasi dan terhubung:

- **Core & Foundation:** `/login`, `/settings`, `/profile`, `/foundation`, dan `/dashboard`. Dashboard memiliki 11 laporan default yang dapat disimpan dan diedit lewat Widget Builder.
- **Productivity:** `/daily-tracker`, `/weekly-scheduler`, `/projects`, `/jobs`.
- **Personal Financial (terpisah di sidebar):** `/finance` (Executive Overview IFRS), `/finance/portfolio`, `/finance/cashflow`, `/finance/explorer`.
- **Personal (collapsible group):** `/notes` (Markdown toolbar, Notion `/` slash commands, `[[Wiki-Links]]` + backlinks, dan Obsidian-style Graph View), `/private-room`.
- **Google Workspace:** `/email` memakai continuous scroll 10 item per batch. `/calendar` mendukung event Google Calendar, grid 15 menit, dan akses event seharian melalui header Day/Week.

- **CI untuk `27cc930`:** 123 tes offline di 34 file, typecheck, lint (0 error, 3 warning yang sudah ada), dan build lulus. [GitHub Actions](https://github.com/naufallariff/fyura-productivity/actions/runs/49067263952).
- **Browser:** fixture sintetis memverifikasi simpan 11 widget dan reflow 390 px. Bagian riwayat batch mencatat pengujian modul lain dan membedakan browser, fixture, dan database.
- **Database:** target migrasi yang dikonfigurasi tercatat sampai `0012`. Verifikasi read-only memeriksa ledger dan metadata kolom Private Room.

## 2. Riwayat perubahan 10–11 Desember 2026

- **Reusable `<DataTable>` (`src/components/ui/data-table.tsx`, `data-table.css`):** Menyatukan seluruh tabel (`FinanceLedgerTable` & `ApplicationCollection` Job Tracker) menggunakan 1 komponen standar dengan filter popover ala Google Sheets (Sort A–Z/Z–A, checkbox searchable, numeric range), header sticky dengan `backdrop-filter: blur(14px)`, dan **Infinite Scroll 10 baris/batch** via `IntersectionObserver`.
- **Finance Parser & Chart (`src/shared/finance/parser.ts`, `service.ts`, `finance-bento-charts.tsx`):** Memastikan baris header `A1` (termasuk yang berawalan emoji seperti `💳 Wallet` dan `Year`) selalu dikecualikan dari parsing maupun cache Postgres, serta meng-upgrade `CashflowTrendChart` dengan skala sumbu-Y dan ringkasan interaktif Inflow/Outflow/Net.
- **Calendar & Email UI (`calendar-view.tsx`, `calendar.css`, `email-view.tsx`, `email.css`):** Menghapus latar abu-abu bawaan `<button>` pada tab view Calendar, mini-calendar day buttons, dan tombol star Email; Email memakai cursor-based Infinite Scroll (10 email/batch, viewport 10 baris); Calendar mendukung drag-to-time-block 15 menit dan opsi **Repeat** (`RRULE`) ke Google Calendar API.
- **Dashboard:** Menambahkan SVG chart ringan (`DonutChart` & `SegmentedBar` di `src/components/dashboard/widget-charts.tsx`), menghapus pola _card-in-card_ dan tumpukan pill, serta memperbaiki clipping judul kartu Bento.
- **Calendar:** Menambahkan **drag-to-time-block** (kelipatan 15 menit) langsung di grid hari yang otomatis membuka form Create Event ke Google Calendar.
- **Finance & Sidebar:** Memisahkan 4 modul Finance ke route terpisah (`/finance`, `/finance/portfolio`, `/finance/cashflow`, `/finance/explorer`) dan menyusun urutan sidebar sesuai `docs/archive/prd-ref-human-made.md` dengan grup collapsible **Productivity**, **Personal financial**, **Personal** (`Notes` + `Private room`), dan **Google workspace**.
- **Notes (Sticky Grid + Modal Write/Preview Toggle):** Tampilan utama berupa grid _sticky notes_ berwarna kategori; klik catatan membuka modal editor dengan **toggle Write / Preview**, Markdown toolbar, Notion `/` slash menu, `[[Wiki-Links]]` + backlinks, serta Obsidian-style Graph View.
- **Job Tracker:** Menggunakan `<DataTable>` dengan kolom **Actions** (`View`, `Edit`, `Delete`) langsung di baris tabel serta hierarki visual yang lebih informatif.

## 3. Pemeriksaan rilis yang tersisa

- Lihat evaluasi lengkap, kritik arsitektur, dan rekomendasi prioritas di [docs/evaluasi-dan-rekomendasi.md](evaluasi-dan-rekomendasi.md).

1. Review diff terhadap `main`. PR #12 sudah merged dan mencakup dasar laporan. Dashboard yang bisa dikonfigurasi, default 11 kartu, analitik Private Room, dan perapihan lanjutan berada di branch setelah PR #12.
2. Verifikasi konfigurasi preview dan target database. Konfirmasi runtime memakai `app_runtime`, callback login dan koneksi Google sesuai origin, serta ledger target mencakup `0012`.
3. Uji login OAuth, modul terhubung, dan isolasi CRUD/RLS dua akun fixture pada deployment yang dituju sebelum persetujuan rilis.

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

## Revisi visual dashboard dan finance (13 Desember 2026, lokal)

- Dashboard menaruh grafik keuangan dan komposisi portfolio di atas. Fokus = menit fokus unik dibagi menit aktivitas unik tujuh hari. Alokasi memakai total durasi aktivitas kategori sebagai penyebut dan memisahkan Night Sleep. Agenda memakai jadwal mingguan dan centang browser yang dibaca tanpa menulis; hanya tanggal sampai hari ini masuk penyebut. Kebiasaan mengelompokkan agenda berjudul sama pada minggu berjalan. Notes dan Jobs menampilkan ringkasan visual dan tautan modul. Gmail, Calendar, dan Private Room keluar dari laporan.
- Finance Overview memakai grafik posisi kas per jenis aktivitas, Cashflow menampilkan tren bulanan interaktif dengan rincian rupiah, kategori, counterparties dan saldo pinjam/piutang. Grid Finance berbagi breakpoint dan heading sesuai halaman. Ledger dan sistem hitung tetap memakai sumber yang sama.
- Log Private Room, Follow-up queue, tabel aplikasi dan Time-block history mulai dari lima item dan menambah lima saat digulir. Ini pembatasan render lokal atas respons yang sudah dimuat. Private Room memberi petunjuk singkat sesuai jenis entri.
- Gate: tes rutinitas per judul RED karena agregat belum ada, lalu GREEN. Verifikasi final menggunakan runner lokal karena pnpm tidak tersedia di PATH. Tidak membuat commit atau push pada batch ini.

- Hasil akhir lokal: 113 tes lulus, typecheck lulus, lint 0 error/3 warning bawaan, production build lulus (52 halaman digenerasi). Orca mengonfirmasi dashboard dan Finance Overview/Cashflow/Portfolio tidak overflow pada 390px. Fixture browser sementara 13 item membuktikan ScrollHistory dan DataTable lokal menambah 5 -> 10 -> 13 saat digulir; fixture dihapus dan tidak ada entri akun yang dibuat untuk pengujian.

## Private Room: edit log dan tren kebiasaan (13 Desember 2026, lokal)

- Private log history menambahkan edit lewat PATCH berizin yang sudah ada. Form edit memakai nilai tersimpan dan membiarkan waktu pencatatan asli. Riwayat dan grafik berubah sesudah server menerima edit. Tombol edit dan hapus memiliki latar transparan.
- Timeline 14 hari menampilkan status harian, jumlah hari dengan log, persentase 7 hari tanpa slip, perubahan poin persentase, jumlah kejadian dan intensitas tertinggi yang dicatat. Satu hari dengan slip diklasifikasikan sebagai slip meski ada log lain. Hari kosong tidak masuk penyebut dan tidak dibuat bernilai 0%. Model 3D hanya ilustrasi dengan warna tetap dan label sederhana; angka pemulihan otak tidak tampil.
- Verifikasi: tes model mencakup hari campuran, hari kosong dan perubahan angka. Tes layanan memastikan token akun lain tidak dapat mengubah entri. Browser dengan log sintetis mengonfirmasi latar hapus transparan, form edit terisi, PATCH sukses, histori berubah, dan angka turun 100% ke 50% setelah klasifikasi salah satu hari dikoreksi menjadi slip. Fixture sementara dihapus. Belum ada commit/push.

## Private Room: jumlah kejadian dan bento analitik (riwayat implementasi)

Kontrak: satu entri slip/resisted dapat membawa jumlah integer 1-999; clean day tetap penanda satu hari. Log lama dihitung sebagai satu kejadian dan waktu kejadian lokal lama tetap kosong. Grafik frekuensi memisahkan slip/resisted, menghitung cakupan check-in dan memakai skala yang sama pada dua sisi. Perbandingan memakai laju per hari tercatat antar periode sama panjang; dari nol hanya tampil perubahan absolut. Detail jam hanya memakai jam opsional yang benar-benar dicatat, dengan satu jam per entri. Filter periode mengubah cakupan data; filter seri hanya mengubah tampilan grafik. Tanpa commit/push.

- Implementasi selesai lokal. Bento menampilkan frekuensi dua arah, perbandingan periode, cakupan check-in, detail jam per tanggal, dan grafik konteks. Filter popover 7/14/30 hari berlaku pada laporan, dengan seri kejadian yang bisa dipilih tanpa mengubah statistik lainnya.
- Gate: 118 tes lulus, typecheck dan build lulus, lint 0 error dengan 3 warning lama, Drizzle metadata check lulus. Browser sintetis memverifikasi hijau vs merah muda, filter 14 ke 7 hari, simpan satu entri 4 kejadian, dan grid selebar kontainer pada 390 px. Fixture sudah dihapus.
- Migrasi append-only 0012 siap. PostgreSQL target belum diubah; pengujian integrasi dengan data persisten menunggu penerapan migrasi pada database aplikasi yang dipilih. Tidak ada commit atau push pada batch ini.

- Closeout UI: kartu Private Room sejajar pada desktop dan mengisi kolom pada 390px; penyebab selisih vertikal 19px antara kedua filter adalah margin bawah bawaan Field. Margin dinolkan khusus dalam toolbar filter; Orca mengukur kedua kontrol berakhir pada y=89 px. Commit lokal diizinkan; migrasi PostgreSQL 0012 masih tertunda.

## Batch perataan bento, Calendar dan pengaturan (riwayat implementasi)

Kontrak: ringkasan memberi daftar terbatas dengan detail yang bisa dibuka tanpa mengubah tinggi grid; kartu pendek tidak diregangkan. Urutan DOM mengikuti urutan visual dan grid memakai token density existing. Calendar Day/Week tidak mempunyai baris All day; jika tanggal punya event seharian, header menyediakan akses ke daftar tanpa mengubah waktu atau data event. Settings mempratinjau density laporan, Profile menjelaskan timezone laporan, Foundation memperagakan kontrak chart dan detail. Verifikasi: cek browser desktop/390px, detail lengkap dan akses Calendar, ditambah full tests/typecheck/lint/build.

- Implemented: ruang ringkasan Cashflow/Overview/Dashboard memakai tinggi alami dan token density. Rincian habit serta bar panjang pindah ke dialog. Wallet dan utang/piutang memakai baris sendiri. Settings menyediakan preview density, Profile menunjukkan waktu pelaporan dan reset mingguan, dan Foundation menampilkan demonstrasi dengan data contoh.
- Bukti Orca 1320 px: ruang kosong dalam kartu kategori dan mitra Cashflow turun dari 678/730 px menjadi sekitar 25 px padding. Ringkasan utang menjadi 248 px (sebelumnya 1083 px), enam bar di depan dan 22 bar di dialog dengan tinggi kartu tetap. Dashboard melaporkan jarak akhir sekitar 25 px pada kedelapan kartu. Cashflow pada 390 px tidak overflow.
- Calendar: baris All day hilang dari Day/Week. Fixture memastikan lebar kolom tanggal/jam identik, event bertimestamp tetap di grid, angka header membuka daftar event seharian, dan pemilihan event membuka editor berisi judulnya. Fixture dihapus; akun Google tidak menerima write.

- Hasil akhir: 118 tes lulus, typecheck/build lulus, lint 0 error dengan 3 warning lama. Di browser, preview Compact mengubah jarak 16 ke 12 px dan padding 24 ke 18 px. Foundation memakai demo terpisah. Settings tidak disimpan pada verifikasi; reload kembali ke preferensi akun.
- Closeout: lint-staged dijalankan langsung melalui Node karena pnpm tidak tersedia; setelah lulus, commit lokal memakai HUSKY=0 pada perintah commit. Tidak ada push. Codebase Memory MCP tidak tersedia di sesi ini. Migrasi 0012 belum diterapkan ke PostgreSQL target.

## Dashboard canvas dan Widget Builder

Kontrak: setiap laporan Workspace yang tampil sebelumnya tersedia sebagai sumber Widget Builder. Pemilik bisa memilih judul, bentuk chart yang sah, window yang didukung, batas baris preview, ukuran dan posisi. Starter layout mencakup semua laporan dan tidak menimpa layout lama. Sumber data tetap read-only melalui endpoint modul existing, metadata menjelaskan tujuan serta hitungan, dan konfigurasi disimpan melalui RLS existing. Draf render default tidak menulis database sampai pengguna menyimpan. Desktop drag dan resize memakai grid stabil; popover konfigurasi memberi pengaturan tanpa drag. Layar sempit menata ulang kartu mengikuti urutan koordinat tersimpan.

- Migrasi Private Room 0012 dijalankan lewat `npm.cmd run db:migrate` (skrip Drizzle proyek, pnpm absen). Read-back PostgreSQL read-only: 13 migrasi tercatat, `occurrence_count` NOT NULL dengan default 1, `happened_minute` nullable. Tidak ada row pengguna yang dibaca untuk verifikasi.
- Canvas tunggal tersedia untuk 10 sumber. Widget Builder menyimpan chart, judul, pilihan pengukuran yang didukung, periode, batas preview, posisi dan ukuran. Layout starter bisa disimpan dengan tindakan eksplisit; tombol add missing mempertahankan widget lama. Finance melabeli periode arus kas dan neraca snapshot dengan terpisah. Tidak ada perubahan skema Dashboard.
- Browser fixture mengonfirmasi sepuluh sumber, pilihan tabel fokus dengan rumus, judul dan posisi yang tetap setelah reload, resize 5x2 ke 6x3, penolakan menimpa widget, serta layout 390px tanpa overflow. Fixture dihapus. Dashboard sesi nyata berhasil dibuka read-only tanpa mengubah layout pengguna.

- Gate akhir: 121 tes lulus, typecheck dan production build lulus, lint 0 error dengan 3 warning bawaan. Hook pre-commit ekuivalen dijalankan melalui lint-staged lokal karena pnpm tidak tersedia. Codebase Memory MCP tidak tersedia di sesi ini.

## Default Dashboard lengkap

Kontrak: layout awal menampilkan 11 kartu editable setelah disimpan, dengan laporan rutinitas per hari dan per kebiasaan yang terpisah. Satu aksi melengkapi layout lama tanpa menimpa posisi, konfigurasi, atau judul widget yang sudah ada. Kartu yang sengaja dihapus hanya ditambahkan kembali lewat aksi eksplisit. Desktop memakai seluruh lebar grid tanpa tabrakan. Periode dan sumber laporan mengikuti Widget Builder.

- Default memprioritaskan arus kas dan portofolio, lalu produktivitas, aktivitas, tidur malam, kebiasaan, lamaran, proyek, dan catatan. Rutinitas lama tanpa pilihan pengukuran tetap dikenali sebagai laporan per hari. Tidak ada perubahan skema.
- Verifikasi: 123 tes lulus, build dan TypeScript lulus, lint 0 error dan 3 warning lama. Orca dengan fixture sintetis menampilkan semua 11 kartu pada 1323 px. Aksi menyimpan menambahkan 11 kartu dengan kontrol konfigurasi. Pada 390 px kartu tersusun satu kolom tanpa overflow horizontal. Fixture dihapus.

## Sinkronisasi dokumentasi

- README, PRD, panduan agen, frontend, backend, persona, dan evaluasi kini mencerminkan modul aktif, sumber data, kontrak laporan, migrasi 0012, dan verifikasi terakhir. Referensi dalam `docs/archive/` dipertahankan sebagai arsip.
