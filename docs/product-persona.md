# Product Persona and Visual Preferences

This document records the owner's stated preferences. Use them to guide choices when requirements are open; they do not override accessibility, product requirements, or confirmed product behavior. FigCraft is a rough reference; the latest owner review and approved creative compositions have visual priority.

The consolidated visual specification is [frontend/DESIGN.md](frontend/DESIGN.md). Preserve the approved vivid hero, its typography and composition. The latest review asks for more neutral breathing room, restored clear/frosted glass, the background palette from `ui-references/pallate-ref/pallate-ref.jpeg`, and a deliberately balanced dark mode. Lime (yellow-green) and red-pink accents are explicitly welcome. Deep pink surfaces use white text; adjust the fill to preserve contrast. Use strong color selectively rather than saturating every settings card. No separate per-color theme picker. Input/select/dropdown and alignment must form one shared component system. Every nested surface owns a readable text/background pair; never inherit dark text onto a dark inset.

## Visual bias

- Apple Human Interface Guidelines are a preferred reference for clarity, hierarchy, restraint, and interaction consistency.
- Preferred direction: clean, expressive, vivid color with confident contrast; bento layouts where the content benefits; liquid or lightly frosted glass surfaces; smooth, fluid motion; Apple-like typography such as San Francisco when legally and technically available.
- 3D depth and theme transitions are welcome when they remain subtle, quick, readable, and optional under reduced-motion settings.
- Creative exploration is welcome within a coherent visual system. Do not produce generic dashboard layouts or add decorative glass, gradients, glow, or motion without serving the content.
- Light mode is the default preference; dark mode should also be designed deliberately.

- The logo should be a recognizable non-letter brand symbol, not a typographic F/initial monogram. The application name may remain a secondary label.
- Profile avatars must be circular, including profile, sidebar and account menu (owner correction, 28 November 2026).
- Weekly schedule cards must have no emoji and no entry-count label below the weekday. Keep a non-table presentation. Use compact colorful hanging pocket-note cards with vivid medium colors, independent scrolling, fold/unfold and a centered full-day view with smooth optional animation.

## Desktop layout

- Prefer a wide, full-width desktop workspace with small outer gutters. Use available width to show more useful content. Avoid narrow centered dashboard containers and excessive empty margins.
- Keep density balanced: compact panels and consistent spacing, readable controls and text, with modern Apple-like restraint. Text-heavy passages may retain a readable measure inside otherwise full-width layouts.

## Interaction and information preferences

- Favor clear composition, balanced action placement, useful information density, and legible data.
- Reuse consistent select/dropdown and search patterns. Do not invent a new search visual treatment for each page.
- Prefer flexible layouts and user control only when the feature has a clear editing model and its complexity is justified.
- Use short, understandable labels without losing meaningful information.

## Applying the preference

1. Start with the latest owner review and approved creative compositions. Consult supplied reference images and FigCraft as rough context, not binding layouts.
2. Use this persona to guide unresolved visual choices, not to replace the reference.
3. Ask only when a reference conflict materially affects interaction, information hierarchy, or a lasting design-system choice.
4. Maintain contrast, keyboard access, responsive layouts, reduced-motion support, and readable typography even when a decorative preference would otherwise conflict.

Latest material correction (28 November 2026): small controls float using soft elevation, without permanent outline borders. Dialogs and the mobile drawer must conceal background text behind opaque frosted material. Floating navbar glass remains transparent. Preserve visible keyboard focus/error indicators. Profile panels need consistent gaps; Personalize your workspace uses a white floating action. Design references are local files and must not be committed.
