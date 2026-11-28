-- Owner requested plain activity titles, without emoji. Preserve applied seed migration.
-- Only known archived titles for the verified owner are changed; custom titles stay intact.
SELECT set_config('app.user_id', 'aa835f43-adbc-4738-8a4e-9b624d0f4064', true);
--> statement-breakpoint
UPDATE public.weekly_schedule_items AS item
SET title = source.plain_title
FROM (VALUES
    ('🕌 Subuh & Quran', 'Subuh & Quran'),
    ('🌴 Bangun Bebas', 'Bangun Bebas'),
    ('🏃‍♂️ Jogging / Jalan', 'Jogging / Jalan'),
    ('🍳 Sarapan & Watching', 'Sarapan & Watching'),
    ('🚗 Persiapan Jalan-jalan', 'Persiapan Jalan-jalan'),
    ('🤖 Fokus: AI Automation', 'Fokus: AI Automation'),
    ('📊 Fokus: Akuntansi', 'Fokus: Akuntansi'),
    ('💻 Fokus: Tinjauan Sistem', 'Fokus: Tinjauan Sistem'),
    ('🤝 Fokus: PM & Sales', 'Fokus: PM & Sales'),
    ('🧩 Fokus: Proyek / Portofolio', 'Fokus: Proyek / Portofolio'),
    ('🌳 Jalan-jalan / Aktivitas Luar', 'Jalan-jalan / Aktivitas Luar'),
    ('😴 Istirahat & Tidur Siang', 'Istirahat & Tidur Siang'),
    ('🍽️ Makan Siang / Kuliner', 'Makan Siang / Kuliner'),
    ('🎮 Playtime & Game', 'Playtime & Game'),
    ('📖 Baca Buku / Santai', 'Baca Buku / Santai'),
    ('☕ Cafe Hopping / Bersantai', 'Cafe Hopping / Bersantai'),
    ('🍽️ Makan & Persiapan Les', 'Makan & Persiapan Les'),
    ('🏠 Pulang / Istirahat', 'Pulang / Istirahat'),
    ('🇬🇧 English Academy / Bebas*', 'English Academy / Bebas*'),
    ('🌙 Acara Malam / Bebas', 'Acara Malam / Bebas'),
    ('🎧 Podcast & Tidur', 'Podcast & Tidur'),
    ('🎧 Istirahat Malam', 'Istirahat Malam')
) AS source(original_title, plain_title)
WHERE item.user_id = 'aa835f43-adbc-4738-8a4e-9b624d0f4064'::uuid
  AND item.title = source.original_title;
