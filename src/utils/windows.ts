import type { RoomDimensions, RoomWindow, WindowWall } from '../types'
import { WALL_DISPLAY_FACTOR, WINDOW_LIMITS } from '../data/room'
import { clamp } from './geometry'

export const WINDOW_WALLS: WindowWall[] = ['back', 'left', 'right']

/** Keep windows this far from a wall end, and this far apart. */
const EDGE = 0.15
const GAP = 0.1

export type WindowSpec = Omit<RoomWindow, 'id'>

export function wallLength(wall: WindowWall, room: RoomDimensions): number {
  return wall === 'back' ? room.length : room.width
}

export function wallDisplayHeight(room: RoomDimensions): number {
  return room.height * WALL_DISPLAY_FACTOR
}

/**
 * Local frame of a wall. Local x runs along the wall (the window offset axis),
 * local y is up, local z points into the room.
 */
export function wallFrame(
  wall: WindowWall,
  room: RoomDimensions,
): { position: [number, number, number]; rotationY: number } {
  if (wall === 'back') return { position: [0, 0, -room.width / 2], rotationY: 0 }
  if (wall === 'left') return { position: [-room.length / 2, 0, 0], rotationY: Math.PI / 2 }
  return { position: [room.length / 2, 0, 0], rotationY: -Math.PI / 2 }
}

/** Window offset along a wall for a world point on or near that wall. */
export function offsetFromPoint(wall: WindowWall, point: { x: number; z: number }): number {
  if (wall === 'back') return point.x
  if (wall === 'left') return -point.z
  return point.z
}

/** A point and normal describing the wall's vertical plane. */
export function wallPlane(
  wall: WindowWall,
  room: RoomDimensions,
): { point: [number, number, number]; normal: [number, number, number] } {
  const frame = wallFrame(wall, room)
  if (wall === 'back') return { point: frame.position, normal: [0, 0, 1] }
  if (wall === 'left') return { point: frame.position, normal: [1, 0, 0] }
  return { point: frame.position, normal: [-1, 0, 0] }
}

/** Clamp a window's size to its limits and to the room. Offset is left alone. */
export function clampWindowSize(win: WindowSpec, room: RoomDimensions): WindowSpec {
  const length = wallLength(win.wall, room)
  const width = clamp(
    win.width,
    WINDOW_LIMITS.width.min,
    Math.max(WINDOW_LIMITS.width.min, Math.min(WINDOW_LIMITS.width.max, length - EDGE * 2)),
  )
  const sill = clamp(win.sill, WINDOW_LIMITS.sill.min, WINDOW_LIMITS.sill.max)
  const maxHeight = Math.max(
    WINDOW_LIMITS.height.min,
    Math.min(WINDOW_LIMITS.height.max, room.height - 0.1 - sill),
  )
  const height = clamp(win.height, WINDOW_LIMITS.height.min, maxHeight)
  return { ...win, width, sill, height }
}

function conflicts(offset: number, width: number, others: RoomWindow[]): boolean {
  return others.some((o) => Math.abs(offset - o.offset) < (width + o.width) / 2 + GAP)
}

/**
 * Nearest valid offset for a window: inside the wall and clear of the other
 * windows on that wall. Returns null when there is no room for it.
 */
export function resolveOffset(
  win: WindowSpec,
  others: RoomWindow[],
  room: RoomDimensions,
): number | null {
  const length = wallLength(win.wall, room)
  const limit = Math.max(0, length / 2 - EDGE - win.width / 2)
  const sameWall = others.filter((o) => o.wall === win.wall)
  const wanted = clamp(win.offset, -limit, limit)
  if (!conflicts(wanted, win.width, sameWall)) return wanted

  const candidates = sameWall
    .flatMap((o) => [
      o.offset + (o.width + win.width) / 2 + GAP,
      o.offset - (o.width + win.width) / 2 - GAP,
    ])
    .filter((c) => Math.abs(c) <= limit + 1e-6 && !conflicts(c, win.width, sameWall))
    .sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted))
  return candidates[0] ?? null
}

export interface WallPiece {
  cx: number
  cy: number
  w: number
  h: number
}

/**
 * Boxes that make up a wall with window openings cut out, in wall local
 * coordinates. A window that rises above the displayed wall opens the top.
 */
export function wallPieces(length: number, wallH: number, windows: RoomWindow[]): WallPiece[] {
  const pieces: WallPiece[] = []
  const add = (x0: number, x1: number, y0: number, y1: number) => {
    if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3) return
    pieces.push({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 })
  }
  let cursor = -length / 2
  for (const win of [...windows].sort((a, b) => a.offset - b.offset)) {
    const x0 = win.offset - win.width / 2
    const x1 = win.offset + win.width / 2
    add(cursor, x0, 0, wallH)
    add(x0, x1, 0, Math.min(win.sill, wallH))
    add(x0, x1, win.sill + win.height, wallH)
    cursor = x1
  }
  add(cursor, length / 2, 0, wallH)
  return pieces
}
