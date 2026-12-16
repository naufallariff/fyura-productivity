# Fyura — Design System & Frontend Architecture

**Version:** 3.0 (16 December 2026)  
**Scope:** Public identity (`/login`, `/foundation`), mobile app launcher (`/home`), and authenticated workspace (`/dashboard`, `/daily-tracker`, `/weekly-scheduler`, `/projects`, `/jobs`, `/finance/*`, `/notes`, `/private-room`, `/email`, `/calendar`, `/settings`, `/profile`).

---

## 1. Design Philosophy & Visual Language

Fyura is a personal productivity workspace built on **Apple-clean hierarchy**, **strict 4px spacing rhythm**, **expressive spectrum accents**, and **liquid/frosted glass depth**.

- **65–80% Calm Neutral / Frosted Workspace:** Content, charts, tables, calendars, and forms sit on high-legibility neutral glass surfaces so data leads immediately.
- **20–35% Purposeful Spectrum Accents:** Six coordinated spectrum tokens drive primary actions, data series, active states, and module launcher icons—never random rainbow badges or fake sparklines.
- **Strict 4px Apple Spacing Scale:** Every margin, padding, gap, and control height snaps to multiples of `4px` (`4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64`).
- **Full-Width Desktop & One-Thumb Mobile:** Desktop uses a single collapsible sidebar (`244px` to `76px`) with zero narrow `max-width` wrappers. Mobile (`<= 820px`) uses a **5-item labeled bottom tab bar** (`Dashboard`, `Today`, **Home** [elevated center button], `Finance`, `Notes`) plus the **`/home` module launcher hub** (one-thumb icon grid).
- **Zero Browser-Default UI:** No visible browser scrollbars (`scrollbar-width: none`), no native `<input type="date">`, `type="time"`, `type="datetime-local"`, `<datalist>`, or unstyled `<input type="checkbox">` (styled globally in `src/styles/controls.css`).
- **PWA Support:** Standalone installable app (`src/app/manifest.ts`, `public/sw.js`, `PwaController`) for mobile and desktop with offline static shell caching and update reload banner.
- **Operational Pages Are Data-First:** Black orbit hero cards are reserved exclusively for identity/exhibition pages (`/foundation`, `/login`, `/profile`). Operational screens open directly with a compact heading and live visual data above the fold.
- **Deliberate Dark Mode:** Navy-tinted neutral surfaces (`#101522` canvas, `rgba(31, 39, 59, 0.84)` surface), crisp rim highlights, and independent foreground/background pairs.

---

## 2. Color System & Token Architecture

Source of truth: [`src/styles/tokens.css`](../../src/styles/tokens.css), [`src/styles/surfaces.css`](../../src/styles/surfaces.css), and [`src/styles/controls.css`](../../src/styles/controls.css).

### 2.1 Core Spectrum Tokens

| Token      | Value     | Primary Role                                                |
| ---------- | --------- | ----------------------------------------------------------- |
| `--aqua`   | `#06d6c6` | Flow, clarity, Account access surface, Calendar/Daily cues  |
| `--blue`   | `#185be8` | Structural depth, Projects/Portfolio cues                   |
| `--violet` | `#6842f5` | Focus identity, interactive states, Private Room/Notes cues |
| `--pink`   | `#c51b62` | High-priority signals (follow-ups due), Jobs cues           |
| `--orange` | `#ff853c` | Warm contrast, Email/Saturday pocket cues                   |
| `--lime`   | `#c6f32f` | Primary CTA (`--accent`), active navigation indicator       |

### 2.2 Spacing & Radius Tokens (4px Grid)

| Token              | Value  | Typical Use                                                   |
| ------------------ | ------ | ------------------------------------------------------------- |
| `--space-1`        | `4px`  | Micro icon gaps, tight label offsets                          |
| `--space-2`        | `8px`  | Inside controls, compact mobile outer gutter                  |
| `--space-3`        | `12px` | Compact grid gap, list row padding                            |
| `--space-4`        | `16px` | Default grid gap, compact panel padding, desktop outer gutter |
| `--space-5`        | `20px` | Medium section spacing, comfortable mobile panel padding      |
| `--space-6`        | `24px` | Comfortable panel padding, section breaks                     |
| `--space-8`        | `32px` | Major layout breaks                                           |
| `--radius-control` | `12px` | Buttons, inputs, compact chips                                |
| `--radius-panel`   | `20px` | Standard glass cards and panels                               |
| `--radius-shell`   | `28px` | Floating desktop sidebar & large hero containers              |

