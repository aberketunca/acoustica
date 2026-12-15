import { useMemo } from 'react'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { MODEL_URLS } from '../data/models'
import { toPs1Material } from './ps1'

interface Props {
  url: string
}

/**
 * A glTF model restyled for the PS1 look and normalized so it stands on y = 0
 * and is centered on X and Z, matching how procedural furniture is authored.
 */
export function GltfFurniture({ url }: Props) {
  const { scene } = useGLTF(url)

  const model = useMemo(() => {
    const root = scene.clone(true)
    root.traverse((node) => {
      const mesh = node as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.material = Array.isArray(mesh.material)
        ? mesh.material.map(toPs1Material)
        : toPs1Material(mesh.material)
    })
    const box = new THREE.Box3().setFromObject(root)
    const center = box.getCenter(new THREE.Vector3())
    root.position.set(-center.x, -box.min.y, -center.z)
    const holder = new THREE.Group()
    holder.add(root)
    return holder
  }, [scene])

  return <primitive object={model} />
}

for (const url of Object.values(MODEL_URLS)) {
  if (url) useGLTF.preload(url)
}
