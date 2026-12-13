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

Batch terbaru: tabel adaptif enam baris dan sinkronisasi Job Sheets dua arah. Migrasi 0013 diterapkan; OAuth tulis disetujui owner dan live reconciliation cocok tanpa konflik. Detail/final receipt: `docs/job-sheets-and-adaptive-tables.md` dan `docs/progres.md`. Review lokal memakai origin konfigurasi localhost:3000 lewat forward loopback ke server3105; tidak ada push/deploy pada batch ini.

Integrasi MCP lokal ada di workspace utama (`8cf5aec`), dengan Settings > AI agents (`0ec5f3b`) untuk panduan config stdio dan privasi. Sesudah restore frozen lockfile berizin: 140 tes, typecheck, lint dan build terisolasi lulus. Bukti dan batas dua akun ada di `docs/progres.md` serta `docs/mcp.md`; koneksi agent nyata belum terverifikasi.

CI untuk `27cc930` lulus lint, typecheck, 123 tes di 34 file, dan build. Target migrasi terverifikasi sampai `0012`. Batas pengujian dan pekerjaan rilis ada di [progres](../docs/progres.md).
Larangan push tanpa izin dan migrasi Drizzle append-only tetap berlaku.
