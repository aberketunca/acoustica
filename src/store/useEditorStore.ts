import { create } from 'zustand'
import type {
  Dimensions,
  FurnitureDefinition,
  PlacedObject,
  RoomDimensions,
  RoomWindow,
  WindowWall,
} from '../types'
import { DEFAULT_MOUNT_Y, DEFAULT_ROOM, DEFAULT_WINDOW, ROOM_LIMITS } from '../data/room'
import { getDefinition } from '../data/catalog'
import {
  clamp,
  clampMountY,
  clampToRoom,
  dimensionsOf,
  FLAT_HEIGHT,
  footprintHalfExtents,
  footprintsOverlap,
  isRotatedQuarter,
  makeFootprint,
  mountOnWall,
  resolveSupportHeight,
  rotateQuarter,
  snapToRoom,
  type SupportCandidate,
} from '../utils/geometry'
import { clampWindowSize, resolveOffset, WINDOW_WALLS } from '../utils/windows'

let instanceCounter = 0
function nextInstanceId(prefix: string): string {
  instanceCounter += 1
  return `${prefix}-${instanceCounter}`
}

/** Build a support candidate for an object (its footprint + resting heights). */
function toCandidate(obj: PlacedObject, def: FurnitureDefinition): SupportCandidate {
  const dims = dimensionsOf(obj, def)
  return {
    id: obj.id,
    footprint: makeFootprint(obj.position, dims, obj.rotationY),
    baseY: obj.baseY,
    height: dims.height,
  }
}

/**
 * Collect the id of `rootId` plus every object transitively resting on top of
 * it, so dragging a desk never tries to stand the desk on its own monitors.
 */
