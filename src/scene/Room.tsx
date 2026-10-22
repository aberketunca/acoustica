import { useMemo } from 'react'
import { Grid } from '@react-three/drei'
import * as THREE from 'three'
import type { RoomDimensions } from '../types'

const WALL_THICKNESS = 0.08
const FLOOR_THICKNESS = 0.1
const BASEBOARD_HEIGHT = 0.12
/**
 * Walls are drawn shorter than their true height so the room reads as an open
 * dollhouse you look down into, the way a build mode room does. The stored
 * height still drives furniture clamping and volume.
 */
const WALL_DISPLAY_FACTOR = 0.62

interface RoomProps {
  room: RoomDimensions
  showGrid: boolean
  /** Fired when the floor is clicked, with the world XZ point. */
  onFloorPointerDown?: (point: THREE.Vector3, event: ThreeEvent) => void
  onFloorPointerMove?: (point: THREE.Vector3) => void
  onFloorPointerUp?: () => void
}

// Minimal structural typing to avoid importing the full event type everywhere.
interface ThreeEvent {
  stopPropagation: () => void
  point: THREE.Vector3
}

/**
 * The room shell: warm wood floor, cream back and side walls kept low for an
 * open dollhouse cutaway, baseboards, and a soft floor grid.
 *
 * Geometry is derived entirely from {@link RoomDimensions} (meters), keeping
 * the room, grid and furniture consistent.
 */
export function Room({
  room,
  showGrid,
  onFloorPointerDown,
  onFloorPointerMove,
  onFloorPointerUp,
}: RoomProps) {
  const { length, width, height } = room
  const wallH = height * WALL_DISPLAY_FACTOR

  const floorMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#c08a4e', roughness: 0.7, metalness: 0.0 }),
    [],
  )
  const wallMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#efe4cf',
        roughness: 0.95,
        metalness: 0.0,
        side: THREE.DoubleSide,
      }),
    [],
  )
  const baseboardMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#fbf6ec', roughness: 0.8 }),
    [],
  )

  return (
    <group>
      {/* Floor (warm wood). Top surface sits at y = 0. */}
      <mesh
        position={[0, -FLOOR_THICKNESS / 2, 0]}
        receiveShadow
        material={floorMaterial}
        onPointerDown={(e) => {
          onFloorPointerDown?.(e.point, e)
        }}
        onPointerMove={(e) => {
          onFloorPointerMove?.(e.point)
        }}
        onPointerUp={() => onFloorPointerUp?.()}
      >
        <boxGeometry args={[length, FLOOR_THICKNESS, width]} />
      </mesh>

      {/* Floor grid, 0.5 m minor / 1 m major cells. */}
      {showGrid && (
        <Grid
          position={[0, 0.002, 0]}
          args={[length, width]}
          cellSize={0.5}
          cellThickness={0.6}
          cellColor="#b7a988"
          sectionSize={1}
          sectionThickness={1.0}
          sectionColor="#9c8b64"
          fadeDistance={30}
          fadeStrength={1}
          followCamera={false}
          infiniteGrid={false}
          side={THREE.DoubleSide}
        />
      )}

      {/* Back wall (-Z) with baseboard. */}
      <group position={[0, 0, -width / 2]}>
        <mesh position={[0, wallH / 2, 0]} material={wallMaterial} receiveShadow castShadow>
          <boxGeometry args={[length, wallH, WALL_THICKNESS]} />
        </mesh>
        <mesh position={[0, BASEBOARD_HEIGHT / 2, WALL_THICKNESS / 2]} material={baseboardMaterial}>
          <boxGeometry args={[length, BASEBOARD_HEIGHT, 0.02]} />
        </mesh>
      </group>

      {/* Left wall (-X) with baseboard. */}
      <group position={[-length / 2, 0, 0]}>
        <mesh position={[0, wallH / 2, 0]} material={wallMaterial} receiveShadow castShadow>
          <boxGeometry args={[WALL_THICKNESS, wallH, width]} />
        </mesh>
        <mesh position={[WALL_THICKNESS / 2, BASEBOARD_HEIGHT / 2, 0]} material={baseboardMaterial}>
          <boxGeometry args={[0.02, BASEBOARD_HEIGHT, width]} />
        </mesh>
      </group>

      {/* Right wall (+X) with baseboard. */}
      <group position={[length / 2, 0, 0]}>
        <mesh position={[0, wallH / 2, 0]} material={wallMaterial} receiveShadow castShadow>
          <boxGeometry args={[WALL_THICKNESS, wallH, width]} />
        </mesh>
        <mesh position={[-WALL_THICKNESS / 2, BASEBOARD_HEIGHT / 2, 0]} material={baseboardMaterial}>
          <boxGeometry args={[0.02, BASEBOARD_HEIGHT, width]} />
        </mesh>
      </group>

      {/* Front is intentionally left open (cutaway) for an unobstructed view. */}
    </group>
  )
}
