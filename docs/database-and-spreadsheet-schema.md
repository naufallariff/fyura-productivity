# Fyura — Database Schema, Spreadsheet Schema & Private Log Analytics

**Terakhir diverifikasi dari kode:** 16 Desember 2026  
**Sumber utama:** `src/server/db/schema.ts`, `src/server/modules/job-tracker/sheets-rules.ts`, `src/server/modules/job-tracker/sheets-transport.ts`, `src/shared/finance/parser.ts`, `src/shared/private-room/model.ts`, `src/shared/private-room/timeline.ts`.

---

## 1. Skema Database PostgreSQL (Drizzle ORM)

Semua tabel milik pengguna menggunakan **Row-Level Security (RLS)** dengan `app.user_id` di level transaksi (`withUser()`). Migrasi bersifat **append-only** (`drizzle/0000`–`0014`).

### 1.1 Identitas, Preferensi & Keamanan

| Tabel              | Kolom Utama                                                                                                                                                                                                                                          | Informasi yang Disediakan                                                                                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`            | `id`, `email` (unique, normalized), `name`, `locale`, `timezone` (default `Asia/Jakarta`), `photo_data` (bytea ≤64 KiB), `photo_version`                                                                                                             | Profil utama pemilik akun, zona waktu acuan laporan & reset mingguan (Senin 00:00), dan foto profil terkompresi.                                                          |
| `user_preferences` | `user_id` (PK), `theme_mode`, `theme_bundle`, `background_style` (`aurora`/`mist`/`solid`), `background_color`, `font_family` (`inter`/`system`), `font_scale` (90–120), `density` (`comfortable`/`compact`), `reduce_motion`, `reduce_transparency` | Pengaturan tampilan dan aksesibilitas akun yang disinkronkan antar perangkat.                                                                                             |
| `rate_limits`      | `(user_id, bucket)` (PK), `window_start`, `count`                                                                                                                                                                                                    | Pencatat batas frekuensi request per akun/bucket untuk proteksi endpoint.                                                                                                 |
| `agent_grants`     | `id`, `user_id`, `token_hash` (SHA-256 hex), `name`, `can_write`, `expires_at`, `revoked_at`                                                                                                                                                         | Grant akses token MCP agent lokal (read-only atau read+7 writes), berlaku 7 hari dan dapat dicabut kapan saja. _(Migrasi `0014` belum otomatis di-apply ke DB produksi.)_ |
| `agent_pairings`   | `id`, `user_id`, `code_hash`, `challenge` (PKCE S256), `callback`, `name`, `can_write`, `expires_at`                                                                                                                                                 | Kode otorisasi sementara sekali pakai (60 detik) untuk enrollment CLI agen lokal.                                                                                         |

### 1.2 Produktivitas & Perencanaan

| Tabel                                    | Kolom Utama                                                                                                                  | Informasi yang Disediakan                                                                                                                               |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activity_categories`                    | `id`, `user_id`, `name`, `color` (hex), `position`, `is_focus`, `archived_at`                                                | Daftar kategori aktivitas harian (unik per user case-insensitive) dan penanda apakah kategori dihitung sebagai _focus time_.                            |
| `time_blocks`                            | `id`, `user_id`, `category_id`, `activity`, `started_at`, `ended_at` (`ended_at > started_at`)                               | **Satu-satunya sumber aktivitas aktual.** Mendukung lintas tengah malam; kategori/aktivitas tepat `Night Sleep` dipisahkan ke laporan tidur tersendiri. |
| `weekly_schedule_items`                  | `id`, `user_id`, `weekday` (1=Senin..7=Minggu), `title`, `start_minute`, `end_minute`, `end_day_offset` (0/1), `category_id` | Template rutinitas mingguan berulang (tanpa pengecualian tanggal). Centang agenda disimpan lokal di browser dan direset Senin 00:00.                    |
| `projects`                               | `id`, `user_id`, `title`, `description`, `color`, `starred`, `archived_at`                                                   | Metadata papan proyek Kanban.                                                                                                                           |
| `project_columns`                        | `id`, `user_id`, `project_id`, `title`, `position`, `is_done`                                                                | Kolom Kanban beserta penanda `is_done` yang menjadi satu-satunya sumber kebenaran progres selesai.                                                      |
| `project_tasks`                          | `id`, `user_id`, `project_id`, `column_id`, `title`, `description`, `position`, `due_on`, `archived_at`                      | Kartu tugas Kanban, urutan drag-and-drop, dan tanggal tenggat.                                                                                          |
| `project_task_checklist_items`           | `id`, `user_id`, `project_id`, `task_id`, `title`, `position`, `is_done`                                                     | Sub-tugas di dalam kartu proyek (terpisah dari centang agenda harian).                                                                                  |
| `project_labels` & `project_task_labels` | `id`, `project_id`, `name`, `color`; pivot `(task_id, label_id)`                                                             | Tag warna per proyek dan relasi many-to-many ke tugas.                                                                                                  |

