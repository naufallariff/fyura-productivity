# Fyura — Design System & Frontend Architecture

**Version:** 2.0 (30 November 2026)  
**Scope:** Public exhibition (`/foundation`, `/login`) and authenticated workspace (`/dashboard`, `/daily-tracker`, `/weekly-scheduler`, `/projects`, `/jobs`, `/settings`, `/profile`).

---

## 1. Design Philosophy & Visual Language

Data tables use one adaptive component across Job, Finance and Dashboard value reports: six initial rows, Compact/Comfortable, full width automatic column layout, container-based priority hiding with row disclosure, then labelled cards below 600px. Essential identity/amount/action columns remain visible; hidden-column filters stay available through Filter columns. Native filter dialogs restore focus on Escape. The Job Sheets panel reports linking, sync time and explicit conflicts without credential fields. Contract and browser evidence: [adaptive tables and Job Sheets](../job-sheets-and-adaptive-tables.md).

Settings includes an authenticated AI agents tab with a credential-free local stdio setup guide, tool scope, account separation and verification checklist. The guide has no save action or credential fields; four tabs use two columns on narrow screens. Foundation retains its three appearance preview tabs. Connection status remains explicitly unverified by the UI. See [MCP contract](../mcp.md).

Fyura is a personal productivity workspace built on **Apple-clean hierarchy** paired with **expressive spectrum color** and **liquid/frosted glass depth**.

- **65–80% Calm Neutral / Frosted Workspace:** Content, tables, calendars, and forms live on high-legibility neutral glass surfaces so data leads.
- **20–35% Purposeful Spectrum Accents:** Six coordinated spectrum tokens drive primary actions, KPI indicators, orbit motifs, and pocket notes.
- **Full-Width Desktop Composition:** Zero narrow global `max-width` wrappers; outer gutter `16px` (`8px` mobile), sidebar `244px` (`76px` collapsed), navbar `56px` transparent glass.
- **Deliberate Dark Mode:** Navy-tinted neutral surfaces (`#101522` canvas, `rgba(31, 39, 59, 0.84)` surface), crisp rim highlights, and independent foreground/background pairs—never a mechanical light-mode inversion.

---

## 2. Color System & Token Architecture

Source of truth: [`src/styles/tokens.css`](../../src/styles/tokens.css), [`src/styles/surfaces.css`](../../src/styles/surfaces.css), and [`src/styles/controls.css`](../../src/styles/controls.css).

### 2.1 Core Spectrum Tokens

| Token      | Value     | Primary Role                                          |
| ---------- | --------- | ----------------------------------------------------- |
| `--aqua`   | `#06d6c6` | Flow, clarity, Account access surface, orbit accents  |
| `--blue`   | `#185be8` | Structural depth, Bento exhibition, orbit accents     |
| `--violet` | `#6842f5` | Focus identity, interactive states, orbit accents     |
| `--pink`   | `#c51b62` | High-priority signals (follow-ups due), orbit accents |
| `--orange` | `#ff853c` | Warm contrast, Saturday pocket note, orbit accents    |
| `--lime`   | `#c6f32f` | Primary CTA (`--accent`), active nav, orbit accents   |

### 2.2 Derived Ambient & Surface Tokens

All background ambient glows (`--ambient-a/b/c`), edge orbits, and Weekly Scheduler dark pocket notes (`--note-lime` through `--note-orange`, plus `--note-teal: #1b1d22`) are derived via `color-mix()` from the six core spectrum tokens and `--canvas`/`--ink`. Updating a core token propagates across the entire UI automatically.

### 2.3 Surface & Contrast Contract

- **Every surface owns its foreground pair:** Dark surfaces (`tone="ink"`, dark pocket notes, `Account access` white-text card) enforce `#ffffff` primary text and `rgba(255, 255, 255, 0.86–0.9)` secondary text.
- **Nested inputs & buttons:** Controls never blindly inherit colored parent text; `.button--secondary` and `.field-input` use `--field-bg` / `--field-ink` (`#f8faff` / `#20263c` light; `#222e46` / `#f0f4ff` dark).
- **Focus visibility:** All interactive controls preserve a visible `3px` `--focus` ring. Pill containers like `.command-input` apply `:focus-within` on the outer pill so no harsh inner box appears.

---

## 3. Global Backdrop & Hero Orbit System

- **Global Workspace Backdrop ([`background.tsx`](../../src/components/foundation/background.tsx)):** Subtle radial ambient washes paired with signature circular SVG orbits (`--aqua`, `--lime`, `--violet`, `--pink`, `--blue`) across all pages. Respects `aurora`, `mist`, and `solid` background preferences.
- **Black Orbit Hero Cards ([`hero-orbits.tsx`](../../src/components/foundation/hero-orbits.tsx)):** Every workspace page (`/dashboard`, `/daily-tracker`, `/weekly-scheduler`, `/projects`, `/jobs`, `/settings`, `/profile`) opens below `PageHeading` with a black (`tone="ink"`) card featuring a **unique SVG orbit arrangement** and concise **design-essence typography** (no quotation marks, no duplicated page titles).

---

