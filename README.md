# acoustica

<<<<<<< HEAD
acoustica is a browser-based 3D room builder for acoustic planning. You build a room,
set its dimensions, and arrange furniture and studio equipment from a catalog, viewed
in an elevated Sims style perspective with a freely rotatable camera.
=======
coust is a browser based 3D room builder for acoustic planning, styled like a PS1 era
game. Build a room, furnish it, and get rough estimates of where it is likely to have
acoustic problems.
>>>>>>> bf9f495 (feat(acoustics): add room modes, RT60 analysis, and PS1 visual style)

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck
npm run build
```

## Deploy to Cloudflare

`npm run build` writes the finished site to `out/`. It is 10 files and about 3.6 MB, plain
static files with no server code. Upload that folder, not the project, which has thousands
of files in `node_modules`.

- Dashboard: Workers and Pages, create a Worker or Pages project with direct upload, and
  drag in the `out` folder (or `out.zip`).
- Command line: `npx wrangler deploy`. `wrangler.jsonc` already points at `out`.

The site is served from the root of its address, which is what the build expects.

## Editor

- Place: pick an item in the catalog, then click the floor. Placement stays armed.
- Select and move: click an object, drag it across the floor.
- Rotate: R (Shift+R reverses) or the buttons, in 90 degree steps.
- Duplicate: Ctrl or Cmd + D. Delete: Delete or Backspace.
- Undo and redo: Ctrl or Cmd + Z, Shift+Z or Y.
- Esc cancels placement or clears the selection.
- Camera: drag to orbit, scroll to zoom, right drag to pan.
- Panels: Catalog, Room (dimensions and the selected item or window) and Report (notes,
  reverb, modes) each have a close button, and the bottom bar reopens them. On a phone
  they start closed, cover the full width, and open one at a time. Picking an item from
  the catalog closes it so you can tap the floor to place. Touch works for orbit, zoom,
  placing and dragging.
- Save, Load, Clear: stored in local storage.
- Snap (on by default): objects on the floor go flush against a wall when an edge is
  within 20 cm of it, so two walls make a corner. Elsewhere their edges align to the
  0.25 m grid. The grid starts at the back left corner, and every metre is the strongest
  line. Items on a desk are not snapped.
- Resizing the room: objects against a wall move with that wall, along with anything
  resting on them. Others stay put and are pushed only when a closing wall reaches them.
  Typed dimensions apply on Enter or when you leave the field.
- Hover a marker in the room to see its issue next to the pointer and light up its line
  in Notes. Hover a note to light up its markers.
- Items stack, so monitors can sit on a desk. Whatever rests on an item moves, turns and
  duplicates with it. Delete the item or shrink it so the thing no longer fits, and what
  was on it drops to the floor. Drag the top item away to detach it. Rugs always lie on
  the floor.
- Acoustic panels are wall mounted. Click near a wall and the panel hangs on the nearest
  one, facing the room. Drag it along the wall, or past a corner to the next wall. The
  mount height is set in the right panel. Panels follow their wall when the room resizes.
- Size: rug, desk, wardrobe, bookshelf and acoustic panel can be resized in the right
  panel, either before placing (with the item armed) or after selecting it. Sizes stay
  within the room.
- Windows: pick Window under Room in the catalog, then click a wall. Drag a window along
  its wall, or set width, height, sill and position in the right panel. Windows count as
  glass in the reverb estimate.

## Acoustic estimates

All output is an estimate from room size and typical material values, not a measurement.

- Reverb: RT60 per octave band (125 Hz to 4 kHz) with the Sabine equation. The shaded band
  is 0.2 to 0.5 s, a usual range for a small listening room.
- Modes: axial room modes and the Schroeder frequency.
- Notes: rule of thumb checks for long or short decay, modes that coincide, corners
  without bass traps, monitors near walls, monitor and tweeter placement, the seat
  position, and untreated first reflection points (mirror image method, using the first
  chair as the listening position). Markers in the room show where each note applies.

There are no scores. Ray tracing and impulse responses are not implemented.

## Assets

Chair, plant, nightstand, floor lamp, coffee table and side table come from the Free
Apartment Props pack by Vuena (CC0), in `public/models`. The remaining furniture is built
from boxes and low segment cylinders in `src/scene/FurnitureGeometry.tsx`.

The PS1 look comes from `src/scene/ps1.ts` (vertex snapping, tiny nearest filtered
textures), flat shading, a half resolution canvas, and blob shadows.

## Structure

```
src/acoustics/   RT60, room modes, placement notes
src/components/  toolbar, catalog, inspector, charts, viewport controls
src/scene/       canvas, room, furniture, PS1 helpers, markers
src/store/       editor state, history
src/data/        catalog, materials, model registry, room defaults
src/types/       types
src/utils/       geometry helpers
```
