import type {
  FurnitureDefinition,
  FurnitureKind,
  PlacedObject,
  RoomDimensions,
  RoomWindow,
  Rt60Estimate,
} from '../types'
import { FREQUENCY_BANDS } from '../types'
import { getDefinition } from '../data/catalog'
import { dimensionsOf, footprintHalfExtents } from '../utils/geometry'
import { estimateRt60 } from './rt60'
import { axialModes, coincidentModes, schroederHz, type ModeAxis, type RoomMode } from './modes'

/** Typical decay range for a small listening room, in seconds. */
export const RT60_REFERENCE = { min: 0.2, max: 0.5 } as const

const LONG_DECAY = 0.6
const SHORT_DECAY = 0.15
const EAR_HEIGHT = 1.1
const WALL_CLOSE = 0.3
const SEAT_WALL_CLOSE = 0.5
const CORNER_REACH = 0.7
const PANEL_REACH = 0.55

export type WallId = 'left' | 'right' | 'back' | 'front'

/** A spot in the room (meters) the UI can point at. */
export interface NoteMarker {
  x: number
  y: number
  z: number
  kind: 'pin' | 'ring'
  wall?: WallId
  /** True when the spot is already treated. */
  ok: boolean
  /** Note this marker belongs to, so hovering can link the two. */
  noteId?: string
  /** What to say when the pointer is over the marker. */
  label?: string
}

export interface Note {
  id: string
  area: string
  text: string
  markers: NoteMarker[]
}

export interface Analysis {
  rt60: Rt60Estimate
  modes: RoomMode[]
  modalLimitHz: number
  notes: Note[]
  markers: NoteMarker[]
}

interface Item {
  obj: PlacedObject
  def: FurnitureDefinition
}

const WALL_NAMES: Record<WallId, string> = {
  left: 'Left wall',
  right: 'Right wall',
  back: 'Back wall',
  front: 'Front wall',
}

const AXIS_NAMES: Record<ModeAxis, string> = {
  length: 'length',
  width: 'width',
  height: 'height',
}

function formatBand(hz: number): string {
  return hz >= 1000 ? `${hz / 1000} kHz` : `${hz} Hz`
}

function itemsOf(items: Item[], kind: FurnitureKind): Item[] {
  return items.filter((i) => i.def.kind === kind)
}

function distance(ax: number, az: number, bx: number, bz: number): number {
  return Math.hypot(ax - bx, az - bz)
}

/** Gap in meters from an item's footprint to its nearest wall. */
function nearestWallGap(item: Item, room: RoomDimensions): number {
  const { halfX, halfZ } = footprintHalfExtents(dimensionsOf(item.obj, item.def), item.obj.rotationY)
  const { x, z } = item.obj.position
  return Math.min(
    x - halfX + room.length / 2,
    room.length / 2 - (x + halfX),
    z - halfZ + room.width / 2,
    room.width / 2 - (z + halfZ),
  )
}

/** Mirror image method: where a sound from the monitor bounces off a wall toward the seat. */
function reflectionPoint(
  m: { x: number; z: number },
  l: { x: number; z: number },
  wall: WallId,
  room: RoomDimensions,
): { x: number; z: number } {
  if (wall === 'left' || wall === 'right') {
    const w = wall === 'left' ? -room.length / 2 : room.length / 2
    const mirrored = 2 * w - m.x
    const t = (w - mirrored) / (l.x - mirrored || 1e-6)
    return { x: w, z: m.z + t * (l.z - m.z) }
  }
  const w = wall === 'back' ? -room.width / 2 : room.width / 2
  const mirrored = 2 * w - m.z
  const t = (w - mirrored) / (l.z - mirrored || 1e-6)
  return { x: m.x + t * (l.x - m.x), z: w }
}

function decayNotes(rt60: Rt60Estimate): Note[] {
  const notes: Note[] = []
  const secs = rt60.seconds
  const range = (test: (s: number) => boolean): number[] =>
    secs.map((s, i) => (test(s) ? i : -1)).filter((i) => i >= 0)

  const long = range((s) => s > LONG_DECAY)
  if (long.length > 0) {
    const first = FREQUENCY_BANDS[long[0] ?? 0]
    const last = FREQUENCY_BANDS[long[long.length - 1] ?? 0]
    const peak = Math.max(...long.map((i) => secs[i] ?? 0))
    notes.push({
      id: 'decay-long',
      area: 'Reverb',
      text:
        long.length === 1
          ? `Long decay at ${formatBand(first ?? 0)}, about ${peak.toFixed(1)} s.`
          : `Long decay from ${formatBand(first ?? 0)} to ${formatBand(last ?? 0)}, up to ${peak.toFixed(1)} s.`,
      markers: [],
    })
  }

  const short = range((s) => s < SHORT_DECAY)
  if (short.length > 0) {
    const first = FREQUENCY_BANDS[short[0] ?? 0]
    notes.push({
      id: 'decay-short',
      area: 'Reverb',
      text: `Very short decay from ${formatBand(first ?? 0)}. The room may sound dead.`,
      markers: [],
    })
  }
  return notes
}

