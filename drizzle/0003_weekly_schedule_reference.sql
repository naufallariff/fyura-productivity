-- Explicit single-owner initialization from docs/archive/data-weekly-schudler.md.
-- Apply only after the real Google login creates the sole account.
-- No categories or actual activity are inferred from the archived titles.
DO $seed$
DECLARE
  owner_id uuid;
BEGIN
  LOCK TABLE public.users IN SHARE MODE;
  LOCK TABLE public.weekly_schedule_items IN SHARE ROW EXCLUSIVE MODE;
  IF (SELECT count(*) FROM public.users) <> 1 THEN
    RAISE EXCEPTION 'Weekly initialization requires exactly one existing authenticated account';
  END IF;
  SELECT id INTO STRICT owner_id FROM public.users;
  PERFORM set_config('app.user_id', owner_id::text, true);
  IF EXISTS (SELECT 1 FROM public.weekly_schedule_items WHERE user_id = owner_id) THEN
    RAISE EXCEPTION 'Weekly initialization requires an empty owner schedule; existing data was preserved';
  END IF;
  INSERT INTO public.weekly_schedule_items
    (user_id, weekday, title, start_minute, end_minute, end_day_offset, category_id)
  SELECT owner_id, weekday, title, start_minute, end_minute, 0, NULL
  FROM jsonb_to_recordset($schedule$[
  {
    "weekday": 1,
    "title": "🕌 Subuh & Quran",
    "start_minute": 270,
    "end_minute": 345
  },
  {
    "weekday": 2,
    "title": "🕌 Subuh & Quran",
    "start_minute": 270,
    "end_minute": 345
  },
  {
    "weekday": 3,
    "title": "🕌 Subuh & Quran",
    "start_minute": 270,
    "end_minute": 345
  },
  {
    "weekday": 4,
    "title": "🕌 Subuh & Quran",
    "start_minute": 270,
    "end_minute": 345
  },
  {
    "weekday": 5,
    "title": "🕌 Subuh & Quran",
    "start_minute": 270,
    "end_minute": 345
  },
  {
    "weekday": 6,
    "title": "🌴 Bangun Bebas",
    "start_minute": 270,
    "end_minute": 345
  },
  {
    "weekday": 7,
    "title": "🌴 Bangun Bebas",
    "start_minute": 270,
    "end_minute": 345
  },
  {
    "weekday": 1,
    "title": "🏃‍♂️ Jogging / Jalan",
    "start_minute": 345,
    "end_minute": 405
  },
  {
    "weekday": 2,
    "title": "🏃‍♂️ Jogging / Jalan",
    "start_minute": 345,
    "end_minute": 405
  },
  {
    "weekday": 3,
    "title": "🏃‍♂️ Jogging / Jalan",
    "start_minute": 345,
    "end_minute": 405
  },
  {
    "weekday": 4,
    "title": "🏃‍♂️ Jogging / Jalan",
    "start_minute": 345,
    "end_minute": 405
  },
  {
    "weekday": 5,
    "title": "🏃‍♂️ Jogging / Jalan",
    "start_minute": 345,
    "end_minute": 405
  },
  {
    "weekday": 6,
    "title": "🌴 Bangun Bebas",
    "start_minute": 345,
    "end_minute": 405
  },
  {
    "weekday": 7,
    "title": "🌴 Bangun Bebas",
    "start_minute": 345,
    "end_minute": 405
  },
  {
    "weekday": 1,
    "title": "🍳 Sarapan & Watching",
    "start_minute": 405,
    "end_minute": 510
  },
  {
    "weekday": 2,
    "title": "🍳 Sarapan & Watching",
    "start_minute": 405,
    "end_minute": 510
  },
  {
    "weekday": 3,
    "title": "🍳 Sarapan & Watching",
    "start_minute": 405,
    "end_minute": 510
  },
  {
    "weekday": 4,
    "title": "🍳 Sarapan & Watching",
    "start_minute": 405,
    "end_minute": 510
  },
  {
    "weekday": 5,
    "title": "🍳 Sarapan & Watching",
    "start_minute": 405,
    "end_minute": 510
  },
  {
    "weekday": 6,
    "title": "🚗 Persiapan Jalan-jalan",
    "start_minute": 405,
    "end_minute": 510
  },
  {
    "weekday": 7,
    "title": "🚗 Persiapan Jalan-jalan",
    "start_minute": 405,
    "end_minute": 510
  },
  {
    "weekday": 1,
    "title": "🤖 Fokus: AI Automation",
    "start_minute": 510,
    "end_minute": 660
  },
  {
    "weekday": 2,
    "title": "📊 Fokus: Akuntansi",
    "start_minute": 510,
    "end_minute": 660
  },
  {
    "weekday": 3,
    "title": "💻 Fokus: Tinjauan Sistem",
    "start_minute": 510,
    "end_minute": 660
  },
  {
    "weekday": 4,
    "title": "🤝 Fokus: PM & Sales",
    "start_minute": 510,
    "end_minute": 660
  },
  {
    "weekday": 5,
    "title": "🧩 Fokus: Proyek / Portofolio",
    "start_minute": 510,
    "end_minute": 660
  },
  {
    "weekday": 6,
    "title": "🌳 Jalan-jalan / Aktivitas Luar",
    "start_minute": 510,
    "end_minute": 660
  },
  {
    "weekday": 7,
    "title": "🌳 Jalan-jalan / Aktivitas Luar",
    "start_minute": 510,
    "end_minute": 660
  },
  {
    "weekday": 1,
    "title": "😴 Istirahat & Tidur Siang",
    "start_minute": 660,
    "end_minute": 780
  },
  {
    "weekday": 2,
    "title": "😴 Istirahat & Tidur Siang",
    "start_minute": 660,
    "end_minute": 780
  },
  {
    "weekday": 3,
    "title": "😴 Istirahat & Tidur Siang",
    "start_minute": 660,
    "end_minute": 780
  },
  {
    "weekday": 4,
    "title": "😴 Istirahat & Tidur Siang",
    "start_minute": 660,
    "end_minute": 780
  },
  {
    "weekday": 5,
    "title": "😴 Istirahat & Tidur Siang",
    "start_minute": 660,
    "end_minute": 780
  },
  {
    "weekday": 6,
    "title": "🍽️ Makan Siang / Kuliner",
    "start_minute": 660,
    "end_minute": 780
  },
  {
    "weekday": 7,
    "title": "🍽️ Makan Siang / Kuliner",
    "start_minute": 660,
    "end_minute": 780
  },
  {
    "weekday": 1,
    "title": "🎮 Playtime & Game",
    "start_minute": 780,
    "end_minute": 900
  },
  {
    "weekday": 2,
    "title": "🎮 Playtime & Game",
    "start_minute": 780,
    "end_minute": 900
  },
  {
    "weekday": 3,
    "title": "🎮 Playtime & Game",
    "start_minute": 780,
    "end_minute": 900
  },
  {
    "weekday": 4,
    "title": "🎮 Playtime & Game",
    "start_minute": 780,
    "end_minute": 900
  },
  {
    "weekday": 5,
    "title": "🎮 Playtime & Game",
    "start_minute": 780,
    "end_minute": 900
  },
  {
    "weekday": 6,
    "title": "🌳 Jalan-jalan / Aktivitas Luar",
    "start_minute": 780,
    "end_minute": 900
  },
  {
    "weekday": 7,
    "title": "🌳 Jalan-jalan / Aktivitas Luar",
    "start_minute": 780,
    "end_minute": 900
  },
  {
    "weekday": 1,
    "title": "📖 Baca Buku / Santai",
    "start_minute": 900,
    "end_minute": 1020
  },
  {
    "weekday": 2,
    "title": "📖 Baca Buku / Santai",
    "start_minute": 900,
    "end_minute": 1020
  },
  {
    "weekday": 3,
    "title": "📖 Baca Buku / Santai",
    "start_minute": 900,
    "end_minute": 1020
  },
  {
    "weekday": 4,
    "title": "📖 Baca Buku / Santai",
    "start_minute": 900,
    "end_minute": 1020
  },
  {
    "weekday": 5,
    "title": "📖 Baca Buku / Santai",
    "start_minute": 900,
    "end_minute": 1020
  },
  {
    "weekday": 6,
    "title": "☕ Cafe Hopping / Bersantai",
    "start_minute": 900,
    "end_minute": 1020
  },
  {
    "weekday": 7,
    "title": "☕ Cafe Hopping / Bersantai",
    "start_minute": 900,
    "end_minute": 1020
  },
  {
    "weekday": 1,
    "title": "🍽️ Makan & Persiapan Les",
    "start_minute": 1020,
    "end_minute": 1080
  },
  {
    "weekday": 2,
    "title": "🍽️ Makan & Persiapan Les",
    "start_minute": 1020,
    "end_minute": 1080
  },
  {
    "weekday": 3,
    "title": "🍽️ Makan & Persiapan Les",
    "start_minute": 1020,
    "end_minute": 1080
  },
  {
    "weekday": 4,
    "title": "🍽️ Makan & Persiapan Les",
    "start_minute": 1020,
    "end_minute": 1080
  },
  {
    "weekday": 5,
    "title": "🍽️ Makan & Persiapan Les",
    "start_minute": 1020,
    "end_minute": 1080
  },
  {
    "weekday": 6,
    "title": "🏠 Pulang / Istirahat",
    "start_minute": 1020,
    "end_minute": 1080
  },
  {
    "weekday": 7,
    "title": "🏠 Pulang / Istirahat",
    "start_minute": 1020,
    "end_minute": 1080
  },
  {
    "weekday": 1,
    "title": "🇬🇧 English Academy / Bebas*",
    "start_minute": 1080,
    "end_minute": 1260
  },
  {
    "weekday": 2,
    "title": "🇬🇧 English Academy / Bebas*",
    "start_minute": 1080,
    "end_minute": 1260
  },
  {
    "weekday": 3,
    "title": "🇬🇧 English Academy / Bebas*",
    "start_minute": 1080,
    "end_minute": 1260
  },
  {
    "weekday": 4,
    "title": "🇬🇧 English Academy / Bebas*",
    "start_minute": 1080,
    "end_minute": 1260
  },
  {
    "weekday": 5,
    "title": "🇬🇧 English Academy / Bebas*",
    "start_minute": 1080,
    "end_minute": 1260
  },
  {
    "weekday": 6,
    "title": "🌙 Acara Malam / Bebas",
    "start_minute": 1080,
    "end_minute": 1260
  },
  {
    "weekday": 7,
    "title": "🌙 Acara Malam / Bebas",
    "start_minute": 1080,
    "end_minute": 1260
  },
  {
    "weekday": 1,
    "title": "🎧 Podcast & Tidur",
    "start_minute": 1260,
    "end_minute": 1350
  },
  {
    "weekday": 2,
    "title": "🎧 Podcast & Tidur",
    "start_minute": 1260,
    "end_minute": 1350
  },
  {
    "weekday": 3,
    "title": "🎧 Podcast & Tidur",
    "start_minute": 1260,
    "end_minute": 1350
  },
  {
    "weekday": 4,
    "title": "🎧 Podcast & Tidur",
    "start_minute": 1260,
    "end_minute": 1350
  },
  {
    "weekday": 5,
    "title": "🎧 Podcast & Tidur",
    "start_minute": 1260,
    "end_minute": 1350
  },
  {
    "weekday": 6,
    "title": "🎧 Istirahat Malam",
    "start_minute": 1260,
    "end_minute": 1350
  },
  {
    "weekday": 7,
    "title": "🎧 Istirahat Malam",
    "start_minute": 1260,
    "end_minute": 1350
  }
]$schedule$::jsonb)
    AS source(weekday integer, title text, start_minute integer, end_minute integer);
END
$seed$;