### 1.3 Karier & Sinkronisasi Job Sheets

| Tabel                    | Kolom Utama                                                                                                                                                                                                                                                         | Informasi yang Disediakan                                                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `job_statuses`           | `id`, `user_id`, `name`, `outcome` (`open`/`successful`/`unsuccessful`/`withdrawn`), `position`                                                                                                                                                                     | Kamus tahapan pipeline lamaran dan klasifikasi hasil akhir.                                                                                |
| `job_applications`       | `id`, `user_id`, `company`, `role`, `work_arrangement`, `location`, `listing_url`, `description_archive_url`, `cv_version`, `expected_salary`, `status`, `applied_on`, `follow_up_on`, `recruiter_name`, `recruiter_contact`, `notes`, `post_mortem`, `archived_at` | Catatan utama lamaran kerja (field opsional santai, skema URI tidak aman ditolak).                                                         |
| `job_application_events` | `id`, `user_id`, `application_id`, `kind` (`APPLICATION_SUBMITTED`/`STATUS_CHANGED`/`FOLLOW_UP`/`NOTE`), `occurred_at`, `from_status`, `to_status`, `notes`                                                                                                         | Timeline historis setiap perubahan status, follow-up, dan catatan lamaran.                                                                 |
| `job_sheet_sync`         | `user_id` (PK), `spreadsheet_id` (unique), `enabled`, `baseline` (jsonb hash SHA-256), `conflicts` (jsonb array), `last_attempt_at`, `last_synced_at`, `lease_token`, `lease_until`                                                                                 | State sinkronisasi 2-arah Job Tracker ke Google Sheets: baseline deteksi konflik, antrean konflik, cooldown 60 detik, dan lock concurrent. |

### 1.4 Dashboard, Notes & Integrasi Google

| Tabel                    | Kolom Utama                                                                                                                                                   | Informasi yang Disediakan                                                                |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `dashboard_widgets`      | `id`, `user_id`, `widget_key`, `grid_x`, `grid_y`, `width` (1–12), `height`, `config` (jsonb)                                                                 | Posisi, ukuran, dan konfigurasi visual kartu Dashboard; tidak menduplikasi angka KPI.    |
| `note_categories`        | `id`, `user_id`, `name`, `color`, `position`                                                                                                                  | Kategori kustom catatan (`Study Notes`, `Ideas`, dll.).                                  |
| `notes`                  | `id`, `user_id`, `category_id`, `title`, `content` (≤50.000 char), `pinned`, `archived_at`                                                                    | Catatan Markdown, dukungan `[[Wiki-Links]]`, backlinks, dan Graph View.                  |
| `google_connections`     | `user_id` (PK), `google_email`, `scopes` (jsonb), `access_token_encrypted`, `refresh_token_encrypted`, `expires_at`, `status` (`connected`/`needs_reconnect`) | Koneksi OAuth Google terenkripsi beserta daftar scope (`spreadsheets`, Gmail, Calendar). |
| `finance_snapshots`      | `user_id` (PK), `spreadsheet_id`, `spreadsheet_title`, `last_synced_at`, `sync_error`, `snapshot` (jsonb)                                                     | Cache terstruktur hasil parsing seluruh tab spreadsheet Personal Finance.                |
| `google_workspace_cache` | `user_id` (PK), `gmail_snapshot` (jsonb), `calendar_snapshot` (jsonb), `gmail_synced_at`, `calendar_synced_at`                                                | Cache snapshot Gmail dan Google Calendar per akun.                                       |

