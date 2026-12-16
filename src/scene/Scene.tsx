import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, type ThreeEvent, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { useEditorStore } from '../store/useEditorStore'
import { getDefinition } from '../data/catalog'
import { Lighting } from './Lighting'
import { Room } from './Room'
import { FurnitureObject } from './FurnitureObject'
import { PlacementGhost } from './PlacementGhost'
import { AnalysisMarkers } from './AnalysisMarkers'
import { analyze } from '../acoustics/analysis'

export interface SceneHandle {
  resetCamera: () => void
}

interface SceneProps {
  showGrid: boolean
  showNotes: boolean
  /** Register an imperative camera-reset handle for the viewport toolbar. */
  onReady?: (handle: SceneHandle) => void
}

/**
 * The 3D viewport. Owns camera, OrbitControls and pointer interaction, and
 * renders room + furniture purely from the editor store.
 */
export function Scene({ showGrid, showNotes, onReady }: SceneProps) {
  const room = useEditorStore((s) => s.room)
  // Elevated ~45° starting view scaled to the room size.
  const camStart: [number, number, number] = [
    room.length * 0.9 + 1.2,
    room.height * 1.1 + 1.6,
    room.width * 0.9 + 1.2,
  ]

  return (
    <Canvas
      dpr={0.5}
      gl={{ antialias: false }}
      camera={{ position: camStart, fov: 45, near: 0.1, far: 100 }}
      onPointerMissed={() => {
        // Clicking empty space clears the current selection.
        useEditorStore.getState().selectObject(null)
      }}
    >
      <color attach="background" args={['#5d6a8e']} />
      <fog attach="fog" args={['#5d6a8e', 14, 34]} />
      <Lighting />
      <SceneContents showGrid={showGrid} showNotes={showNotes} onReady={onReady} camStart={camStart} />
    </Canvas>
  )
}

interface ContentsProps extends SceneProps {
  camStart: [number, number, number]
}

function SceneContents({ showGrid, showNotes, onReady, camStart }: ContentsProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const { camera } = useThree()

  const room = useEditorStore((s) => s.room)
  const objects = useEditorStore((s) => s.objects)
  const selectedId = useEditorStore((s) => s.selectedId)
  const placingDefinitionId = useEditorStore((s) => s.placingDefinitionId)
  const placeObject = useEditorStore((s) => s.placeObject)
  const selectObject = useEditorStore((s) => s.selectObject)
  const moveSelected = useEditorStore((s) => s.moveSelected)

  const markers = useMemo(() => analyze(room, objects).markers, [room, objects])

  const [dragging, setDragging] = useState(false)
  const [ghost, setGhost] = useState<{ x: number; z: number } | null>(null)
  // Pointer offset (in world XZ) between the grabbed point and the object
  // center, so dragging does not snap the object center to the cursor.
  const dragOffset = useRef({ x: 0, z: 0 })

  // Expose camera reset.
  useEffect(() => {
    onReady?.({
      resetCamera: () => {
        camera.position.set(...camStart)
        const controls = controlsRef.current
        if (controls) {
          controls.target.set(0, 0, 0)
          controls.update()
        }
        camera.lookAt(0, 0, 0)
      },
    })
  }, [camera, camStart, onReady])

  // ---- Floor interactions ----
  const handleFloorPointerDown = useCallback(
    (point: THREE.Vector3) => {
      if (placingDefinitionId) {
        placeObject({ x: point.x, z: point.z })
      }
    },
    [placingDefinitionId, placeObject],
  )

  const handleFloorPointerMove = useCallback(
    (point: THREE.Vector3) => {
      if (placingDefinitionId) {
        setGhost({ x: point.x, z: point.z })
        return
      }
      if (dragging && selectedId) {
        moveSelected({ x: point.x - dragOffset.current.x, z: point.z - dragOffset.current.z })
      }
    },
    [placingDefinitionId, dragging, selectedId, moveSelected],
  )

  const endDrag = useCallback(() => {
    if (dragging) {
      setDragging(false)
      const controls = controlsRef.current
      if (controls) controls.enabled = true
    }
  }, [dragging])

  // Start dragging a selected object: disable orbit while the pointer is down.
  const handleStartDrag = useCallback(
    (id: string, event: ThreeEvent<PointerEvent>) => {
      if (placingDefinitionId) return
      const obj = useEditorStore.getState().objects.find((o) => o.id === id)
      if (!obj) return
      dragOffset.current = { x: event.point.x - obj.position.x, z: event.point.z - obj.position.z }
      useEditorStore.getState().beginMove()
      setDragging(true)
      const controls = controlsRef.current
      if (controls) controls.enabled = false
    },
    [placingDefinitionId],
  )

  // Release drag anywhere the pointer comes up (even off the floor).
  useEffect(() => {
    const up = () => endDrag()
    window.addEventListener('pointerup', up)
    return () => window.removeEventListener('pointerup', up)
  }, [endDrag])

  const placingDef = placingDefinitionId ? getDefinition(placingDefinitionId) : undefined

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={1.5}
        maxDistance={30}
        // Keep the camera above the floor so you can't orbit underneath.
        maxPolarAngle={Math.PI / 2 - 0.02}
        target={[0, room.height * 0.25, 0]}
      />

      <Room
        room={room}
        showGrid={showGrid}
        onFloorPointerDown={handleFloorPointerDown}
        onFloorPointerMove={handleFloorPointerMove}
        onFloorPointerUp={endDrag}
      />


      {objects.map((obj) => {
        const def = getDefinition(obj.definitionId)
        if (!def) return null
        return (
          <FurnitureObject
            key={obj.id}
            object={obj}
            def={def}
            selected={obj.id === selectedId}
            onSelect={(id) => selectObject(id)}
            onStartDrag={handleStartDrag}
          />
        )
      })}

      {showNotes && <AnalysisMarkers markers={markers} />}

      {placingDef && ghost && (
        <PlacementGhost def={placingDef} position={ghost} room={room} objects={objects} />
      )}
    </>
  )
}
