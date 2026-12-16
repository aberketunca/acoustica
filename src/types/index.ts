/**
 * Core domain types for akustikko.
 *
 * All spatial values use METERS as the world unit. The 3D scene maps world
 * units 1:1 to meters so the room, grid, and furniture stay geometrically
 * consistent.
 */

/** A catalog category used to group selectable objects in the left sidebar. */
export type CatalogCategory = 'Bedroom' | 'Living' | 'Studio' | 'Acoustic Treatment'

/**
 * The primitive geometry "kind" used to render a furniture instance.
 * Each kind maps to a dedicated renderer in the scene layer, so adding a new
 * visual type does not require touching catalog data consumers.
 */
export type FurnitureKind =
  | 'bed'
  | 'wardrobe'
  | 'desk'
  | 'chair'
  | 'bookshelf'
  | 'studioMonitor'
  | 'subwoofer'
  | 'acousticPanel'
  | 'bassTrap'
  | 'rug'
  | 'plant'
  | 'nightstand'
  | 'floorLamp'
  | 'coffeeTable'
  | 'sideTable'

/** Axis-aligned footprint/size of an object, in meters. */
export interface Dimensions {
  /** Size along local X (width), in meters. */
  width: number
  /** Size along local Z (depth), in meters. */
  depth: number
  /** Size along local Y (height), in meters. */
  height: number
}

/**
 * A reusable catalog definition. This is static data (the "template") from
 * which concrete {@link PlacedObject} instances are created.
 */
export interface FurnitureDefinition {
  /** Stable unique id, e.g. "bed", "studio-monitor". */
  id: string
  /** Human-readable label shown in the catalog. */
  label: string
  /** Short descriptive text / tooltip. */
  description: string
  category: CatalogCategory
  /** Which scene renderer to use. */
  kind: FurnitureKind
  /** Realistic approximate dimensions in meters. */
  dimensions: Dimensions
  /** Primary base color (hex) for the rendered geometry. */
  color: string
  /** Dimensions the user may change, with their limits in meters. */
  resize?: Partial<Record<keyof Dimensions, ResizeRange>>
  /** Wall mounted items hang on the nearest wall instead of standing on the floor. */
  mount?: 'wall'
}

export interface ResizeRange {
  min: number
  max: number
}

/**
 * A concrete object placed in the room. This is application state; the scene
 * renders from these records rather than hardcoding any placements.
 */
export interface PlacedObject {
  /** Unique instance id (not the catalog id). */
  id: string
  /** The catalog definition this instance was created from. */
  definitionId: string
  /** World position of the object's center on the XZ plane, in meters. */
  position: { x: number; z: number }
  /**
   * Height of the surface this object rests on, in meters. 0 = room floor.
   * When an object is placed/dragged over another object, it rests on the top
   * of the tallest overlapping one, enabling stacking (e.g. monitors on a desk).
   */
  baseY: number
  /** Rotation about the vertical (Y) axis, in radians. Snapped to 90° steps. */
  rotationY: number
  /** User chosen size. Falls back to the catalog dimensions when absent. */
  size?: Dimensions
  /** Height of the bottom edge for wall mounted items. */
  mountY?: number
}

/** Walls that can hold a window. The front wall is the open side of the cutaway. */
export type WindowWall = 'back' | 'left' | 'right'

/** A window cut into a wall. All values are meters. */
export interface RoomWindow {
  id: string
  wall: WindowWall
  /** Position of the window center along the wall, from the wall center. */
  offset: number
  width: number
  height: number
  /** Height of the bottom edge above the floor. */
  sill: number
}

/** Room dimensions, in meters. Single source of truth lives in the store. */
export interface RoomDimensions {
  /** Interior length along world X, in meters. */
  length: number
  /** Interior width along world Z, in meters. */
  width: number
  /** Interior height along world Y, in meters. */
  height: number
}

/** The six octave band centre frequencies (Hz) used for the RT60 estimate. */
export const FREQUENCY_BANDS = [125, 250, 500, 1000, 2000, 4000] as const
export type FrequencyBand = (typeof FREQUENCY_BANDS)[number]

/**
 * Per octave band sound absorption coefficients, one value per entry in
 * {@link FREQUENCY_BANDS}. Each value is between 0 (fully reflective) and about
 * 1 (fully absorptive). These are representative published values, not measured
 * for a specific product.
 */
export type AbsorptionBands = readonly [number, number, number, number, number, number]

/** Result of an RT60 estimate, one reverberation time (seconds) per band. */
export interface Rt60Estimate {
  /** RT60 seconds per entry in {@link FREQUENCY_BANDS}. */
  seconds: readonly number[]
  /** Room volume used, cubic meters. */
  volumeM3: number
}

