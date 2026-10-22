import { useMemo } from 'react'
import { Grid } from '@react-three/drei'
import * as THREE from 'three'
import type { RoomDimensions } from '../types'

const WALL_THICKNESS = 0.05
const FLOOR_THICKNESS = 0.08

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
 * The room shell: wood floor, back + two side walls (open front for a
 * cutaway view so the interior stays visible), and a scale grid.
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

  const woodMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#8a5a33', roughness: 0.85, metalness: 0.02 }),
    [],
  )
  const wallMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#4a4a52',
        roughness: 0.95,
        metalness: 0.0,
        side: THREE.DoubleSide,
      }),
    [],
  )

  return (
    <group>
      {/* Floor (wood). Top surface sits at y = 0. */}
      <mesh
        position={[0, -FLOOR_THICKNESS / 2, 0]}
        receiveShadow
        material={woodMaterial}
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

      {/* Scale grid, 0.5 m minor / 1 m major cells. */}
      {showGrid && (
        <Grid
          position={[0, 0.001, 0]}
          args={[length, width]}
          cellSize={0.5}
          cellThickness={0.6}
          cellColor="#5b6472"
          sectionSize={1}
          sectionThickness={1.1}
          sectionColor="#7f8ea3"
          fadeDistance={30}
          fadeStrength={1}
          followCamera={false}
          infiniteGrid={false}
          side={THREE.DoubleSide}
        />
      )}

      {/* Back wall (−Z). */}
      <mesh
        position={[0, height / 2, -width / 2]}
        material={wallMaterial}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[length, height, WALL_THICKNESS]} />
      </mesh>

      {/* Left wall (−X). */}
      <mesh
        position={[-length / 2, height / 2, 0]}
        material={wallMaterial}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[WALL_THICKNESS, height, width]} />
      </mesh>

      {/* Right wall (+X). */}
      <mesh
        position={[length / 2, height / 2, 0]}
        material={wallMaterial}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[WALL_THICKNESS, height, width]} />
      </mesh>

      {/* Front is intentionally left open (cutaway) for an unobstructed view. */}
    </group>
  )
}
