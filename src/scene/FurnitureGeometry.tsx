import type { FurnitureDefinition } from '../types'

/**
 * Renders the simple block geometry for a furniture definition.
 *
 * All sub-meshes are authored in the object's LOCAL space with its base on
 * the XZ plane (y = 0) and centered on X/Z. The parent group applies world
 * position and rotation, so these renderers never need to know about the
 * room or placement.
 */
interface Props {
  def: FurnitureDefinition
}

export function FurnitureGeometry({ def }: Props) {
  const { dimensions: d, color } = def
  switch (def.kind) {
    case 'bed':
      return <Bed w={d.width} dp={d.depth} h={d.height} color={color} />
    case 'wardrobe':
      return <Wardrobe w={d.width} dp={d.depth} h={d.height} color={color} />
    case 'desk':
      return <Desk w={d.width} dp={d.depth} h={d.height} color={color} />
    case 'chair':
      return <Chair w={d.width} dp={d.depth} h={d.height} color={color} />
    case 'bookshelf':
      return <Bookshelf w={d.width} dp={d.depth} h={d.height} color={color} />
    case 'studioMonitor':
      return <StudioMonitor w={d.width} dp={d.depth} h={d.height} color={color} />
    case 'subwoofer':
      return <Subwoofer w={d.width} dp={d.depth} h={d.height} color={color} />
    case 'acousticPanel':
      return <SimpleBox w={d.width} dp={d.depth} h={d.height} color={color} roughness={0.98} />
    case 'bassTrap':
      return <BassTrap w={d.width} dp={d.depth} h={d.height} color={color} />
    case 'rug':
      return <SimpleBox w={d.width} dp={d.depth} h={d.height} color={color} roughness={1} />
    case 'plant':
      return <Plant w={d.width} dp={d.depth} h={d.height} color={color} />
    default:
      return exhaustive(def.kind)
  }
}

function exhaustive(_k: never): null {
  return null
}

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

interface BoxProps {
  w: number
  dp: number
  h: number
  color: string
  roughness?: number
}

/** A single box sitting on the floor, centered on X/Z. */
function SimpleBox({ w, dp, h, color, roughness = 0.8 }: BoxProps) {
  return (
    <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
      <boxGeometry args={[w, h, dp]} />
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  )
}

/* ------------------------------------------------------------------ */
/* Per-kind geometry                                                   */
/* ------------------------------------------------------------------ */

function Bed({ w, dp, h, color }: BoxProps) {
  const frameH = h * 0.35
  const mattressH = h * 0.4
  const pillowH = h * 0.18
  const pillowW = w * 0.38
  const pillowD = dp * 0.16
  return (
    <group>
      {/* Frame */}
      <mesh position={[0, frameH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, frameH, dp]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      {/* Mattress */}
      <mesh position={[0, frameH + mattressH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w * 0.94, mattressH, dp * 0.96]} />
        <meshStandardMaterial color="#cdbfae" roughness={0.9} />
      </mesh>
      {/* Pillows at the head (−Z end) */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * (pillowW * 0.55), frameH + mattressH + pillowH / 2, -dp * 0.38]}
          castShadow
        >
          <boxGeometry args={[pillowW, pillowH, pillowD]} />
          <meshStandardMaterial color="#e8e2d6" roughness={0.95} />
        </mesh>
      ))}
    </group>
  )
}

function Wardrobe({ w, dp, h, color }: BoxProps) {
  return (
    <group>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, dp]} />
        <meshStandardMaterial color={color} roughness={0.75} />
      </mesh>
      {/* Door seam + handles on the front (+Z face) */}
      <mesh position={[0, h / 2, dp / 2 + 0.002]}>
        <boxGeometry args={[0.012, h * 0.96, 0.01]} />
        <meshStandardMaterial color="#2a241e" roughness={0.6} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * w * 0.12, h * 0.5, dp / 2 + 0.01]}>
          <boxGeometry args={[0.03, 0.18, 0.03]} />
          <meshStandardMaterial color="#c8c8cc" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
    </group>
  )
}

