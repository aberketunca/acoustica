# akustikko

akustikko is a browser-based 3D room builder for acoustic planning. You build a room,
set its dimensions, and arrange furniture and studio equipment from a catalog, viewed
in an elevated Sims style perspective with a freely rotatable camera.

Acoustic analysis is not implemented yet. The app does not show any acoustic results.

## Stack

- React 18, TypeScript, Vite
- Three.js via @react-three/fiber and @react-three/drei
- Zustand for editor state (room, placed objects, selection)
- Plain CSS and CSS Modules

## Run it locally (macOS)

```bash
npm install
npm run dev      # dev server at http://localhost:5173
```

Other scripts:

```bash
npm run typecheck   # TypeScript, no emit
npm run build       # type check and production build
npm run preview     # preview the production build
```

## Using the editor

- Place objects: click a catalog item, then click the floor. Placement stays armed so
  you can drop several of the same item.
- Select: click an object in the room to edit it in the right panel.
- Move: drag a selected object across the floor. Camera orbit pauses while dragging.
- Rotate: press R (Shift+R reverses) or use the Rotate buttons, in 90 degree steps.
- Delete: press Delete or Backspace, or use the Delete button.
- Cancel placement or deselect: press Esc.
- Camera: left drag to orbit, scroll to zoom, right drag to pan. Reset view recenters.
- Grid: toggle from the viewport control.
- Room size: edit Length, Width, Height in the right panel. Furniture that would fall
  outside a smaller room is moved back inside automatically.
- Save, Load, Clear: Save writes the current room to local storage, Load restores it,
  Clear removes all objects.

Objects are clamped to stay inside the walls. Room, grid, and furniture all use meters
as the single world unit.

## Project structure

```
src/
  components/   Toolbar, catalog panel, inspector panel, viewport controls, icons
  scene/        Canvas setup, room shell, lighting, furniture geometry, interaction
  store/        Zustand editor store (room, objects, selection, placement, persistence)
  data/         Furniture catalog and default room dimensions (single source of truth)
  types/        Domain TypeScript types
  utils/        Geometry and coordinate helpers (bounds clamping, rotation, footprint)
  hooks/        Keyboard shortcuts
  styles/       Global CSS and design tokens
```

Scene rendering is separated from room and object state and from catalog data. No
placements are hardcoded in the scene; everything renders from the store.
