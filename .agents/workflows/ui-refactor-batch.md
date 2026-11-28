# UI refactor batch workflow

Use when implementing one component, component group, or page from the current approved design. Foundation already exists; do not restart it or restore deleted legacy UI.

## 1. Confirm scope and context

- Read the current checkpoint in `AGENTS.md`, the relevant PRD section, `docs/product-persona.md`, `docs/frontend/DESIGN.md`, and `.agents/rules/ui-design.md`. Read `docs/backend/README.md` for the API contract.
- Identify the exact route/component batch and the behavior/API that already exists. List uncertainty that affects interaction or data representation.
- Inspect the latest owner-approved screenshots and relevant `ui-references/` images at usable size. Consult FigCraft as a rough sketch when available/useful; it is not a binding layout and its unavailability does not block approved creative work. Do not recreate deleted UI from memory.

## 2. Reconcile design evidence

- Compare structure, hierarchy, controls, density, responsive behavior, and interactions between FigCraft and reference images.
- The latest owner review and approved creative compositions supply visual direction. FigCraft is rough context only. Ask if uncertainty changes product behavior, data hierarchy or a durable data contract; resolve routine visual composition through the approved creative direction and persona.
- Turn the agreed design into a small component inventory, responsibilities, states, and acceptance conditions.

## 3. Implement smallest complete batch

- Build or refine the smallest useful component first, then compose it into the larger section/page. Keep component boundaries aligned with behavior and ownership, not arbitrary visual fragments.
- Use the ready backend/API contract. Keep data fetching and mutation boundaries consistent with the repository's Next.js patterns.
- Use shared tokens, controls, select/dropdown, and search patterns. Keep the implementation responsive, keyboard accessible, and reduced-motion safe.
- Check `.agents/rules/performance.md` only for relevant list size, payload, rendering, caching, or interaction costs.

## 4. Verify and finish

- Compare the result with the inspected design at the relevant sizes and verify the changed interactions.
- Run focused checks for this batch and direct dependencies; do not repeat unrelated successful checks.
- Update the owning frontend/backend document and PRD delivery checkpoint with the actual completed work, focused verification, remaining gaps and next batch. Update AGENTS checkpoint when the overall continuation point or owner decision changes. Keep records current rather than adding competing status files.
- Close with the components/page completed and remaining work. Do not describe public studio checks as authenticated OAuth/form verification.

## Required batch closeout

The owner requires this order after finishing each authorized batch:

1. Update the owning status documents (PRD, frontend/backend handbook and AGENTS checkpoint as applicable) with the implementation, actual verification, pending migrations and remaining work.
2. Review and commit the batch changes. Preserve unrelated user changes/deletions and stage only the intended scope; do not push unless authorized.
3. Refresh the repository's Codebase Memory MCP index after the commit, wait for completion and report any material coverage gaps. This refers to the codebase index, not personal Codex memory.

If a step is blocked, state the exact remaining step; never claim a commit, migration or index refresh succeeded without tool evidence.

## Current continuation

Weekly UI and the authorized Drizzle seed are implemented. Owner login and profile/settings saves have been checked. The owner selected vivid hanging pocket notes with per-card scrolling, fold/unfold and a centered full-day dialog. Preserve this implemented direction: no pastel, emoji, weekday entry counts or table. Use opaque frosted dialogs/mobile drawer and floating small controls without permanent borders; keyboard focus stays visible. Keep local `ui-references/` ignored and untracked. Avatar display is circular. Finish Weekly review before Daily Tracker, then Project Tracker, Job Tracker and Dashboard last. There are no date exceptions. Daily comparison uses unique elapsed time; local timer/checkmarks remain independent.

Keep the approved creative hero and companion, full-width layout, balanced neutral/frost surfaces, reference-palette backdrop, deliberate dark mode and lime/deep-pink accents. Deep pink uses white text. Nested controls/keycaps own their foreground/background pair. Reuse shared `Input`/`Select`/`Field`; verify keyboard operation, alignment, actual compiled blur and contrast in light/dark modes. The logo is an abstract brand mark from `src/app/icon.svg`, not an F glyph. FigCraft is rough context only.
