import { useMemo } from 'react'
import * as THREE from 'three'
import { DEFAULT_MOUNT_Y } from '../data/room'
import {
  clampMountY,
  clampToRoom,
  dimensionsOf,
  makeFootprint,
  mountOnWall,
  resolveSupportHeight,
  snapToRoom,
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
  snap: boolean
  /** True for items that hang on a wall. */
  mounted?: boolean
}

const EMPTY_EXCLUDE = new Set<string>()
const VALID = '#66d17a'
const BLOCKED = '#e8604c'

/**
 * Preview of the item being placed. It shows where the item will land: inside
 * the room, snapped when snapping is on, and lifted onto whatever it overlaps.
 * The floor tile is red only when the pointer is pushed against a wall.
 */
export function PlacementGhost({ dims, position, room, objects, snap, mounted = false }: Props) {
  const { width, depth, height } = dims

  const candidates: SupportCandidate[] = []
  for (const o of objects) {
    const d = getDefinition(o.definitionId)
    if (!d || d.mount) continue
    const od = dimensionsOf(o, d)
    candidates.push({
      id: o.id,
      footprint: makeFootprint(o.position, od, o.rotationY),
      baseY: o.baseY,
      height: od.height,
    })
  }
  const supportAt = (p: { x: number; z: number }) =>
    resolveSupportHeight(makeFootprint(p, dims, 0), candidates, EMPTY_EXCLUDE)

  const inside = clampToRoom(position, dims, 0, room)
  const blocked = Math.abs(inside.x - position.x) > 0.001 || Math.abs(inside.z - position.z) > 0.001
  const onFloor = supportAt(inside) === 0
  const spot =
    snap && onFloor ? clampToRoom(snapToRoom(inside, dims, 0, room), dims, 0, room) : inside
  const baseY = supportAt(spot)
  const tint = blocked ? BLOCKED : VALID

  const tileEdges = useMemo(
    () => new THREE.EdgesGeometry(new THREE.PlaneGeometry(width, depth)),
    [width, depth],
  )

  if (mounted) {
    const wallSpot = mountOnWall(position, dims, room, snap)
    const mountY = clampMountY(DEFAULT_MOUNT_Y, height, room)
    return (
      <group position={[wallSpot.position.x, 0, wallSpot.position.z]} rotation={[0, wallSpot.rotationY, 0]}>
        <mesh position={[0, mountY + height / 2, 0]} raycast={() => undefined}>
          <boxGeometry args={[width, height, depth]} />
          <meshStandardMaterial color={VALID} transparent opacity={0.45} />
        </mesh>
      </group>
    )
  }

  return (
    <group position={[spot.x, 0, spot.z]}>
      <mesh position={[0, baseY + height / 2, 0]} raycast={() => undefined}>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={tint} transparent opacity={0.4} />
      </mesh>
      <mesh position={[0, 0.056, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => undefined}>
        <planeGeometry args={[width, depth]} />
        <meshBasicMaterial color={tint} transparent opacity={0.4} depthWrite={false} />
      </mesh>
      <lineSegments
        position={[0, 0.058, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={tileEdges}
        raycast={() => undefined}
      >
        <lineBasicMaterial color={tint} />
      </lineSegments>
    </group>
  )
}
