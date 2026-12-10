---
project_id: fyura-productivity
status: verified-workspace-modules-active
updated: 2026-12-10
---

# fyura-productivity — konteks singkat

Root: `C:/dev/apps/personal/fyura-productivity`.
Tujuan: Fyura Workspace adalah ruang kerja personal modular untuk Dashboard, Productivity (`daily-tracker`, `weekly-scheduler`, `projects`, `jobs`), Personal Financial (`/finance` terpisah), Personal (`notes` + `private-room`), dan Google Workspace (`email`, `calendar`).

## Baca sesuai scope
Indeks awal: `README.md`, `AGENTS.md`, dan `docs/progres.md`. PRD/SRS/design/ADR/roadmap/state tetap internal proyek.
Global: `C:/knowledge/Obsidian-Vault/01-global/agent-context/bootstrap.md`. Workflow: skill `atomic-delivery`.

## Perintah terverifikasi (10 Desember 2026)
`dev` → `next dev`; `build` → `next build`; `start` → `next start`; `lint` → `eslint .` (0 error); `typecheck` → `tsc --noEmit` (lulus); `test` → `vitest run` (30/30 file, 108/108 tes lulus).
Larangan push tanpa izin dan migrasi Drizzle append-only tetap berlaku.
