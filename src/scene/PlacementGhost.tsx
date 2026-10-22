import { clampToRoom, makeFootprint, resolveSupportHeight, type SupportCandidate } from '../utils/geometry'
import { getDefinition } from '../data/catalog'
import type { FurnitureDefinition, PlacedObject, RoomDimensions } from '../types'

interface Props {
  def: FurnitureDefinition
  position: { x: number; z: number }
  room: RoomDimensions
  objects: PlacedObject[]
}

const EMPTY_EXCLUDE = new Set<string>()

/**
 * A translucent preview of the object currently being placed, clamped to the
 * room and lifted onto whatever it overlaps, so the user sees exactly where
 * and at what height it will land.
 */
export function PlacementGhost({ def, position, room, objects }: Props) {
  const clamped = clampToRoom(position, def.dimensions, 0, room)
  const { width, depth, height } = def.dimensions

  // Mirror the store's support resolution so the preview matches placement.
  const candidates: SupportCandidate[] = []
  for (const o of objects) {
    const d = getDefinition(o.definitionId)
    if (!d) continue
    candidates.push({
      id: o.id,
      footprint: makeFootprint(o.position, d.dimensions, o.rotationY),
      baseY: o.baseY,
      height: d.dimensions.height,
    })
  }
  const footprint = makeFootprint(clamped, def.dimensions, 0)
  const baseY = resolveSupportHeight(footprint, candidates, EMPTY_EXCLUDE)

  return (
    <group position={[clamped.x, 0, clamped.z]}>
      <mesh position={[0, baseY + height / 2, 0]}>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color="#4c8dff" transparent opacity={0.35} />
      </mesh>
      {/* Footprint projection on the floor as a placement cue */}
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width, depth]} />
        <meshBasicMaterial color="#4c8dff" transparent opacity={0.25} />
      </mesh>
    </group>
  )
}