function modeNotes(modes: RoomMode[]): Note[] {
  return coincidentModes(modes)
    .slice(0, 2)
    .map(({ a, b }, i) => ({
      id: `modes-${i}`,
      area: 'Modes',
      text: `Room ${AXIS_NAMES[a.axis]} and ${AXIS_NAMES[b.axis]} modes meet near ${Math.round((a.hz + b.hz) / 2)} Hz. Bass will bump there.`,
      markers: [],
    }))
}

function cornerNotes(items: Item[], room: RoomDimensions): Note[] {
  const traps = itemsOf(items, 'bassTrap')
  const corners: [number, number][] = [
    [-room.length / 2, -room.width / 2],
    [room.length / 2, -room.width / 2],
    [-room.length / 2, room.width / 2],
    [room.length / 2, room.width / 2],
  ]
  const bare = corners.filter(
    ([cx, cz]) => !traps.some((t) => distance(t.obj.position.x, t.obj.position.z, cx, cz) < CORNER_REACH),
  )
  if (bare.length === 0) return []
  const markers: NoteMarker[] = bare.map(([cx, cz]) => ({
    x: cx - Math.sign(cx) * 0.2,
    y: 0.15,
    z: cz - Math.sign(cz) * 0.2,
    kind: 'pin',
    ok: false,
  }))
  return [
    {
      id: 'corners',
      area: 'Corners',
      text: traps.length === 0 ? 'No bass traps. Low bass builds up in corners.' : `${bare.length} of 4 corners have no bass trap.`,
      markers,
    },
  ]
}

function monitorNotes(items: Item[], room: RoomDimensions, hasSeat: boolean): Note[] {
  const notes: Note[] = []
  itemsOf(items, 'studioMonitor').forEach((m, i) => {
    const pin = (): NoteMarker => ({
      x: m.obj.position.x,
      y: m.obj.baseY + dimensionsOf(m.obj, m.def).height + 0.3,
      z: m.obj.position.z,
      kind: 'pin',
      ok: false,
    })
    const gap = nearestWallGap(m, room)
    if (gap < WALL_CLOSE) {
      notes.push({
        id: `monitor-wall-${m.obj.id}`,
        area: 'Monitors',
        text: `Monitor ${i + 1} is ${Math.max(0, Math.round(gap * 100))} cm from a wall. Expect extra bass.`,
        markers: [pin()],
      })
    }
    if (hasSeat) {
      const tweeter = m.obj.baseY + dimensionsOf(m.obj, m.def).height * 0.75
      const diff = EAR_HEIGHT - tweeter
      if (Math.abs(diff) > 0.35) {
        notes.push({
          id: `monitor-height-${m.obj.id}`,
          area: 'Monitors',
          text: `Monitor ${i + 1} tweeter is ${Math.round(Math.abs(diff) * 100)} cm ${diff > 0 ? 'below' : 'above'} ear height.`,
          markers: [pin()],
        })
      }
    }
  })
  return notes
}

function seatNotes(seat: Item, room: RoomDimensions): Note[] {
  const notes: Note[] = []
  const pin = (): NoteMarker => ({
    x: seat.obj.position.x,
    y: seat.obj.baseY + dimensionsOf(seat.obj, seat.def).height + 0.3,
    z: seat.obj.position.z,
    kind: 'pin',
    ok: false,
  })
  const gap = nearestWallGap(seat, room)
  if (gap < SEAT_WALL_CLOSE) {
    notes.push({
      id: 'seat-wall',
      area: 'Seat',
      text: `Seat is ${Math.max(0, Math.round(gap * 100))} cm from a wall. Bass builds up near walls.`,
      markers: [pin()],
    })
  }
  if (Math.abs(seat.obj.position.x) < room.length * 0.06) {
    notes.push({
      id: 'seat-mid-length',
      area: 'Seat',
      text: 'Seat is near the middle of the room length. Bass tends to dip there.',
      markers: [pin()],
    })
  }
  if (Math.abs(seat.obj.position.z) < room.width * 0.06) {
    notes.push({
      id: 'seat-mid-width',
      area: 'Seat',
      text: 'Seat is near the middle of the room width. Bass tends to dip there.',
      markers: [pin()],
    })
  }
  return notes
}

