# Panduan AI agents dan MCP Fyura

Panduan pengguna untuk menghubungkan agent AI lokal ke Fyura Productivity. Untuk kontrak teknis dan bukti pengujian, baca [MCP](mcp.md). Untuk agent yang mengerjakan source aplikasi, ikuti [AGENTS.md](../AGENTS.md).

## Yang tersedia

Settings → **AI agents** menyediakan panduan konfigurasi, cakupan tool, aturan izin yang disarankan, pemisahan akun, dan checklist verifikasi. Tab ini tidak menyimpan konfigurasi client, tidak menerima token, dan tidak menjalankan pemeriksaan koneksi. Label **Not verified** bukan indikator koneksi putus; aplikasi belum dapat mengamati koneksi client.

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
5. Pemilik akun menyiapkan sesi aktif melalui mekanisme privat client. Jangan kirim token ke agent atau menempelkannya ke Settings.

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
        "FYURA_MCP_ORIGIN": "http://localhost:3105"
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

Sediakan variabel sesi lewat secret storage/injeksi environment yang didukung client, atau launcher privat yang tidak mencetaknya. Client harus meneruskan environment itu ke proses MCP. Jika client tidak mendukung mekanisme privat yang memadai, konfigurasi autentikasi belum selesai; jangan menggantinya dengan token dalam config JSON biasa.

Jangan simpan nilai sesi dalam repository, config yang dibagikan, prompt, command line, screenshot, atau log. Tidak ada kolom token pada UI. Jangan berikan database URL, API key buatan, atau user ID sebagai pengganti sesi. Restart proses MCP sesudah mengganti environment.

## Izin dan pemisahan pengguna

Rekomendasi approval merupakan aturan client, bukan scope keamanan baru di server. Kredensial sesi yang sama dapat memakai seluruh operasi yang didukung adapter. Belum ada credential read-only atau pembatasan per-tool yang diterbitkan Fyura.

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

Sesi tidak diperbarui otomatis oleh adapter. Saat sesi habis, pemilik perlu login kembali, mengganti environment privat, lalu restart proses MCP. Untuk disconnect, hentikan proses dan hapus nilai sesi dari lingkungan/secret storage client. Menghapus konfigurasi lokal tidak mencabut sesi akun; kontrol revoke khusus MCP belum tersedia dan perilaku pencabutan sesi akun masih perlu verifikasi terpisah.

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
