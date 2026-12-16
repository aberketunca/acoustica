import * as THREE from 'three'
import { Edges } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import type { RoomWindow } from '../types'
import { WALL_THICKNESS } from '../data/room'
import { Ps1Material } from './Ps1Material'

const FRAME = 0.05
const DEPTH = 0.12
const SELECT = '#ffd34d'

const noRaycast = () => undefined

interface Props {
  win: Pick<RoomWindow, 'offset' | 'width' | 'height' | 'sill'>
  /** Displayed wall height. Windows taller than the wall are cut off at its top. */
  wallH: number
  selected?: boolean
  /** Preview while placing. Ignores pointer events. */
  ghost?: boolean
  onPointerDown?: (event: ThreeEvent<PointerEvent>) => void
}

interface PieceProps {
  size: [number, number, number]
  pos: [number, number, number]
  color: string
  ghost: boolean
}

function Piece({ size, pos, color, ghost }: PieceProps) {
  return (
    <mesh position={pos} raycast={ghost ? noRaycast : THREE.Mesh.prototype.raycast}>
      <boxGeometry args={size} />
      <Ps1Material color={color} transparent={ghost} opacity={ghost ? 0.7 : 1} />
    </mesh>
  )
}

/**
 * A window in wall local space: x along the wall, y up, z into the room. The
 * parent group places and rotates it onto the right wall.
 */
export function WindowModel({ win, wallH, selected = false, ghost = false, onPointerDown }: Props) {
  const { offset, width, height, sill } = win
  const available = Math.max(0.1, wallH - sill)
  const clipped = height > available
  const visibleH = Math.min(height, available)
  const frameColor = ghost ? SELECT : '#efe8d6'

  const glassBottom = sill + FRAME
  const glassTop = sill + visibleH - (clipped ? 0 : FRAME)
  const glassH = Math.max(0.02, glassTop - glassBottom)
  const midY = sill + visibleH / 2

  return (
    <group position={[offset, 0, -WALL_THICKNESS / 2]} onPointerDown={onPointerDown}>
      {/* Side and bottom frame, plus top when the window is fully visible */}
      <Piece size={[FRAME, visibleH, DEPTH]} pos={[-(width / 2 - FRAME / 2), midY, 0]} color={frameColor} ghost={ghost} />
      <Piece size={[FRAME, visibleH, DEPTH]} pos={[width / 2 - FRAME / 2, midY, 0]} color={frameColor} ghost={ghost} />
      <Piece size={[width, FRAME, DEPTH]} pos={[0, sill + FRAME / 2, 0]} color={frameColor} ghost={ghost} />
      {!clipped && (
        <Piece size={[width, FRAME, DEPTH]} pos={[0, sill + visibleH - FRAME / 2, 0]} color={frameColor} ghost={ghost} />
      )}
      {/* Cross bars */}
      <Piece size={[0.03, glassH, 0.06]} pos={[0, (glassBottom + glassTop) / 2, 0]} color={frameColor} ghost={ghost} />
      <Piece size={[width - FRAME * 2, 0.03, 0.06]} pos={[0, (glassBottom + glassTop) / 2, 0]} color={frameColor} ghost={ghost} />
      {/* Inner ledge */}
      <Piece size={[width + 0.1, 0.04, 0.2]} pos={[0, sill - 0.02, 0.05]} color={frameColor} ghost={ghost} />

      <mesh
        position={[0, (glassBottom + glassTop) / 2, 0]}
        raycast={ghost ? noRaycast : THREE.Mesh.prototype.raycast}
      >
        <planeGeometry args={[width - FRAME * 2, glassH]} />
        <meshBasicMaterial
          color="#a8d4ff"
          transparent
          opacity={ghost ? 0.35 : 0.5}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {selected && (
        <mesh position={[0, midY, 0]} raycast={noRaycast}>
          <boxGeometry args={[width + 0.1, visibleH + 0.1, DEPTH + 0.06]} />
          <meshBasicMaterial transparent opacity={0.08} color={SELECT} depthWrite={false} />
          <Edges scale={1} threshold={15} color={SELECT} />
        </mesh>
      )}
    </group>
  )
}
