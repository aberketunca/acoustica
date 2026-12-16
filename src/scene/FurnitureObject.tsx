import { useMemo } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { Edges } from '@react-three/drei'
import type { FurnitureDefinition, PlacedObject } from '../types'
import { dimensionsOf } from '../utils/geometry'
import { FurnitureGeometry } from './FurnitureGeometry'

interface Props {
  object: PlacedObject
  def: FurnitureDefinition
  selected: boolean
  onSelect: (id: string, event: ThreeEvent<PointerEvent>) => void
  onStartDrag: (id: string, event: ThreeEvent<PointerEvent>) => void
  /** True while a catalog item is armed, so clicks place instead of select. */
  placing: boolean
  /** True while a window is armed, so clicks pass through to the walls. */
  placingWindow: boolean
  onPlaceAt: (point: { x: number; z: number }) => void
  onHoverAt: (point: { x: number; z: number }) => void
}

const SELECT = '#ffd34d'

/**
 * A placed furniture instance: positions/rotates the geometry and renders a
 * selection affordance (glowing floor tile + accent edges) when selected.
 */
export function FurnitureObject({
  object,
  def,
  selected,
  onSelect,
  onStartDrag,
  placing,
  placingWindow,
  onPlaceAt,
  onHoverAt,
}: Props) {
  const dims = dimensionsOf(object, def)
  const { width, depth, height } = dims

  // A slightly inflated transparent box used both as the selection highlight
  // and as a reliable, generous click/drag target for pointer interactions.
  const pad = 0.04
  const boxArgs = useMemo<[number, number, number]>(
    () => [width + pad, height + pad, depth + pad],
    [width, depth, height],
  )

  return (
    <group
      position={[object.position.x, object.baseY, object.position.z]}
      rotation={[0, object.rotationY, 0]}
    >
      <FurnitureGeometry def={def} dimensions={dims} />

      {/* Blob shadow on the surface under the object */}
      {height > 0.05 && !def.mount && (
        <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[width * 1.08, depth * 1.08]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.28} depthWrite={false} />
        </mesh>
      )}

      {/* Build mode style selection tile on the surface under the object */}
      {selected && !def.mount && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[width + 0.12, depth + 0.12]} />
          <meshBasicMaterial color={SELECT} transparent opacity={0.3} depthWrite={false} />
        </mesh>
      )}

      {/* Interaction / selection volume */}
      <mesh
        position={[0, height / 2, 0]}
        onPointerDown={(e) => {
          if (placingWindow) return
          e.stopPropagation()
          if (placing) {
            onPlaceAt(e.point)
            return
          }
          onSelect(object.id, e)
          onStartDrag(object.id, e)
        }}
        onPointerMove={(e) => {
          if (!placing) return
          e.stopPropagation()
          onHoverAt(e.point)
        }}
      >
        <boxGeometry args={boxArgs} />
        <meshBasicMaterial
          transparent
          opacity={selected ? 0.1 : 0}
          color={SELECT}
          depthWrite={false}
        />
        {selected && <Edges scale={1} threshold={15} color={SELECT} />}
      </mesh>
    </group>
  )
}
