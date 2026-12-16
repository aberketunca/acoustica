import { create } from 'zustand'
import type { FurnitureDefinition, PlacedObject, RoomDimensions } from '../types'
import { DEFAULT_ROOM, ROOM_LIMITS } from '../data/room'
import { getDefinition } from '../data/catalog'
import {
  clamp,
  clampToRoom,
  footprintsOverlap,
  makeFootprint,
  resolveSupportHeight,
  rotateQuarter,
  type SupportCandidate,
} from '../utils/geometry'

let instanceCounter = 0
function nextInstanceId(definitionId: string): string {
  instanceCounter += 1
  return `${definitionId}-${instanceCounter}`
}

/** Build a support candidate for an object (its footprint + resting heights). */
function toCandidate(obj: PlacedObject, def: FurnitureDefinition): SupportCandidate {
  return {
    id: obj.id,
    footprint: makeFootprint(obj.position, def.dimensions, obj.rotationY),
    baseY: obj.baseY,
    height: def.dimensions.height,
  }
}

/**
 * Collect the id of `rootId` plus every object transitively resting on top of
 * it. Used to exclude an object's own "stack" when recomputing its support
 * height, so dragging a desk never tries to stand the desk on its own monitors.
 */
function collectStackedIds(rootId: string, candidates: SupportCandidate[]): Set<string> {
  const byId = new Map(candidates.map((c) => [c.id, c]))
  const excluded = new Set<string>([rootId])
  let changed = true
  while (changed) {
    changed = false
    for (const c of candidates) {
      if (excluded.has(c.id)) continue
      // Resting on something already excluded, at the matching height?
      for (const exId of excluded) {
        const support = byId.get(exId)
        if (!support) continue
        if (
          Math.abs(c.baseY - (support.baseY + support.height)) < 0.001 &&
          footprintsOverlap(c.footprint, support.footprint)
        ) {
          excluded.add(c.id)
          changed = true
          break
        }
      }
    }
  }
  return excluded
}

/**
 * Compute the resting surface height for a single object given all objects in
 * the scene. `movingId` (and its stack) are excluded from its own supports.
 */
function computeBaseY(
  target: PlacedObject,
  def: FurnitureDefinition,
  allObjects: PlacedObject[],
  movingId: string,
): number {
  const candidates: SupportCandidate[] = []
  for (const o of allObjects) {
    const d = getDefinition(o.definitionId)
    if (!d) continue
    candidates.push(o.id === target.id ? toCandidate(target, def) : toCandidate(o, d))
  }
  const excluded = collectStackedIds(movingId, candidates)
  const moverFootprint = makeFootprint(target.position, def.dimensions, target.rotationY)
  return resolveSupportHeight(moverFootprint, candidates, excluded)
}

const STORAGE_KEY = 'akustikko.room.v1'
const HISTORY_LIMIT = 50

interface Snapshot {
  room: RoomDimensions
  objects: PlacedObject[]
}

function snapshotOf(state: { room: RoomDimensions; objects: PlacedObject[] }): Snapshot {
  return { room: state.room, objects: state.objects }
}

/** History fields to merge into a state update that should be undoable. */
function pushHistory(state: EditorState): { past: Snapshot[]; future: Snapshot[] } {
  return { past: [...state.past.slice(-(HISTORY_LIMIT - 1)), snapshotOf(state)], future: [] }
}

export interface EditorState {
  // ---- Room ----
  room: RoomDimensions
  setRoomDimensions: (next: Partial<RoomDimensions>) => void

  // ---- Persistence ----
  saveToStorage: () => boolean
  loadFromStorage: () => boolean
  hasSavedRoom: () => boolean
  clearRoom: () => void

  // ---- History ----
  past: Snapshot[]
  future: Snapshot[]
  /** Snapshot taken when a drag starts, committed on the first move. */
  dragSnapshot: Snapshot | null
  beginMove: () => void
  undo: () => void
  redo: () => void
  duplicateSelected: () => void

