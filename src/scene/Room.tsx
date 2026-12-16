import { useEffect, useMemo } from 'react'
import { Grid } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { RoomDimensions, RoomWindow, WindowWall } from '../types'
import {
  WINDOW_WALLS,
  wallDisplayHeight,
  wallFrame,
  wallLength,
  wallPieces,
  type WallPiece,
} from '../utils/windows'
import { plasterTexture, ps1BeforeCompile, tiled, woodTexture } from './ps1'
import { WindowModel } from './WindowModel'

const WALL_THICKNESS = 0.08
const FLOOR_THICKNESS = 0.1
const BASEBOARD_HEIGHT = 0.12

interface RoomProps {
  room: RoomDimensions
  windows: RoomWindow[]
  selectedWindowId: string | null
  placingWindow: boolean
  showGrid: boolean
  onFloorPointerDown?: (point: THREE.Vector3) => void
  onFloorPointerMove?: (point: THREE.Vector3) => void
  onWallPointerDown?: (wall: WindowWall, point: THREE.Vector3) => void
  onWallPointerMove?: (wall: WindowWall, point: THREE.Vector3) => void
  onWindowPointerDown?: (id: string, event: ThreeEvent<PointerEvent>) => void
}

const baseWood = woodTexture()
const basePlaster = plasterTexture()

interface WallBoxProps {
  piece: WallPiece
  onDown: (e: ThreeEvent<PointerEvent>) => void
  onMove: (e: ThreeEvent<PointerEvent>) => void
}

function WallBox({ piece, onDown, onMove }: WallBoxProps) {
  const map = useMemo(() => tiled(basePlaster, piece.w, piece.h), [piece.w, piece.h])
  useEffect(() => () => map.dispose(), [map])
  return (
    <mesh position={[piece.cx, piece.cy, 0]} onPointerDown={onDown} onPointerMove={onMove}>
      <boxGeometry args={[piece.w, piece.h, WALL_THICKNESS]} />
      <meshPhongMaterial map={map} shininess={0} specular="#000000" onBeforeCompile={ps1BeforeCompile} />
    </mesh>
  )
}

interface WallProps {
  wall: WindowWall
  room: RoomDimensions
  windows: RoomWindow[]
  selectedWindowId: string | null
  placingWindow: boolean
  onWallPointerDown?: RoomProps['onWallPointerDown']
  onWallPointerMove?: RoomProps['onWallPointerMove']
  onWindowPointerDown?: RoomProps['onWindowPointerDown']
}

/** One wall with its window openings, windows, and baseboard. */
function Wall({
  wall,
  room,
  windows,
  selectedWindowId,
  placingWindow,
  onWallPointerDown,
  onWallPointerMove,
  onWindowPointerDown,
}: WallProps) {
  const frame = wallFrame(wall, room)
  const length = wallLength(wall, room)
  const wallH = wallDisplayHeight(room)
  const mine = useMemo(() => windows.filter((w) => w.wall === wall), [windows, wall])
  const pieces = useMemo(() => wallPieces(length, wallH, mine), [length, wallH, mine])

  return (
    <group position={frame.position} rotation={[0, frame.rotationY, 0]}>
      {pieces.map((piece, i) => (
        <WallBox
          key={`${i}-${piece.w.toFixed(3)}-${piece.cx.toFixed(3)}`}
          piece={piece}
          onDown={(e) => {
            if (!placingWindow) return
            e.stopPropagation()
            onWallPointerDown?.(wall, e.point)
          }}
          onMove={(e) => {
            if (!placingWindow) return
            e.stopPropagation()
            onWallPointerMove?.(wall, e.point)
          }}
        />
      ))}
      <mesh position={[0, BASEBOARD_HEIGHT / 2, WALL_THICKNESS / 2 + 0.01]}>
        <boxGeometry args={[length, BASEBOARD_HEIGHT, 0.02]} />
        <meshPhongMaterial color="#e8dfc8" shininess={0} specular="#000000" onBeforeCompile={ps1BeforeCompile} />
      </mesh>
      {mine.map((win) => (
        <WindowModel
          key={win.id}
          win={win}
          wallH={wallH}
          selected={win.id === selectedWindowId}
          onPointerDown={(e) => onWindowPointerDown?.(win.id, e)}
        />
      ))}
    </group>
  )
}

/** Room shell: wood floor, plaster walls with windows, baseboards, and a floor grid. */
export function Room({
  room,
  windows,
  selectedWindowId,
  placingWindow,
  showGrid,
  onFloorPointerDown,
  onFloorPointerMove,
  onWallPointerDown,
  onWallPointerMove,
  onWindowPointerDown,
}: RoomProps) {
  const { length, width } = room
  const floorMap = useMemo(() => tiled(baseWood, length, width), [length, width])
  useEffect(() => () => floorMap.dispose(), [floorMap])

  return (
    <group>
      <mesh
        position={[0, -FLOOR_THICKNESS / 2, 0]}
        onPointerDown={(e) => onFloorPointerDown?.(e.point)}
        onPointerMove={(e) => onFloorPointerMove?.(e.point)}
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

      {WINDOW_WALLS.map((wall) => (
        <Wall
          key={wall}
          wall={wall}
          room={room}
          windows={windows}
          selectedWindowId={selectedWindowId}
          placingWindow={placingWindow}
          onWallPointerDown={onWallPointerDown}
          onWallPointerMove={onWallPointerMove}
          onWindowPointerDown={onWindowPointerDown}
        />
      ))}
    </group>
  )
}
