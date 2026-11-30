# Product Persona and Visual Preferences

Preferences guide open visual choices; they never override accessibility, PRD behavior, or confirmed contracts. Consolidated visual spec: [frontend/DESIGN.md](frontend/DESIGN.md).

## Core Visual Direction

- **Apple-clean + expressive color:** Clear hierarchy, confident vivid color, soft liquid/frosted glass surfaces, subtle dimensional depth, smooth reduced-motion-safe transitions, and Inter variable typography. Light mode is default; dark mode is deliberately balanced (navy surfaces, visible rim, readable contrast).
- **One coordinated palette:** Aqua, blue, violet, deep red-pink (`#C51B62`), lime (`#C6F32F`), and optional orange work together with 65–80% neutral/glass workspace area. No per-color theme picker (`themeBundle` is legacy compatibility only).
- **Contrast & nested surfaces:** Every surface owns its foreground/background pair. Dark shades (dark lime `#3B5808`, deep pink `#C51B62`, deep cyan `#09646B`, deep violet `#5232C9`, deep blue `#1746B5`, deep terracotta `#9E3E0B`, deep plum `#3F2A6E`) use crisp white (`#FFFFFF`) text.
- **Floating controls & overlays:** Small controls float with soft shadows (no permanent outline borders); keyboard focus/error indicators stay visible. Dialogs, drawers, and mobile drawer use opaque frosted surfaces; floating navbar stays transparent.
- **Full-width desktop:** Use full viewport width with small outer gutters (`12px`), balanced density, and zero narrow centered container caps.

## Page & Module Preferences

- **Brand & Avatar:** Non-letter three-petal flow symbol (`src/app/icon.svg`), never an F monogram. Profile avatars are circular; `/profile` uses one oversized hero avatar (`124px`) inside a dark-lime white-text card, plus a white-text `Account access` card.
- **Overview header cards:** Every workspace page (`/dashboard`, `/daily-tracker`, `/weekly-scheduler`, `/projects`, `/jobs`) has its own distinct accented gradient overview card and context-accurate copy, with generous breathing room.
- **Dashboard:** KPI-first asymmetric 12-column Bento Grid. Drag anywhere on a card to move, resize from any of the 8 edges/corners, no grid-dimension footer clutter (`4×1 bento`), and a right-side Excel-style Widget Builder Drawer with live mini preview.
- **Weekly Scheduler:** 7 curated eccentric-yet-clean dark pocket-note cards with white text, hanging clothesline aesthetic, independent card scrolling, fold/unfold, centered full-day dialog, no emoji, and no entry-count labels.
- **Forms & Interactions:** Shared `Input`, `Field`, `Select` components; snappy optimistic updates (`0ms` UI feedback) for frequent drag-and-drop actions; relaxed, frictionless entry for personal records like Job Tracker. `ui-references/` is local-only and must never be committed.
