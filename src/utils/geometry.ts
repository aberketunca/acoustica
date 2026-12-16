import type { Dimensions, FurnitureDefinition, PlacedObject, RoomDimensions } from '../types'

const HALF_PI = Math.PI / 2
const TWO_PI = Math.PI * 2

/** Size of a placed object: the user's size if set, else the catalog size. */
export function dimensionsOf(obj: PlacedObject, def: FurnitureDefinition): Dimensions {
  return obj.size ?? def.dimensions
}

/** Objects thinner than this (rugs) are floor coverings and never support others. */
export const FLAT_HEIGHT = 0.05

/** Clamp a value into [min, max]. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/**
 * The world-space footprint (half-extents along X and Z) of an object given
 * its base dimensions and a Y rotation snapped to 90° increments.
 *
 * At 0°/180° the footprint is width×depth; at 90°/270° it is swapped.
 */
export function footprintHalfExtents(
  dims: Dimensions,
  rotationY: number,
): { halfX: number; halfZ: number } {
  const swapped = isRotatedQuarter(rotationY)
  const w = swapped ? dims.depth : dims.width
  const d = swapped ? dims.width : dims.depth
  return { halfX: w / 2, halfZ: d / 2 }
}

/** True when the rotation is a 90°/270° quarter turn (axes swapped). */
export function isRotatedQuarter(rotationY: number): boolean {
  const steps = Math.round(normalizeAngle(rotationY) / HALF_PI) % 4
  return steps === 1 || steps === 3
}

/** Normalize an angle to [0, 2π). */
export function normalizeAngle(angle: number): number {
  return ((angle % TWO_PI) + TWO_PI) % TWO_PI
}

/** Add a 90° increment (positive = clockwise when viewed from above). */
export function rotateQuarter(rotationY: number, direction: 1 | -1 = 1): number {
  return normalizeAngle(rotationY + direction * HALF_PI)
}

/**
 * Clamp an object's center position so its footprint stays fully inside the
 * room interior. The room is centered at the world origin on the XZ plane.
 *
 * If the object is larger than the room on an axis, it is centered on that axis.
 */
export function clampToRoom(
  position: { x: number; z: number },
  dims: Dimensions,
  rotationY: number,
  room: RoomDimensions,
): { x: number; z: number } {
  const { halfX, halfZ } = footprintHalfExtents(dims, rotationY)
  const roomHalfX = room.length / 2
  const roomHalfZ = room.width / 2

  const limitX = Math.max(0, roomHalfX - halfX)
  const limitZ = Math.max(0, roomHalfZ - halfZ)

  return {
    x: clamp(position.x, -limitX, limitX),
    z: clamp(position.z, -limitZ, limitZ),
  }
}

/** True if the object's footprint fits entirely within the room. */
export function fitsInRoom(dims: Dimensions, rotationY: number, room: RoomDimensions): boolean {
  const { halfX, halfZ } = footprintHalfExtents(dims, rotationY)
  return halfX * 2 <= room.length && halfZ * 2 <= room.width
}

/** Axis-aligned footprint of an object on the XZ plane, in meters. */
export interface Footprint {
  center: { x: number; z: number }
  halfX: number
  halfZ: number
}

/** Build the XZ footprint for an object at a position with a quarter rotation. */
export function makeFootprint(
  position: { x: number; z: number },
  dims: Dimensions,
  rotationY: number,
): Footprint {
  const { halfX, halfZ } = footprintHalfExtents(dims, rotationY)
  return { center: { x: position.x, z: position.z }, halfX, halfZ }
}

/**
 * Whether two footprints overlap on the XZ plane. A small negative margin
 * requires a real overlap (not just touching edges), so objects resting
 * exactly beside each other are not treated as stacked.
 */
export function footprintsOverlap(a: Footprint, b: Footprint, margin = 0.01): boolean {
  const dx = Math.abs(a.center.x - b.center.x)
  const dz = Math.abs(a.center.z - b.center.z)
  return dx < a.halfX + b.halfX - margin && dz < a.halfZ + b.halfZ - margin
}

/**
 * A minimal view of a placed object needed to resolve support height, decoupled
 * from the full PlacedObject/store types to keep this helper pure and testable.
 */
