# Fyura AI Agents, MCP & Local Auth Guide

This guide consolidates local MCP setup, pairing security, and supported operations for native Codex and Antigravity (AGY) clients.

## 1. Canonical Workspace & Adapter Boundary

- **Canonical checkout:** `C:/dev/apps/personal/fyura-productivity` (use absolute paths from this root).
- **Initial tools:** Native Codex/AGY expose `fyura_describe` and `fyura_read` by default (read-only). Writes require explicit local enrollment and are disabled on public/browserless adapters.
- **Security rules:** Never read or extract browser session cookies, store secrets in config files, or bypass API auth, origin checks, or PostgreSQL `withUser()` RLS.

## 2. Local Agent Pairing (PKCE + Windows DPAPI)

- **Feature flag:** `AGENT_PAIRING_ENABLED=0` by default (migration `0014_agent_pairing.sql` is generated, not applied to production).
- **Flow:** Browser PKCE S256 + loopback callback (`127.0.0.1`) issues 7-day user-bound credentials (`read-only` or `read + 7 writes`), hashed on server and encrypted client-side via Windows DPAPI `CurrentUser` per origin and profile.
- **Endpoints & caps:** `/api/agent/rpc` checks token, scope, and allowlist per call (120 lookup/min/instance, 64 KiB input cap, 512 KiB response cap).

## 3. Supported Read & Write Operations

- **Read resources (`fyura_read`):** `dashboard`, `daily_tracker`, `weekly_scheduler`, `projects`, `jobs`, `categories`, `profile` (paginated, max 100/page). Notes, Finance ledgers, Google Email/Calendar, and Private Room are excluded from MCP writes.
- **Indonesian usage prompts:**
  - _"Cek ringkasan dashboard dan jam fokus minggu ini lewat Fyura MCP."_
  - _"Lihat daftar aplikasi kerja di Job Tracker yang follow-up-nya jatuh tempo."_
  - _"Tampilkan daftar blok waktu Daily Tracker hari ini."_
