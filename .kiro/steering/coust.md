---
inclusion: always
---

# coust project guidelines

These guidelines are persistent and apply to every session. The full project
guidelines live in the root AGENTS.md file, included here so they stay active:

#[[file:AGENTS.md]]

In short:

- The product is named coust (formerly akustikko, do not use that name in new work).
  Never use the name AcoustiPlan anywhere. Link previews carry the name only.
- The 3D room is the product and dominates the screen. Surrounding UI is a thin set of
  room-building tools, not a dashboard with an embedded viewport.
- No emojis, marketing or AI-style language, decorative badges, meaningless status
  readouts, arbitrary scores, or unnecessary explanatory text. Avoid em dashes and
  excessive hyphens. Keep labels concise and natural.
- Acoustic output is a labeled estimate only (RT60, modes, placement notes). No scores,
  no invented numbers, no prescriptions. Visual style is PS1 low poly. See AGENTS.md.
- Keep the React, TypeScript, Three.js, React Three Fiber stack. Preserve working code
  and prefer targeted changes. Keep scene, store, data, types, and utils modular.
- TypeScript stays strict, avoid `any`, and run the type check and build before
  reporting a task done.