function triangleNotes(monitors: Item[], seat: Item): Note[] {
  const [a, b] = monitors
  if (!a || !b) return []
  const da = distance(a.obj.position.x, a.obj.position.z, seat.obj.position.x, seat.obj.position.z)
  const db = distance(b.obj.position.x, b.obj.position.z, seat.obj.position.x, seat.obj.position.z)
  const spacing = distance(a.obj.position.x, a.obj.position.z, b.obj.position.x, b.obj.position.z)
  const mean = (da + db) / 2
  const marker: NoteMarker = {
    x: seat.obj.position.x,
    y: seat.obj.baseY + dimensionsOf(seat.obj, seat.def).height + 0.3,
    z: seat.obj.position.z,
    kind: 'pin',
    ok: false,
  }
  const notes: Note[] = []
  if (Math.abs(da - db) > 0.25) {
    notes.push({ id: 'triangle-center', area: 'Monitors', text: 'Seat is off center between the monitors.', markers: [marker] })
  }
  if (mean > 0.05) {
    const ratio = spacing / mean
    if (ratio < 0.75 || ratio > 1.35) {
      notes.push({
        id: 'triangle-spacing',
        area: 'Monitors',
        text: `Monitors are ${spacing.toFixed(1)} m apart and ${mean.toFixed(1)} m from the seat. Equal sides work best.`,
        markers: [marker],
      })
    }
  }
  return notes
}

/** First reflection points of each monitor on each wall, seen from the seat. */
function reflectionNotes(
  items: Item[],
  room: RoomDimensions,
  seat: Item,
): { notes: Note[]; okMarkers: NoteMarker[] } {
  const panels = itemsOf(items, 'acousticPanel')
  const walls: WallId[] = ['left', 'right', 'back', 'front']
  const missing = new Map<WallId, NoteMarker[]>()
  const okMarkers: NoteMarker[] = []

  for (const m of itemsOf(items, 'studioMonitor')) {
    const source = { x: m.obj.position.x, z: m.obj.position.z }
    const listener = { x: seat.obj.position.x, z: seat.obj.position.z }
    const sourceY = m.obj.baseY + dimensionsOf(m.obj, m.def).height * 0.75
    for (const wall of walls) {
      const p = reflectionPoint(source, listener, wall, room)
      const toWall = distance(source.x, source.z, p.x, p.z)
      const fromWall = distance(p.x, p.z, listener.x, listener.z)
      const y = sourceY + (EAR_HEIGHT - sourceY) * (toWall / (toWall + fromWall || 1))
      const covered = panels.some(
        (pn) =>
          distance(pn.obj.position.x, pn.obj.position.z, p.x, p.z) < PANEL_REACH &&
          y >= pn.obj.baseY - 0.2 &&
          y <= pn.obj.baseY + dimensionsOf(pn.obj, pn.def).height + 0.2,
      )
      const marker: NoteMarker = {
        x: p.x,
        y,
        z: p.z,
        kind: 'ring',
        wall,
        ok: covered,
        ...(covered ? { label: `${WALL_NAMES[wall]} first reflection point is treated.` } : {}),
      }
      if (covered) okMarkers.push(marker)
      else missing.set(wall, [...(missing.get(wall) ?? []), marker])
    }
  }

  const notes: Note[] = []
  for (const wall of walls) {
    const markers = missing.get(wall)
    if (!markers || markers.length === 0) continue
    notes.push({
      id: `reflection-${wall}`,
      area: 'Reflections',
      text: `${WALL_NAMES[wall]} has an untreated first reflection point.`,
      markers,
    })
  }
  return { notes, okMarkers }
}

/**
 * Estimate where the room is likely to have problems. Everything here is a
 * rule of thumb on top of the RT60 estimate and axial modes. It points at spots
 * and does not score the room.
 */
export function analyze(
  room: RoomDimensions,
  objects: PlacedObject[],
  windows: RoomWindow[] = [],
): Analysis {
  const rt60 = estimateRt60(room, objects, windows)
  const modes = axialModes(room)
  const midRt60 = ((rt60.seconds[2] ?? 0) + (rt60.seconds[3] ?? 0)) / 2

  const items: Item[] = []
  for (const obj of objects) {
    const def = getDefinition(obj.definitionId)
    if (def) items.push({ obj, def })
  }
  const seat = itemsOf(items, 'chair')[0]
  const monitors = itemsOf(items, 'studioMonitor')

  const notes: Note[] = [
    ...decayNotes(rt60),
    ...modeNotes(modes),
    ...cornerNotes(items, room),
    ...monitorNotes(items, room, Boolean(seat)),
  ]
  let okMarkers: NoteMarker[] = []
  if (seat) {
    notes.push(...seatNotes(seat, room))
    if (monitors.length >= 2) notes.push(...triangleNotes(monitors, seat))
    if (monitors.length >= 1) {
      const result = reflectionNotes(items, room, seat)
      notes.push(...result.notes)
      okMarkers = result.okMarkers
    }
  }

  return {
    rt60,
    modes,
    modalLimitHz: schroederHz(midRt60 || 1, rt60.volumeM3 || 1),
    notes,
    markers: [
      ...notes.flatMap((n) =>
        n.markers.map((m) => ({ ...m, noteId: n.id, label: `${n.area}. ${n.text}` })),
      ),
      ...okMarkers,
    ],
  }
}
