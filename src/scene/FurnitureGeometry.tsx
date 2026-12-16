import { Suspense } from 'react'
import type { Dimensions, FurnitureDefinition } from '../types'
import { MODEL_URLS } from '../data/models'
import { GltfFurniture } from './GltfFurniture'
import { Ps1Material } from './Ps1Material'

/**
 * Low poly furniture. Models listed in MODEL_URLS load from glTF, everything
 * else is built here from a few boxes and low segment cylinders.
 *
 * Geometry is authored in local space: base on y = 0, centered on X and Z, front
 * facing +Z. The parent group applies position and rotation.
 */
interface Props {
  def: FurnitureDefinition
  /** Size to draw, which may differ from the catalog size. */
  dimensions: Dimensions
}

export function FurnitureGeometry({ def, dimensions }: Props) {
  const url = MODEL_URLS[def.kind]
  if (url) {
    return (
      <Suspense fallback={null}>
        <GltfFurniture url={url} />
      </Suspense>
    )
  }

  const { width: w, depth: d, height: h } = dimensions
  const c = def.color
  switch (def.kind) {
    case 'bed':
      return <Bed w={w} d={d} c={c} />
    case 'wardrobe':
      return <Wardrobe w={w} d={d} h={h} c={c} />
    case 'desk':
      return <Desk w={w} d={d} h={h} c={c} />
    case 'bookshelf':
      return <Bookshelf w={w} d={d} h={h} c={c} />
    case 'studioMonitor':
      return <Monitor w={w} d={d} h={h} c={c} />
    case 'subwoofer':
      return <Subwoofer w={w} d={d} h={h} c={c} />
    case 'acousticPanel':
      return <Panel w={w} d={d} h={h} c={c} />
    case 'bassTrap':
      return <BassTrap w={w} d={d} h={h} c={c} />
    case 'rug':
      return <Rug w={w} d={d} h={h} c={c} />
    default:
      return null
  }
}

interface PartProps {
  size: [number, number, number]
  pos: [number, number, number]
  color: string
}

function Part({ size, pos, color }: PartProps) {
  return (
    <mesh position={pos}>
      <boxGeometry args={size} />
      <Ps1Material color={color} />
    </mesh>
  )
}

interface CylProps {
  r: number
  h: number
  pos: [number, number, number]
  color: string
  seg?: number
  front?: boolean
}

/** Low segment cylinder. `front` lays it on its side to face +Z (speaker cones). */
function Cyl({ r, h, pos, color, seg = 8, front = false }: CylProps) {
  return (
    <mesh position={pos} rotation={front ? [Math.PI / 2, 0, 0] : [0, 0, 0]}>
      <cylinderGeometry args={[r, r, h, seg]} />
      <Ps1Material color={color} />
    </mesh>
  )
}

interface DimProps {
  w: number
  d: number
  h?: number
  c: string
}

function Bed({ w, d, c }: DimProps) {
  return (
    <group>
      <Part size={[w, 0.28, d]} pos={[0, 0.14, 0]} color={c} />
      <Part size={[w * 0.94, 0.16, d * 0.96]} pos={[0, 0.36, 0]} color="#d9d2c0" />
      <Part size={[w * 0.96, 0.07, d * 0.6]} pos={[0, 0.475, d * 0.17]} color="#4f7fb0" />
      <Part size={[w * 0.36, 0.08, 0.3]} pos={[-w * 0.22, 0.48, -d / 2 + 0.3]} color="#f1ecdd" />
      <Part size={[w * 0.36, 0.08, 0.3]} pos={[w * 0.22, 0.48, -d / 2 + 0.3]} color="#f1ecdd" />
      <Part size={[w, 0.58, 0.08]} pos={[0, 0.29, -d / 2 + 0.04]} color={c} />
    </group>
  )
}

function Wardrobe({ w, d, h, c }: DimProps & { h: number }) {
  return (
    <group>
      <Part size={[w, h - 0.14, d]} pos={[0, h / 2, 0]} color={c} />
      <Part size={[w + 0.04, 0.08, d + 0.04]} pos={[0, 0.04, 0]} color="#5f4529" />
      <Part size={[w + 0.04, 0.06, d + 0.04]} pos={[0, h - 0.03, 0]} color="#a07d56" />
      <Part size={[0.02, h * 0.86, 0.02]} pos={[0, h / 2, d / 2 + 0.005]} color="#3a2a18" />
      <Part size={[0.04, 0.12, 0.04]} pos={[-0.07, h * 0.5, d / 2 + 0.03]} color="#d8c58a" />
      <Part size={[0.04, 0.12, 0.04]} pos={[0.07, h * 0.5, d / 2 + 0.03]} color="#d8c58a" />
    </group>
  )
}