export interface SupportCandidate {
  id: string
  footprint: Footprint
  /** Height of the surface the candidate rests on. */
  baseY: number
  /** The candidate's own height (so its top surface is baseY + height). */
  height: number
}

/**
 * Resolve the surface height (baseY) a newly positioned object should rest on.
 *
 * Returns the highest top-surface among all candidates whose footprint overlaps
 * the mover's footprint, or 0 (the floor) when nothing is underneath. The mover
 * itself (and anything already resting on top of it) is excluded by the caller
 * via `excludeIds` to avoid an object trying to stand on itself.
 */
export function resolveSupportHeight(
  moverFootprint: Footprint,
  candidates: SupportCandidate[],
  excludeIds: ReadonlySet<string>,
): number {
  let best = 0
  for (const c of candidates) {
    if (excludeIds.has(c.id)) continue
    if (c.height < FLAT_HEIGHT) continue
    if (!footprintsOverlap(moverFootprint, c.footprint)) continue
    const top = c.baseY + c.height
    if (top > best) best = top
  }
  return best
}

/** Grid step in meters that snapping aligns object edges to. */
export const SNAP_STEP = 0.25
/** How close an edge must be to a wall before it snaps flush against it. */
export const SNAP_WALL_REACH = 0.2

function snapAxis(center: number, half: number, roomHalf: number): number {
  const lowGap = center - half + roomHalf
  const highGap = roomHalf - (center + half)
  if (lowGap <= SNAP_WALL_REACH) return -roomHalf + half
  if (highGap <= SNAP_WALL_REACH) return roomHalf - half
  return -roomHalf + Math.round(lowGap / SNAP_STEP) * SNAP_STEP + half
}

/**
 * Snap an object to the room: flush against a wall when its edge is close to
 * one (so two walls make a corner), otherwise with its edges on the grid that
 * starts at the room's back left corner.
 */
export function snapToRoom(
  position: { x: number; z: number },
  dims: Dimensions,
  rotationY: number,
  room: RoomDimensions,
): { x: number; z: number } {
  const { halfX, halfZ } = footprintHalfExtents(dims, rotationY)
  return {
    x: snapAxis(position.x, halfX, room.length / 2),
    z: snapAxis(position.z, halfZ, room.width / 2),
  }
}

export type MountWall = 'back' | 'left' | 'right'

/** Keep a mounted item's bottom edge between the floor and the ceiling. */
export function clampMountY(y: number, height: number, room: RoomDimensions): number {
  return clamp(y, 0.05, Math.max(0.05, room.height - height - 0.05))
}

/**
 * Hang an item on the wall nearest to a spot. It sits flush against that wall,
 * faces into the room, and slides along the wall (to the grid when snapping).
 * The front wall is the open side of the cutaway, so it is never used.
 */
export function mountOnWall(
  wanted: { x: number; z: number },
  dims: Dimensions,
  room: RoomDimensions,
  snap: boolean,
): { position: { x: number; z: number }; rotationY: number; wall: MountWall } {
  const distances: [MountWall, number][] = [
    ['back', Math.abs(wanted.z + room.width / 2)],
    ['left', Math.abs(wanted.x + room.length / 2)],
    ['right', Math.abs(room.length / 2 - wanted.x)],
  ]
  distances.sort((a, b) => a[1] - b[1])
  const wall = distances[0]?.[0] ?? 'back'
  const half = dims.width / 2
  const along = (value: number, length: number): number => {
    const limit = Math.max(0, length / 2 - half)
    const v = clamp(value, -limit, limit)
    return snap ? clamp(snapAxis(v, half, length / 2), -limit, limit) : v
  }
  const depth = dims.depth / 2
  if (wall === 'back') {
    return { wall, rotationY: 0, position: { x: along(wanted.x, room.length), z: -room.width / 2 + depth } }
  }
  if (wall === 'left') {
    return {
      wall,
      rotationY: HALF_PI,
      position: { x: -room.length / 2 + depth, z: along(wanted.z, room.width) },
    }
  }
  return {
    wall,
    rotationY: normalizeAngle(-HALF_PI),
    position: { x: room.length / 2 - depth, z: along(wanted.z, room.width) },
  }
}