### 1.5 Private Room (Terisolasi)

| Tabel                   | Kolom Utama                                                                                                                                                                                                                                                                        | Informasi yang Disediakan                                                           |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `private_room_settings` | `user_id` (PK), `pin_hash`, `blur_mode`, `target_release_days` (30–365, default 180), `target_full_days` (60–1095, default 365), `started_on`                                                                                                                                      | Pengaturan kunci PIN, mode blur otomatis, dan target fase pemulihan.                |
| `private_room_entries`  | `id`, `user_id`, `logged_on` (date), `entry_kind` (`clean_day`/`urge_resisted`/`lapse`), `intensity` (1–10 nullable), `occurrence_count` (1–999, default 1), `happened_minute` (0–1439 nullable), `state_tags` (jsonb string[]), `cue_trigger`, `strategy`, `notes`, `occurred_at` | Log kebiasaan sensitif yang **tidak pernah dicampur** ke Dashboard atau modul lain. |

---

## 2. Skema Spreadsheet (Google Sheets)

Workbook default: `16k0Yl8cFwwGRDE9m3dNZGTs0dlaVjLPwvYYOq4-y0yQ`

### 2.1 Job Tracker (Sinkronisasi 2-Arah)

Divalidasi ketat oleh `parseWorkbook()` dan `metadata()` (maks. 5.000 baris data + 1 header per tab).

#### Tab 1: `Job Applications` (`sheetId: 495146129`, min 19 kolom)

1. `Application ID` (UUID; dibuat otomatis bila kosong)
2. `Company`
3. `Role`
4. `Status` (wajib ada di tab `Job Master Data`)
5. `Work Arrangement`
6. `Location`
7. `Job Listing URL`
8. `Description Archive URL`
9. `CV Version`
10. `Expected Salary`
11. `Applied On` (`YYYY-MM-DD` / native date)
12. `Follow Up On` (`YYYY-MM-DD` / native date)
13. `Recruiter Name`
14. `Recruiter Contact`
15. `Notes`
16. `Post Mortem`
17. `Archived At` (ISO timestamp)
18. `Created At` (ISO timestamp)
19. `Updated At` (ISO timestamp)

#### Tab 2: `Job Master Data` (`sheetId: 454698186`, min 3 kolom dipakai sync, 7 header)

1. `Status` (nama stage unik)
2. `Status Outcome` (`open` / `successful` / `unsuccessful` / `withdrawn`)
3. `Status Order` (urutan integer)
4. `Work Arrangement` _(referensi dropdown)_
5. `CV Version` _(referensi dropdown)_
6. `Event Kind` _(referensi dropdown)_
7. `Outcome` _(referensi dropdown)_

#### Tab 3: `Job History` (`sheetId: 1436410341`, min 8 kolom dipakai sync, 9 header)

1. `Event ID` (UUID)
2. `Application ID` (wajib merujuk `Application ID` valid di Tab 1)
3. `Event Kind` (`NOTE` / `APPLICATION_SUBMITTED` / `STATUS_CHANGED` / `FOLLOW_UP`)
4. `Occurred At` (ISO timestamp)
5. `From Status`
6. `To Status`
7. `Notes`
8. `Created At` (ISO timestamp)
9. `Updated At` (ISO timestamp)

---

### 2.2 Personal Finance (Multi-Ledger Snapshot)

Diparsing oleh `src/shared/finance/parser.ts` (format angka IDR otomatis: `.` pemisah ribuan, `,` desimal; baris header emoji di `A1` otomatis dilewati).