## 4. Typography, Spacing & Motion

- **Font:** Self-hosted `InterVariable.woff2` (`--font-inter`) with `System` fallback; tabular numerals (`font-variant-numeric: tabular-nums`) on all KPIs, durations, and counts.
- **Scale & Density:** Supports user `fontScale` (`90–120%`) and `density` (`comfortable` / `compact`).
- **Motion:** `100–140ms` feedback, `160–200ms` state transitions, `200–260ms` overlays with `cubic-bezier(0.2, 0.8, 0.2, 1)`. Zero `transition: all`. Canvas drag/resize uses `requestAnimationFrame` throttling with zero CSS lag during active pointer movement.

---

## 5. Layout & Module Patterns

| Module / Route                                 | Key Pattern & Contract                                                                                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Foundation** (`/foundation`)                 | Public Design System Exhibition: live appearance studio + asymmetric 12-col Bento showcase of spectrum, orbits, and controls.                           |
| **Dashboard** (`/dashboard`)                   | Customizable 12-column report bento with a complete default layout and a widget builder with preview.                                                   |
| **Daily Tracker** (`/daily-tracker`)           | Actual `time_blocks` only (`uniqueMinutes` primary); 15-min drag create/move/resize; browser-local weekly-resetting timer & agenda checkmarks.          |
| **Weekly Scheduler** (`/weekly-scheduler`)     | 7 hanging pocket notes in dark spectrum tones with white text, independent scroll, fold/unfold, and full-day frosted dialog.                            |
| **Project Tracker** (`/projects`)              | Hero card above board selector; optimistic drag-anywhere Kanban cards + serialized background queue (`0ms` live KPI updates).                           |
| **Job Tracker** (`/jobs`)                      | Table/board views; relaxed optional entry (`"-"` fallback, safe URI filtering); dated confirmation & follow-up timeline.                                |
| **Profile** (`/profile`)                       | Single oversized circular avatar (`124px`) in black orbit hero + aqua `Account access` card with white text and adaptive dark/light personalize button. |
| **Personal Finance** (`/finance/*`)            | Cash-flow trends, allocation, and comparison bars in bento cards. Keep long ranked lists in details and give balances and debts room to scan.           |
| **Private Room** (`/private-room`)             | Filterable habit bento with signed counts, recorded-day coverage, period comparison, and a continuously scrolling edit history.                         |
| **Notes** (`/notes`)                           | Category-colored note grid, focused editor dialog, and separate graph view.                                                                             |
| **Gmail and Calendar** (`/email`, `/calendar`) | Connected operational views. Calendar Day/Week keeps event controls aligned in one scrollport.                                                          |

---

## 6. Accessibility, Security & Verification

- **Accessibility:** `44px` minimum touch targets, keyboard navigation across `Select`, `Dialog`, `Tabs`, and `SearchDialog`, `aria-live` / `role="status"` feedback, and `prefers-reduced-motion` / `reduceTransparency` support.
- **Public vs Protected Boundary:** Only `/login` and `/foundation` (plus `/api/health`, `/api/auth/*`, `/icon.svg`) are publicly accessible. All workspace pages enforce `requireAccount()`, and `/api/v1/*` enforces session, `ALLOWED_EMAILS`, `Origin` match, rate limits, and PostgreSQL RLS.

## Report bento layout (13 December 2026)

- Dashboard uses one canvas for default and custom widgets. A fresh canvas previews 11 editable report presets, with separate charts for daily routine and habit tracking. Users can save the full default dashboard or add missing reports to an existing canvas. The editor shows each source, compatible measures and charts, calculations, preview and placement. Desktop drag or resize snaps to grid tracks. Row, column, width and height controls offer the same placement options. Tablet and mobile reflow preserve the order of saved coordinates.
- Editor research: [Google Sheets chart setup](https://support.google.com/docs/answer/63824?hl=en), [Grafana panel editor](https://grafana.com/docs/grafana/latest/visualizations/panels-visualizations/panel-editor-overview/), and [Grafana custom dashboard layout](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/create-dashboard/).

- Keep reading order in the DOM and place cards in the same order on the grid. Start cards at the top of the row and let each card use its content height. Use the saved density tokens for card padding and grid gap. Small screens stack cards.
- Keep the first screen readable. Use a few ranked rows at the same scale as the complete data, and open the full list in a dialog so adjacent cards stay put. Place longer groups that benefit from horizontal scanning, such as wallet balances and debts, on their own grid row.
- Daily time-block history, Job follow-up and application history, and Private Room history start with five entries and reveal more during scrolling. Keep row actions available as the history grows.
- The Calendar Day/Week time grid begins directly under the date header. A header count on dates with all-day events opens their list. Event editing and the Month and Schedule views keep the original event type.
- Settings previews report density. Profile previews dates in the selected reporting time zone and shows the weekly reset rule. Foundation Studio provides a synthetic chart and detail dialog with its own density toggle.

References: [Microsoft Learn, dashboard hierarchy and clutter](https://learn.microsoft.com/en-us/power-bi/create-reports/service-dashboards-design-tips), [MDN, grid auto-placement and source order](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Auto-placement).
