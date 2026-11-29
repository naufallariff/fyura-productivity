# Fyura - Design System & Interface Specification

**Status:** hero vivid dipertahankan; area kerja diseimbangkan dengan neutral, frosted glass, dan pasangan teks-permukaan yang mandiri.  
**Revisi:** 29 November 2026.

**Cakupan:** foundation, login, settings, profile, Daily Tracker, Weekly Scheduler, Project Tracker, Job Tracker, dan Dashboard yang dibangun terakhir.

## Navigasi dokumen

- [Tujuan dan sumber](#1-tujuan-dan-sumber-kebenaran), [prinsip](#2-prinsip-desain), dan [adaptasi Apple](#3-adaptasi-kerangka-apple)
- [Palet terpadu](#4-sistem-warna-terpadu) dan [tipografi](#5-tipografi)
- [Layout responsif](#6-grid-density-dan-responsivitas) dan [material](#7-bentuk-material-dan-pencahayaan)
- [Komponen](#8-inventaris-komponen-dan-interaksi) dan [komposisi halaman](#9-komposisi-halaman)
- [Motion](#10-gerak-dan-feedback) dan [aksesibilitas](#11-aksesibilitas-dan-visualisasi-data)
- [Batas teknis](#12-implementasi-performa-dan-keamanan), [status implementasi](#13-status-implementasi-dan-langkah-penyesuaian), dan [penerimaan](#14-kriteria-penerimaan)
- [Catatan implementasi frontend dan verifikasi](#15-frontend-implementation-record)

## 1. Tujuan dan sumber kebenaran

Fyura adalah workspace personal yang tenang, ekspresif, dan efisien untuk dipakai setiap hari. Desktop memakai ruang layar secara penuh dengan kepadatan seimbang. Keindahan datang dari hierarki, kombinasi warna vivid, kedalaman material, dan gerak yang terarah.

Dokumen ini menjadi satu spesifikasi visual utama. PRD tetap menentukan perilaku dan cakupan produk; persona menyimpan preferensi pemilik; catatan implementasi mencatat keadaan kode. Jangan memperbanyak spesifikasi warna dan komponen yang saling bersaing.

| Sumber                                                              | Tanggung jawab                                                                            |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Permintaan pemilik terbaru                                          | Hero vivid yang disukai, lebih banyak neutral/glass, dark mode seimbang                   |
| [Referensi palet](../../ui-references/pallate-ref/pallate-ref.jpeg) | Sumber warna background dan material; vivid menjadi penekanan terpilih                    |
| Dokumen Apple yang diberikan pemilik                                | Kerangka hierarki, komposisi, tipografi, material, dan presentasi yang diadaptasi di sini |
| FigCraft                                                            | Referensi kasar untuk konteks; bukan acuan layout atau batas kreativitas                  |
| [PRD](../product-requirement-document.md)                           | Perilaku, data, lingkup, dan urutan pembangunan                                           |
| [Persona](../product-persona.md)                                    | Preferensi dan alasan pemilihan arah visual                                               |

Dokumen Apple yang diberikan adalah referensi gaya, bukan hasil verifikasi situs atau spesifikasi resmi Apple/iPhone 18 Pro Max. Produk, aset, klaim pemasaran, dan pola pembeliannya tidak menjadi kebutuhan Fyura. Referensi FigCraft foundation yang sudah diperiksa pada batch sebelumnya: 202/3895 (tokens), 5915/5120 (components), 27873/28006 (shell), 1436 (login), 27844 (profile), dan 28093 (settings). Bukti tersebut berasal dari inspeksi sebelumnya; dokumen ini tidak mengklaim inspeksi FigCraft baru.

Persetujuan visual terbaru: hero "Make room. For all of you." menjadi arah kreatif yang dipilih pemilik. FigCraft hanya referensi kasar; tidak boleh membatasi eksplorasi atau menggantikan komposisi yang sudah disukai. Variasi ringkas "Big plans. Small steps." memperluas bahasa visual yang sama di studio, bukan menambah fitur atau metrics. Hierarki tetap mendahulukan area kerja yang tenang.

## 2. Prinsip desain

1. **Satu identitas, banyak warna.** Aqua, biru, violet, pink, lime, dan orange hadir bersama pada permukaan, brand, dan detail; netral menjadi penyeimbang. Tidak ada pemilih tema Ocean/Violet/Rose/Sage atau halaman yang berubah menjadi satu warna dominan pilihan pengguna.
2. **Luas dan berguna.** Ruang desktop menampilkan lebih banyak konteks dan aktivitas. Hindari konten sempit di tengah dengan margin besar.
3. **Ekspresif dengan ruang bernapas.** Hero dan tindakan penting boleh vivid; area baca dan pengaturan didominasi neutral/glass. Jangan mengubah setiap panel menjadi bidang jenuh.
4. **Konten memimpin.** Warna dan gerak mendukung informasi. Data penting tetap mudah dibaca pada seluruh material dan mode.
5. **Konsisten tetapi tidak monoton.** Satu sistem kontrol dan navigasi; variasi komposisi mengikuti kebutuhan tiap modul.
6. **Jujur pada perilaku.** Visual tidak menambahkan status, skor, data, atau interaksi yang belum disepakati.

## 3. Adaptasi kerangka Apple

| Kerangka referensi                                 | Adaptasi untuk Fyura                                                             |
| -------------------------------------------------- | -------------------------------------------------------------------------------- |
| Panggung produk gelap dan dominan media            | Canvas netral dengan kartu vivid dan panel gelap; dark mode sebagai pasangan     |
| Judul besar dan hierarki terkontrol                | Display ekspresif untuk login; judul ringkas pada workspace                      |
| Navigasi utility dan navigasi lokal                | Sidebar modular dan navbar dengan konteks serta tindakan                         |
| Foto perangkat dan crop detail hardware            | Preview UI yang nyata, logo SVG, dan ilustrasi abstrak seperlunya                |
| Purchase pill, pricing capsule, announcement strip | Tindakan masuk/simpan/tambah, konteks akun, dan banner status yang relevan       |
| Feature tiles dan comparison panels                | Panel ringkasan, timeline, agenda, board, dan detail modul                       |
| Sudut lebar dan pemisahan material halus           | Radius konsisten, keyline, bayangan lembut, dan glass terbatas                   |
| Narasi panjang dengan ruang kosong besar           | Komposisi efisien untuk pekerjaan berulang dan informasi yang saling berhubungan |

Pertahankan ketelitian presentasi dan kesinambungan gerak. Hindari hero berukuran layar penuh pada setiap modul, warna purchase blue sebagai identitas, foto iPhone, slogan hardware, atau efek sinematik yang menghambat penggunaan.

## 4. Sistem warna terpadu

### 4.1 Arahan dan asal warna

Koreksi pemilik terbaru: pertahankan hero, tipografi, dan komposisi vivid yang disukai, lalu pulihkan neutral, clear/frosted glass, serta keseimbangan dark mode. Gambar palet menjadi sumber langsung untuk background: aqua `#C7F3F6`, lavender `#B8AEE3`, pink `#FADCFE`, dengan keluarga biru/periwinkle dan ivory sebagai penghubung. Warna vivid berikut adalah rancangan aksen Fyura, bukan hasil sampling atau token resmi Apple. Lime kuning-kehijauan dan merah-ke-pink secara eksplisit disukai; keduanya tetap hadir. Orange opsional dan tidak wajib memenuhi setiap layar.

[Apple Fitness+](https://www.apple.com/id/apple-fitness-plus/) menjadi referensi utama untuk energi visual. Gambar resmi [Plans](https://www.apple.com/v/apple-fitness-plus/ac/images/overview/custom_plans__c1z28bmt5ziq_large.jpg) memperlihatkan panel berwarna di atas struktur gelap; [contoh metrik latihan](https://www.apple.com/v/apple-fitness-plus/ac/images/overview/super_charge_watch__f76ztbcco2a2_large.jpg) memperlihatkan aksen jenuh untuk informasi. Ini observasi referensi; pemetaan warna dan komponen berikut adalah interpretasi untuk Fyura. Jangan menyalin ring aktivitas, skor kesehatan, atau aset latihannya sebagai fitur produktivitas.

| Primitive | Nilai aktif | Fungsi dalam satu komposisi                                      |
| --------- | ----------- | ---------------------------------------------------------------- |
| Aqua      | `#06D6C6`   | Panel aktif dan akses, detail headline, kartu hari               |
| Blue      | `#185BE8`   | Panel backdrop dan informasi, kedalaman visual                   |
| Violet    | `#6842F5`   | Identitas profile, komposisi studio, panel tindakan              |
| Pink      | `#C51B62`   | Panel material dan energi pendamping                             |
| Lime      | `#C6F32F`   | Primary action, brand tile, seleksi navigasi, panel ringkas      |
| Orange    | `#FF853C`   | Panel transisi dan aksen hangat yang menyeimbangkan warna dingin |

Tidak ada pemilih tema per warna. Warna tidak dikunci permanen menjadi identitas satu modul. Gunakan beberapa keluarga warna bersama, dengan peran dan prioritas yang bisa dijelaskan.

### 4.2 Rasio dan komposisi

Di luar hero, jadikan sekitar **65-80% area kerja sebagai neutral/glass**, dan sekitar **20-35% sebagai penekanan berwarna**. Angka ini panduan, bukan kuota piksel. Hero yang disukai pemilik adalah pengecualian ekspresif: komposisi dan tipografinya dipertahankan. Kartu tidak harus selalu putih; permukaan navy, frost terang/gelap, dan tint terukur memberikan variasi tanpa membanjiri pandangan.

Pilihan mode, backdrop, typography, shortcut dan Motion & readability memakai permukaan neutral/frost. Warna muncul pada ikon, indikator, preview, dan beberapa komponen terpilih. Kartu akun ink, identitas violet, serta specimen material berwarna tetap boleh memberi kontras. Tidak ada kewajiban mewarnai panel menurut nama modul.

### 4.3 Token semantik dan foreground

| Peran                      | Light                    | Dark                  |
| -------------------------- | ------------------------ | --------------------- |
| Canvas                     | `#F1F3FC`                | `#101522`             |
| Neutral surface            | `rgba(251,252,255,0.78)` | `rgba(31,39,59,0.84)` |
| Neutral supporting surface | `#E8EDF7`                | `#2C3650`             |
| Primary text               | `#17191F`                | `#F7F8F3`             |
| Secondary text             | `#50565F`                | `#BEC2CA`             |
| Primary action             | Lime `#C6F32F`           | Lime `#C6F32F`        |
| On primary action          | `#172006`                | `#172006`             |

Ink surfaces use `#1B1D22`, primary text `#F7F8F3`, secondary text `#C9CDD4`. Blue/violet panels use white primary text and `#F0EDFF` secondary text. Aqua, lime, and orange use dark text. Deep pink uses white `#FFFFFF` primary text and `#FFEBF3` supporting text on `#C51B62`. Never place dark typography on that deep-pink fill. Input and selection surfaces within colored panels receive coordinated local values; do not inherit neutral page colors blindly.

Focus uses a visible 3px ring with offset; lime on ink, white on blue/violet, dark on aqua/pink/lime. Required input boundaries use a dedicated control-border token. Decorative hairlines do not substitute for an accessible input boundary. States such as error/success also need words/icons; brand pink is not intrinsically an error and lime is not intrinsically completion.

### 4.4 Light, dark, background, dan personalisasi

Light remains the default. Dark uses navy neutral surfaces, aqua/lavender/pink ambient light, a visible rim, and deliberate layer separation. It is not the light layout placed over flat black. Colored elements retain their approved identity while neutral panels adapt their material and foreground together. System follows device mode. There are no Ocean/Violet/Rose/Sage UI choices. Legacy `themeBundle` values remain API/database compatibility only and do not select CSS or root attributes.

Use gradients only in the backdrop or contained brand compositions; solid fields lead the interface. No rainbow text, glow around every card, ongoing gradient animation, or neon fog over forms. The studio uses abstract orbit geometry as decoration, with no claimed completion percentage or user metric.

Background presets and custom tint affect the canvas behind panels; they do not recolor every card. Typography, density, reduced motion and reduced transparency remain independent. The canvas uses static radial light from the reference palette, with deeper aqua/violet/rose derivatives in dark mode. There is no permanent ambient animation. Reduced transparency preserves solid color and hierarchy.

### 4.5 Kontrak warna teks dan permukaan bersarang

Setiap permukaan memiliki foreground dan background sebagai satu pasangan. Warna teks tidak boleh diwariskan tanpa evaluasi dari kartu induk ke input, menu, keycap, badge atau catatan di dalamnya. **Teks gelap pada permukaan gelap dilarang; teks terang pada permukaan terang juga dilarang.** Ini berlaku pada seluruh states dan kedua mode, bukan hanya judul panel.

- Neutral panel menentukan sendiri `--neutral-ink`, `--neutral-muted` dan `--neutral-surface`.
- Input/menu memakai pasangan `--field-bg` / `--field-ink`, bukan `--ink` dari panel berwarna.
- Keycap memakai `--key-bg` / `--key-ink`; selected row dan hover mempunyai pasangan sendiri.
- Light: input `#F8FAFF` dengan teks `#20263C`; keycap `#EDF1FA` dengan teks `#273451`.
- Dark: input `#222E46` dengan teks `#F0F4FF`; keycap `#34415E` dengan teks `#F0F4FF`.
- Helper text tetap terbaca: `#57627C` pada field terang, `#BAC6DF` pada field gelap. Disabled boleh lebih redup, tetapi bukan wadah informasi penting.

Periksa hasil komposit translucent di atas background sebenarnya. Uji title, body, helper, placeholder, selected value, popup option, hover, focus, disabled, error, dan keycap. Kelulusan kontras headline tidak membuktikan seluruh kartu benar.

## 5. Tipografi

Gunakan Inter variable yang sudah di-host lokal. Opsi System mengikuti font platform, termasuk font sistem Apple bila tersedia. Jangan mengunduh atau mendistribusikan SF Pro tanpa dasar lisensi. Hindari dependensi font jarak jauh untuk render pertama.

| Peran                  | Ukuran dasar             | Weight  | Line height | Tracking   |
| ---------------------- | ------------------------ | ------- | ----------- | ---------- |
| Display login          | `clamp(36px, 4vw, 64px)` | 600     | 1.08        | `-0.035em` |
| Judul halaman          | 28-32px                  | 600     | 1.18        | `-0.025em` |
| Judul panel            | 18-20px                  | 600     | 1.3         | `-0.015em` |
| Angka ringkasan        | 28-36px                  | 600     | 1.15        | `-0.025em` |
| Isi utama              | 16px                     | 400     | 1.5         | normal     |
| Label/kontrol/navigasi | 14px                     | 500     | 1.4         | normal     |
| Metadata padat         | 13px                     | 400-500 | 1.45        | normal     |
| Caption pendek         | 12px                     | 400-500 | 1.5         | normal     |

Gunakan `rem` untuk skala yang mengikuti preferensi. Konten panjang memakai lebar baca sekitar 60-75 karakter di dalam layout full width. Angka waktu/metrics memakai tabular numerals. Judul membungkus secara alami; jangan memotong informasi penting tanpa jalur melihat nilai lengkap. Ukuran caption tidak dipakai untuk teks pekerjaan utama. Zoom 200% tetap dapat digunakan.

## 6. Grid, density, dan responsivitas

Desktop memakai lebar viewport, tanpa `max-width` global yang mempersempit workspace. Gutter luar default 12px; boleh 8px pada layar sempit. Sidebar default 244px dan collapsed 76px. Navbar minimal 56px dengan kontrol yang tetap mempunyai target sentuh 44px.

Spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 48px. Gap panel 12-16px, padding panel 20-24px; compact memakai gap 12px dan padding 16px. Density tidak boleh mengecilkan target interaksi atau menghilangkan label yang diperlukan.

| Rentang        | Perilaku                                                                           |
| -------------- | ---------------------------------------------------------------------------------- |
| Di bawah 620px | Satu kolom; tindakan sekunder dalam disclosure; kontrol form tidak berdesakan      |
| 620-819px      | Satu/dua kolom sesuai konten; sidebar berupa drawer modal                          |
| 820-1099px     | Sidebar dapat dipadatkan; prioritaskan panel utama dan keterbacaan                 |
| 1100-1799px    | Sidebar penuh; dua kolom settings; layout modul mengikuti kepentingan informasi    |
| Mulai 1800px   | Kolom tambahan bila berguna; manfaatkan ruang untuk konteks, bukan membesarkan gap |

Jangan menetapkan jumlah slot aktivitas dari grid visual. Agenda tidak dibatasi sepuluh kegiatan. Scroll horizontal hanya di area yang memang memerlukannya, seperti board Kanban atau tabel Job Tracker; jangan menyebabkan seluruh halaman melebar. Berikan label area dan akses keyboard. Weekly Scheduler tetap memakai presentasi non-tabel yang dapat menampung agenda panjang.

## 7. Bentuk, material, dan pencahayaan

| Elemen                   | Spesifikasi awal                                |
| ------------------------ | ----------------------------------------------- |
| Control                  | Radius 12-14px; tinggi minimal 44px             |
| Panel                    | Radius 22-24px                                  |
| Shell/dialog/media utama | Radius 28px                                     |
| Badge                    | Radius pill bila membantu pemindaian            |
| Keyline                  | 1px, halus, dipisahkan dari outline interaksi   |
| Glass navigasi light     | Putih 62% pada shell, panel neutral sekitar 78% |
| Glass navigasi dark      | Navy 68% pada shell, panel neutral sekitar 84%  |
| Bayangan panel light     | `0 4px 20px rgba(72,82,154,0.06)`               |
| Bayangan overlay light   | `0 20px 60px rgba(32,36,59,0.16)`               |

Clear/frosted glass adalah bagian identitas. Sidebar/navbar memakai fill transparan dan blur sekitar 22px dengan saturasi 135%; panel neutral memakai fill lebih tertutup dan blur sekitar 12px. Dropdown memakai blur sekitar 18px. Input tetap solid untuk keterbacaan. Hindari blur berlapis pada child panel dan jangan menaikkan opacity semua permukaan sampai glass hilang. Bayangan gelap lebih netral dan tidak menggantikan pemisahan tonal. Rim light boleh 1px dengan opacity kecil; tidak ada efek logam, bevel tebal, atau glow yang mengurangi kontras.

Reduced transparency mengubah glass menjadi permukaan opaque tanpa mengubah hierarki. Material tetap layak ketika `backdrop-filter` tidak tersedia. Dekorasi tidak menerima pointer dan tidak muncul sebagai konten screen reader.

## 8. Inventaris komponen dan interaksi

| Komponen        | Kontrak desain                                                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Logo            | Simbol brand abstrak tiga kelopak/arus, bukan huruf atau monogram; SVG tunggal untuk aplikasi dan favicon; terbaca pada ukuran kecil |
| Sidebar         | Kelompok modul, state aktif jelas, collapse, account dock; coming soon tidak menyerupai fitur aktif                                  |
| Navbar          | Breadcrumb/konteks di kiri, pencarian dan akun di kanan; tindakan esensial tetap terjangkau                                          |
| Button          | Primary solid, secondary tonal/outline, tertiary ringan, destructive semantik; tidak memakai warna sebagai satu-satunya pembeda      |
| Field/select    | Label tetap terlihat, helper opsional, error dekat field; satu pola select konsisten                                                 |
| Checkbox/switch | Checkbox untuk pilihan/penyelesaian; switch untuk preferensi yang berlaku langsung; seluruh area label dapat diaktifkan              |
| Card/panel      | Header, isi, dan tindakan jelas; variasi material terikat peran, bukan dekorasi acak                                                 |
| Dialog/drawer   | Fokus masuk dan kembali dengan benar, keyboard terkurung saat modal, Escape menutup jika aman                                        |
| Search          | Satu pola command dialog; Ctrl/Cmd+K hanya jika bekerja; scope hasil dijelaskan                                                      |
| Badge/status    | Teks/ikon bermakna; warna membantu, bukan menjadi satu-satunya informasi                                                             |
| Feedback        | Loading terlokalisasi, success singkat, error dapat ditindaklanjuti, offline jujur                                                   |

Setiap kontrol mempunyai default, hover, pressed, focus-visible, disabled, dan pending bila relevan. Pending mencegah submit ganda dan tetap menjelaskan prosesnya. Save yang gagal mempertahankan input. Tooltip bukan satu-satunya tempat label atau instruksi penting. Perubahan belum tersimpan harus terlihat; jangan mengklaim autosave pada alur dengan tombol Save.

### 8.1 Shared input, select, dan dropdown

Seluruh halaman memakai `Input`, `Field`, dan `Select` dari `src/components/ui`. Tidak membuat versi dropdown per halaman. Input dan select mempunyai tinggi 46px, radius 12-14px, padding horizontal 14px, ukuran teks 14px, line height 1.4, serta batas yang terbaca. Isi dan chevron sejajar tengah secara vertikal; chevron tidak menutupi teks. Nilai panjang dipotong pada trigger, tetapi label lengkap tersedia dalam menu.

`Select` menerima `options`, `value`/`defaultValue`, dan `onValueChange`. Popup menggunakan native top-layer popover agar tidak terpotong overflow atau tertimpa glass. Lebar mengikuti trigger, dengan inset viewport minimal 12px; dapat membuka ke atas jika ruang bawah pendek. Tinggi maksimal sekitar 288px dengan scroll internal. Radius menu 16px, padding 6px, dan row minimal 44px. Selected ditandai checkmark serta weight; active diberi fill dan outline yang terbaca, bukan warna saja.

Keyboard: Enter/Space atau arrow membuka, Arrow Up/Down bergerak melewati opsi disabled, Home/End menuju opsi pertama/terakhir yang aktif, pengetikan melakukan prefix search, Enter memilih, Escape menutup tanpa mengubah pilihan, Tab menutup lalu bergerak normal. Fokus tetap di combobox; active descendant menunjuk opsi aktif. Klik di luar menutup. Browser tanpa Popover API dan render sebelum enhancement menggunakan native select dengan token yang sama. Validasi data tetap milik form/module, bukan menu.

Field mempunyai label permanen, helper dan error dengan ID yang dihubungkan melalui `aria-describedby`. Error juga menetapkan `aria-invalid`. Default, hover, focus-visible, selected, disabled, pending, invalid dan read-only harus jelas. Native form APIs tetap dipakai untuk input; jangan menjadikan placeholder sebagai pengganti label.

### 8.2 Alignment dan ritme form

- Grid field sejajar dari atas, label berada di baris pertama, jarak label-control 8px.
- Tinggi kontrol konsisten 46px; helper/error berada di bawah dan tidak menggeser kontrol tetangga ke tengah.
- Teks, chevron dan trailing icon menggunakan satu baseline visual; jarak ikon minimal 12px dari isi.
- Form satu kolom pada mobile. Dua kolom hanya bila label dan nilai tetap muat; panjang teks tidak ditangani dengan memperkecil font.
- Tombol row dan toggle sejajar vertikal; seluruh label switch menjadi target interaksi. Sticky actions tidak boleh menutupi kontrol yang sedang fokus.

## 9. Komposisi halaman

### Login

Gunakan komposisi dua area pada desktop: brand/pernyataan singkat dengan komposisi kartu vivid di kiri, panel login terbaca di kanan. Mobile mengutamakan identitas, penjelasan singkat, dan tombol Google. Ukuran hero mendukung masuk ke aplikasi, tidak mendorong form keluar viewport tanpa alasan. Pakai alur Google/allowlist yang ada; jangan menambah form password atau demo account.

### Settings dan profile

Settings mengelompokkan appearance, comfort/accessibility, dan shortcut. Preview langsung dibedakan dari Save/Reset. Tampilkan satu kombinasi palet Fyura; hapus rancangan color-bundle picker. Profile memakai identitas/initials, data akun aktual, nama dan timezone yang dapat diedit, serta email read-only. Hindari uploader atau pengaturan akun yang belum mempunyai kontrak backend.

### Daily Tracker dan Weekly Scheduler

Time-block entry dan riwayat aktual menjadi sumber pencatatan. Time blocks mempunyai rentang waktu dan **tidak mempunyai status aktivitas**. Agenda adalah preview jadwal mingguan dengan checkbox lokal; timer adalah widget lokal. Keduanya reset mingguan dan tidak menentukan kejadian nyata atau metrics. Notes history hanya kartu coming soon. Weekly Scheduler menampilkan entri dengan waktunya masing-masing tanpa slot tetap atau batas kegiatan harian.

### Project Tracker dan Job Tracker

Project Tracker memakai board/kolom/tugas dan detail yang dapat dibaca; status tugas berasal dari kolom. Drag-and-drop mempunyai alternatif keyboard/menu. Job Tracker mendukung pemindaian record saat ini dan timeline per aplikasi sesuai API; jangan mengarang vocabulary status atau histori. Preview pipeline dan warna data selalu dilengkapi label. Pola tabel/board mengikuti referensi modul dan kebutuhan yang disepakati.

### Dashboard dan area deferred

Dashboard dibangun setelah sumber metrics siap. Komposisi widget dapat diatur dalam grid, dengan ukuran minimum sesuai isi. Jangan memasukkan metrics timer/checklist, skor produktivitas tanpa definisi, atau data contoh yang menyerupai data aktual. Finance, Notes/Learning, Private Room, Gmail, dan Calendar tetap coming soon tanpa interaksi palsu.

## 10. Gerak dan feedback

| Kebutuhan               | Durasi panduan | Perilaku                                                         |
| ----------------------- | -------------- | ---------------------------------------------------------------- |
| Hover/pressed           | 100-140ms      | Warna, opacity, atau pergeseran maksimal sekitar 1px             |
| Seleksi/perubahan state | 160-200ms      | Transisi lokal yang tidak menggeser konten mendadak              |
| Dialog/drawer           | 200-260ms      | Opacity dan transform ringan dengan kesinambungan arah           |
| Pergantian mode         | 180-240ms      | Fade singkat; fallback langsung bila API transisi tidak tersedia |

Gunakan easing tenang seperti `cubic-bezier(0.2, 0.8, 0.2, 1)`. Hindari `transition: all`, animasi layout/blur berkelanjutan, parallax yang wajib diikuti, autoplay dekoratif, dan scroll hijacking. Reduced motion menghapus gerak nonesensial; informasi akhir tetap tersedia. Auto-hide navbar tidak boleh menyembunyikan fokus atau menghilangkan akses tindakan penting.

## 11. Aksesibilitas dan visualisasi data

Target kualitas adalah WCAG 2.2 AA; ini target penerimaan, bukan klaim audit selesai. Teks normal minimal 4.5:1, teks besar minimal 3:1, dan indikator interaksi penting minimal 3:1. Primary control memakai target 44 x 44px dengan jarak memadai. Semua alur utama dapat dipakai dengan keyboard; fokus terlihat dan tidak tertutup sticky header.

Pemeriksaan sRGB pada bidang solid dilakukan terhadap token aktif: teks gelap pada aqua sekitar 9.56:1, lime 13.58:1, orange 7.26:1; putih pada deep pink 5.66:1 (supporting text `#FFEBF3` sekitar 4.97:1); putih pada violet 5.70:1 dan blue 5.67:1. Hasil ini memeriksa pasangan solid, bukan seluruh komposit glass, batas kontrol, atau aksesibilitas halaman. Ukur kembali hasil render dan states yang sesungguhnya.

Chart memakai biru/periwinkle/lavender/aqua/pink sebagai satu rangkaian, dengan label, legenda, tooltip yang dapat diakses, serta pembeda bentuk/pola bila diperlukan. Jangan mengandalkan hue berdekatan untuk membedakan seri tanpa bantuan. Gambar informatif mempunyai alt; dekorasi diabaikan assistive technology. Error/status penting diumumkan tanpa mencuri fokus secara acak.

## 12. Implementasi, performa, dan keamanan

Gunakan semantic tokens bersama dengan lapisan primitive -> semantic -> component. Simpan warna sumber di satu tempat. Mode mengubah peran permukaan/teks, bukan memilih keluarga warna yang berbeda. CSS responsif mengatur komposisi; komponen domain mempertahankan kepemilikan perilaku.

Pertahankan font lokal, SVG/CSS ringan, code splitting untuk overlay besar, dan ruang layout yang disediakan untuk media. Render server memuat preferensi terverifikasi; hindari flash mode yang salah. Ukur sebelum menambah caching atau abstraksi. Jangan menambah dependensi animasi hanya untuk transisi sederhana.

UI tidak melewati autentikasi atau ownership. Nilai background divalidasi; cookie appearance tidak berisi token, identitas, atau data sensitif. Gunakan CSP nonce dan HTTP boundary yang ada. Perubahan schema melalui migrasi Drizzle append-only. Jangan membaca atau mengubah `.env.local` untuk pekerjaan desain.

## 13. Status implementasi dan langkah penyesuaian

Foundation mempertahankan hero vivid, login ink dengan kartu aqua/pink/lime, profile violet, dan navigasi lime. Panel kerja utama memakai neutral/frost yang berubah bersama mode; shortcut dan comfort tidak lagi berupa bidang lime/aqua jenuh. `Panel` memiliki prop `tone` untuk peran permukaan; token lokal menjamin kontrak teks dan kontrol. File `src/styles/surfaces.css` memiliki batas tone; `src/styles/controls.css` mengatur shared control, keycap, inset dan neutral surface. `src/components/ui/select.tsx` memiliki satu implementasi dropdown.

Field `themeBundle` tetap tersimpan dan diterima API untuk kompatibilitas, tetapi tidak memengaruhi CSS atau atribut root. Tidak ada migrasi database pada revisi ini. Penghapusan field, jika diperlukan kemudian, harus melalui migrasi append-only. Foundation tidak membangun Dashboard atau metrics baru.

## 14. Kriteria penerimaan

- Satu palet vivid digunakan bersama; tidak ada tema terpisah per warna atau color-bundle picker.
- Hero tetap ekspresif; area kerja memperoleh ruang neutral/glass, dan background mengikuti referensi palet.
- Desktop full width dengan gutter kecil dan informasi berguna; tidak ada pembatas lebar global.
- Mode light/dark/system, custom background, density, dan skala font tetap terbaca dan konsisten.
- Login, shell, form, dialog, search, dan feedback mempunyai state lengkap dan akses keyboard.
- Periksa viewport 375, 768, 1024, 1440, dan 1920px, zoom 200%, teks panjang, reduced motion, dan reduced transparency.
- Verifikasi halaman dengan data kosong, loading, gagal, berhasil, offline, dan coming soon; jangan membuat kontrol palsu.
- Periksa kontras teks pada setiap permukaan bersarang, khususnya shortcut keycap, comfort note, input dan menu; bukan hanya kartu luar. Verifikasi glass/gradien pada hasil render.
- Data time block, agenda, timer, board, dan application events tetap mengikuti PRD.
- Laporkan perbedaan antara spesifikasi, implementasi, dan pemeriksaan yang benar-benar dijalankan.

## 15. Frontend implementation record

This section records the current vivid foundation and verification limits. Palette changes have been implemented; public studio and login were reviewed in an isolated browser. Frontend source lives under `src/app`, `src/components`, `src/client`, `src/shared/appearance`, and `src/styles`. Backend endpoints and persistence are documented in the [backend handbook](../backend/README.md).

### Implementation ownership

| Location                                                                   | Responsibility                                                             |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `src/styles/tokens.css`                                                    | Palette, semantic color roles, spacing, typography and preference variants |
| `src/styles/{base,shell,components,surfaces,controls,auth,responsive}.css` | Base surfaces, navigation, controls, login and responsive layouts          |
| `src/components/ui`                                                        | Buttons, fields, switches, panels and native modal dialog                  |
| `src/components/shell`                                                     | Sidebar, navbar, mobile drawer, page search, help and account actions      |
| `src/components/{settings,profile,auth}`                                   | Feature-specific views                                                     |
| `src/client/appearance`                                                    | Live appearance preview and persistence orchestration                      |
| `src/shared/appearance`                                                    | Shared appearance types, defaults and strict validation                    |
| `src/server/auth/account.ts`                                               | Request-scoped account loading and authenticated page access               |

The public `/foundation` studio exposes appearance controls and component examples with no account data. Its saves affect only a non-sensitive browser appearance cookie. `/settings`, `/profile` and module routes require the real account. `/login` uses the actual Google authentication action; there is no demo identity or authentication bypass.

### Implemented technical boundaries

Inter is self-hosted. Local SVG/CSS provide the background and logo. Search is dynamically imported; scrolling is handled through a passive listener and one requestAnimationFrame callback. Theme transitions use progressive browser support with an immediate fallback. Reduced-motion preferences suppress nonessential transitions; opaque surfaces are available for reduced transparency. Ambient background movement has been removed.

Server rendering resolves validated preferences before display. System theme uses a nonce-authorized prepaint script. Appearance cookies contain no identity, token or account data and are validated before becoming CSS variables or attributes. Requests retain the authenticated same-origin API boundary, no-store responses and existing nonce CSP. HTTP client requests time out after 15 seconds; mutation forms prevent duplicate submission. No separate speculative performance/security service layer was added.

### Recorded verification and limits

Typecheck, lint, offline rules/appearance tests and a production build passed. A focused database integration case saved/reloaded profile and all new preference fields. HTTP checks verified public page rendering and anonymous redirects from settings/profile. Migration 0002 was applied through Drizzle.

The native Computer Use pipe was unavailable. A subsequently available isolated Playwright browser successfully reviewed the public studio in light/dark modes and the login page. Studio document width was checked at 375, 768, 1024, 1440 and 1920px with no page-level horizontal overflow. Desktop and mobile screenshots were inspected. Local preview save/reload preserved dark mode; the mobile drawer opened and Escape closed it. Ctrl/Cmd+K opened search; a discovered initial-focus issue was fixed and the search input focus was verified. Browser checks reported no console errors on the tested pages. These checks do not cover authenticated settings/profile forms, the full Google OAuth round trip, all accessibility criteria or measured performance. Those remain separate verification work.

### Review correction: neutral, glass, and shared controls

The owner approved the vivid hero but rejected uniformly saturated settings panels and unreadable nested text. Shortcut/comfort surfaces now use adaptive neutral frost, dedicated keycap/control foreground pairs, and the reference-palette background. Lime and red-pink accents remain approved.

Runtime inspection found the CSS output retaining only `-webkit-backdrop-filter`, which this browser ignored. Placing the unprefixed standard declaration last restored computed `blur(22px) saturate(1.35)` on navigation and `blur(12px)` on neutral panels. Verify the computed property after builds; merely seeing blur declarations in source is insufficient. Opaque and unsupported-filter fallbacks retain readable solid surfaces.

Latest color correction: deep-pink cards and tiles now use white typography. The fill was adjusted to `#C51B62` so white body text meets 4.5:1 rather than applying white blindly to the previous brighter pink. Lime/yellow-green remains the primary emphasis. FigCraft's role is explicitly rough reference only; owner-approved creative compositions take visual precedence.

Current review verification: typecheck/build and focused ESLint passed after the shared select and material corrections. Browser inspection verified 46px controls aligned to the same row, field text contrast around 14.32:1 in light and 12.34:1 in dark, readable shortcut keycaps and comfort insets, and a top-layer dropdown fitting the 375px viewport. Keyboard selection, disabled-option skipping via End, and Escape cancellation were exercised. The popup follows its trigger during scroll; internal option scrolling does not scroll the page. Deep-pink typography and the compact creative companion were visually inspected. A fresh hydrated page had no console errors; a screenshot attempt before hydration had injected temporary caret styles and caused a tool-induced attribute warning, which was absent on the clean reload. Production CSS was checked to retain the standard backdrop-filter declaration. These checks do not constitute a full screen-reader or accessibility audit.

### Current continuation checkpoint

Foundation and the first Weekly Scheduler UI batch are implemented. The owner logged in; real-session profile save and settings save/reload passed. Drizzle migrations 0003 (70 schedule entries), 0004 (compressed photo) and 0005 (plain schedule titles) were applied. Vivid hanging pocket notes, independent card scroll, fold/unfold and centered full-day dialogs are implemented on Weekly. This earlier continuation is superseded by the Project batch below; Daily implementation is complete and optional review does not block later modules. Public-studio checks do not establish a full OAuth round trip.

### Weekly Scheduler batch — 28 November 2026

`src/components/weekly-scheduler` owns the responsive day cards, editor and archived reference fixture; `src/shared/weekly-scheduler` owns local time conversion and recurring overlap detection; `src/client/weekly-scheduler.ts` retrieves every cursor page. `/weekly-scheduler` requires the real account and uses existing authenticated CRUD endpoints. `/foundation` shows a clearly labeled reference preview with 70 source entries; its edits live only in React memory, do not survive reload and never call account APIs. It is not an auth bypass.

The composition uses a compact deep-pink introduction, neutral/frost day cards and lime actions. There is no table or fixed slot count. Weekday filters, add/edit/delete confirmation, optional existing category and an explicit next-day ending are implemented. Editing weekday/time moves an entry without drag-only controls. Overlap warnings do not prevent saving and include overnight/Sunday-to-Monday conflicts. Archived categories remain readable on their existing entries. Every source cell remains independent; categories are not inferred from title emojis. The supplied weekly images were inspected; no fresh FigCraft inspection is claimed.

Focused verification: 15 domain/image/source-fidelity/pagination/account-recovery tests pass. Preview add/edit/delete, an eleventh Monday entry and non-blocking overlaps were exercised. Light/dark document widths at 375, 768, 1024, 1440 and 1920px had no horizontal overflow; computed neutral-panel blur was `blur(12px)`. Desktop light/mobile dark screenshots were inspected. Anonymous Weekly redirected to login; after owner login the real page displayed 70 persisted entries. Profile save and settings save/reload passed. A stale-session crash was fixed with regression coverage. A live fixture-only photo integration test passed upload/read/delete and security checks. Typecheck and focused ESLint passed. Full OAuth round-trip automation, real-owner photo save, full accessibility and production build for this batch remain unverified.

### Circular, compressed profile photo

The owner requires circular avatars everywhere: profile, sidebar, account menu and upload preview. Avatar storage is a small 256px square WebP shown through a circular crop, not a square UI tile. Local input is prepared before upload, with a preview and explicit save/cancel. Server re-encoding and validation enforce the output contract; see the backend handbook. Images use `next/image` with `unoptimized` because they are already normalized and require the current user's cookies; they never pass through a public image optimizer. A synthetic 1200×800 PNG was prepared in-browser from about 957 KiB to 2 KiB; its round preview was cancelled rather than saved onto the real account. No compression ratio is promised for arbitrary photos.

### Latest owner correction and long-card research

No emoji in Weekly cards/activity titles, no count such as “10 entries” under weekday headings, and no table layout. Migration 0005 removed emojis from the known seeded titles for the verified owner without rewriting migration 0003; future API writes normalize titles to plain text and reject emoji-only input. Archived source remains historical evidence. Plain titles retain their meaning and times.

Earlier research considered: denser activity rows with one edit action, compact day previews plus a full-day view, day tabs for focused editing, morning/afternoon/evening grouping, and bounded scrolling inside cards. The latest owner decision below supersedes those alternatives; no daily activity limit is introduced.

Research: [Carbon overflow content](https://v10.carbondesignsystem.com/patterns/overflow-content/) supports explicit Show more for discoverability; [NN/g accordions](https://www.nngroup.com/articles/accordions-on-desktop/) explains the cost of hiding information needed for comparison; [NN/g progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/) supports moving secondary detail/actions out of the default view. Adapting these to Fyura is a design recommendation, not evidence of user testing on this app.

Brand update: the F-shaped glyph was replaced by an abstract three-petal flow mark. It is intentionally non-typographic and readable without the application name. `src/app/icon.svg` is the single artwork source; `BrandMark` references its `fyura-mark` group and the same file serves the favicon. The wordmark remains a secondary application label. This logo has been implemented and previewed, but owner approval of the new mark is not assumed.

### Approved vivid pocket notes and material corrections - 28 November 2026

The owner selected the supplied clothesline-note reference, then approved the structure and requested vivid medium colors rather than pastel. The shared `ScheduleView` now serves the authenticated `/weekly-scheduler` and the public reference preview. Seven compact notes use lime, aqua, blue, violet, deep pink, orange and teal. Each surface owns foreground/muted/highlight colors; blue/violet/pink/teal use white type. Main text contrast measured about 4.78-13.06:1 on note fills; secondary time labels were checked separately. No emoji or weekday entry counts are shown.

Desktop uses four notes then three centered notes, with decorative cords/clips and restrained rotation. Narrow layouts use three or two columns. Each note list scrolls independently and has a keyboard-focusable region; fold/unfold retains the overall clothesline rows. A header/whole-note click or explicit Open the day action opens the complete day in the center. Scrollbar interaction does not open the card. The full-day view provides edit/delete and add entry; its list is the main scroll region, and the action remains visible. Source data has no fixed daily count.

Native dialog provides modality/focus containment. Web Animations use transform/opacity from the originating card and return toward it on close, with cancellation cleanup and reduced-motion/no-animation fallback. The note fold has a brief fade/translation and ignores duplicate animation requests. Blur and box-shadow are not continuously animated. A sorted recurring-overlap sweep is memoized per entry collection, replacing per-row all-entry scans; no speculative cache, dependency, virtualization or backend layer was added. These are engineering choices, not a measured frame-rate guarantee.

Global small controls use soft elevation/rim light rather than permanent outline borders. Focus-visible and invalid-input indicators remain. Dialogs, select/account popovers and the mobile drawer use opaque frosted surfaces; the backdrop is blurred, but page text cannot bleed through the dialog fill. The navbar retains floating transparent glass. Profile uses a consistent grid gap, including 16px between photo and detail cards, with a white floating Personalize your workspace action and circular avatars at mobile sizes.

Verification: typecheck, focused ESLint and 11 weekly/domain tests passed. The source-fidelity test now tolerates Markdown whitespace formatting introduced by the previous commit formatter; applied migrations were not edited. Browser checks covered independent scrolling, fold/unfold, nested preview edit/delete and reload reset, Escape/focus restoration, four repeated open/close cycles without page errors, reduced motion (zero dialog animations), opaque light/dark modal fill and mobile drawer, and no page overflow across 375/768/1024/1440/1920px in light/dark. Actual account Weekly rendered seven notes and the selected day's persisted items; profile spacing/button/avatar checks passed at 375/768/1440/1920px. Anonymous Weekly redirects to login and its API returns 401. No real-account agenda mutation or database migration occurred in this batch. Full accessibility, production build and device performance profiling were not performed.

`ui-references/` is now ignored and removed from current Git tracking while all local files remain available. Historical commits were not rewritten. Do not add reference images to future commits.

### Daily Tracker first complete slice - 28 November 2026

The owner approved today as the initial view, drag as the primary input with a form alternative, and category quick-add inside a custom dropdown plus a category manager. `/daily-tracker` now resolves the real account and uses its timezone/internal ID. It composes four named metrics, a mini calendar and allocation on the left, the main time calendar, timer and Weekly preview on the right, then recorded history and a Coming soon notes card. Desktop uses the available width; tablet/mobile reflow the panels. Foundation and Weekly pocket notes were not rebuilt.

Fresh reference evidence: all three `ui-references/ref-ui/calendar-*` images were inspected. FigCraft CLI was attached to the app on port 7979 and node 9944 (`Main / Daily tracker / Productivity v1.0`) was read and rendered at 1629×1800. Its timeline, timer/checklist, allocation and history informed the hierarchy. Its Normal/Flexible/Sick/Off modes, required-completion score, timer-derived focus total and reflection editor are superseded by the active PRD; they were not implemented. The local skill search reinforced a non-drag alternative. Its generic design-system search did not match the established Fyura direction and was not adopted.

Time calendar: 15-minute snapping, pointer capture, frame-based preview, edge auto-scroll and cancellation on Escape/pointer cancellation/lost capture. Create, move and lower-edge resize open the block editor before persistence. A synchronous mutation lock prevents duplicate submissions; stale date fetches are aborted/ignored. Keyboard users can open any recorded block or use Add time block. Records crossing the displayed day open their original timestamp form instead of being truncated by a drag. DST days use actual elapsed-day length; repeated wall labels remain distinct positions. Editing ambiguous wall time chooses its first occurrence, while unchanged absolute timestamps are preserved.

Category dropdown reuses shared Select with an optional ten-row cap (smaller where viewport space is short), sticky Add new, keyboard navigation and internal scrolling. Its default is unchanged for other callers. Quick-add opens a nested opaque dialog, preserves the activity draft and selects the new category. Category management supports rename, color, order, focus and archive; archived values remain readable on history and currently selected old blocks. Neutral/frost working panels and floating controls reuse shared materials; the local timer uses the existing ink surface and lime accents. User category colors tint blocks against a paired field surface rather than determining text color.

The summary API supplies unique elapsed, focus, summed recorded and overlap minutes. Comparison is explicitly unique elapsed versus the previous day; category allocation is explicitly summed duration with overlaps. No score or activity status is invented. Agenda checkmarks are browser-only per user/timezone/date/item. Timer presets/manual duration, running deadline and completed history are also browser-only. Before each storage access and on one-second/focus/storage/visibility refresh, the hook discards an expired week; reopening also cleans before rendering. Monday 00:00 in the account timezone is the boundary. Storage failure retains this tab's current state with a visible warning. Browser checks and timer never write HTTP records or supply metrics.

Verification: 12 focused offline tests, typecheck and focused lint passed. Tests cover account-local dates, 23/25-hour DST days and nonexistent/repeated wall times, reverse/out-of-range drags, overlap lanes, weekly expiry, malformed local state, and paginated block reads/failure. Authenticated reads rendered actual Weekly entries and empty Daily/category state. Intercepted browser API fixtures exercised category quick-add with draft preservation, scrolling beyond ten rows, time-block create/edit/delete, move from 08:00 to 09:00, resize to 11:30, double-submit yielding one POST, category rename/archive, failed-save draft retention and future-only validation. These fixture mutations never reached the database.

Browser checks also verified Escape cancelling a drag, separate date checkmarks, timer completion/history, Monday boundary expiry while open, lazy expiry after reopening and storage quota fallback; local widget checks issued zero write requests. Original browser storage was restored. No page overflow occurred at 375/768/1024/1440/1920px in light/dark; mobile form overflow, opaque dark dialog material and zero dialog animations under reduced motion were checked. Full accessibility/zoom/device performance and production build remain unverified. Direct DB-smoke failed at sandbox DNS before fixture insertion; escalation was rejected because its script loads `.env.local`. There are no new migrations or real-account category/time-block mutations in this slice. Next is owner review of Daily, followed by Project Tracker.

### Project Tracker - 28 November 2026

Owner continuation correction: Daily implementation is complete; separate visual review is optional and must not block Project. Foundation, Weekly and Daily were preserved. Project now lives at authenticated `/projects`; Job Tracker is next and Dashboard stays last.

Fresh references: local `project-ref.png` (Trello) and `project-ref2.png` (Notion) were inspected, and FigCraft node 10098 was read and rendered at 1500x1400. They informed flexible columns, compact cards, board context, KPI hierarchy and upcoming work. Sketch activity logs, unrelated board properties and sample records were not treated as requirements or imported into account data. The local skill's generic design-system search returned an unsuitable product-demo/flat direction and was not adopted; focused dragging guidance supported form/button alternatives.

The owner chose an explicit creation form with a standard Backlog / In progress / Review / Done template or an empty board. Only Done starts complete; column names do not decide completion. Nothing is seeded when opening the page. `src/components/project-tracker` owns the view, board, entity/task editors, checklist, labels and loading orchestration; `src/client/project-tracker.ts` retrieves every cursor page with project filters and cancellation. Pure metrics and drop placement live in `src/shared/project-tracker/model.ts`. Existing CRUD remains the data boundary, with explicit atomic initialization/card-order/column-order operations documented in the backend handbook.

Implemented: project create/edit/star/archive/restore/delete; column create/edit/completion classification/order/delete with cascade confirmation; task create/edit/due date/drag and form movement/reorder/archive/restore/delete; editable checklist; label create/edit/color/assign/unassign/delete with board-wide removal confirmation. Search, column/overdue filtering, board/list and archived-task views share the same records. KPIs distinguish unarchived task count (including Done), incomplete due next seven local dates, overdue and task completion by columns. Checklist progress remains separate. Upcoming shows the earliest incomplete due dates, including labeled overdue work.

Owner spacing/color reminder was applied: 16px between columns/KPIs, 12px between tasks in a column, 16px task padding. Compact neutral/frost working cards and an ink board introduction use local foreground/background pairs. Task pairs are light `#F8FAFF` / `#20263C`, muted `#57627C`; dark `#222E46` / `#F0F4FF`, muted `#BAC6DF`. Computed solid-pair contrast measured 14.32/5.84:1 light and 12.34/7.90:1 dark for primary/muted text. Ink introduction measured 15.80/10.57:1. User label/project colors are decorative marks with independent readable text. Existing opaque frosted dialogs, transparent navbar and shared floating controls are retained.

Verification: 15 offline tests cover metrics/date boundaries/archive/completion semantics, deterministic ordering and downward/upward drop targets, cursor filters/cancellation/repeated cursors/partial-load failure, explicit template/empty creation, transaction failure propagation, and cross-project/stale-destination rejection. Service tests mock transactions; they do not prove live rollback or RLS. Typecheck and focused lint passed. Separate Chrome headless fixtures rendered the actual Project components with production CSS, a fallback font, isolated in-memory API records and all fetches mocked; these are not an auth bypass or account writes. They exercised drag between columns, task save, failed-save draft retention, checklist create/check, label create/assign/rename, standard and empty creation, double-submit (one create), and read-failure recovery. Opening issued no writes. Both modes at 375/768/1024/1440/1920px had no document overflow. Dark dialog was opaque `rgb(35,47,69)`; Escape and reduced-motion zero animations passed. Screenshots were inspected; no browser exceptions were recorded. Fixture scripts/screenshots remain ignored under `test-results/`.

The existing dev server at localhost:3000 was reachable outside sandbox isolation. Anonymous `/projects` and `/daily-tracker` returned 307 to login. The existing Playwright profile was busy and native Computer Use unavailable, so the owner's real browser session and authenticated Project mutations were not checked. No direct DB test, migration, real-account mutation, full shell/Inter visual check, full accessibility/zoom audit, production build or device performance profiling is claimed. The historical env-loader rejection remains in force. Next: Job Tracker, resolve its mapping/status/follow-up decisions in that batch.

Anonymous HTTP checks for the three new initialize/move-card/move-column routes returned 401 on the running Next server; no cookie or valid mutation data was sent.

### Project closeout receipt and Job handoff

Project implementation commit: `090ad0d` on `refactor/v2-ui-architecture`. The post-commit Codebase Memory refresh returned succeeded; the index was ready and the working tree clean. Four historical migration SQL files have partial parse coverage. This receipt does not verify the next session's server/login or live database state. No push occurred.

Job Tracker is the next implementation batch; Dashboard stays last. Preserve all implemented modules. Owner reminder applies to Job too: balanced card spacing/proportions and explicit readable foreground/background pairs, including muted text and nested controls, in both modes. The Job FigCraft reference is node 10259; no fresh Job inspection is claimed in this documentation handoff. Current questions and the copyable new-chat prompt are owned by PRD sections 4.5 and 10. Routine design work and source inspection continue when browser/server access is unavailable; record the resulting verification gaps.

### Job Tracker - 29 November 2026

Authenticated `/jobs` replaces its placeholder; Foundation/Weekly/Daily/Project were preserved. `components/job-tracker` owns workspace orchestration, table/board presentation, application editor, status manager and timeline. `client/job-tracker.ts` paginates all applications/statuses and parent-filtered event pages with cancellation/repeated-cursor protection. `shared/job-tracker/model.ts` owns standard stages, classification metrics, column names and local URL overview parsing. Dashboard remains next and last.

The owner confirmed flexible editable stages, free transitions, confirmation, flexible history dates, manual entry and optional text salary. Standard stage setup is explicit and persists no sample applications. The status manager adds/renames/orders/classifies/removes choices with confirmation. Renaming updates current labels while retaining historical snapshots; removing choices leaves current records visible/unclassified. The board uses form-based Edit / move stage, not drag. Table company/role opens details; its status action opens the same editor. Every original application field can be edited. Search, status/archive filters, company/submission/follow-up sort, archive/restore/delete with confirmation and a next-eight follow-up preview use current records.

Four metrics are named: unarchived applications, explicitly classified open, successful, and scheduled follow-ups due. Unclassified values are disclosed; no name-based outcome inference or conversion-rate claim. Follow-up counts include all unarchived scheduled records regardless of stage. The queue never advances dates automatically. Each actual follow-up is a dated event with previous/next schedule, keeping the application stage separate. Status/application edits have a review step; status/schedule events persist atomically via the new operations. History supports explicit note/submission/follow-up entry, date/note correction and deletion with confirmation; editing history does not replay the current record. Account timezone drives event input/display and today's due boundary. Unchanged event instants retain original seconds; changed ambiguous wall times use the existing first-occurrence rule.

Listing/archive URL overview is host/path rendered locally from a validated HTTPS URL and a safe external link. It does not fetch metadata, favicon or embedded content. Salary/contact remain free text, including blanks. No import, email, notification or invented past events were added.

Composition: compact ink intro with lime mark, four balanced neutral/frost metrics, full-width working table/scrolling board and a follow-up panel. Shared Input/Select/Field/Button/Dialog preserve floating controls and opaque frosted overlays; navbar was untouched. Column/metric gaps 16px, card gaps 12px, card padding 16px. Each nested card/link/field owns the shared field foreground/background pair; dark board card is #2C3953, main text #F0F4FF and secondary #BAC6DF. Field grids cancel legacy bottom margins to align controls. Local palette and ui-glass-bias images were inspected. No job-specific local image was available. FigCraft 10259 could not be inspected: no configured tool/CLI was available and the prior localhost:7979 attachment refused connection. The existing product/visual contract guided implementation; no fresh FigCraft evidence is claimed.

Verification: 24 focused offline tests (21 Job + 3 backend rules), typecheck/focused ESLint passed. Isolated headless Chrome renders actual Job components and production CSS with a fallback font and all API requests mocked; this is not Next authentication, live writes or an auth bypass. Checks cover no page-load writes; explicit standard setup after review; empty state; archive/restore/delete confirmations; manual create; review without write; failed-save draft retention; double-submit creating one record; status change at an explicit historical account-zone instant; follow-up replacing its date without changing stage; notes-only event correction preserving seconds; status rename/removal; failed-read recovery; Escape; opaque dark dialog rgb(35,47,69); zero reduced-motion animations; and no document overflow for table/board in light/dark at 375/768/1024/1440/1920px. Screenshots were inspected and filter alignment corrected. Fixtures/reports stay ignored under test-results.

Applied Drizzle migration 0006 and read-only security/ledger metadata were verified as recorded in the backend handbook. This is not live UI CRUD/RLS verification. Port 3000 was listening, but localhost HTTP and Playwright connections failed even after host checks; the owner's account/session was not verified. Full OAuth, authenticated reads/writes, full shell/Inter rendering, complete accessibility/zoom and device performance profiling, and production build remain unverified. Next: Dashboard. Optional visual review does not gate progress.
