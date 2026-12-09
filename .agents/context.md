---
project_id: fyura-productivity
status: observed-context-not-build-verification
updated: 2026-12-08
---

# fyura-productivity — konteks singkat

Root: `C:/dev/apps/personal/fyura-productivity`.
Tujuan: Fyura Workspace adalah ruang kerja personal untuk aktivitas harian, ritme, proyek, dan pipeline karier.

## Baca sesuai scope
Indeks awal: `README.md`. PRD/SRS/design/ADR/roadmap/state tetap internal proyek; gunakan indeks existing, jangan membuat salinan bersaing.
Global: `C:/knowledge/Obsidian-Vault/01-global/agent-context/bootstrap.md`. Workflow: skill `atomic-delivery`; standards global dibaca hanya bagian yang relevan, override/hasil ukur dicatat internal.

## Perintah terdeklarasi, belum dieksekusi
`dev` → `next dev`; `build` → `next build`; `start` → `next start`; `lint` → `eslint .`; `typecheck` → `tsc --noEmit`; `test` → `vitest run`
Jangan menjalankan full build/test/E2E saat startup. Contract/test-first dan targeted RED/GREEN kecil; cek berat pada checkpoint 3 batch/30 menit atau lebih awal karena risiko.

## Catatan/unknowns
- AGENTS.md menyebut branch refactor/v2-ui-architecture dan workflow commit, tetapi .git tidak ada di root saat audit; klaim branch dan hasil tes historis tidak diverifikasi.
- Tetap personal modular workspace; finance, personal notes/learning, private room, Google Workspace out of scope; larangan push tanpa izin dan migrasi append-only harus dipertahankan.
- Tidak ada .git langsung pada root saat audit; branch/working history tidak diasumsikan tersedia. Jangan init Git otomatis.

