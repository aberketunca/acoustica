import * as THREE from 'three'

/**
 * Helpers for the PS1 look: vertices snap to a coarse screen grid (the classic
 * wobble), textures are tiny and nearest filtered, and shading is flat.
 */

/** Screen grid the vertices snap to. Coarser than the render buffer. */
const SNAP_X = 220
const SNAP_Y = 140

/** Patch for any built in material's vertex shader. Shared by all PS1 materials. */
export function ps1BeforeCompile(shader: { vertexShader: string }): void {
  shader.vertexShader = shader.vertexShader.replace(
    '#include <project_vertex>',
    `#include <project_vertex>
    vec2 ps1Grid = vec2(${SNAP_X.toFixed(1)}, ${SNAP_Y.toFixed(1)});
    gl_Position.xy = floor(gl_Position.xy / gl_Position.w * ps1Grid + 0.5) / ps1Grid * gl_Position.w;`,
  )
}

function rng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function configure(t: THREE.Texture): THREE.Texture {
  t.magFilter = THREE.NearestFilter
  t.minFilter = THREE.NearestFilter
  t.generateMipmaps = false
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  return t
}

function drawTexture(size: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.Texture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')
  draw(ctx)
  return configure(new THREE.CanvasTexture(canvas))
}

/** 16 px wood plank tile, one tile per meter. */
export function woodTexture(): THREE.Texture {
  return drawTexture(16, (ctx) => {
    const rand = rng(7)
    const tones = ['#a0703e', '#92652f', '#a87a46', '#966a38']
    for (let row = 0; row < 4; row++) {
      ctx.fillStyle = tones[row] ?? '#a0703e'
      ctx.fillRect(0, row * 4, 16, 4)
      ctx.fillStyle = '#5f3d1f'
      ctx.fillRect(0, row * 4, 16, 1)
      ctx.fillRect(Math.floor(rand() * 16), row * 4, 1, 4)
      ctx.fillStyle = 'rgba(70, 40, 15, 0.35)'
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(Math.floor(rand() * 16), row * 4 + 1 + Math.floor(rand() * 3), 2, 1)
      }
    }
  })
}

/** 8 px speckled plaster tile. */
export function plasterTexture(): THREE.Texture {
  return drawTexture(8, (ctx) => {
    const rand = rng(21)
    ctx.fillStyle = '#cdbf9f'
    ctx.fillRect(0, 0, 8, 8)
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#bdae8d' : '#d8cdb0'
      ctx.fillRect(Math.floor(rand() * 8), Math.floor(rand() * 8), 1, 1)
    }
  })
}

/** Copy of a tile texture with its own repeat, sharing the pixel data. */
export function tiled(base: THREE.Texture, repeatX: number, repeatY: number): THREE.Texture {
  const t = base.clone()
  t.repeat.set(repeatX, repeatY)
  t.needsUpdate = true
  return t
}

/**
 * Downscale a model's texture to a tiny nearest filtered copy so it reads as
 * chunky PS1 pixels rather than a sharp modern texture.
 */
export function lowResTexture(source: THREE.Texture, size = 24): THREE.Texture | null {
  const image = source.image as CanvasImageSource | undefined
  if (!image) return null
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.imageSmoothingEnabled = true
  try {
    ctx.drawImage(image, 0, 0, size, size)
  } catch {
    return null
  }
  const t = configure(new THREE.CanvasTexture(canvas))
  t.flipY = source.flipY
  t.wrapS = source.wrapS
  t.wrapT = source.wrapT
  return t
}

const converted = new WeakMap<THREE.Material, THREE.Material>()

/** Convert a glTF PBR material into a flat shaded, low res, vertex snapped one. */
export function toPs1Material(source: THREE.Material): THREE.Material {
  const cached = converted.get(source)
  if (cached) return cached
  const std = source as THREE.MeshStandardMaterial
  const material = new THREE.MeshPhongMaterial({
    color: std.color ? std.color.clone() : new THREE.Color('#ffffff'),
    flatShading: true,
    shininess: 0,
    specular: new THREE.Color('#000000'),
  })
  if (std.map) {
    const small = lowResTexture(std.map)
    if (small) material.map = small
  }
  material.onBeforeCompile = ps1BeforeCompile
  converted.set(source, material)
  return material
}
