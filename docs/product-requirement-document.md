# Fyura Workspace — Product Requirements

**Checkpoint:** 16 December 2026. Branch `feat/ui-visual-mobile-overhaul` contains the unified UI, custom controls, mobile 5-tab navigation, and full PWA feature set. Release evidence and remaining checks are tracked in [Progress](progres.md).

## 1. Product goals

Job applications can reconcile with the three designated Job tabs in Google Sheets using separate write consent, owner-scoped database baselines, batched requests, explicit conflicts and controlled refresh without continuous polling. Tables adapt by available container width: six compact initial records, priority columns with details at medium widths, and labelled cards on mobile. See [the implementation contract and limitations](job-sheets-and-adaptive-tables.md).

Fyura is an allowlisted personal workspace for managing routines, projects, applications, finances, and notes. It brings reports into one customizable dashboard and gives each module its own workspace for managing records. Use the account timezone for local reporting dates, label each report's scope and calculation, and show useful loading, empty, and unavailable states.

## 2. Dashboard

| Default report       | Source and calculation                                                                                                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monthly cash flow    | Synced finance ledger. Monthly inflow, outflow, and net (inflow minus outflow) over the latest six recorded months by default. Net worth uses the all-records snapshot. |
| Portfolio allocation | Synced holdings and market prices, which may be cached. Each asset class is a share of total market value.                                                              |
| Productivity         | Unique focus minutes divided by unique activity minutes.                                                                                                                |
| Tracked time         | Unique and summed activity time, with focus and overlap shown separately.                                                                                               |
| Daily routine        | Completed agenda checks per day for the current week, through today on this browser.                                                                                    |
| Time allocation      | Recorded activity duration by category divided by all recorded activity duration, including overlaps.                                                                   |
| Night Sleep          | Unique sleep minutes, recorded start and wake times, session duration, and record completeness.                                                                         |
| Habit tracking       | Current-week agenda completion grouped by habit, using checks and planned entries through today on this browser.                                                        |
| Job pipeline         | Current non-archived applications by stage and follow-ups due.                                                                                                          |
| Project progress     | Active projects and the share of non-archived tasks in Done columns of active projects.                                                                                 |
| Notes                | Current active and archived notes plus configured category count.                                                                                                       |

- A blank canvas previews the 11-card bento. **Use default dashboard** saves it. **Add default reports** adds missing presets without replacing saved widgets. Routine and habit tracking are distinct presets from the same source.
- Widget Builder lets the owner choose a supported source, measure, chart, title, period, row limit, and position or size. It explains the calculation and previews the result. Reports link to their source module.
- Desktop supports moving by handle and resizing from eight edges or corners, with collision checks. Numeric placement controls work without dragging. Tablet and phone layouts reflow in saved reading order.
- Time reports default to seven calendar days through today. Activity metrics exclude Night Sleep. A block whose activity or category is explicitly named `Night Sleep` is classified as sleep after case and whitespace normalization. Rest and naps remain activity unless explicitly labeled Night Sleep. Session minutes are clipped to the reporting window and elapsed time, including intervals across midnight. Record completeness tracks available interval data. Subjective sleep quality is unavailable.
- Gmail, Calendar, and Private Room stay in their own modules. Opening the dashboard reads existing report data and leaves sync and widget persistence to explicit actions.

## 3. Module requirements

