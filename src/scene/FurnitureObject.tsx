import { useMemo } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { Edges } from '@react-three/drei'
import type { FurnitureDefinition, PlacedObject } from '../types'
import { FurnitureGeometry } from './FurnitureGeometry'

interface Props {
  object: PlacedObject
  def: FurnitureDefinition
  selected: boolean
  onSelect: (id: string, event: ThreeEvent<PointerEvent>) => void
  onStartDrag: (id: string, event: ThreeEvent<PointerEvent>) => void
}

/**
 * A placed furniture instance: positions/rotates the geometry and renders a
 * selection affordance (highlight box + accent edges) when selected.
 */
export function FurnitureObject({ object, def, selected, onSelect, onStartDrag }: Props) {
  const { width, depth, height } = def.dimensions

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
      <FurnitureGeometry def={def} />

      {/* Interaction / selection volume */}
      <mesh
        position={[0, height / 2, 0]}
        onPointerDown={(e) => {
          e.stopPropagation()
          onSelect(object.id, e)
          onStartDrag(object.id, e)
        }}
      >
        <boxGeometry args={boxArgs} />
        <meshBasicMaterial
          transparent
          opacity={selected ? 0.08 : 0}
          color="#4c8dff"
          depthWrite={false}
        />
        {selected && <Edges scale={1} threshold={15} color="#4c8dff" />}
      </mesh>
    </group>
  )
}
