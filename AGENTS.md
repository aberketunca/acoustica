# akustikko project guidelines

akustikko is a browser-based acoustic room planning tool. The core experience is a
3D room builder inspired by The Sims Build/Buy mode: an elevated roughly 45 degree
view of a room you furnish, with a freely rotatable camera, a furniture catalog, and
direct placement, selection, movement, rotation, and deletion of objects.

These guidelines are persistent. Follow them in this session and every future one.

## Product identity

- The product is named **akustikko**. Never use the name AcoustiPlan anywhere: not in
  the interface, documentation, branding, package metadata, storage keys, or comments.
- The room is the product. The 3D scene dominates the screen. Surrounding UI is a thin
  set of building tools and panels, not a dashboard that happens to embed a 3D view.

## Interface rules

- No emojis anywhere in the UI.
- No AI-style or marketing language. No taglines, no "powered by", no persuasive copy.
- No decorative badges, pills, or "Coming soon" style labels.
- No meaningless status readouts, arbitrary scores, or progress numbers that carry no
  real information.
- No unnecessary explanatory text. Trust concise, natural labels over sentences.
- Avoid excessive hyphens, and avoid em dashes and en dashes in UI copy. Prefer short
  separate sentences or plain commas.
- Do not make the interface look like a chatbot or an AI-generated prototype. Aim for
  the tool palettes of a room-building game.

## Scope and data honesty

- Do not implement acoustic calculations yet.
- Never show invented acoustic results or placeholder data that could be mistaken for
  real analysis. If a feature does not exist, do not fake its output.

## Technical direction

- Stack: React, TypeScript, Three.js via React Three Fiber, and drei. Keep this stack.
- Preserve working code. Do not rebuild the project or rewrite working systems without
  a clear reason. Prefer targeted changes.
- Keep the architecture modular: scene rendering, editor state (store), catalog data,
  types, and utilities stay separated. Object placements live in application state, not
  hardcoded in scene components.
- Meters are the single world unit. Room, grid, and furniture stay geometrically
  consistent and derive from one source of truth.
- TypeScript stays strict. Avoid `any`. Run the type check and production build before
  reporting a task complete.

## Current furniture set

Room shell (floor and walls), bed, wardrobe, desk, chair, studio monitors, and a few
acoustic treatment objects. Keep models simple but recognizable. Prioritize reliable
interaction over visual detail.