| Sub-Ledger (`RawWorkbookSheets`)    | Kolom Berurutan (mulai index 0)                                                                                                                                         | Fungsi / Informasi                                                                                                                                      |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `allRecords`                        | `id`, `timestamp`, `date`, `month`, `year`, `type`, `wallet`, `category`, `label`, `amount`, `flow`, `counterparty`, `notes`                                            | Buku besar utama arus kas harian, dompet (Liquid/Static/Debt), kategori spending, label Inelastic/Elastic/Investment, serta piutang/utang counterparty. |
| `fiatHolding` _(id berawalan `0x`)_ | `id`, `timestamp`, `venue`, `action`, `currency`, `grossAmount`, `netSettlement`, `notes`                                                                               | Posisi & perpindahan kas/fiat di exchange atau broker.                                                                                                  |
| `fixedIncome` _(id berawalan `0x`)_ | `id`, `timestamp`, `platform`, `action`, `productName`, `strategy`, `netCapitalPlaced`, `netUnits`, `navPrice`, `settlementDays`, `notes`                               | Pembelian/penjualan Reksadana Pasar Uang (RDPU), unit bersih, dan NAV terbaru.                                                                          |
| `equities` _(id berawalan `0x`)_    | `id`, `timestamp`, `broker`, `action`, `ticker`, `strategy`, `grossValue`, `feeTax`, `netSettlement`, `netVolume`, `matchPrice`, `notes`                                | Transaksi saham IDX lengkap dengan fee/pajak, volume lot, dan harga match.                                                                              |
| `crypto` _(id berawalan `0x`)_      | `id`, `timestamp`, `network`, `action`, `ticker`, `strategy`, `fiatCostBasis`, `exchangeFee`, `nativeGasFee`, `swapOrigin`, `netUnits`, `entryPrice`, `txHash`, `notes` | Order & swap aset kripto termasuk gas fee native, cost basis IDR, dan tx hash.                                                                          |

---

## 3. Private Log: Perhitungan & Cara Menemukan Jalan Keluar dari "Zona Kotor"

Private Room dirancang bukan sekadar buku harian pasif, melainkan **instrumen diagnostik pola perilaku** menggunakan dua lapisan perhitungan murni di kode:

### 3.1 Lapisan 1 — Laporan Kronologis & Perbandingan Periode (`timeline.ts`)

Berjalan pada jendela `7`, `14`, atau `30` hari:

1. **Klasifikasi Harian (`status`):**
   - Jika ada minimal satu `lapse` → hari diberi status `slip` (meski ada log resisted/clean lain).
   - Else jika ada `urge_resisted` → `resisted`.
   - Else jika ada `clean_day` → `clean`.
   - Else → `missing` (**tidak dihitung 0%**, dikecualikan dari penyebut agar metrik jujur).
2. **Occurrence Count (`occurrence_count`):**
   - `clean_day` = `0` kejadian.
   - `urge_resisted` & `lapse` = `occurrence_count` (integer 1–999, log lama default 1).
3. **Rolling 7-Day Slip-Free Rate:**
   $$\text{rollingRate} = \text{round}\left(\frac{100 \times \text{daysWithoutSlip}}{\text{loggedDays}}\right)$$
   - `change` menunjukkan kenaikan/penurunan poin persentase (`pp`) dibandingkan hari sebelumnya.
4. **Perbandingan Antar Periode (`comparison`):**
   - `slipRate = slipEvents / loggedDays`
   - `slipsPerSlipDay = slipEvents / slipDays` (mengukur apakah satu kali slip cenderung _binge_ berulang di hari yang sama!)
   - `relativeChange = round(1000 * (current.slipRate / previous.slipRate - 1)) / 10` (persentase perubahan laju kejadian terhadap periode sebelumnya).
5. **Jarak Antar Slip di Hari yang Sama (`shortestSlipClockGap`):**
   - Jika pengguna mengisi jam lokal opsional (`happened_minute`), sistem menghitung jeda menit terpendek antara dua `lapse` berturut-turut untuk mendeteksi _chaser effect_ / episode beruntun.

---

### 3.2 Lapisan 2 — Model Pemulihan Non-Linear (`model.ts`)

`computeRecoveryState()` memodelkan pemulihan secara realistis (tidak reset ke 0 secara naif karena satu kesalahan):