| Module                                     | Current behavior                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Account, Profile, Settings, and Foundation | Google OAuth and email allowlist, rolling 30-day session, private 256px WebP avatar, appearance and report-density settings, PWA install/update management, reporting timezone preview, and a public component studio (`/foundation`) with synthetic examples.                                                                             |
| Weekly Scheduler                           | Recurring weekday entries, optional categories, midnight crossing, non-blocking overlap warnings, weekly agenda checklist, and 7-item sticky pocket notes.                                                                                                                                                                                 |
| Daily Tracker                              | Enter actual time blocks, edit on a 15-minute grid, manage categories, and browse history with continuous scroll. Agenda checks and focus timer state reset Monday at 00:00 in the account timezone and remain browser-local.                                                                                                              |
| Project Tracker                            | Trello-style Kanban board and list views, explicit standard or empty board setup, checklists, labels, archive, and smooth optimistic drag-and-drop moves. Column `isDone` determines completion.                                                                                                                                           |
| Job Tracker                                | Configurable stages, relaxed optional fields, two-way Google Sheets sync, dated status and follow-up events, and continuous scrolling in the follow-up queue and application history. Unsafe URL schemes are rejected.                                                                                                                     |
| Personal Finance                           | Unified single-page hub (`/finance`, with permanent redirects from legacy sub-routes) featuring Zone A (Cashflow, Liquidity-mix Wallets, Inflow/Outflow Counterparties, Receivables/Payables), Zone B (Investments, Asset Allocation, Top Holdings, Growth Simulator with free numeric inputs), and Zone C (searchable Ledger table).      |
| Notes                                      | Tactile sticky-note board with per-note color tints (`localStorage`), interactive Knowledge Graph, and a Notion-style resizable right-side peek drawer (`sessionStorage` width, full-page on mobile). Defaults to editable Visual Preview mode with `Eye / MD` toggle, `/`-commands, `[[wiki-links]]`, and live word/char/read-time stats. |
| Private Room                               | Separate passcode boundary (`Blur / Hide` + `Alt+B`). Features 4 visual KPI cards (Radial Brain Clarity, 7-Bead Streak Ribbon, 10×10 Waffle Matrix, 7-day Sparkline), data-driven 3D Brain (`clarityPercent` + `regionHealth`), 4-axis Radar, frictionless quick log, Lollipop/Trend & Heatmap/Polar charts, and 5-column visual history.  |
| Google Workspace                           | Connected Email & Calendar hub (`/email`, `/calendar`) with top workspace switcher. Gmail resolves inline `cid:` attachments, allows scoped HTTPS images on `/email`, decodes snippet entities, and marks read optimistically. Calendar provides Day/Week/Month/Schedule grids and a _Today's Focus_ summary.                              |

### Private Room check-ins and calculations

- **Clean day** records a day without a slip. **Resisted** records urges that were resisted. **Slip** records occurrences of the tracked behavior. Resisted and slip entries can store 1–999 occurrences in a single entry, with optional local occurrence time and intensity. Older entries count as one and preserve an unknown occurrence time.
- A day with any slip is a slip day. A recorded day with resisted urges and zero slips counts toward days without a slip. Days with no entries stay unclassified and leave the denominator.
- The rolling rate divides recorded days without a slip by recorded days in a seven-day window. The period comparison separately shows how often slips occur per recorded day and how many occur per slip day. Relative change requires a nonzero prior rate. The 3D brain view is illustrative and does not report medical recovery.

## 4. Verification and release

- GitHub CI passed lint, TypeScript, 123 offline tests, and the production build for the Dashboard default update. The 11-card layout and its save interaction were verified in the browser with synthetic data, including one-column reflow at 390 px.
- The configured application database has 13 Drizzle migrations through `0012`. That receipt covers the verified migration target. Check each deployment environment separately.
- Release verification still needs an authenticated preview smoke test of Google OAuth and connected modules and a fresh cross-owner CRUD/RLS check against the intended test deployment.

## Local-only agent enrollment (14 December 2026; not released)

Settings > AI agents must support owner-authenticated PKCE/loopback approval, explicit read-only/read+seven-existing-write selection, per-agent/all revocation and seven-day expiry. Tokens never appear in Settings/config/logs; the local client protects its own origin/profile credential with Windows DPAPI. Logout revokes paired access when enabled. Existing browser session/allowlist/Origin and repository RLS boundaries remain; the dedicated agent RPC rejects unsupported resources, tenant override and writes from read-only grants. Native production clients remain read-only until a separate release/approval decision.

