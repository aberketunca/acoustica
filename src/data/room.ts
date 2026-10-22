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
