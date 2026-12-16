import { useMemo } from 'react'
import * as THREE from 'three'
import {
  clampToRoom,
  dimensionsOf,
  makeFootprint,
  resolveSupportHeight,
  type SupportCandidate,
} from '../utils/geometry'
import { getDefinition } from '../data/catalog'
import type { Dimensions, PlacedObject, RoomDimensions } from '../types'

interface Props {
  /** Size of the item being placed. */
  dims: Dimensions
  position: { x: number; z: number }
  room: RoomDimensions
  objects: PlacedObject[]
}

const EMPTY_EXCLUDE = new Set<string>()
const VALID = '#66d17a'
const BLOCKED = '#e8604c'

/**
 * A translucent preview of the object currently being placed, clamped to the
 * room and lifted onto whatever it overlaps. A floor tile under it glows green
 * when the cursor is inside a valid spot and red when the pointer is pushed
 * against a wall, the way a build mode placement tile does.
 */
export function PlacementGhost({ dims, position, room, objects }: Props) {
  const clamped = clampToRoom(position, dims, 0, room)
  const { width, depth, height } = dims

  // If clamping had to move the point, the cursor is over an invalid spot
  // (against a wall), so show the blocked color.
  const blocked =
    Math.abs(clamped.x - position.x) > 0.001 || Math.abs(clamped.z - position.z) > 0.001
  const tint = blocked ? BLOCKED : VALID

  // Mirror the store's support resolution so the preview matches placement.
  const candidates: SupportCandidate[] = []
  for (const o of objects) {
    const d = getDefinition(o.definitionId)
    if (!d) continue
    candidates.push({
      id: o.id,
      footprint: makeFootprint(o.position, dimensionsOf(o, d), o.rotationY),
      baseY: o.baseY,
      height: dimensionsOf(o, d).height,
    })
  }
  const footprint = makeFootprint(clamped, dims, 0)
  const baseY = resolveSupportHeight(footprint, candidates, EMPTY_EXCLUDE)

  const tileEdges = useMemo(
    () => new THREE.EdgesGeometry(new THREE.PlaneGeometry(width, depth)),
    [width, depth],
  )

  return (
    <group position={[clamped.x, 0, clamped.z]}>
      <mesh position={[0, baseY + height / 2, 0]}>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={tint} transparent opacity={0.4} />
      </mesh>
      {/* Glowing placement tile on the floor */}
      <mesh position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width, depth]} />
        <meshBasicMaterial color={tint} transparent opacity={0.4} />
      </mesh>
      {/* Tile outline */}
      <lineSegments position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={tileEdges}>
        <lineBasicMaterial color={tint} />
      </lineSegments>
    </group>
  )
}
