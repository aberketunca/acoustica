import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import type { NoteMarker, WallId } from '../acoustics/analysis'

const PROBLEM = '#ff9b3d'
const TREATED = '#7fe08a'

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

function Pin({ marker }: { marker: NoteMarker }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 1.6
  })
  return (
    <mesh ref={ref} position={[marker.x, marker.y, marker.z]}>
      <octahedronGeometry args={[0.1, 0]} />
      <meshBasicMaterial color={marker.ok ? TREATED : PROBLEM} />
    </mesh>
  )
}

function Ring({ marker }: { marker: NoteMarker }) {
  const wall = marker.wall ?? 'back'
  const [nx, nz] = WALL_NORMAL[wall]
  return (
    <mesh
      position={[marker.x + nx * 0.06, marker.y, marker.z + nz * 0.06]}
      rotation={[0, WALL_ROTATION[wall], 0]}
    >
      <ringGeometry args={[0.13, 0.2, 8]} />
      <meshBasicMaterial color={marker.ok ? TREATED : PROBLEM} depthTest={false} transparent opacity={0.95} />
    </mesh>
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
