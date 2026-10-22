/**
 * Core domain types for akustikko.
 *
 * All spatial values use METERS as the world unit. The 3D scene maps world
 * units 1:1 to meters so the room, grid, and furniture stay geometrically
 * consistent.
 */

/** A catalog category used to group selectable objects in the left sidebar. */
export type CatalogCategory = 'Bedroom' | 'Studio' | 'Acoustic Treatment'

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

