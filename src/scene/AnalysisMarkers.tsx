import { useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import type * as THREE from 'three'
import type { NoteMarker, WallId } from '../acoustics/analysis'
import { useHoverStore } from '../store/useHoverStore'

const PROBLEM = '#ff9b3d'
const TREATED = '#7fe08a'
const GLOW = '#fff2a0'

/** Rotation that turns a flat ring to face into the room from each wall. */
const WALL_ROTATION: Record<WallId, number> = {
  back: 0,
  front: Math.PI,
  left: Math.PI / 2,
  right: -Math.PI / 2,
}

const WALL_NORMAL: Record<WallId, [number, number]> = {
  back: [0, 1],
  front: [0, -1],
  left: [1, 0],
  right: [-1, 0],
}

/** Hover wiring shared by pins and rings. */
function useMarkerHover(marker: NoteMarker) {
  const hovered = useHoverStore((s) => s.noteId)
  const setNote = useHoverStore((s) => s.setNote)
  const setTip = useHoverStore((s) => s.setTip)
  const hot = marker.noteId !== undefined && marker.noteId === hovered

  const show = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    if (marker.noteId) setNote(marker.noteId)
    if (marker.label) setTip({ text: marker.label, x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY })
  }
  const hide = () => {
    setNote(null)
    setTip(null)
  }
  return {
    hot,
    handlers: {
      onPointerOver: show,
      onPointerMove: show,
      onPointerOut: hide,
      onClick: (e: ThreeEvent<MouseEvent>) => e.stopPropagation(),
    },
  }
}

/** Pulses a group while its note is hovered. */
function usePulse(hot: boolean) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const s = hot ? 1.5 + Math.sin(clock.elapsedTime * 9) * 0.15 : 1
    ref.current.scale.set(s, s, s)
  })
  return ref
}

function Pin({ marker }: { marker: NoteMarker }) {
  const { hot, handlers } = useMarkerHover(marker)
  const pulse = usePulse(hot)
  const spin = useRef<THREE.Mesh>(null)
  useFrame((_, delta) => {
    if (spin.current) spin.current.rotation.y += delta * (hot ? 4 : 1.6)
  })
  return (
    <group position={[marker.x, marker.y, marker.z]} {...handlers}>
      <group ref={pulse}>
        <mesh ref={spin}>
          <octahedronGeometry args={[0.1, 0]} />
          <meshBasicMaterial color={hot ? GLOW : marker.ok ? TREATED : PROBLEM} />
        </mesh>
      </group>
      <mesh>
        <sphereGeometry args={[0.22, 6, 4]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}

function Ring({ marker }: { marker: NoteMarker }) {
  const wall = marker.wall ?? 'back'
  const [nx, nz] = WALL_NORMAL[wall]
  const { hot, handlers } = useMarkerHover(marker)
  const pulse = usePulse(hot)
  return (
    <group
      position={[marker.x + nx * 0.06, marker.y, marker.z + nz * 0.06]}
      rotation={[0, WALL_ROTATION[wall], 0]}
      {...handlers}
    >
      <group ref={pulse}>
        <mesh>
          <ringGeometry args={[0.13, 0.2, 8]} />
          <meshBasicMaterial
            color={hot ? GLOW : marker.ok ? TREATED : PROBLEM}
            depthTest={false}
            transparent
            opacity={0.95}
          />
        </mesh>
        {hot && (
          <mesh>
            <ringGeometry args={[0.22, 0.27, 8]} />
            <meshBasicMaterial color={GLOW} depthTest={false} transparent opacity={0.6} />
          </mesh>
        )}
      </group>
      <mesh>
        <circleGeometry args={[0.26, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}

interface Props {
  markers: NoteMarker[]
}

/** Points at spots in the room that the notes list talks about. */
export function AnalysisMarkers({ markers }: Props) {
  return (
    <group>
      {markers.map((m, i) =>
        m.kind === 'ring' ? <Ring key={`r${i}`} marker={m} /> : <Pin key={`p${i}`} marker={m} />,
      )}
    </group>
  )
}
