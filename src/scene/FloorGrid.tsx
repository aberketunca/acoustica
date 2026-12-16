import { useMemo } from 'react'
import type { RoomDimensions } from '../types'
import { SNAP_STEP } from '../utils/geometry'

/** Lift above the floor so lines also read on top of rugs. */
const LIFT = 0.05
const EPS = 1e-6

type Tier = 'meter' | 'half' | 'quarter'

const TIERS: { tier: Tier; color: string; opacity: number }[] = [
  { tier: 'quarter', color: '#ffe9b0', opacity: 0.22 },
  { tier: 'half', color: '#ffe9b0', opacity: 0.45 },
  { tier: 'meter', color: '#fff7d6', opacity: 0.85 },
]

function tierOf(index: number): Tier {
  if (index % 4 === 0) return 'meter'
  if (index % 2 === 0) return 'half'
  return 'quarter'
}

/** Line segments grouped by strength, starting from the room's back left corner. */
function buildLines(room: RoomDimensions): Record<Tier, number[]> {
  const out: Record<Tier, number[]> = { meter: [], half: [], quarter: [] }
  const halfL = room.length / 2
  const halfW = room.width / 2
  for (let i = 0; i * SNAP_STEP <= room.width + EPS; i++) {
    const z = -halfW + i * SNAP_STEP
    out[tierOf(i)].push(-halfL, LIFT, z, halfL, LIFT, z)
  }
  for (let j = 0; j * SNAP_STEP <= room.length + EPS; j++) {
    const x = -halfL + j * SNAP_STEP
    out[tierOf(j)].push(x, LIFT, -halfW, x, LIFT, halfW)
  }
  return out
}

/**
 * Floor grid in the same steps that snapping uses, anchored at the back left
 * corner so lines meet the walls. Every metre is the strongest line.
 */
export function FloorGrid({ room }: { room: RoomDimensions }) {
  const lines = useMemo(() => buildLines(room), [room])
  return (
    <group>
      {TIERS.map(({ tier, color, opacity }) => {
        const positions = new Float32Array(lines[tier])
        return (
          <lineSegments key={`${tier}-${room.length}-${room.width}`} raycast={() => undefined}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[positions, 3]} />
            </bufferGeometry>
            <lineBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
          </lineSegments>
        )
      })}
    </group>
  )
}
