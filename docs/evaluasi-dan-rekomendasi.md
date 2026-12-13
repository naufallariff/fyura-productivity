# Fyura — Evaluasi, Kritik & Rekomendasi Arsitektur

**Checkpoint:** 13 Desember 2026

**Branch acuan:** `fix/ui-taste-and-charts` (fitur sampai commit `27cc930`)

---

## 1. Evaluasi & Kritik Produk (UX & Scope)

1. **Risiko "Everything App" (Terlalu Banyak Paradigma Sekaligus)**
   - Workspace menggabungkan **Google Keep** (sticky notes), **Notion** (`/` slash commands), **Obsidian** (`[[wiki-links]]` + graph view), **Google Calendar**, **Gmail**, **Trello/Linear** (Kanban), **Google Sheets** (filter popover), dan **IFRS Accounting Terminal**.
   - **Dampak:** Beban kognitif pengguna meningkat dan fitur spesialis (seperti Graph View atau Rich Markdown) berisiko terasa setengah matang dibanding aplikasi aslinya bila tidak dirawat intensif.

2. **Akses cepat ke data utama**
   - Dashboard memakai heading ringkas dan satu canvas laporan. Finance memakai bento chart dan dialog rincian. Ukur posisi data pertama saat mengevaluasi halaman operasional lain yang masih memakai banner.

3. **Kepadatan Kolom pada Viewport 1280px**
   - Job Tracker dan Finance Explorer masih perlu pengujian dengan data panjang saat sidebar terbuka. Dashboard menata ulang posisi tersimpan di layar sempit dan lulus pengujian fixture tanpa overflow pada 390 px.

4. **Infinite Scroll Tanpa Filter Rentang Tanggal**
   - Continuous scroll membantu menelusuri daftar terbaru. Audit ledger lama tetap bergantung pada filter dan pengurutan. Verifikasi kebutuhan preset periode dengan contoh pencarian transaksi historis.

---

## 2. Evaluasi Teknis & Kekurangan Implementasi

1. **Test Coverage Dominan Unit/Logic, Belum UI/E2E**
   - 123 tes offline mencakup parser, model, dan kontrak backend. Fixture browser memeriksa beberapa alur UI, termasuk preset Dashboard, drag/resize, dan riwayat. Cakupan E2E produksi dan round trip OAuth masih terbuka.
2. **Notes Editor Berbasis Textarea + Preview**
   - Toolbar dan `/` slash commands menyisipkan sintaks Markdown ke `<textarea>` lalu dirender di tab `Preview` (cepat dan stabil, namun belum WYSIWYG _inline block_). `NotesGraphView` memakai layout radial statis tanpa _zoom/pan_ atau simulasi fisika (_force-directed_).
3. **DataTable Belum Memakai DOM Virtualization**
   - `<DataTable>` merender baris secara bertahap. Job Tracker memakai batch lima baris. Baris yang sudah dirender tetap berada di DOM, jadi ukur biaya render pada daftar panjang sebelum menambah virtualisasi.
4. **3 Warning ESLint Bawaan**
   - `@next/next/no-location-assign-relative-destination` pada `finance-view.tsx`, `calendar-view.tsx`, dan `email-view.tsx` untuk redirect OAuth.

---

## 3. Rekomendasi Prioritas Lanjutan

1. **Uji di preview yang dituju.** Konfirmasi OAuth, modul Google yang terhubung, konfigurasi database, dan isolasi akun fixture.
2. **Verifikasi tabel padat dan ledger historis.** Gunakan data sintetis dengan label panjang dan beberapa bulan transaksi. Ukur keterbacaan, kemudahan mencari transaksi, dan biaya render saat daftar tumbuh.
3. **Tambah cakupan E2E untuk alur kritis.** Prioritaskan simpan dan edit preset Dashboard, penanganan sumber gagal, dan perubahan jadwal Calendar.