Migration 0014 is pending and AGENT_PAIRING_ENABLED defaults off. Local synthetic identity/domain fixtures plus actual native Codex/AGY stdio/DPAPI smoke are implementation evidence, not production login or PostgreSQL RLS evidence. No production data/migration/deploy occurred. Free-tier constraints, request budgets, release checks and rollback are specified in [Agent auth](agent-auth.md); no Google call per MCP domain operation, no keepalive/polling service, no billing/API enablement, and no guarantee of unused account quota.

## 5. References

- [Progress and release evidence](progres.md)
- [Frontend design](frontend/DESIGN.md) and [Product persona](product-persona.md)
- [Backend handbook](backend/README.md) and [Architecture evaluation](evaluasi-dan-rekomendasi.md)
- [Historical references](archive/)

## 5. System Requirements Specification (SRS)

| ID     | Module             | Route                   | Core Capabilities                                                                                                                                                                                                                                                                            |
| ------ | ------------------ | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SRS-01 | Shell & Navigation | `/home`, `*`            | Collapsible glass sidebar (`232px` / `64px`), sticky toolbar (`52px`), Cmd/Ctrl+K page search, 5-tab mobile bottom bar with elevated center `/home` button (`<= 820px`).                                                                                                                     |
| SRS-02 | Dashboard          | `/dashboard`            | 11-card customizable bento overview, Widget Builder drawer, drag/resize on desktop, single-column reflow on mobile.                                                                                                                                                                          |
| SRS-03 | Daily Tracker      | `/daily-tracker`        | 24-hour timeline with 15-min snap, overlap splitting, Night Sleep separation, browser-local agenda checkmarks & focus timer (Monday 00:00 reset).                                                                                                                                            |
| SRS-04 | Weekly Scheduler   | `/weekly-scheduler`     | 7-column recurring weekday template, overlap warnings, weekly agenda checklist, and 7-item sticky pocket notes.                                                                                                                                                                              |
| SRS-05 | Project Tracker    | `/projects`             | Trello-style Kanban columns with smooth drag-and-drop, inline card creation, checklists, labels, list view, and `isDone` completion.                                                                                                                                                         |
| SRS-06 | Job Tracker        | `/jobs`                 | Stage columns + follow-up queue, relaxed optional fields (`-` fallback), safe URI validation, two-way Google Sheets sync.                                                                                                                                                                    |
| SRS-07 | Personal Finance   | `/finance`              | Single-page hub (Zone A Cashflow & Wallets, Zone B Investments & Growth Simulator, Zone C Virtualized Ledger). Legacy `/finance/*` routes redirect permanently to `/finance`.                                                                                                                |
| SRS-08 | Notes              | `/notes`                | Sticky-note grid with per-note paper tints (`localStorage`), Knowledge Graph, and resizable Notion-style side-peek drawer (`sessionStorage` width, full-page on mobile) with `Eye / MD` toggle, Visual Rich-Text editor, `/`-commands, `[[wiki-links]]`, and word/char/read-time stats.      |
| SRS-09 | Private Room       | `/private-room`         | Separate PIN lock + `Blur / Hide` (`Alt+B` + auto-blur on tab switch). Computes `computeRecoveryState` & `summarizeHabitTimeline` for 4 KPI visuals, `Brain3D` clarity progression, 4-axis Radar, Lollipop/Trend, Heatmap/Polar, and visual history cards. Isolated from Dashboard & caches. |
| SRS-10 | Google Workspace   | `/email`, `/calendar`   | Opt-in OAuth (`gmail`, `calendar`, `sheets`). Email 3-pane inbox with `cid:` inline image resolution, scoped CSP media rules, entity decoding, optimistic `markRead`. Calendar Day/Week/Month/Schedule views + _Today's Focus_ summary.                                                      |
| SRS-11 | Settings & PWA     | `/settings`, `/profile` | Theme/font/density customization, AI agent pairing, and PWA lifecycle (`manifest.ts`, `public/sw.js`, install prompt, update reload banner, OS uninstall support).                                                                                                                           |

