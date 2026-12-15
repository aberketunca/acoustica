import type { RoomDimensions } from '../types'

const SPEED_OF_SOUND = 343

export type ModeAxis = 'length' | 'width' | 'height'

export interface RoomMode {
  hz: number
  axis: ModeAxis
  order: number
}

/**
 * Axial room modes, the standing waves between one pair of parallel surfaces:
 *   f = n * c / (2 * dimension)
 * Tangential and oblique modes are ignored. They are weaker and the result is
 * only an estimate anyway.
 */
export function axialModes(room: RoomDimensions, maxHz = 300, maxOrder = 8): RoomMode[] {
  const axes: [ModeAxis, number][] = [
    ['length', room.length],
    ['width', room.width],
    ['height', room.height],
  ]
  const modes: RoomMode[] = []
  for (const [axis, size] of axes) {
    for (let order = 1; order <= maxOrder; order++) {
      const hz = (order * SPEED_OF_SOUND) / (2 * size)
      if (hz <= maxHz) modes.push({ hz, axis, order })
    }
  }
  return modes.sort((a, b) => a.hz - b.hz)
}

/** Pairs of low order modes from different axes that land within a few percent. */
export function coincidentModes(
  modes: RoomMode[],
  tolerance = 0.04,
  maxOrder = 3,
): { a: RoomMode; b: RoomMode }[] {
  const low = modes.filter((m) => m.order <= maxOrder)
  const pairs: { a: RoomMode; b: RoomMode }[] = []
  for (let i = 0; i < low.length; i++) {
    for (let j = i + 1; j < low.length; j++) {
      const a = low[i]
      const b = low[j]
      if (!a || !b || a.axis === b.axis) continue
      if (Math.abs(a.hz - b.hz) / Math.min(a.hz, b.hz) < tolerance) pairs.push({ a, b })
    }
  }
  return pairs
}

/** Schroeder frequency: below it the room behaves as individual modes. */
export function schroederHz(rt60Seconds: number, volumeM3: number): number {
  return 2000 * Math.sqrt(rt60Seconds / volumeM3)
}
