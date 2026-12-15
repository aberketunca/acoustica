import { ps1BeforeCompile } from './ps1'

interface Props {
  color: string
  transparent?: boolean
  opacity?: number
}

/** Flat shaded, vertex snapped material used by all procedural furniture. */
export function Ps1Material({ color, transparent, opacity }: Props) {
  return (
    <meshPhongMaterial
      color={color}
      flatShading
      shininess={0}
      specular="#000000"
      transparent={transparent}
      opacity={opacity}
      onBeforeCompile={ps1BeforeCompile}
    />
  )
}