function Desk({ w, dp, h, color }: BoxProps) {
  const topH = 0.04
  const legT = 0.06
  const legH = h - topH
  const lx = w / 2 - legT / 2 - 0.02
  const lz = dp / 2 - legT / 2 - 0.02
  return (
    <group>
      {/* Top */}
      <mesh position={[0, h - topH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, topH, dp]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.1} />
      </mesh>
      {/* Legs */}
      {[
        [-lx, -lz],
        [lx, -lz],
        [-lx, lz],
        [lx, lz],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, legH / 2, z]} castShadow>
          <boxGeometry args={[legT, legH, legT]} />
          <meshStandardMaterial color="#232327" roughness={0.6} metalness={0.2} />
        </mesh>
      ))}
    </group>
  )
}

function Chair({ w, dp, h, color }: BoxProps) {
  const seatH = h * 0.45
  const seatT = 0.06
  const backH = h - seatH
  return (
    <group>
      {/* Seat */}
      <mesh position={[0, seatH, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, seatT, dp]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      {/* Backrest (−Z) */}
      <mesh position={[0, seatH + backH / 2, -dp / 2 + 0.05]} castShadow>
        <boxGeometry args={[w, backH, 0.08]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      {/* Center post + base */}
      <mesh position={[0, seatH / 2, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, seatH, 12]} />
        <meshStandardMaterial color="#1c1c20" metalness={0.4} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.03, 0]} castShadow>
        <cylinderGeometry args={[w * 0.45, w * 0.45, 0.04, 16]} />
        <meshStandardMaterial color="#1c1c20" metalness={0.4} roughness={0.5} />
      </mesh>
    </group>
  )
}

function Bookshelf({ w, dp, h, color }: BoxProps) {
  const shelves = 4
  const panelT = 0.03
  return (
    <group>
      {/* Carcass */}
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, dp]} />
        <meshStandardMaterial color={color} roughness={0.85} />
      </mesh>
      {/* Front opening (darker inset) */}
      <mesh position={[0, h / 2, dp / 2 - 0.01]}>
        <boxGeometry args={[w * 0.9, h * 0.94, 0.02]} />
        <meshStandardMaterial color="#201a14" roughness={0.95} />
      </mesh>
      {/* Shelf lines */}
      {Array.from({ length: shelves - 1 }).map((_, i) => {
        const y = (h / shelves) * (i + 1)
        return (
          <mesh key={i} position={[0, y, dp / 2 - 0.005]}>
            <boxGeometry args={[w * 0.9, panelT, 0.03]} />
            <meshStandardMaterial color={color} roughness={0.8} />
          </mesh>
        )
      })}
    </group>
  )
}

function StudioMonitor({ w, dp, h, color }: BoxProps) {
  return (
    <group>
      {/* Enclosure */}
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, dp]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      {/* Woofer (front = +Z) */}
      <mesh position={[0, h * 0.38, dp / 2 + 0.005]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[w * 0.32, w * 0.32, 0.03, 20]} />
        <meshStandardMaterial color="#0b0b0d" roughness={0.4} />
      </mesh>
      {/* Tweeter */}
      <mesh position={[0, h * 0.75, dp / 2 + 0.005]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[w * 0.14, w * 0.14, 0.03, 16]} />
        <meshStandardMaterial color="#d8d2c4" metalness={0.3} roughness={0.5} />
      </mesh>
    </group>
  )
}

function Subwoofer({ w, dp, h, color }: BoxProps) {
  return (
    <group>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, dp]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      {/* Large front driver (+Z) */}
      <mesh position={[0, h / 2, dp / 2 + 0.005]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[w * 0.38, w * 0.38, 0.03, 24]} />
        <meshStandardMaterial color="#0a0a0c" roughness={0.45} />
      </mesh>
    </group>
  )
}

function BassTrap({ w, dp, h, color }: BoxProps) {
  // Triangular prism standing vertically (fits a room corner).
  return (
    <mesh position={[0, h / 2, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[Math.max(w, dp) * 0.7, Math.max(w, dp) * 0.7, h, 3]} />
      <meshStandardMaterial color={color} roughness={0.98} />
    </mesh>
  )
}

function Plant({ w, h, color }: BoxProps) {
  const potH = h * 0.28
  return (
    <group>
      {/* Pot */}
      <mesh position={[0, potH / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[w * 0.32, w * 0.24, potH, 16]} />
        <meshStandardMaterial color="#8a6a4a" roughness={0.9} />
      </mesh>
      {/* Foliage */}
      <mesh position={[0, potH + (h - potH) * 0.5, 0]} castShadow>
        <sphereGeometry args={[w * 0.45, 16, 12]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
    </group>
  )
}
