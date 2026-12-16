import type { RoomDimensions } from '../types'

/**
 * Default room: a typical small bedroom / home studio.
 * This is the single source of truth for the initial room geometry; the store
 * seeds its state from here and the scene derives all geometry from the store.
 */
export const DEFAULT_ROOM: RoomDimensions = {
  length: 3.2, // world X
  width: 3.8, // world Z
  height: 2.5, // world Y
}

/** Reasonable editing limits (meters) so the UI and geometry stay sane. */
export const ROOM_LIMITS = {
  length: { min: 2, max: 12 },
  width: { min: 2, max: 12 },
  height: { min: 2, max: 5 },
} as const

/**
 * Walls are drawn shorter than their true height so you can see into the room.
 * The stored height still drives volume and acoustic estimates.
 */
export const WALL_DISPLAY_FACTOR = 0.62

/** Window size limits in meters. */
export const WINDOW_LIMITS = {
  width: { min: 0.4, max: 2.4 },
  height: { min: 0.4, max: 1.6 },
  sill: { min: 0.2, max: 1.4 },
} as const

/** Size of a window when first placed. */
export const DEFAULT_WINDOW = { width: 1.0, height: 0.8, sill: 0.7 } as const

/** Wall thickness. Walls sit outside the room edge so their inner face is the room edge. */
export const WALL_THICKNESS = 0.08

/** Default height of the bottom edge of wall mounted items. */
export const DEFAULT_MOUNT_Y = 0.3
