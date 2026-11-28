Ini adalah Fyura Dashboard personal.

Saya merancang web app ini untuk tracking kebiasaan personal, untuk manajemen project, untuk manajemen pelajaran (hal hal yang sedang saya pelajari dan dapat menyimpan state serta tahapan (roadmap) dan rangkuman atau catatan pribadi ttg pelajarannya), untuk tracker job(atau juga client research) yang di apply, melihat catatan keuangan, budgeting, dan catatan investasi, ruang private untuk manajemen bad habbit (mencatat kebiasaan buruk, triggernya apa, feelnya apa, dan konsep konsep psikologi lainnya ini perlu riset), kemudian ada workspace google yang tersambung ke email dan calendar.

fitur dan page yang diinginkan (termasuk kebutuhan penyimpanan).

1. fundamental apps semuanya menggunakan prinsip Code Reusability DRY, dan modular programming yang mendukung skalabilitas yang tinggi., Component-Based Architecture atomic design, dan component composition.

oiya untuk kontes saya menyukai Apple Human Interface Guidelines (HIG), Bento Grid Layout, Scroll-Driven Storytelling, Liqui Glass (clear dan frosten yang saya suka), dengan font San Francisco (SF) atau apple font.
pewarnaan futuris lembut bersinar terang ekpresif (namun tidak berlebihan sesuai prinsip apple design).
dan saya menyukai kreatifitas explorasi dan variasi mandiri.
bisa baca https://developer.apple.com/documentation
(oiya adaa konteks ai selalu saja tidak mengganti atau melupakan untuk buat komponen select dari dropdown dan juga tidak buat design search sendiri)

2.  Dashboard (dikembangkan terakhir karena ini cukup kompleks dan mencakup desain lainnya)
    - dia mbisa di edit edit bisa di ubah layouutingnya dengan aturan 12 grid atau lebih? kamu bisa riset bagaimana notion. jadi dia bisa di editable bento gridnya fleksibel sesuai kreatifitas pengguna seperti canvas, namun yang bisa di tampiin di dashboard hanya dari semua yang sudah ada di menu lainnya, misal bisa narik widget focus time, narik data angka presentase profuctivity, kesehatan budgeting, wallet account, total spend, total duit, pokonya ini bisa ngambil banyak hall visualisasi dari data yang telah ada di menu menu lainnya. (editable seperti tableau, excel, gsheet, power bi, dan lainnya sejenisnya.)

[Modul Productivity]

