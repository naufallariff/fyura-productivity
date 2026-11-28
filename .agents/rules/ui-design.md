---
trigger: glob
globs: "src/app/**/*.tsx, src/components/**/*.tsx, src/components/**/*.tsx, app/globals.css, src/styles/**/*.css"
---

# UI design and implementation

- Apply the local `ui-ux-pro-max` skill. Inspect the relevant approved screenshots and reference images before a UI batch; consult FigCraft as rough context when available.
- The latest owner review and approved creative compositions have visual priority. FigCraft is a rough reference for possible content, not a binding layout. Consult images and FigCraft when useful/available; ask only about consequential product/interaction uncertainty.
- Use shared semantic design tokens and established project components. Keep data cards readable; use glass/blur selectively and provide an opaque fallback.
- Follow a consistent spacing and typography system. Use tabular numerals for metrics where appropriate, and verify contrast, focus visibility, long text, and narrow layouts.
- Provide keyboard alternatives, visible focus, accessible names, usable touch targets, and reduced-motion behavior. Keep transitions intentional; avoid `transition-all` and unnecessary animated layout/blur.
- Reuse the established select/dropdown and search interaction patterns. Do not create one-off search controls or unsupported keyboard hints.
- Do not let visual polish invent backend behavior. Bind controls to agreed API/domain behavior; identify disabled or out-of-scope elements honestly.
