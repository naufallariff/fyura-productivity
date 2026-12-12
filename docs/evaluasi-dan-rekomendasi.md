# Fyura — Evaluasi, Kritik & Rekomendasi Arsitektur

**Tanggal:** 11 Desember 2026  
**Branch acuan:** `fix/ui-taste-and-charts` (commit `55d5279`)

---

## 1. Evaluasi & Kritik Produk (UX & Scope)

1. **Risiko "Everything App" (Terlalu Banyak Paradigma Sekaligus)**
   - Workspace menggabungkan **Google Keep** (sticky notes), **Notion** (`/` slash commands), **Obsidian** (`[[wiki-links]]` + graph view), **Google Calendar**, **Gmail**, **Trello/Linear** (Kanban), **Google Sheets** (filter popover), dan **IFRS Accounting Terminal**.
   - **Dampak:** Beban kognitif pengguna meningkat dan fitur spesialis (seperti Graph View atau Rich Markdown) berisiko terasa setengah matang dibanding aplikasi aslinya bila tidak dirawat intensif.

2. **Hero Banner Besar Mengurangi Ruang Data Above-the-Fold**
   - Hampir seluruh halaman operasional (`/dashboard`, `/notes`, `/email`, `/finance`, `/jobs`) memakai Hero Orbit Banner ~180–220px di atas fold, sehingga pengguna harus scroll terlebih dahulu untuk melihat chart, tabel, atau email.

3. **Kepadatan Kolom pada Viewport 1280px**
   - Saat sidebar terbuka (`244px`), tabel padat (Job Tracker, Finance Explorer) dan kartu Bento 3-kolom (`Job pipeline`) memiliki ruang horizontal yang sempit.

4. **Infinite Scroll Tanpa Filter Rentang Tanggal**
   - Menghapus paginasi pada Gmail dan Finance Explorer membuat browsing terasa cepat, tetapi untuk audit transaksi lama (mis. 6 bulan lalu), infinite scroll 10 baris/batch kurang efisien tanpa filter *date range* cepat di atas tabel.

---

## 2. Evaluasi Teknis & Kekurangan Implementasi

1. **Test Coverage Dominan Unit/Logic, Belum UI/E2E**
   - `109/109` tes `vitest` menguji parser, model domain, dan kontrak backend. Interaksi UI (`<DataTable>` filter popover, drag time-blocking Calendar, modal sticky notes, `IntersectionObserver`) belum tercakup tes E2E otomatis.
2. **Notes Editor Berbasis Textarea + Preview**
   - Toolbar dan `/` slash commands menyisipkan sintaks Markdown ke `<textarea>` lalu dirender di tab `Preview` (cepat dan stabil, namun belum WYSIWYG *inline block*). `NotesGraphView` memakai layout radial statis tanpa *zoom/pan* atau simulasi fisika (*force-directed*).
3. **DataTable Belum Memakai DOM Virtualization**
   - `<DataTable>` sudah membatasi pemuatan awal ke 10 baris/batch (*progressive infinite scroll*), namun seluruh baris yang sudah dimuat tetap berada di DOM (belum memakai `@tanstack/react-virtual`).
4. **3 Warning ESLint Bawaan**
   - `@next/next/no-location-assign-relative-destination` pada `finance-view.tsx`, `calendar-view.tsx`, dan `email-view.tsx` untuk redirect OAuth.

---

## 3. Rekomendasi Prioritas Lanjutan

1. **Kompres / Opsionalkan Hero Banner** di halaman operasional (`/dashboard`, `/finance/explorer`, `/email`, `/jobs`) agar chart dan tabel langsung tampil *above the fold*.
2. **Tambahkan Filter Date-Range Cepat** (`7D`, `30D`, `This Month`, `Custom`) di atas `Multi-Ledger Explorer` untuk mempercepat audit transaksi.
3. **Tambahkan `@tanstack/react-virtual`** pada `<DataTable>` bila jumlah baris yang di-scroll rutin melewati 200+ baris.
4. **Uji Live End-to-End di Vercel Preview (`sin1`)** dengan login Google OAuth asli, lalu merge `fix/ui-taste-and-charts` → `main`.
