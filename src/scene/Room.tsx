import { useMemo } from 'react'
import { Grid } from '@react-three/drei'
import * as THREE from 'three'
import type { RoomDimensions } from '../types'
import { plasterTexture, ps1BeforeCompile, tiled, woodTexture } from './ps1'

const WALL_THICKNESS = 0.08
const FLOOR_THICKNESS = 0.1
const BASEBOARD_HEIGHT = 0.12
/**
 * Walls are drawn shorter than their true height so you can see into the room.
 * The stored height still drives volume and acoustic estimates.
 */
const WALL_DISPLAY_FACTOR = 0.62

interface RoomProps {
  room: RoomDimensions
  showGrid: boolean
  onFloorPointerDown?: (point: THREE.Vector3) => void
  onFloorPointerMove?: (point: THREE.Vector3) => void
  onFloorPointerUp?: () => void
}

const baseWood = woodTexture()
const basePlaster = plasterTexture()

/** Room shell: wood floor, three plaster walls, baseboards, and a floor grid. */
export function Room({
  room,
  showGrid,
  onFloorPointerDown,
  onFloorPointerMove,
  onFloorPointerUp,
}: RoomProps) {
  const { length, width, height } = room
  const wallH = height * WALL_DISPLAY_FACTOR

  const floorMap = useMemo(() => tiled(baseWood, length, width), [length, width])
  const backMap = useMemo(() => tiled(basePlaster, length, wallH), [length, wallH])
  const sideMap = useMemo(() => tiled(basePlaster, width, wallH), [width, wallH])

  return (
    <group>
      <mesh
        position={[0, -FLOOR_THICKNESS / 2, 0]}
        onPointerDown={(e) => onFloorPointerDown?.(e.point)}
        onPointerMove={(e) => onFloorPointerMove?.(e.point)}
        onPointerUp={() => onFloorPointerUp?.()}
      >
        <boxGeometry args={[length, FLOOR_THICKNESS, width]} />
        <meshPhongMaterial map={floorMap} shininess={0} specular="#000000" onBeforeCompile={ps1BeforeCompile} />
      </mesh>

      {showGrid && (
        <Grid
          position={[0, 0.003, 0]}
          args={[length, width]}
          cellSize={0.5}
          cellThickness={0.6}
          cellColor="#6b4a2a"
          sectionSize={1}
          sectionThickness={1.0}
          sectionColor="#4a3018"
          fadeDistance={30}
          fadeStrength={1}
          followCamera={false}
          infiniteGrid={false}
          side={THREE.DoubleSide}
        />
      )}

      {/* Back wall (-Z) */}
      <group position={[0, 0, -width / 2]}>
        <mesh position={[0, wallH / 2, 0]}>
          <boxGeometry args={[length, wallH, WALL_THICKNESS]} />
          <meshPhongMaterial map={backMap} shininess={0} specular="#000000" onBeforeCompile={ps1BeforeCompile} />
        </mesh>
        <mesh position={[0, BASEBOARD_HEIGHT / 2, WALL_THICKNESS / 2]}>
          <boxGeometry args={[length, BASEBOARD_HEIGHT, 0.02]} />
          <meshPhongMaterial color="#e8dfc8" shininess={0} specular="#000000" onBeforeCompile={ps1BeforeCompile} />
        </mesh>
      </group>

      {/* Left wall (-X) */}
      <group position={[-length / 2, 0, 0]}>
        <mesh position={[0, wallH / 2, 0]}>
          <boxGeometry args={[WALL_THICKNESS, wallH, width]} />
          <meshPhongMaterial map={sideMap} shininess={0} specular="#000000" onBeforeCompile={ps1BeforeCompile} />
        </mesh>
        <mesh position={[WALL_THICKNESS / 2, BASEBOARD_HEIGHT / 2, 0]}>
          <boxGeometry args={[0.02, BASEBOARD_HEIGHT, width]} />
          <meshPhongMaterial color="#e8dfc8" shininess={0} specular="#000000" onBeforeCompile={ps1BeforeCompile} />
        </mesh>
      </group>

      {/* Right wall (+X) */}
      <group position={[length / 2, 0, 0]}>
        <mesh position={[0, wallH / 2, 0]}>
          <boxGeometry args={[WALL_THICKNESS, wallH, width]} />
          <meshPhongMaterial map={sideMap} shininess={0} specular="#000000" onBeforeCompile={ps1BeforeCompile} />
        </mesh>
        <mesh position={[-WALL_THICKNESS / 2, BASEBOARD_HEIGHT / 2, 0]}>
          <boxGeometry args={[0.02, BASEBOARD_HEIGHT, width]} />
          <meshPhongMaterial color="#e8dfc8" shininess={0} specular="#000000" onBeforeCompile={ps1BeforeCompile} />
        </mesh>
      </group>
    </group>
  )
}
