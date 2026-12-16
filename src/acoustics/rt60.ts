import type { AbsorptionBands, PlacedObject, RoomDimensions, RoomWindow, Rt60Estimate } from '../types'
import { FREQUENCY_BANDS } from '../types'
import { OBJECT_ABSORPTION, SURFACE_ABSORPTION } from '../data/materials'
import { getDefinition } from '../data/catalog'
import { dimensionsOf } from '../utils/geometry'

const BAND_COUNT = FREQUENCY_BANDS.length

/** Sabine constant for metric units (seconds, cubic meters, sabins). */
const SABINE_K = 0.161

function zeroBands(): number[] {
  return new Array<number>(BAND_COUNT).fill(0)
}

/** Room volume in cubic meters. */
export function roomVolume(room: RoomDimensions): number {
  return room.length * room.width * room.height
}

/**
 * Total absorption per band contributed by the fixed room surfaces: floor,
 * ceiling, and the four walls. Each surface area is multiplied by its band
 * coefficient and summed. Returns sabins per band.
 */
export function surfaceAbsorption(room: RoomDimensions, windows: RoomWindow[] = []): number[] {
  const { length, width, height } = room
  const floorArea = length * width
  const ceilingArea = length * width
  // Two wall pairs: length x height and width x height.
  const wallArea = 2 * (length * height) + 2 * (width * height)
  const glassArea = windows.reduce((sum, w) => sum + w.width * w.height, 0)

  const out = zeroBands()
  for (let b = 0; b < BAND_COUNT; b++) {
    out[b] =
      floorArea * SURFACE_ABSORPTION.floor[b] +
      ceilingArea * SURFACE_ABSORPTION.ceiling[b] +
      (wallArea - glassArea) * SURFACE_ABSORPTION.wall[b] +
      glassArea * SURFACE_ABSORPTION.glass[b]
  }
  return out
}

/**
 * The characteristic exposed area (square meters) used to scale an object's
 * absorption coefficients into sabins. We use the largest face of the object so
 * a tall panel contributes more than a small speaker, which keeps the estimate
 * proportional to physical size without a full surface model.
 */
function objectArea(obj: PlacedObject): number {
  const def = getDefinition(obj.definitionId)
  if (!def) return 0
  const { width, depth, height } = dimensionsOf(obj, def)
  const faces = [width * height, depth * height, width * depth]
  return Math.max(...faces)
}

/**
 * Total absorption per band contributed by all placed objects. Each object's
 * area is multiplied by its per band coefficients and summed. Returns sabins
 * per band.
 */
export function objectAbsorption(objects: PlacedObject[]): number[] {
  const out = zeroBands()
  for (const obj of objects) {
    const def = getDefinition(obj.definitionId)
    if (!def) continue
    const coeffs: AbsorptionBands = OBJECT_ABSORPTION[def.kind]
    const area = objectArea(obj)
    for (let b = 0; b < BAND_COUNT; b++) {
      out[b] += area * coeffs[b]
    }
  }
  return out
}

/**
 * Estimate RT60 per octave band using the Sabine equation:
 *   RT60 = 0.161 * V / A
 * where V is room volume and A is total absorption (surfaces + objects) in
 * sabins for that band.
 *
 * This is a simplified statistical estimate. It assumes a diffuse field and
 * representative material coefficients, so it is presented to the user as an
 * estimate, not a measurement.
 */
export function estimateRt60(
  room: RoomDimensions,
  objects: PlacedObject[],
  windows: RoomWindow[] = [],
): Rt60Estimate {
  const volumeM3 = roomVolume(room)
  const surfaces = surfaceAbsorption(room, windows)
  const objectsA = objectAbsorption(objects)

  const seconds = zeroBands()
  for (let b = 0; b < BAND_COUNT; b++) {
    const totalA = surfaces[b] + objectsA[b]
    // Guard against division by zero in the (unphysical) fully reflective case.
    seconds[b] = totalA > 0 ? (SABINE_K * volumeM3) / totalA : 0
  }

  return { seconds, volumeM3 }
}