function Desk({ w, d, h, c }: DimProps & { h: number }) {
  return (
    <group>
      <Part size={[w, 0.04, d]} pos={[0, h - 0.02, 0]} color={c} />
      <Part size={[0.04, h - 0.04, d * 0.9]} pos={[-(w / 2 - 0.04), (h - 0.04) / 2, 0]} color="#5f4529" />
      <Part size={[0.04, h - 0.04, d * 0.9]} pos={[w / 2 - 0.04, (h - 0.04) / 2, 0]} color="#5f4529" />
      <Part size={[w - 0.12, 0.3, 0.02]} pos={[0, h - 0.2, -d / 2 + 0.06]} color="#5f4529" />
      <Part size={[w - 0.14, 0.03, d * 0.7]} pos={[0, 0.28, 0]} color="#6e5030" />
    </group>
  )
}

const BOOK_COLORS = ['#a33a3a', '#3a6ea5', '#d9b04a', '#4a8a5a', '#7a4a8a']

function Bookshelf({ w, d, h, c }: DimProps & { h: number }) {
  const compartments = Math.max(2, Math.round(h / 0.44))
  const shelves = Array.from({ length: compartments + 1 }, (_, i) => 0.03 + (i * (h - 0.06)) / compartments)
  const bookCount = Math.max(2, Math.min(8, Math.floor((w - 0.12) / 0.07)))
  return (
    <group>
      <Part size={[0.03, h, d]} pos={[-(w / 2 - 0.015), h / 2, 0]} color={c} />
      <Part size={[0.03, h, d]} pos={[w / 2 - 0.015, h / 2, 0]} color={c} />
      <Part size={[w, h, 0.02]} pos={[0, h / 2, -d / 2 + 0.01]} color="#5f4529" />
      {shelves.map((y) => (
        <Part key={y} size={[w, 0.03, d]} pos={[0, y, 0]} color={c} />
      ))}
      {shelves.slice(0, -1).map((y, row) =>
        Array.from({ length: bookCount }, (_, i) => (
          <Part
            key={`${row}-${i}`}
            size={[0.05, 0.2 + ((i * 3 + row) % 3) * 0.04, 0.2]}
            pos={[-w / 2 + 0.1 + i * 0.07 + (row % 2) * 0.05, y + 0.125, 0]}
            color={BOOK_COLORS[(i + row) % BOOK_COLORS.length] ?? '#a33a3a'}
          />
        )),
      )}
    </group>
  )
}

function Monitor({ w, d, h, c }: DimProps & { h: number }) {
  return (
    <group>
      <Part size={[w, h, d]} pos={[0, h / 2, 0]} color={c} />
      <Cyl r={w * 0.32} h={0.03} pos={[0, h * 0.36, d / 2 + 0.01]} color="#0e0e12" seg={8} front />
      <Cyl r={w * 0.12} h={0.035} pos={[0, h * 0.36, d / 2 + 0.015]} color="#3a3a42" seg={6} front />
      <Cyl r={w * 0.11} h={0.03} pos={[0, h * 0.78, d / 2 + 0.01]} color="#c9c1ae" seg={6} front />
      <Part size={[0.07, 0.03, 0.02]} pos={[0, h * 0.1, d / 2 + 0.005]} color="#050507" />
    </group>
  )
}

function Subwoofer({ w, d, h, c }: DimProps & { h: number }) {
  return (
    <group>
      <Part size={[w, h, d]} pos={[0, h / 2, 0]} color={c} />
      <Cyl r={w * 0.4} h={0.03} pos={[0, h / 2, d / 2 + 0.01]} color="#0b0b0e" seg={10} front />
      <Cyl r={w * 0.14} h={0.04} pos={[0, h / 2, d / 2 + 0.015]} color="#34343c" seg={6} front />
    </group>
  )
}

function Panel({ w, d, h, c }: DimProps & { h: number }) {
  return (
    <group>
      <Part size={[w, h, d]} pos={[0, h / 2, 0]} color={c} />
      {[0.25, 0.5, 0.75].map((f) => (
        <Part key={f} size={[w * 0.9, 0.03, d + 0.01]} pos={[0, h * f, 0]} color="#7595a8" />
      ))}
      <Part size={[w + 0.02, 0.025, d + 0.01]} pos={[0, 0.0125, 0]} color="#1d1d22" />
      <Part size={[w + 0.02, 0.025, d + 0.01]} pos={[0, h - 0.0125, 0]} color="#1d1d22" />
    </group>
  )
}

function BassTrap({ w, d, h, c }: DimProps & { h: number }) {
  const r = Math.max(w, d) * 0.55
  return (
    <group>
      <mesh position={[0, h / 2, 0]}>
        <cylinderGeometry args={[r, r, h, 3]} />
        <Ps1Material color={c} />
      </mesh>
      <mesh position={[0, h + 0.01, 0]}>
        <cylinderGeometry args={[r, r, 0.02, 3]} />
        <Ps1Material color="#8ea2b6" />
      </mesh>
    </group>
  )
}

function Rug({ w, d, h, c }: DimProps & { h: number }) {
  return (
    <group>
      <Part size={[w, h, d]} pos={[0, h / 2, 0]} color={c} />
      <Part size={[w * 0.82, h + 0.012, d * 0.7]} pos={[0, (h + 0.012) / 2, 0]} color="#b5724f" />
      <Part size={[w * 0.5, h + 0.024, d * 0.4]} pos={[0, (h + 0.024) / 2, 0]} color="#d9b25a" />
    </group>
  )
}