### Non-Functional & UI Contracts

- **Zero Browser Defaults:** No visible native scrollbars (`scrollbar-width: none`), no native `<input type="date">`, `type="time"`, `type="datetime-local"`, `<datalist>`, or unstyled `<input type="checkbox">` (styled globally in `src/styles/controls.css`).
- **Mobile Ergonomics:** Minimum `44px` touch targets and `16px` input font size below `768px`, `overflow-x: hidden` on root, bottom clearance (`92px`) for the 5-tab mobile bar.
- **Security & Privacy:** `withUser()` transaction-local RLS on PostgreSQL, strict `Content-Security-Policy` in `src/proxy.ts` (allowing `img-src https:` only on `/email` and `manifest-src 'self'; worker-src 'self'` for PWA), and zero caching of `/api/` or `/private-room` in `public/sw.js`.

## 6. Core User Flows

- **Navigation & Mobile:** Desktop uses the collapsible left glass sidebar and `Cmd/Ctrl+K` quick page finder. Mobile (`<= 820px`) uses the 5-tab bottom bar (`Dashboard`, `Today`, **Home** [elevated center], `Finance`, `Notes`) where **Home** opens `/home` for one-handed access to all modules.
- **Daily & Weekly Planning:** Create recurring blocks in `/weekly-scheduler`, check off daily agenda items and track actual `time_blocks` in `/daily-tracker` (click/drag on desktop, safe scroll on mobile).
- **Projects & Jobs:** Drag tasks across Kanban columns or quick-add inline in `/projects`; track job applications, log dated follow-ups, and reconcile with Google Sheets in `/jobs`.
- **Personal Finance (`/finance`):** Filter globally by Year, Month, or Wallet -> inspect Cashflow, Wallets liquidity mix, Top Inflows/Outflows, and Receivables/Payables -> review Investment allocation, Top Holdings, and typeable Growth Simulator -> search/filter transactions in the bottom ledger.
- **Notes (`/notes`):** Browse tinted sticky notes or Knowledge Graph -> click a note/node to open the right-side peek drawer (desktop) or full-page editor (mobile) -> edit directly in Visual Preview mode (`/` commands, `[[` links, toolbar) or toggle `MD` for raw Markdown -> drag left edge to resize panel for the current browser session.
- **Private Room (`/private-room`):** Enter 4–12 char PIN -> review Brain Clarity, Streak, Effective Days, 7-day Slip-Free KPIs, 3D Brain, and Pattern/Trigger charts -> log `Clean Day`, `Resisted Urge`, or `Slip` in 2 taps -> press `Alt+B` or `Blur / Hide` anytime.
- **Google Workspace (`/email`, `/calendar`):** Switch between Email and Calendar from the top-right workspace pill -> triage, read HTML/images, reply/forward in `/email` -> create/edit/drag events and check _Today's Focus_ in `/calendar`.
- **PWA Lifecycle (`/settings`):** Install via browser prompt or _Install Fyura App_ in Settings -> receive automatic _App update ready · Reload_ toast when a new Service Worker is available -> uninstall via OS/browser app settings.

## 7. Product Persona & Visual Tone

- **Clean Hierarchy & Expressive Color:** 65-80% calm neutral/frosted glass surfaces paired with 20-35% coordinated spectrum accents (`--aqua`, `--blue`, `--violet`, `--pink`, `--orange`, `--lime`).
- **Contrast & Surfaces:** Dark tones (`#3B5808`, `#C51B62`, `#09646B`, `#5232C9`, `#1746B5`, `#9E3E0B`, `#3F2A6E`) enforce crisp white (`#FFFFFF`) text. Small controls float with soft shadows; overlays/drawers use opaque frosted glass; floating navbar stays transparent.
- **Plain English & Zero Slop:** All UI labels, descriptions, and code comments use simple, clear English (A2-B2 level), with zero em/en dashes and zero browser-default controls.