3. daily tracker ini memiliki kebutuhan: (acuan di figcraft figcraft://node/9944 namun ini bukan acuan pasti, kita masih bisa merubah ubahnya, tapi kasarnya ada di figcraft)
   - melihat angka produktifity yang bisa di filter, ini akan mengambil data dari daily timeblock yang berhasil di catat dan ditinjau (dari banyaknya time block yang dicatat apa yang paling sering dilakukan (kategori apa)) ini dalam bentuk pie chart atau chart penambil visual sejenisnya yang mudah dilihat misal 3 teratas atau 5 teratas.
   - kemudian juga ada perhitungan dari kategori yang sering dilakukan tadi, bisakah dihitung dari time block itu untuk mendapat angka persentasi harian apakah lebih baik atau minus dari hari kemarin ?? (kamu bisa ubah perhitungannya dan rumusnya, bahkan bisa ubah bentuk databasenya juga sesuai kebutuhan input ini) oiya gimmick off dan sick itu perlu kamu tinjau ulang, apakah butuh atau tidak? menurutku tidak butuh tapi diperbolehkan untuk catatan jika sakit, atau bermain keluar alias tidak dirumah, jadi paling pilihannya sick, normal, holiday (atau apaa kata lain yang lebih tepat).
   - desainnya begini ada 3 rows :
     a. row pertama isinya itu metrik kpi, bisa dibuat ada 4 card dengan ratio sebanding.
     b. row kedua isinya ada 3 column yang rationya 1:3:1,
     column 1 (terdapat 2 row lagi):
     di atas ada widget mini calendar, dan bawahnya ada visualisasi time allocation yang didapat dari time-blocking warna time blocking ini bisa tidak putih.
     column 2 (1 row full):
     ada full time blocking dengan desain seperti google calendar (gambar ref ada di ui-references/ref-ui/calendar-*). (ini full makan 2 row)
     column 3 (2 row lagi):
     ada widget timer focus yang asik dan seru interaktif, ada timer short, middle, dan long (kamu bisa ubah ketiga nama ini biar lebih better). dan juga timernya bisa di ubah manual bebas. dan catatan timernya itu bisa disimpan di lokal storage one day (bisa hilang). kemudian bawahnya focus timer ini ada daily checklist yang mengambil data harian dari weekly schudler.
     c. ini row ketiga paling bawah isinya 2 columnn dengan ratio row 4:2. column peratama itu table riwayat atau history dari si catatan time blocking, dan column kedua itu isinya notes history (bisa filter nyari notes dari notes jurnaling, notes biasa, capturing idea, learning atau tadabur).

4. Weekly scheduler (acuannya ada di figcraft://node/9324 nah disini ada perbedaan antara figcraft dengan foto referensi, nah untuk layouting saya juga bingung karena data jadwal kalo 1 hari kan panjang bgt, tadinya saya mau kaya gantungan itu seperti gambar referensi, nah tapi karena panjang masing masing kartu malah akan membuat uinya keepanjangan ke bawah, kalo ke samping juga seperti masih terlalu polos dan datar, saya butuh brainstroming untuk ini apakah kamu punya idea creative untuk membungkus card card ini aagar lebih mudah dibaca?? ) (data nya dari database statis walau fleksibel bisa ganti jamnya dari jam berapa smpe jam berapa, bisa ganti rencananya apa, bisa nambahin baru juga, bisa mengurangi, bisa dimanipulasi pokonya) nah untuk aturak fleksibilitas database begini itu schemanya gmana yaah yang standar better? kita juga perlu brainstroming:
   ini isinya standar saja catatan planing jadwal mingguan untuk acuan ceklist biar perhari aada acuan harus ngapain aja, dia juga bisa di ubah ubah, dari jamnya maupun detail jadwal ngapainnya. nah ini sebenarnya bentuk awalnya itu tabel, tapi saya buat referensinya seperti gantungan stycky notes karena itu seperti di meja belajar rumah. acuan gambarnya ada di ui-references/ref-ui/weekly-schudler-*

5. Project tracker (figcraft://node/10098)
   bagian ini juga sudah memiliki referensi , gunakan standar trello , efektif efisien, dan sangat flesible drag and drop. referensi layouting gambar ada di ref-ui/project-ref* ini untuk acuan kasar. kita harus buat creative lebih dari ini. schema databasenya bisa kamu rincikan disini, untuk ini kita pakai standar trello dan notion. disini juga ada metrik kpi pertahankan, kemudian kamu juga bisa meniiru action button yang dimiliki trelo dan notion project kanban termasuk fungsinya (jika fungsinya ga perlu atau belum bisa ditampung project ini ga perlu diambil).
   ada showing omming up di bawahnya ini bagu bisa dipertahankan atau bisa di ubah dengan fitur atau visualisasi yang lebih relevan, atau kita bisa buat sesuatu yang floating bottom bisa hilang bisa muncul saat on hoevr mouse.

6. Job tracker (figcraft://node/10259)
   untuk job tracker ini seperti yang ada di figcraft itu cukup bagus, pastikan komposisinya seimbang, action buttonnya bisa disesuai posisi dan tempatnya letaknya sesuaikan sama card atau fitur terkait.
   nah tapi saya sudah punya nih job application tracker, isi headernya gini

Perusahaan Posisi Tipe Kerja (WFO/WFH) Lokasi / Area Link Lowongan Link Arsip JD (Drive) Versi CV yang Dikirim Expected Salary Tanggal Submit Status Terkini Tanggal Follow-up Nama / Kontak Recruiter Catatan / Post-Mortem

nah ini bisa di simpelin lagi, di ui dan database pastikan saja data nya siap dan informatif seperti ini, bisa di singkat tapi jangan terlalu singkat, dan jgn sebanyak ini juga headernya. kita bisa coba olah dan rekayasa datanya lebih better.
data tracker saya cuma ada 9 data ko jadi mudah dimigrasi datanya.

(cooming soon)--
[Personal Financial]

7. Personal finance

8. Investments

9. Goals & budget

[Personal notes]

10. Notes

11. Journal

12. Learning

13. tadabur

[Private room]

14. Bad habbit tracker

15. Bad journal Tracker

[Google workspace]

16. Gmail

17. Calendar
    (cooming soon)--

18. kemudian untuk sidebar dan navbar ini saya mau 2 2 nya gaya apple desing dengan liquid motion smooth. sidebar itu bisa expand dan collapse, saat posisi terbuka itu ada logo + typography Fyuraa Workspace + (icon collapse) di bagian atasnya. dan saat tertutup hanya tersisa logo saja yang beralih fungsi menjadi toggle collapse. dan untuk modul modul gunakan tree concept. didalam modul prod itu ada abcd, bisa dibuka dan tutup. urutannya sesuaikan dengan 17 ini, paling atas dashboard dia bukan bagian dari modul manapun.
    kemudian untuk navbar kita buat floating navbar yang bisa hide saat discrol ke bawah, dan muncul saat scroll ke atas. Hide-on-Scroll or Reveal-on-Scroll-Up. nah navbar ini dipisah bagian kanan dan kiri, kanan itu untuk Breadcrumb Navigation, dan kiri untuk avatar (bisa di dropdown, ada setting profile, dan logout), aada notif, ada icon searchbar yang saat di onhover itu mengembang ke kiri, dan saat di pencet dia mencoba mengeluarkan modal searching command or ctrl + K (gaperlu ada tulisan command k atau ctrl l, kita bikin page untuk keybind sendiri nnti di setting), dan aada icon darkmode and lightmode juga (default light mode).

profile dan setting itu bagian yang bisa mengatur informasi pengguna secara detail, dan bagian setting ada menu rincian keybind (tidak bisa diubah ubah sementara ikutin yang standar), ada aturan tema, ada aturan untuk personalisasi, dan beberapa setingan lain.

*bias personal: saya suka bentuk bentuk ui liquid cair clear gitu , atau neoglass gitu, model motion efek cairan, efek motion air yang lembut, seperti ui nya apple 2026-2027. font typing saya suka yang seperti apple dan pahami konsep typography ini bisa diterapkan juga pada design. saaya juga suka animasi 3d bergerak yang smooth, seperti pergantian tema dark <-> light yang smooth dari atas kanan ke kiri bawah atau sebaliknya, atau pakai animasi sejenis lainnya.

login figcraft://node/1436