### 2.3 Surface, Safe-Area & Contrast Contract

- **Every surface owns its foreground pair:** Dark surfaces (`tone="ink"`, dark pocket notes) enforce `#ffffff` primary text and `rgba(255, 255, 255, 0.86–0.9)` secondary text.
- **Safe areas:** `viewportFit: "cover"` is enabled in `src/app/layout.tsx` so `env(safe-area-inset-*)` protects notches and home indicators.
- **Focus visibility:** All interactive controls preserve a visible `3px` `--focus` ring on `:focus-visible`.

---

## 3. Navigation Architecture

- **Desktop (`> 820px`):** Single left collapsible sidebar (`Workspace`, grouped collapsible modules, footer dock) + sticky transparent glass topbar (`56px`). Zero bottom bar.
- **Mobile (`<= 820px`):**
  - Sticky compact topbar (`56px`) with menu button, page context, search, theme toggle, and account avatar.
  - **Minimal Bottom Tab Bar:** Fixed frosted bar at the bottom with **4 labeled destinations** (`Home`, `Dashboard`, `Today`, `Finance`), `48px` minimum tap targets, and `padding-bottom: env(safe-area-inset-bottom)`.
  - **`/home` App Launcher Hub:** Visual icon-tile grid (styled like native mobile super-apps such as GoPay/ShopeePay) grouping Productivity, Finance, Personal, Google Workspace, and Account modules with zero clutter.

---

## 4. Typography, Motion & Psychology

- **Font:** Self-hosted `InterVariable.woff2` (`--font-inter`) with system fallback; `tabular-nums` on all KPIs, amounts, dates, and counts.
- **Psychology & Visual Hierarchy:**
  - **50ms Clarity:** Crisp alignment, balanced whitespace, and direct visual KPIs answer the primary screen question in `<5s`.
  - **Chunking:** Related controls and stats live in compact visual blocks; avoid walls of prose.
  - **Compositor-Only Motion:** Animate `transform`, `opacity`, and `filter` only. Never use `transition: all`.
- **Timing & Press:**
  - Feedback / press scale (`0.96`): `120ms` `ease-out`
  - State transitions: `160–180ms` `cubic-bezier(0.2, 0, 0, 1)`
  - Overlays & drawers: `240ms` (exits faster than enters)
  - Respect `@media (prefers-reduced-motion: reduce)` and user `reduceMotion` preference.
  - Gate hover styles with `@media (hover: hover)` so touch taps never latch hover states.

---

## 5. Module Patterns

| Route                                  | Pattern                                                                                               |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `/home`                                | Mobile-first visual app launcher hub with quick module tiles grouped by category                      |
| `/dashboard`                           | Data-first 12-column customizable report bento (no decorative hero banner)                            |
| `/daily-tracker`                       | Actual `time_blocks` only (`uniqueMinutes` primary), visual meters, 15-min drag + keyboard controls   |
| `/weekly-scheduler`                    | 7 hanging dark spectrum pocket notes with white text and independent scroll                           |
| `/projects`                            | Optimistic Kanban board + compact KPI header                                                          |
| `/jobs`                                | Adaptive `<DataTable>` + board view + Job Sheets sync panel                                           |
| `/finance/*`                           | Overview, Portfolio, Cashflow & Debt, and Explorer using shared `<DataTable>` and range-synced charts |
| `/notes`                               | Category-colored sticky grid, Write/Preview dialog, Wiki-links & Graph view                           |
| `/private-room`                        | Protected habit bento with signed counts, coverage, period comparison, and edit history               |
| `/email`, `/calendar`                  | Connected Google Workspace views with aligned scrollports and continuous scroll                       |
| `/settings`, `/profile`, `/foundation` | Appearance/AI agents settings, Profile identity hero (orbit), public Foundation studio (orbit)        |

---

## 6. Accessibility & Verification Standards

- Minimum touch targets: `44×44px` globally, `48px` height in mobile bottom bar.
- Single `<main>` landmark, skip link, semantic `<nav>`/`<button>`/`<a>`, `aria-current="page"` on active links.
- Adaptive tables use container-based Priority+ columns, row disclosure (`+`), and labelled mobile cards below `600px`.
- Verify changes across `320px`, `360px`, `375px`, `390px`, `1280px`, and `1440px` in light & dark modes alongside `vitest`, `tsc --noEmit`, `eslint`, and production `next build`.