1. **`effectiveCleanDays` & Cluster Factor (Efek Domino):**
   - Hari bersih/resisted tanpa slip: `+1` hari efektif (maks `targetFullDays`).
   - Saat terjadi `lapse`:
     $$\text{effectiveDays} = \max\left(0,\ \text{effectiveDays} - 1.6 \times \text{clusterFactor}\right)$$
   - Nilai `clusterFactor` berdasarkan jarak hari dari lapse sebelumnya (`gap`):
     - `gap ≤ 3 hari` → **`2.0`** _(bahaya tertinggi: re-akumulasi cepat)_
     - `gap ≤ 7 hari` → **`1.5`**
     - `gap > 7 hari` → **`1.0`** _(slip tunggal terisolasi)_
   - Artinya: **memutus rangkaian slip berdekatan (≤3 hari) jauh lebih berdampak** daripada sekadar mengejar angka streak sempurna.
2. **Skor `burdenPercent` & `clarityPercent`:**
   - Dari `0 → targetReleaseDays` (default 180 hari): beban turun dari `100% → 25%`.
   - Dari `targetReleaseDays → targetFullDays` (default 365 hari): beban turun dari `25% → 0%`.
   - `clarityPercent = 100 - burdenPercent`.
3. **Skor Ilustrasi 4 Wilayah Otak (`regionHealth`):**
   - **NAc (Nucleus Accumbens):** peluruhan ΔFosB cepat pada 6 bulan pertama.
   - **PFC (Prefrontal Cortex):** menguat lewat hari bersih **plus bonus `pfcResistedBonus`** (naik `+0.6` per hari `urge_resisted` tanpa slip, maks `+18`) — artinya **setiap dorongan yang berhasil ditahan benar-benar melatih rem eksekutif**.
   - **Amygdala:** regulasi stres (+4 bonus saat `currentStreak ≥ 14`).
   - **ACC:** monitoring konflik & memori kebiasaan.

_(Catatan transparansi UI: angka pemulihan otak di `model.ts` bersifat model konseptual/internal; tampilan utama Private Room memprioritaskan fakta terukur dari `timeline.ts` — hari tercatat, laju kejadian, dan waktu aktual.)_

---

### 3.3 Bagaimana Data Ini Membantu Keluar dari "Zona Kotor"

Kombinasi kolom `private_room_entries` menjawab **4 pertanyaan akar masalah** secara berurutan:

1. **KAPAN? (`logged_on` + `happened_minute` + `shortestSlipClockGap`)**
   - Temukan jam rawan spesifik (mis. `23:30` atau `06:15` di tempat tidur) dan deteksi apakah satu slip diikuti slip kedua dalam hitungan menit.
   - **Aksi:** pasang _friction_ fisik tepat 15 menit sebelum jam rawan (jauhkan HP, keluar kamar, matikan akses browser).
2. **DALAM KONDISI APA? (`state_tags`: HALT + Emosi)**
   - Identifikasi kombinasi kondisi paling sering muncul saat slip (`anxious`, `bored`, `tired`, `lonely`, `late_night`, `hungry`, `stressed`, `overwhelmed`).
   - **Aksi:** selesaikan kondisi fisik/emosinya dulu (tidur, makan, jalan sebentar) alih-alih mengandalkan _willpower_ kosong.
3. **APA PEMICUNYA? (`cue_trigger`)**
   - Catat pemicu lingkungan konkret (aplikasi tertentu, akun media sosial, ruang sendiri, notifikasi).
   - **Aksi:** hilangkan pemicu di hulu (hapus login browser, unfollow sumber trigger, pakai pemblokir konten pada jam rawan).
4. **APA YANG TERBUKTI BERHASIL? (`strategy` + `urge_resisted` + `intensity`)**
   - Bandingkan strategi pada entri `urge_resisted` (mis. _cold water_, _walked away_, _called someone_) dengan intensitas dorongannya (`1–10`).
   - **Aksi:** ulangi strategi yang terbukti menang saat intensitas tinggi, dan jaga agar **tidak pernah terjadi slip kedua dalam ≤3 hari** (`clusterFactor = 2.0`).