function collectStackedIds(rootId: string, candidates: SupportCandidate[]): Set<string> {
  const byId = new Map(candidates.map((c) => [c.id, c]))
  const excluded = new Set<string>([rootId])
  let changed = true
  while (changed) {
    changed = false
    for (const c of candidates) {
      if (excluded.has(c.id)) continue
      for (const exId of excluded) {
        const support = byId.get(exId)
        if (!support || support.height < FLAT_HEIGHT) continue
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

/** Resting surface height for one object given all objects in the scene. */
function computeBaseY(
  target: PlacedObject,
  def: FurnitureDefinition,
  allObjects: PlacedObject[],
  movingId: string,
): number {
  // Floor coverings always lie on the floor, even with furniture on top of them.
  if (dimensionsOf(target, def).height < FLAT_HEIGHT) return 0
  const candidates: SupportCandidate[] = []
  for (const o of allObjects) {
    const d = getDefinition(o.definitionId)
    if (!d || d.mount) continue
    candidates.push(o.id === target.id ? toCandidate(target, def) : toCandidate(o, d))
  }
  const excluded = collectStackedIds(movingId, candidates)
  const moverFootprint = makeFootprint(target.position, dimensionsOf(target, def), target.rotationY)
  return resolveSupportHeight(moverFootprint, candidates, excluded)
}

/**
 * Put an object at a wanted spot: kept inside the room, snapped flush to walls
 * and to the grid when snapping is on (only for things on the floor, so items
 * on a desk stay where you put them), and resting on whatever is below it.
 */
function placeAt(
  obj: PlacedObject,
  def: FurnitureDefinition,
  wanted: { x: number; z: number },
  state: { room: RoomDimensions; objects: PlacedObject[]; snap: boolean },
  snap: boolean = state.snap,
): PlacedObject {
  const dims = dimensionsOf(obj, def)
  if (def.mount === 'wall') {
    const spot = mountOnWall(wanted, dims, state.room, snap)
    const mountY = clampMountY(obj.mountY ?? DEFAULT_MOUNT_Y, dims.height, state.room)
    return { ...obj, position: spot.position, rotationY: spot.rotationY, baseY: mountY, mountY }
  }
  const clamped = clampToRoom(wanted, dims, obj.rotationY, state.room)
  let placed: PlacedObject = { ...obj, position: clamped }
  placed.baseY = computeBaseY(placed, def, state.objects, obj.id)
  if (snap && placed.baseY === 0) {
    const snapped = clampToRoom(snapToRoom(clamped, dims, obj.rotationY, state.room), dims, obj.rotationY, state.room)
    placed = { ...placed, position: snapped }
    placed.baseY = computeBaseY(placed, def, state.objects, obj.id)
  }
  return placed
}


/** Ids of everything resting on `rootId`, directly or through other items. */
function dependentsOf(rootId: string, objects: PlacedObject[]): Set<string> {
  const candidates: SupportCandidate[] = []
  for (const o of objects) {
    const d = getDefinition(o.definitionId)
    if (!d || d.mount) continue
    candidates.push(toCandidate(o, d))
  }
  const ids = collectStackedIds(rootId, candidates)
  ids.delete(rootId)
  return ids
}

/** Move followers by the same amount as the thing they rest on. */
function shiftFollowers(
  objects: PlacedObject[],
  followers: Set<string>,
  delta: { x: number; z: number; y: number },
  room: RoomDimensions,
): PlacedObject[] {
  if (followers.size === 0) return objects
  return objects.map((o) => {
    if (!followers.has(o.id)) return o
    const def = getDefinition(o.definitionId)
    if (!def) return o
    const position = clampToRoom(
      { x: o.position.x + delta.x, z: o.position.z + delta.z },
      dimensionsOf(o, def),
      o.rotationY,
      room,
    )
    return { ...o, position, baseY: Math.max(0, o.baseY + delta.y) }
  })
}

/**
 * A spot beside the original for a copy: the first side where it does not sit
 * on top of anything. Falls back to a small offset when the room is crowded.
 */
function copySpot(
  source: PlacedObject,
  def: FurnitureDefinition,
  state: { room: RoomDimensions; objects: PlacedObject[]; snap: boolean },
): PlacedObject {
  const dims = dimensionsOf(source, def)
  const { halfX, halfZ } = footprintHalfExtents(dims, source.rotationY)
  const gap = 0.05
  const offsets: [number, number][] = [
    [halfX * 2 + gap, 0],
    [-(halfX * 2 + gap), 0],
    [0, halfZ * 2 + gap],
    [0, -(halfZ * 2 + gap)],
  ]
  const others = state.objects.filter((o) => o.id !== source.id)
  let fallback: PlacedObject | null = null
  for (const [dx, dz] of offsets) {
    const copy = placeAt(
      { ...source, id: nextInstanceId(def.id) },
      def,
      { x: source.position.x + dx, z: source.position.z + dz },
      state,
    )
    fallback ??= copy
    const footprint = makeFootprint(copy.position, dims, copy.rotationY)
    const clear = !others.some((o) => {
      const d = getDefinition(o.definitionId)
      if (!d || d.mount || o.baseY !== copy.baseY) return false
      if (dimensionsOf(o, d).height < FLAT_HEIGHT) return false
      return footprintsOverlap(footprint, makeFootprint(o.position, dimensionsOf(o, d), o.rotationY))
    })
    if (clear && copy.baseY === source.baseY) return copy
  }
  return fallback ?? source
}

/** An object whose edge is within this distance of a wall counts as against it. */
const FLUSH = 0.02

/**
 * When the room changes size, objects against a wall move with that wall, and
 * anything resting on them comes along. The rest stay put and are only pushed
 * if a closing wall reaches them.
 */
function carryWithWalls(
  objects: PlacedObject[],
  previous: RoomDimensions,
  room: RoomDimensions,
): PlacedObject[] {
  const deltas = new Map<string, { x: number; z: number }>()
  const moved = new Map<string, PlacedObject>()
  for (const obj of [...objects].sort((a, b) => a.baseY - b.baseY)) {
    const def = getDefinition(obj.definitionId)
    if (!def) continue
    const dims = dimensionsOf(obj, def)
    let dx = 0
    let dz = 0
    if (obj.baseY < 0.001 || def.mount) {
      const { halfX, halfZ } = footprintHalfExtents(dims, obj.rotationY)
      const { x, z } = obj.position
      if (x - halfX + previous.length / 2 <= FLUSH) dx = -room.length / 2 + halfX - x
      else if (previous.length / 2 - (x + halfX) <= FLUSH) dx = room.length / 2 - halfX - x
      if (z - halfZ + previous.width / 2 <= FLUSH) dz = -room.width / 2 + halfZ - z
      else if (previous.width / 2 - (z + halfZ) <= FLUSH) dz = room.width / 2 - halfZ - z
    } else {
      const footprint = makeFootprint(obj.position, dims, obj.rotationY)
      const support = objects.find((s) => {
        const sDef = getDefinition(s.definitionId)
        if (!sDef || s.id === obj.id) return false
        const c = toCandidate(s, sDef)
        return (
          Math.abs(c.baseY + c.height - obj.baseY) < 0.001 && footprintsOverlap(footprint, c.footprint)
        )
      })
      const carried = support ? deltas.get(support.id) : undefined
      if (carried) {
        dx = carried.x
        dz = carried.z
      }
    }
    deltas.set(obj.id, { x: dx, z: dz })
    moved.set(obj.id, { ...obj, position: { x: obj.position.x + dx, z: obj.position.z + dz } })
  }
  return objects.map((o) => moved.get(o.id) ?? o)
}

/** Keep every object inside the room and re-settle what rests on what. */
function settleObjects(objects: PlacedObject[], room: RoomDimensions): PlacedObject[] {
  const reclamped = objects.map((obj) => {
    const def = getDefinition(obj.definitionId)
    if (!def) return obj
    const size = obj.size && def.resize ? clampSize(def, obj.size, room, obj.rotationY) : obj.size
    const fitted = size ? { ...obj, size } : obj
    return { ...fitted, position: clampToRoom(fitted.position, dimensionsOf(fitted, def), fitted.rotationY, room) }
  })
  const order = [...reclamped].sort((a, b) => a.baseY - b.baseY)
  const settled = new Map<string, PlacedObject>()
  for (const obj of order) {
    const def = getDefinition(obj.definitionId)
    if (!def) {
      settled.set(obj.id, obj)
      continue
    }
    if (def.mount) {
      const mountY = clampMountY(obj.mountY ?? DEFAULT_MOUNT_Y, dimensionsOf(obj, def).height, room)
      settled.set(obj.id, { ...obj, baseY: mountY, mountY })
      continue
    }
    const others = reclamped.map((o) => settled.get(o.id) ?? o)
    const next = { ...obj }
    next.baseY = computeBaseY(next, def, others, obj.id)
    settled.set(obj.id, next)
  }
  return reclamped.map((o) => settled.get(o.id) ?? o)
}

/** Fit every window to the room after a size change. Drops ones with no space. */
function settleWindows(windows: RoomWindow[], room: RoomDimensions): RoomWindow[] {
  const kept: RoomWindow[] = []
  for (const win of windows) {
    const sized = clampWindowSize(win, room)
    const offset = resolveOffset(sized, kept, room)
    if (offset !== null) kept.push({ ...sized, id: win.id, offset })
  }
  return kept
}

/**
 * Limit a requested object size to its catalog range and to the room, taking
 * the object's rotation into account so it never has to poke through a wall.
 */
function clampSize(
  def: FurnitureDefinition,
  size: Dimensions,
  room: RoomDimensions,
  rotationY = 0,
): Dimensions {
  const next = { ...size }
  const turned = isRotatedQuarter(rotationY)
  const roomCap = {
    width: turned ? room.width : room.length,
    depth: turned ? room.length : room.width,
    height: Infinity,
  }
  for (const key of ['width', 'depth', 'height'] as const) {
    const range = def.resize?.[key]
    if (!range) continue
    const cap = Math.max(range.min, Math.min(range.max, roomCap[key]))
    next[key] = clamp(size[key], range.min, cap)
  }
  return next
}

const STORAGE_KEY = 'coust.room.v1'
/** Key used before the rename. Still read so existing saves keep loading. */
const PREVIOUS_STORAGE_KEY = 'akustikko.room.v1'
const HISTORY_LIMIT = 50
const EDIT_GROUP_MS = 1200

interface Snapshot {
  room: RoomDimensions
  objects: PlacedObject[]
  windows: RoomWindow[]
}

function snapshotOf(state: { room: RoomDimensions; objects: PlacedObject[]; windows: RoomWindow[] }): Snapshot {
  return { room: state.room, objects: state.objects, windows: state.windows }
}

/** History fields to merge into a state update that should be undoable. */
function pushHistory(state: EditorState): Pick<EditorState, 'past' | 'future' | 'editKey'> {
  return { past: [...state.past.slice(-(HISTORY_LIMIT - 1)), snapshotOf(state)], future: [], editKey: null }
}

/**
 * Like pushHistory, but repeated edits of the same thing within a short time
 * share one undo step, so typing a number does not create many steps.
 */
function pushEditHistory(
  state: EditorState,
  key: string,
): Partial<Pick<EditorState, 'past' | 'future' | 'editKey' | 'editAt'>> {
  const now = Date.now()
  if (state.editKey === key && now - state.editAt < EDIT_GROUP_MS) return { editAt: now }
  return { ...pushHistory(state), editKey: key, editAt: now }
}

export interface EditorState {
  // Room
  room: RoomDimensions
  /** Snap objects to walls and the grid while placing and moving. */
  snap: boolean
  setSnap: (on: boolean) => void
  setRoomDimensions: (next: Partial<RoomDimensions>) => void

  // Persistence
  saveToStorage: () => boolean
  loadFromStorage: () => boolean
  hasSavedRoom: () => boolean
  clearRoom: () => void

  // History
  past: Snapshot[]
  future: Snapshot[]
  /** Snapshot taken when a drag starts, committed on the first move. */
  dragSnapshot: Snapshot | null
  editKey: string | null
  editAt: number
  beginMove: () => void
  undo: () => void
  redo: () => void
  duplicateSelected: () => void

  // Placement
  /** Catalog id currently armed for placement, or null. */
  placingDefinitionId: string | null
  /** Size chosen for the armed item. Null means the catalog size. */
  placingSize: Dimensions | null
  placingWindow: boolean
  armPlacement: (definitionId: string) => void
  armWindow: () => void
  cancelPlacement: () => void
  setPlacingSize: (patch: Partial<Dimensions>) => void

  // Objects
  objects: PlacedObject[]
  selectedId: string | null
  placeObject: (position: { x: number; z: number }) => void
  selectObject: (id: string | null) => void
  moveSelected: (position: { x: number; z: number }) => void
  rotateSelected: (direction?: 1 | -1) => void
  setSelectedSize: (patch: Partial<Dimensions>) => void
  setSelectedMountY: (y: number) => void
  deleteSelected: () => void

  // Windows
  windows: RoomWindow[]
  selectedWindowId: string | null
  selectWindow: (id: string) => void
  placeWindow: (wall: WindowWall, offset: number) => void
  moveWindow: (id: string, offset: number) => void
  updateSelectedWindow: (patch: Partial<Pick<RoomWindow, 'width' | 'height' | 'sill' | 'offset'>>) => void
}

export const useEditorStore = create<EditorState>((set, get) => ({
  room: { ...DEFAULT_ROOM },
  snap: true,
  setSnap: (snap) => set({ snap }),

  setRoomDimensions: (next) =>
    set((state) => {
      const room: RoomDimensions = {
        length: clamp(next.length ?? state.room.length, ROOM_LIMITS.length.min, ROOM_LIMITS.length.max),
        width: clamp(next.width ?? state.room.width, ROOM_LIMITS.width.min, ROOM_LIMITS.width.max),
        height: clamp(next.height ?? state.room.height, ROOM_LIMITS.height.min, ROOM_LIMITS.height.max),
      }
      return {
        room,
        objects: settleObjects(carryWithWalls(state.objects, state.room, room), room),
        windows: settleWindows(state.windows, room),
        ...pushEditHistory(state, 'room'),
      }
    }),

  saveToStorage: () => {
    const { room, objects, windows } = get()
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ room, objects, windows }))
      return true
    } catch {
      return false
    }
  },

  loadFromStorage: () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(PREVIOUS_STORAGE_KEY)
      if (!raw) return false
      const parsed = JSON.parse(raw) as {
        room?: RoomDimensions
        objects?: PlacedObject[]
        windows?: RoomWindow[]
      }
      if (!parsed.room || !Array.isArray(parsed.objects)) return false
      const objects = parsed.objects
        .filter((o) => getDefinition(o.definitionId))
        .map((o) => {
          const def = getDefinition(o.definitionId)
          if (!def?.mount || !parsed.room) return o
          return placeAt(o, def, o.position, { room: parsed.room, objects: [], snap: false })
        })
      const windows = (parsed.windows ?? []).filter((w) => WINDOW_WALLS.includes(w.wall))
      set({
        room: parsed.room,
        objects,
        windows,
        selectedId: null,
        selectedWindowId: null,
        placingDefinitionId: null,
        placingSize: null,
        placingWindow: false,
        past: [],
        future: [],
        dragSnapshot: null,
        editKey: null,
      })
      return true
    } catch {
      return false
    }
  },

  hasSavedRoom: () => {
    try {
      return localStorage.getItem(STORAGE_KEY) !== null || localStorage.getItem(PREVIOUS_STORAGE_KEY) !== null
    } catch {
      return false
    }
  },

  clearRoom: () =>
    set((state) => {
      if (state.objects.length === 0) return state
      return {
        objects: [],
        selectedId: null,
        placingDefinitionId: null,
        placingSize: null,
        ...pushHistory(state),
      }
    }),

  past: [],
  future: [],
  dragSnapshot: null,
  editKey: null,
  editAt: 0,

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
        windows: previous.windows,
        selectedId: previous.objects.some((o) => o.id === state.selectedId) ? state.selectedId : null,
        selectedWindowId: previous.windows.some((w) => w.id === state.selectedWindowId)
          ? state.selectedWindowId
          : null,
        dragSnapshot: null,
        editKey: null,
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
        windows: next.windows,
        selectedId: next.objects.some((o) => o.id === state.selectedId) ? state.selectedId : null,
        selectedWindowId: next.windows.some((w) => w.id === state.selectedWindowId)
          ? state.selectedWindowId
          : null,
        dragSnapshot: null,
        editKey: null,
      }
    }),

  duplicateSelected: () =>
    set((state) => {
      const source = state.objects.find((o) => o.id === state.selectedId)
      const def = source ? getDefinition(source.definitionId) : undefined
      if (!source || !def) return state
      const copy = copySpot(source, def, state)
      const delta = {
        x: copy.position.x - source.position.x,
        z: copy.position.z - source.position.z,
        y: copy.baseY - source.baseY,
      }
      // Whatever rests on the original is copied along with it.
      const followers = dependentsOf(source.id, state.objects)
      const carried = shiftFollowers(
        state.objects.filter((o) => followers.has(o.id)),
        followers,
        delta,
        state.room,
      ).map((o) => {
        const d = getDefinition(o.definitionId)
        return { ...o, id: nextInstanceId(d?.id ?? 'item') }
      })
      return {
        objects: [...state.objects, copy, ...carried],
        selectedId: copy.id,
        ...pushHistory(state),
      }
    }),

  placingDefinitionId: null,
  placingSize: null,
  placingWindow: false,

  armPlacement: (definitionId) =>
    set({
      placingDefinitionId: definitionId,
      placingSize: null,
      placingWindow: false,
      selectedId: null,
      selectedWindowId: null,
    }),
  armWindow: () =>
    set({
      placingWindow: true,
      placingDefinitionId: null,
      placingSize: null,
      selectedId: null,
      selectedWindowId: null,
    }),
  cancelPlacement: () => set({ placingDefinitionId: null, placingSize: null, placingWindow: false }),

  setPlacingSize: (patch) =>
    set((state) => {
      const def = state.placingDefinitionId ? getDefinition(state.placingDefinitionId) : undefined
      if (!def?.resize) return state
      const base = state.placingSize ?? def.dimensions
      return { placingSize: clampSize(def, { ...base, ...patch }, state.room) }
    }),

  objects: [],
  selectedId: null,

  placeObject: (position) => {
    const { placingDefinitionId, placingSize, room } = get()
    if (!placingDefinitionId) return
    const def = getDefinition(placingDefinitionId)
    if (!def) return

    const draft: PlacedObject = {
      id: nextInstanceId(def.id),
      definitionId: def.id,
      position,
      baseY: 0,
      rotationY: 0,
      ...(placingSize ? { size: placingSize } : {}),
    }
    const obj = placeAt(draft, def, position, { room, objects: get().objects, snap: get().snap })
    // Placement stays armed so users can drop several of the same item.
    set((state) => ({
      objects: [...state.objects, obj],
      selectedId: obj.id,
      selectedWindowId: null,
      ...pushHistory(state),
    }))
  },

  selectObject: (id) =>
    set({ selectedId: id, selectedWindowId: null, placingDefinitionId: null, placingSize: null, placingWindow: false }),

  moveSelected: (position) =>
    set((state) => {
      const movingId = state.selectedId
      const current = state.objects.find((o) => o.id === movingId)
      const def = current ? getDefinition(current.definitionId) : undefined
      if (!movingId || !current || !def) return state
      const placed = placeAt(current, def, position, state)
      const delta = {
        x: placed.position.x - current.position.x,
        z: placed.position.z - current.position.z,
        y: placed.baseY - current.baseY,
      }
      const followers = dependentsOf(movingId, state.objects)
      const objects = shiftFollowers(
        state.objects.map((o) => (o.id === movingId ? placed : o)),
        followers,
        delta,
        state.room,
      )
      if (state.dragSnapshot) {
        return {
          objects,
          past: [...state.past.slice(-(HISTORY_LIMIT - 1)), state.dragSnapshot],
          future: [],
          dragSnapshot: null,
          editKey: null,
        }
      }
      return { objects }
    }),

  rotateSelected: (direction = 1) =>
    set((state) => {
      const movingId = state.selectedId
      const current = state.objects.find((o) => o.id === movingId)
      const def = current ? getDefinition(current.definitionId) : undefined
      if (!movingId || !current || !def || def.mount) return state
      const rotationY = rotateQuarter(current.rotationY, direction)
      const size = current.size && def.resize ? clampSize(def, current.size, state.room, rotationY) : current.size
      const placed = placeAt({ ...current, rotationY, ...(size ? { size } : {}) }, def, current.position, state)
      const followers = dependentsOf(movingId, state.objects)
      const objects = state.objects.map((o) => {
        if (o.id === movingId) return placed
        if (!followers.has(o.id)) return o
        const d = getDefinition(o.definitionId)
        if (!d) return o
        // Turn the item around the middle of what it rests on.
        const rx = o.position.x - current.position.x
        const rz = o.position.z - current.position.z
        const [nx, nz] = direction === 1 ? [rz, -rx] : [-rz, rx]
        const turned = rotateQuarter(o.rotationY, direction)
        return {
          ...o,
          rotationY: turned,
          position: clampToRoom(
            { x: placed.position.x + nx, z: placed.position.z + nz },
            dimensionsOf(o, d),
            turned,
            state.room,
          ),
          baseY: Math.max(0, o.baseY + placed.baseY - current.baseY),
        }
      })
      return { objects, ...pushHistory(state) }
    }),

  setSelectedSize: (patch) =>
    set((state) => {
      const obj = state.objects.find((o) => o.id === state.selectedId)
      const def = obj ? getDefinition(obj.definitionId) : undefined
      if (!obj || !def?.resize) return state
      const size = clampSize(def, { ...dimensionsOf(obj, def), ...patch }, state.room, obj.rotationY)
      const resized = placeAt({ ...obj, size }, def, obj.position, state, false)
      return {
        // Settling lets anything that no longer fits on top drop to the floor.
        objects: settleObjects(
          state.objects.map((o) => (o.id === obj.id ? resized : o)),
          state.room,
        ),
        ...pushEditHistory(state, `size:${obj.id}`),
      }
    }),

  setSelectedMountY: (y) =>
    set((state) => {
      const obj = state.objects.find((o) => o.id === state.selectedId)
      const def = obj ? getDefinition(obj.definitionId) : undefined
      if (!obj || def?.mount !== 'wall') return state
      const mountY = clampMountY(y, dimensionsOf(obj, def).height, state.room)
      return {
        objects: state.objects.map((o) => (o.id === obj.id ? { ...o, mountY, baseY: mountY } : o)),
        ...pushEditHistory(state, `mount:${obj.id}`),
      }
    }),

  deleteSelected: () =>
    set((state) => {
      if (state.selectedWindowId) {
        return {
          windows: state.windows.filter((w) => w.id !== state.selectedWindowId),
          selectedWindowId: null,
          ...pushHistory(state),
        }
      }
      if (!state.selectedId) return state
      return {
        // Anything that was resting on it drops to what is below.
        objects: settleObjects(
          state.objects.filter((o) => o.id !== state.selectedId),
          state.room,
        ),
        selectedId: null,
        ...pushHistory(state),
      }
    }),

  windows: [],
  selectedWindowId: null,

  selectWindow: (id) =>
    set({ selectedWindowId: id, selectedId: null, placingDefinitionId: null, placingSize: null, placingWindow: false }),

  placeWindow: (wall, offset) =>
    set((state) => {
      if (!state.placingWindow) return state
      const sized = clampWindowSize({ wall, offset, ...DEFAULT_WINDOW }, state.room)
      const resolved = resolveOffset(sized, state.windows, state.room)
      if (resolved === null) return state
      const win: RoomWindow = { id: nextInstanceId('window'), ...sized, offset: resolved }
      return {
        windows: [...state.windows, win],
        selectedWindowId: win.id,
        placingWindow: false,
        ...pushHistory(state),
      }
    }),

  moveWindow: (id, offset) =>
    set((state) => {
      const win = state.windows.find((w) => w.id === id)
      if (!win) return state
      const others = state.windows.filter((w) => w.id !== id)
      const resolved = resolveOffset({ ...win, offset }, others, state.room)
      if (resolved === null || Math.abs(resolved - win.offset) < 1e-4) return state
      const windows = state.windows.map((w) => (w.id === id ? { ...w, offset: resolved } : w))
      if (state.dragSnapshot) {
        return {
          windows,
          past: [...state.past.slice(-(HISTORY_LIMIT - 1)), state.dragSnapshot],
          future: [],
          dragSnapshot: null,
          editKey: null,
        }
      }
      return { windows }
    }),

  updateSelectedWindow: (patch) =>
    set((state) => {
      const win = state.windows.find((w) => w.id === state.selectedWindowId)
      if (!win) return state
      const merged = clampWindowSize({ ...win, ...patch }, state.room)
      const others = state.windows.filter((w) => w.id !== win.id)
      const resolved = resolveOffset(merged, others, state.room)
      if (resolved === null) return state
      const next: RoomWindow = { ...merged, id: win.id, offset: resolved }
      return {
        windows: state.windows.map((w) => (w.id === win.id ? next : w)),
        ...pushEditHistory(state, `window:${win.id}`),
      }
    }),
}))