  // ---- Placement ----
  /** Catalog id currently armed for placement, or null. */
  placingDefinitionId: string | null
  armPlacement: (definitionId: string) => void
  cancelPlacement: () => void

  // ---- Objects ----
  objects: PlacedObject[]
  selectedId: string | null

  placeObject: (position: { x: number; z: number }) => void
  selectObject: (id: string | null) => void
  moveSelected: (position: { x: number; z: number }) => void
  rotateSelected: (direction?: 1 | -1) => void
  deleteSelected: () => void
}

export const useEditorStore = create<EditorState>((set, get) => ({
  room: { ...DEFAULT_ROOM },

  setRoomDimensions: (next) =>
    set((state) => {
      const room: RoomDimensions = {
        length: clamp(
          next.length ?? state.room.length,
          ROOM_LIMITS.length.min,
          ROOM_LIMITS.length.max,
        ),
        width: clamp(next.width ?? state.room.width, ROOM_LIMITS.width.min, ROOM_LIMITS.width.max),
        height: clamp(
          next.height ?? state.room.height,
          ROOM_LIMITS.height.min,
          ROOM_LIMITS.height.max,
        ),
      }

      // Re-clamp every object so a shrinking room never leaves furniture
      // outside the walls. Objects are nudged back inside gracefully.
      const reclamped = state.objects.map((obj) => {
        const def = getDefinition(obj.definitionId)
        if (!def) return obj
        return { ...obj, position: clampToRoom(obj.position, def.dimensions, obj.rotationY, room) }
      })

      // Re-settle stacking: clamping can slide objects apart, so recompute each
      // object's resting height against the new layout (lowest first, so a
      // support's baseY is finalized before anything resting on it).
      const order = [...reclamped].sort((a, b) => a.baseY - b.baseY)
      const settled = new Map<string, PlacedObject>()
      for (const obj of order) {
        const def = getDefinition(obj.definitionId)
        if (!def) {
          settled.set(obj.id, obj)
          continue
        }
        const others = reclamped.map((o) => settled.get(o.id) ?? o)
        const next = { ...obj }
        next.baseY = computeBaseY(next, def, others, obj.id)
        settled.set(obj.id, next)
      }
      const objects = reclamped.map((o) => settled.get(o.id) ?? o)

      return { room, objects }
    }),

  saveToStorage: () => {
    const { room, objects } = get()
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ room, objects }))
      return true
    } catch {
      return false
    }
  },

  loadFromStorage: () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return false
      const parsed = JSON.parse(raw) as { room?: RoomDimensions; objects?: PlacedObject[] }
      if (!parsed.room || !Array.isArray(parsed.objects)) return false
      // Drop any objects whose catalog definition no longer exists.
      const objects = parsed.objects.filter((o) => getDefinition(o.definitionId))
      set({
        room: parsed.room,
        objects,
        selectedId: null,
        placingDefinitionId: null,
        past: [],
        future: [],
        dragSnapshot: null,
      })
      return true
    } catch {
      return false
    }
  },

  hasSavedRoom: () => {
    try {
      return localStorage.getItem(STORAGE_KEY) !== null
    } catch {
      return false
    }
  },

  clearRoom: () =>
    set((state) => {
      if (state.objects.length === 0) return state
      return { objects: [], selectedId: null, placingDefinitionId: null, ...pushHistory(state) }
    }),

  past: [],
  future: [],
  dragSnapshot: null,

  beginMove: () => set((state) => ({ dragSnapshot: snapshotOf(state) })),

  undo: () =>
    set((state) => {
      const previous = state.past[state.past.length - 1]
      if (!previous) return state
      return {
        past: state.past.slice(0, -1),
        future: [snapshotOf(state), ...state.future],
        room: previous.room,
        objects: previous.objects,
        selectedId: previous.objects.some((o) => o.id === state.selectedId) ? state.selectedId : null,
        dragSnapshot: null,
      }
    }),

  redo: () =>
    set((state) => {
      const next = state.future[0]
      if (!next) return state
      return {
        past: [...state.past, snapshotOf(state)],
        future: state.future.slice(1),
        room: next.room,
        objects: next.objects,
        selectedId: next.objects.some((o) => o.id === state.selectedId) ? state.selectedId : null,
        dragSnapshot: null,
      }
    }),

  duplicateSelected: () =>
    set((state) => {
      const source = state.objects.find((o) => o.id === state.selectedId)
      const def = source ? getDefinition(source.definitionId) : undefined
      if (!source || !def) return state
      const copy: PlacedObject = {
        ...source,
        id: nextInstanceId(def.id),
        position: clampToRoom(
          { x: source.position.x + 0.3, z: source.position.z + 0.3 },
          def.dimensions,
          source.rotationY,
          state.room,
        ),
      }
      copy.baseY = computeBaseY(copy, def, state.objects, copy.id)
      return { objects: [...state.objects, copy], selectedId: copy.id, ...pushHistory(state) }
    }),

  placingDefinitionId: null,
  armPlacement: (definitionId) =>
    set({ placingDefinitionId: definitionId, selectedId: null }),
  cancelPlacement: () => set({ placingDefinitionId: null }),

  objects: [],
  selectedId: null,

  placeObject: (position) => {
    const { placingDefinitionId, room } = get()
    if (!placingDefinitionId) return
    const def = getDefinition(placingDefinitionId)
    if (!def) return

    const clamped = clampToRoom(position, def.dimensions, 0, room)
    const obj: PlacedObject = {
      id: nextInstanceId(def.id),
      definitionId: def.id,
      position: clamped,
      baseY: 0,
      rotationY: 0,
    }
    // Rest on top of whatever it overlaps (e.g. a monitor dropped on a desk).
    obj.baseY = computeBaseY(obj, def, get().objects, obj.id)
    // Placement stays armed so users can drop several of the same item.
    set((state) => ({
      objects: [...state.objects, obj],
      selectedId: obj.id,
      ...pushHistory(state),
    }))
  },

  selectObject: (id) => set({ selectedId: id, placingDefinitionId: null }),

  moveSelected: (position) =>
    set((state) => {
      const movingId = state.selectedId
      if (!movingId) return state
      const objects = state.objects.map((obj) => {
        if (obj.id !== movingId) return obj
        const def = getDefinition(obj.definitionId)
        if (!def) return obj
        const moved: PlacedObject = {
          ...obj,
          position: clampToRoom(position, def.dimensions, obj.rotationY, state.room),
        }
        moved.baseY = computeBaseY(moved, def, state.objects, movingId)
        return moved
      })
      if (state.dragSnapshot) {
        return {
          objects,
          past: [...state.past.slice(-(HISTORY_LIMIT - 1)), state.dragSnapshot],
          future: [],
          dragSnapshot: null,
        }
      }
      return { objects }
    }),

  rotateSelected: (direction = 1) =>
    set((state) => {
      const movingId = state.selectedId
      if (!movingId) return state
      const objects = state.objects.map((obj) => {
        if (obj.id !== movingId) return obj
        const def = getDefinition(obj.definitionId)
        if (!def) return obj
        const rotationY = rotateQuarter(obj.rotationY, direction)
        // Re-clamp because the footprint changes on a quarter turn.
        const rotated: PlacedObject = {
          ...obj,
          rotationY,
          position: clampToRoom(obj.position, def.dimensions, rotationY, state.room),
        }
        // Footprint changed, so what it rests on may have changed too.
        rotated.baseY = computeBaseY(rotated, def, state.objects, movingId)
        return rotated
      })
      return { objects, ...pushHistory(state) }
    }),

  deleteSelected: () =>
    set((state) => {
      if (!state.selectedId) return state
      return {
        objects: state.objects.filter((o) => o.id !== state.selectedId),
        selectedId: null,
        ...pushHistory(state),
      }
    }),
}))
