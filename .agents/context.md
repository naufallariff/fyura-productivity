---
project_id: fyura-productivity
status: verified-workspace-modules-active
updated: 2026-12-13
---

# fyura-productivity — konteks singkat

Root: `C:/dev/apps/personal/fyura-productivity`.
Tujuan: Fyura Workspace adalah ruang kerja personal modular untuk Dashboard, Productivity (`daily-tracker`, `weekly-scheduler`, `projects`, `jobs`), Personal Financial (`/finance` terpisah), Personal (`notes` + `private-room`), dan Google Workspace (`email`, `calendar`).

## Baca sesuai scope

Panduan pengguna agent: [docs/agents-guide.md](../docs/agents-guide.md) untuk setup client, privasi, izin, verifikasi dan troubleshooting.

Integrasi AI lokal: [docs/mcp.md](../docs/mcp.md) mencatat adapter MCP stdio Productivity, koneksi privat, kontrak dan batas E2E akun/database lokal.

Indeks awal: `README.md`, `AGENTS.md`, dan `docs/progres.md`. PRD/SRS/design/ADR/roadmap/state tetap internal proyek.
Global: `C:/knowledge/Obsidian-Vault/01-global/agent-context/bootstrap.md`. Workflow: skill `atomic-delivery`.

## Verifikasi terakhir

Auth agen local-only terbaru (14 Desember, persetujuan item33 e300 Version16): PKCE approval browser + callback loopback bounded + DPAPI CurrentUser per origin/profile, scope read atau read+7 writes diperiksa server, revoke/expiry/logout dan flag default off. Migrasi `0014` belum diterapkan. Actual native Codex/AGY masing-masing describe+synthetic write lokal PASS; bukan bukti produksi/RLS DB nyata. Kontrak, budget gratis dan release gate: `docs/agent-auth.md`; receipt native `C:/dev/ai/maintenance/fyura-mcp/native-auth-local.json`. Global config/katalog/Vault dikelola satu writer item34, tidak ditulis bersamaan oleh batch auth ini.

Routing MCP terbaru (14 Desember 2026): root utama tetap canonical; worktree `productivity-mcp` pada `92ecde1` adalah baseline lama tanpa adapter. Native Codex Orca aktif dan AGY dikonfigurasi hanya untuk `fyura_describe`/`fyura_read`, origin `https://fyura-productivity.vercel.app`, launcher `C:/dev/ai/maintenance/fyura-mcp/launch.py`. Konfigurasi belum membuktikan live read: AGY gagal tertutup `FYURA_AUTH_REQUIRED`, Codex native initialize/status timeout tanpa read. Detail status, receipt dan batas live SHA di `docs/mcp.md`; tidak ada perubahan source fungsional, branch, data, commit, push atau deploy pada batch ini.

Batch terbaru: tabel adaptif enam baris dan sinkronisasi Job Sheets dua arah. Migrasi 0013 diterapkan; OAuth tulis disetujui owner dan live reconciliation cocok tanpa konflik. Detail/final receipt: `docs/job-sheets-and-adaptive-tables.md` dan `docs/progres.md`. Review lokal memakai origin konfigurasi localhost:3000 lewat forward loopback ke server3105; tidak ada push/deploy pada batch ini.

Integrasi MCP lokal ada di workspace utama (`8cf5aec`), dengan Settings > AI agents (`0ec5f3b`) untuk panduan config stdio dan privasi. Sesudah restore frozen lockfile berizin: 140 tes, typecheck, lint dan build terisolasi lulus. Bukti dan batas dua akun ada di `docs/progres.md` serta `docs/mcp.md`; koneksi agent nyata belum terverifikasi.

CI untuk `27cc930` lulus lint, typecheck, 123 tes di 34 file, dan build. Target migrasi terverifikasi sampai `0012`. Batas pengujian dan pekerjaan rilis ada di [progres](../docs/progres.md).
Larangan push tanpa izin dan migrasi Drizzle append-only tetap berlaku.
