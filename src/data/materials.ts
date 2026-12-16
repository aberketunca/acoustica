import type { AbsorptionBands, FurnitureKind } from '../types'

/**
 * Representative sound absorption coefficients per octave band
 * (125, 250, 500, 1000, 2000, 4000 Hz).
 *
 * These are typical textbook values for common materials, not measurements of
 * any specific product. They are good enough for a rough RT60 estimate and are
 * presented to the user as an estimate, never as a precise result.
 *
 * Values run from 0 (fully reflective) to about 1 (fully absorptive).
 */

/** Fixed room surfaces. */
export const SURFACE_ABSORPTION = {
  /** Painted drywall / plaster walls. */
  wall: [0.1, 0.08, 0.05, 0.04, 0.04, 0.05] as AbsorptionBands,
  /** Wood floor on joists. */
  floor: [0.15, 0.11, 0.1, 0.07, 0.06, 0.07] as AbsorptionBands,
  /** Single pane window glass. */
  glass: [0.35, 0.25, 0.18, 0.12, 0.07, 0.04] as AbsorptionBands,
  /** Plaster ceiling. */
  ceiling: [0.1, 0.08, 0.05, 0.04, 0.04, 0.05] as AbsorptionBands,
} as const

/** Nothing absorbed (used for objects that barely affect the field). */
const NEGLIGIBLE: AbsorptionBands = [0, 0, 0, 0, 0, 0]

/**
 * Effective absorption contributed by a placed object, expressed as sabins per
 * object (already folded into an equivalent absorption so callers do not need a
 * separate exposed-area model). An object's total contribution is this array
 * scaled by its characteristic area, computed in the acoustics module.
 *
 * The treatment items (panel, bass trap, rug) carry real absorption. General
 * furniture contributes mild mid/high absorption. Hard, small items contribute
 * little and are treated as negligible to avoid overstating the estimate.
 */
export const OBJECT_ABSORPTION: Record<FurnitureKind, AbsorptionBands> = {
  // Soft / absorptive treatment
  acousticPanel: [0.18, 0.45, 0.82, 0.95, 0.92, 0.88],
  bassTrap: [0.55, 0.72, 0.68, 0.6, 0.55, 0.5],
  rug: [0.05, 0.1, 0.25, 0.4, 0.5, 0.55],
  // General furniture, mild absorption from soft/complex surfaces
  bed: [0.12, 0.2, 0.35, 0.45, 0.5, 0.52],
  chair: [0.1, 0.12, 0.15, 0.18, 0.2, 0.22],
  plant: [0.05, 0.07, 0.1, 0.12, 0.14, 0.15],
  bookshelf: [0.12, 0.14, 0.16, 0.18, 0.19, 0.2],
  // Hard, mostly reflective items
  wardrobe: [0.1, 0.08, 0.06, 0.05, 0.05, 0.05],
  desk: [0.08, 0.07, 0.06, 0.05, 0.05, 0.05],
  nightstand: [0.1, 0.08, 0.06, 0.05, 0.05, 0.05],
  coffeeTable: [0.08, 0.07, 0.06, 0.05, 0.05, 0.05],
  sideTable: [0.08, 0.07, 0.06, 0.05, 0.05, 0.05],
  floorLamp: NEGLIGIBLE,
  studioMonitor: NEGLIGIBLE,
  subwoofer: NEGLIGIBLE,
}

/** Air absorption is ignored at these room sizes; kept here for clarity. */
export const INCLUDE_AIR_ABSORPTION = false
