# Panduan AI agents dan MCP Fyura

Panduan pengguna untuk menghubungkan agent AI lokal ke Fyura Productivity. Untuk kontrak teknis dan bukti pengujian, baca [MCP](mcp.md). Untuk agent yang mengerjakan source aplikasi, ikuti [AGENTS.md](../AGENTS.md).

## Yang tersedia

Status saat ini: [paired auth lokal](agent-auth.md) sudah diimplementasikan dan diuji dengan actual stdio/DPAPI/native client pada fixture sintetis; produksi belum dirilis/paired dan bukan bukti RLS PostgreSQL nyata. Konfigurasi native produksi tetap hanya dua tool baca. Kegagalan native awal dicatat sebagai riwayat di [MCP](mcp.md#native-client-configuration-14-december-2026). Source canonical ada di root utama, bukan worktree lama.

### Cara pairing baru (setelah migration dan feature flag disetujui pada target)

1. Dari `C:/dev/apps/personal/fyura-productivity`, jalankan `pnpm mcp:pair --origin <origin-terpercaya> --profile codex-orca` untuk Codex atau `--profile agy` untuk AGY. Jangan arahkan tes baru ke production; gunakan aplikasi/database uji yang terpisah.
2. Buka URL publik yang dicetak terminal di browser, login normal, cocokkan fingerprint di Settings > AI agents dan konfirmasi bahwa pairing dimulai sendiri. Read-only adalah pilihan awal; centang write hanya jika memang dibutuhkan.
3. Browser mengirim kode sekali pakai ke callback 127.0.0.1 milik CLI. CLI menukarnya memakai PKCE dan menyimpan credential dengan Windows DPAPI CurrentUser, terpisah per origin/profile. Token tidak ditampilkan, ditempel atau disimpan dalam config plaintext. Tidak ada polling/daemon.
4. Set `FYURA_MCP_PROFILE` ke nama profile yang sama di client dan restart proses MCP tersebut. Global origin produksi tetap HTTPS dan allowlist dua read; pengaktifan write produksi memerlukan keputusan release tersendiri.
5. Setelah initialize/list tools, panggil satu `fyura_describe` lalu read yang relevan. Write hanya berjalan bila credential mengizinkan write, client mengekspos `fyura_change`, dan perubahan/UUID sudah disetujui; server menolak write read-only walau tool diaktifkan di client.

Credential berlaku tujuh hari; revoke satu/semua di Settings atau logout untuk mencabut akses. Penghapusan config lokal tidak mencabut grant server; permintaan yang sudah diterima bisa selesai saat revoke berlangsung. Untuk 401 setelah expiry/revoke, lakukan pairing baru, bukan ekstraksi cookie. Lihat [budget dan release gates](agent-auth.md#free-tier-and-request-budget-acceptance): migration 0014 belum diterapkan dan feature flag default off.

Settings → **AI agents** menyediakan approval pairing, daftar grant dan revoke, panduan konfigurasi, cakupan tool, pemisahan akun, dan checklist verifikasi. Tab tidak menyimpan konfigurasi client atau raw token dan tidak memonitor koneksi client. Label **Not verified** bukan indikator koneksi putus; daftar grant bukan bukti client sedang tersambung.

Alur koneksi:

```text
Client agent lokal → proses MCP stdio → HTTP API Fyura → layanan/repository → PostgreSQL RLS
```

Client menjalankan adapter lokal. Aplikasi Fyura harus berjalan terpisah. Adapter menggunakan API existing dan identitas sesi akun yang diberikan secara privat; adapter tidak mengakses database langsung.

| Tool             | Kegunaan                                                                                                            | Aturan yang disarankan                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `fyura_describe` | Membaca timezone akun dan schema input mutasi                                                                       | Jalankan dahulu; cek timezone sebelum menyusun jadwal                       |
| `fyura_read`     | Membaca proyek, kolom, kartu, jadwal mingguan, kategori, lamaran, dan status lamaran                                | Batasi data yang dibaca sesuai tugas; hasil dapat berisi informasi personal |
| `fyura_change`   | Membuat/mengedit kartu, memindahkan kartu, membuat/mengedit slot mingguan, membuat/mengedit lamaran termasuk status | Minta konfirmasi sebelum setiap write; tunjukkan ID target dan perubahan    |

Adapter tidak menyediakan hapus data, Finance, Notes, Private Room, Gmail, Calendar, atau pencatatan aktivitas aktual. Jadwal mingguan adalah rencana berulang, bukan catatan aktivitas atau pengecualian tanggal tertentu.

## Persiapan

1. Gunakan client MCP lokal yang mendukung menjalankan proses **stdio**. Client yang hanya menerima URL remote belum dapat memakai adapter ini.
2. Siapkan checkout Fyura dengan dependency sesuai lockfile dan versi Node dari `.nvmrc`. Pemulihan dependency memakai `pnpm install --frozen-lockfile`.
3. Jalankan aplikasi Fyura dengan konfigurasi yang telah disetujui. Panduan ini tidak meminta agent membaca `.env.local` atau mengambil kredensial akun.
4. Tentukan origin aplikasi yang dipercaya, misalnya `http://localhost:3105`. Samakan dengan origin `APP_URL` aplikasi. Gunakan HTTPS untuk origin non-loopback; adapter menolak redirect.
5. Gunakan pairing browser dan DPAPI di atas. Legacy environment sesi yang memang sudah diinjeksi secara sah tetap kompatibel; jangan mengambil cookie browser, mengirim token ke agent atau menempelkannya ke Settings.

## Konfigurasi client lokal

Contoh ini menggunakan workspace utama di Windows. Sesuaikan path Node, path checkout, serta origin. Format konfigurasi dapat berbeda antarclient; contoh ini mengikuti bentuk `mcpServers`.

```json
{
  "mcpServers": {
    "fyura-productivity": {
      "command": "C:/dev/tools/node/node.exe",
      "args": [
        "--import",
        "file:///C:/dev/apps/personal/fyura-productivity/node_modules/tsx/dist/loader.mjs",
        "C:/dev/apps/personal/fyura-productivity/src/server/mcp/stdio.ts"
      ],
      "env": {
        "TSX_TSCONFIG_PATH": "C:/dev/apps/personal/fyura-productivity/tsconfig.json",
        "FYURA_MCP_ORIGIN": "https://fyura-productivity.vercel.app",
        "FYURA_MCP_PROFILE": "codex-orca"
      }
    }
  }
}
```

`TSX_TSCONFIG_PATH` memastikan alias source ditemukan saat client berjalan dari direktori lain. Contoh tidak membawa kredensial. Jika client berjalan dengan working directory root proyek dan mewarisi environment privat, entry point yang sama tersedia melalui script `pnpm mcp`.

| Environment                | Isi dan penanganan                                                                                                                    |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `FYURA_MCP_ORIGIN`         | Origin aplikasi yang dipercaya. Default adapter adalah `http://localhost:3000`; ubah bila aplikasi memakai port lain                  |
| `TSX_TSCONFIG_PATH`        | Path absolut `tsconfig.json` proyek untuk contoh di atas                                                                              |
| `FYURA_MCP_SESSION_COOKIE` | Nilai Cookie header sesi akun aktif, termasuk nama cookie dan seluruh chunk bila ada. Berikan hanya melalui environment proses privat |

Untuk mode kompatibilitas lama saja, sesi yang memang sudah tersedia secara sah boleh diwariskan melalui environment privat. Mode pairing baru memakai DPAPI dan `FYURA_MCP_PROFILE`, bukan variabel cookie; jangan mengambil cookie atau mengganti mekanisme privat dengan token plaintext di config. Origin/profile yang berbeda harus dipair secara terpisah.

Jangan simpan nilai sesi dalam repository, config yang dibagikan, prompt, command line, screenshot, atau log. Tidak ada kolom token pada UI. Jangan berikan database URL, API key buatan, atau user ID sebagai pengganti sesi. Restart proses MCP sesudah mengganti environment.

## Izin dan pemisahan pengguna

Paired credential memiliki scope read-only atau read+7 writes yang ditegakkan server; approval client adalah lapisan tambahan. Legacy credential sesi tetap memiliki operasi akun existing. Client tidak bisa menaikkan scope read-only dengan sekadar mengaktifkan tool.

- Mulai dari discovery dan read. Minta persetujuan untuk setiap mutasi, termasuk perubahan status dan pemindahan kartu.
- Cari nama untuk menemukan kandidat, lalu pilih UUID secara eksplisit. Jangan menebak saat ada nama ganda. Pencarian hanya memfilter halaman saat ini; lanjutkan `nextCursor` walau hasil halaman kosong.
- Jalankan profil client, proses MCP, environment privat, dan riwayat percakapan terpisah untuk setiap akun. Jangan memakai satu proses untuk berpindah pengguna.
- Identitas ditetapkan oleh sesi yang diverifikasi API. User ID pada tool bukan cara mengganti akun. Akses pemilik data tetap ditangani API dan RLS existing.
- Gunakan akun uji dan data sintetis yang diizinkan untuk uji write. Jangan memakai data owner sebagai fixture.

## Verifikasi koneksi

1. Restart koneksi MCP di client dan lakukan initialize/list tools. Harus tersedia `fyura_describe`, `fyura_read`, dan `fyura_change`.
2. Panggil `fyura_describe`. Pastikan timezone sesuai akun yang dimaksud. Timezone saja tidak membuktikan identitas pengguna.
3. Panggil `fyura_read` untuk proyek. Bandingkan hasil dan tautan UI secara privat dengan akun yang dimaksud. Respons kosong dapat sah; itu bukan bukti isolasi antaruser.
4. Bila pengujian mutasi diizinkan, gunakan akun uji terpisah. Tampilkan UUID dan input perubahan, minta konfirmasi, lalu baca ulang hasil dan cek melalui UI.
5. Catat keberhasilan di client tanpa menyertakan token atau isi data personal. Settings tetap menampilkan **Not verified** karena belum melakukan probe client.

Contoh instruksi untuk agent:

> Tampilkan timezone dan proyek yang cocok dengan nama Website. Lanjutkan seluruh halaman hasil. Jangan mengubah apa pun sebelum saya memilih UUID dan menyetujui perubahan.

> Untuk proyek dan kolom UUID yang saya pilih, siapkan kartu Draft onboarding. Tampilkan input dan request ID, lalu tunggu konfirmasi sebelum menyimpan.

Untuk jadwal: hari Senin=1 sampai Minggu=7, waktu berupa menit sejak tengah malam, dan `endDayOffset=1` untuk lintas tengah malam. Gunakan timezone akun tanpa konversi implisit. Overlap memberi peringatan dan masih dapat disimpan sesuai UI; tidak ada pengecualian per tanggal.

## Retry, sesi kedaluwarsa, dan disconnect

`fyura_change` memerlukan `requestId`. Dalam proses yang sama, ID dengan input identik memakai satu percobaan; ID yang sama dengan input berbeda ditolak. Ledger hanya berada di memori proses, maksimum 1.000 percobaan. Kegagalan atau hasil tidak pasti tidak dicoba ulang otomatis.

Sesudah timeout, restart, atau berganti client, baca ulang data untuk merekonsiliasi hasil sebelum membuat request ID baru. Jangan berasumsi write gagal hanya karena respons tidak diterima. Mekanisme ini bukan jaminan exactly-once lintasproses.

Paired credential tidak diperbarui otomatis. Saat habis/revoked, lakukan pairing baru dan restart proses MCP; cabut grant di Settings untuk disconnect server-side. Logout mencabut seluruh pairing/grant ketika fitur enabled. Menghapus konfigurasi lokal saja tidak mencabut grant. Penjelasan environment sesi pada tabel lama hanya untuk mode kompatibilitas existing, bukan instruksi mengambil cookie.

## Prompt Bahasa Indonesia dan schema operasi

Contoh di bawah adalah instruksi, bukan hasil akun yang sudah dibaca. Mulai dengan `fyura_describe` setelah autentikasi client tersedia. Tool mengembalikan timezone akun dan JSON Schema input yang berlaku. Native Codex/AGY saat ini hanya mengizinkan describe/read; contoh perubahan hanya untuk menyusun preview sampai pemilik secara terpisah menyetujui pengaktifan write dan perubahan yang spesifik.

### Baca setiap resource yang didukung

`fyura_read` menerima `resource` dan opsional `id` UUID untuk satu record. Untuk daftar: `limit` 1-100 (default 50), `cursor` UUID, serta `search` maksimal 200 karakter. Filter `projectId`, `columnId`, `weekday` 1-7 atau `status` dipakai hanya pada resource yang mendukungnya. Jangan mengirim filter domain lain ke endpoint yang salah. Pencarian memfilter halaman yang sudah dibaca, bukan seluruh database: ikuti `nextCursor` bahkan ketika `items` kosong. Respons membawa UUID dan `uiUrl` halaman modul, bukan tautan record yang dibuat-buat.

| Resource           | Prompt baca tanpa mutasi                                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `projects`         | Tampilkan semua proyek saya dan UUID-nya; ikuti seluruh nextCursor, lalu tunggu saya memilih proyek tanpa mengubahnya.                                                               |
| `project-columns`  | Untuk projectId UUID yang saya pilih, tampilkan kolom sesuai position dan tandai isDone; jangan menyimpulkan selesai dari nama kolom saja.                                           |
| `project-tasks`    | Untuk projectId UUID yang saya pilih, baca seluruh kartu lalu kelompokkan berdasarkan columnId dari kolom yang sudah dibaca; tampilkan tenggat dan archivedAt tanpa mengubah status. |
| `weekly-schedule`  | Tampilkan timezone akun dan seluruh slot Senin weekday 1, urutkan startMinute; jelaskan slot lintas tengah malam memakai endDayOffset dan jangan menambahkan tanggal pengecualian.   |
| `categories`       | Tampilkan kategori aktivitas dan UUID untuk referensi categoryId jadwal; jangan membuat atau mengganti kategori.                                                                     |
| `job-applications` | Cari perusahaan yang saya sebut di seluruh halaman; tampilkan kandidat UUID, role dan status, lalu tunggu pilihan jika namanya sama.                                                 |
| `job-statuses`     | Tampilkan daftar status lamaran beserta outcome dan position untuk memilih nilai status yang sudah ada; jangan membuat status baru.                                                  |

### Input perubahan yang diimplementasikan source

Envelope `fyura_change`: `{requestId, action, input}`. `requestId` string 1-100 karakter, satu ID per maksud perubahan. Semua schema strict: field tidak dikenal, penentuan owner/userId atau target nama tidak diterima sebagai pengganti UUID. Input aktual diambil dari `fyura_describe.operations`, bukan ditebak dari tabel ringkas ini.

| Action               | Bentuk input dan aturan                                                                                                                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `create_card`        | `projectId`, `columnId`, `title`, `position`; opsional `description`, `dueOn`, `archivedAt`.                                                                                                           |
| `update_card`        | `{id, changes}`; patch nonkosong atas field kartu selain projectId, termasuk title, description, columnId, position, dueOn atau archivedAt. Gunakan move_card untuk perpindahan terurut transaksional. |
| `move_card`          | `{projectId, taskId, columnId, beforeId}`; seluruh target UUID; beforeId UUID kartu tujuan atau null untuk akhir kolom.                                                                                |
| `create_slot`        | `weekday`, `title`, `startMinute`, `endMinute`, `timezone`; opsional `endDayOffset` 0/1 dan `categoryId` UUID/null.                                                                                    |
| `update_slot`        | `{id, timezone, changes}`; patch nonkosong atas field slot, tanpa konversi timezone implisit.                                                                                                          |
| `create_application` | Domain lamaran: company, role, status (default/fallback `-`); optional field di bawah. Tidak menerima userId.                                                                                          |
| `update_application` | `{id, changes}`; patch nonkosong field lamaran; perubahan status mengikuti transaksi timeline aplikasi existing.                                                                                       |

Field opsional lamaran: `workArrangement`, `location`, `listingUrl`, `descriptionArchiveUrl`, `cvVersion`, `expectedSalary`, `appliedOn`, `followUpOn`, `recruiterName`, `recruiterContact`, `notes`, `postMortem`, `archivedAt`. Tanggal `dueOn`/`appliedOn`/`followUpOn` berupa `YYYY-MM-DD` atau null sesuai schema. `archivedAt` berupa ISO datetime ber-offset atau null. Link lamaran menolak skema javascript/data/vbscript. Position adalah integer nonnegatif; persyaratan relasi dan kepemilikan tetap diperiksa API.

Slot berulang memakai weekday Senin=1 sampai Minggu=7, startMinute 0-1439 dan endMinute 0-1440. Durasi harus positif dan maksimal 24 jam setelah menghitung endDayOffset. Timezone wajib sama dengan akun; mismatch menghentikan write. Overlap boleh disimpan dengan peringatan, termasuk lintas Minggu-Senin; preview bisa berubah jika client lain menulis bersamaan. Ini template mingguan, bukan aktivitas aktual atau jadwal sekali pada tanggal tertentu.

### Prompt preview untuk tujuh action

- `create_card`: Siapkan kartu baru pada projectId dan columnId UUID yang saya pilih; tampilkan title, position, deskripsi dan requestId, lalu tunggu persetujuan sebelum menyimpan.
- `update_card`: Baca kartu UUID pilihan saya; tampilkan nilai lama dan patch changes yang diminta serta requestId, jangan mengganti field lain.
- `move_card`: Siapkan perpindahan taskId UUID ke columnId UUID, tampilkan projectId dan beforeId UUID/null beserta requestId, lalu tunggu persetujuan.
- `create_slot`: Baca timezone dan seluruh slot yang relevan, siapkan slot belajar yang saya minta, tampilkan weekday, menit, endDayOffset, kategori dan potensi overlap sebelum meminta persetujuan.
- `update_slot`: Baca slot UUID pilihan dan timezone, tampilkan perbandingan waktu lama/baru, perubahan kategori serta risiko overlap, lalu tunggu persetujuan atas requestId tersebut.
- `create_application`: Siapkan lamaran dari data yang saya berikan, tampilkan field yang akan disimpan dan requestId; jangan menyimpulkan tanggal/status yang belum jelas.
- `update_application`: Baca kandidat lamaran dan status yang tersedia, tunggu UUID pilihan saya, lalu tampilkan perubahan status/follow-up dan requestId sebelum menyimpan.

Setelah write yang memang diizinkan, baca ulang hasil dan laporkan fakta tersimpan. Dalam proses yang sama requestId/input identik memakai hasil percobaan yang sama; input berbeda dengan ID sama ditolak. Ledger hanya memori, maksimal 1.000 percobaan, bukan exactly-once lintasrestart/client. Saat timeout atau hasil tidak pasti, jangan mengganti requestId dan mengulang otomatis: rekonsiliasi melalui read dahulu. Tidak ada jaminan optimistic concurrency baru pada patch biasa.

### Di luar kemampuan adapter

Tidak tersedia: create/update/delete proyek, create/update/delete kolom atau kategori/status master, hapus kartu/slot/lamaran, checklist/label kartu, Notes, Finance, Job Sheets sync langsung, Gmail, Calendar, Private Room, dashboard, atau pencatatan aktivitas aktual. Membaca proyek/kolom/status tidak berarti bisa mengelolanya. Pengarsipan melalui archivedAt pada patch yang didukung bukan operasi delete. Browser/API manual pada pekerjaan sebelumnya bukan bukti bahwa MCP memiliki fitur tersebut. Jangan menjanjikan perubahan database otomatis tersinkron ke Google secara real-time; Job Sheets adalah integrasi aplikasi terpisah.

## Troubleshooting

| Gejala                                        | Langkah pemeriksaan                                                                                              |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Proses gagal startup                          | Pastikan Node/path dependency benar, origin valid, dan environment sesi privat diteruskan; jangan cetak nilainya |
| Initialize berhasil tetapi API gagal          | Pastikan aplikasi berjalan dan origin/port sesuai konfigurasi aplikasi                                           |
| `UNAUTHORIZED` / HTTP 401                     | Periksa expiry/validitas sesi secara privat, login ulang bila perlu, lalu restart MCP                            |
| `FORBIDDEN` / HTTP 403                        | Periksa izin akun/allowlist dan konfigurasi origin aplikasi; jangan mencoba bypass                               |
| `NOT_FOUND` / HTTP 404                        | Baca ulang target dengan akun yang benar; jangan menebak UUID pengganti                                          |
| `RATE_LIMITED` / HTTP 429                     | Hentikan panggilan beruntun dan tunggu; rekonsiliasi hasil mutasi sebelum request ID baru                        |
| `VALIDATION_FAILED` atau timezone tidak cocok | Baca schema terbaru melalui `fyura_describe`, cek UUID dan input                                                 |
| `REQUEST_UNCERTAIN` / timeout                 | Baca ulang data untuk memeriksa apakah perubahan sudah tersimpan sebelum mencoba mutasi baru                     |
| Client meminta URL MCP remote                 | Belum didukung; origin aplikasi adalah HTTP API Fyura, bukan endpoint MCP                                        |

## Batas verifikasi saat ini

Integrasi Google Sheets pada Job Tracker terpisah dari koneksi MCP stdio: aktifkan lewat panel Google Sheets di `/jobs`, lalu Link Job Sheets dan Sync now. OAuth Google memakai penyimpanan token terenkripsi existing; tidak membutuhkan Cookie header MCP pada UI. Perubahan lewat tool MCP/API masuk database dan ikut diperbandingkan pada sync berikutnya; agent tidak boleh menjanjikan penulisan Sheets langsung atau real-time. Lihat [panduan sync dan tabel adaptif](job-sheets-and-adaptive-tables.md) untuk cooldown, konflik, tiga tab yang diizinkan dan receipt terbaru. Bukti 140 tes di bawah adalah checkpoint MCP sebelumnya, bukan angka terbaru seluruh aplikasi.

Checkpoint lokal 13 Desember 2026: 140 tes/36 file, typecheck, lint, dan build produksi terisolasi lulus. Lint memiliki tiga warning existing. Tes MCP mencakup child stdio nyata dengan kredensial sintetis dan respons HTTP sintetis; ini tidak membuktikan login akun nyata atau isolasi database dua akun. Browser memverifikasi Settings desktop dan 390 px tanpa input token.

Koneksi client dengan sesi nyata, E2E PostgreSQL/NextAuth dua akun, dan beberapa pemeriksaan rilis masih terbuka. Audit batch sumber mencatat advisori existing pada jalur Sentry; belum ada audit baru pada batch dokumentasi ini. Bukti dan tindak lanjut berada di [progres](progres.md).

Integrasi remote membutuhkan transport, autentikasi, serta lifecycle kredensial tersendiri. Adapter stdio saat ini tidak membuka port, menyediakan endpoint Streamable HTTP, atau menerbitkan OAuth/API key untuk agent.
