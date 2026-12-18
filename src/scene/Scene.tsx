import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, type ThreeEvent, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { useEditorStore } from '../store/useEditorStore'
import { getDefinition } from '../data/catalog'
import { DEFAULT_WINDOW } from '../data/room'
import { dimensionsOf } from '../utils/geometry'
import type { WindowWall } from '../types'
import {
  clampWindowSize,
  offsetFromPoint,
  resolveOffset,
  wallDisplayHeight,
  wallFrame,
  wallPlane,
} from '../utils/windows'
import { analyze } from '../acoustics/analysis'
import { Lighting } from './Lighting'
import { Room } from './Room'
import { FurnitureObject } from './FurnitureObject'
import { PlacementGhost } from './PlacementGhost'
import { AnalysisMarkers } from './AnalysisMarkers'
import { WindowModel } from './WindowModel'

export interface SceneHandle {
  resetCamera: () => void
}

interface SceneProps {
  showGrid: boolean
  showNotes: boolean
  /** Register an imperative camera-reset handle for the viewport toolbar. */
  onReady?: (handle: SceneHandle) => void
}

type Drag =
  | { kind: 'object'; offset: { x: number; z: number }; planeY: number }
  | { kind: 'window'; id: string; wall: WindowWall; grab: number }

function planeOf(wall: WindowWall, room: { length: number; width: number; height: number }): THREE.Plane {
  const p = wallPlane(wall, room)
  return new THREE.Plane().setFromNormalAndCoplanarPoint(
    new THREE.Vector3(...p.normal),
    new THREE.Vector3(...p.point),
  )
}

/**
 * The 3D viewport. Owns camera, OrbitControls and pointer interaction, and
 * renders room + furniture purely from the editor store.
 */
export function Scene({ showGrid, showNotes, onReady }: SceneProps) {
  const room = useEditorStore((s) => s.room)
  // Elevated ~45 degree starting view scaled to the room size.
  // On tall screens the room is wider than the view, so pull the camera back.
  const aspect = typeof window === 'undefined' ? 1.6 : window.innerWidth / window.innerHeight
  const fit = Math.min(1.8, Math.max(1, 0.75 / aspect))
  const camStart: [number, number, number] = [
    (room.length * 0.9 + 1.2) * fit,
    (room.height * 1.1 + 1.6) * fit,
    (room.width * 0.9 + 1.2) * fit,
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
  const { camera, gl } = useThree()

  const room = useEditorStore((s) => s.room)
  const objects = useEditorStore((s) => s.objects)
  const windows = useEditorStore((s) => s.windows)
  const selectedId = useEditorStore((s) => s.selectedId)
  const selectedWindowId = useEditorStore((s) => s.selectedWindowId)
  const placingDefinitionId = useEditorStore((s) => s.placingDefinitionId)
  const placingSize = useEditorStore((s) => s.placingSize)
  const placingWindow = useEditorStore((s) => s.placingWindow)
  const snap = useEditorStore((s) => s.snap)
  const placeObject = useEditorStore((s) => s.placeObject)
  const placeWindow = useEditorStore((s) => s.placeWindow)
  const selectObject = useEditorStore((s) => s.selectObject)

  const markers = useMemo(() => analyze(room, objects, windows).markers, [room, objects, windows])

  const dragRef = useRef<Drag | null>(null)
  const stopDragRef = useRef<(() => void) | null>(null)
  const [ghost, setGhost] = useState<{ x: number; z: number } | null>(null)
  const [windowHover, setWindowHover] = useState<{ wall: WindowWall; offset: number } | null>(null)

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

  useEffect(() => {
    if (!placingWindow) setWindowHover(null)
  }, [placingWindow])

  // Follow the pointer with a ray against the floor or wall plane while a drag
  // is on, so other objects under the cursor never get in the way. Listeners are
  // attached at once, so even a very quick click cannot leave a drag running.
  const beginDrag = useCallback(
    (drag: Drag) => {
      stopDragRef.current?.()
      dragRef.current = drag
      if (controlsRef.current) controlsRef.current.enabled = false

      const raycaster = new THREE.Raycaster()
      const ndc = new THREE.Vector2()
      const hit = new THREE.Vector3()

      const stop = () => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', stop)
        window.removeEventListener('pointercancel', stop)
        dragRef.current = null
        stopDragRef.current = null
        if (controlsRef.current) controlsRef.current.enabled = true
      }
      const onMove = (ev: PointerEvent) => {
        // A move with no button held means the release happened out of sight.
        if (ev.buttons === 0) {
          stop()
          return
        }
        const current = dragRef.current
        if (!current) return
        const rect = gl.domElement.getBoundingClientRect()
        ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1)
        raycaster.setFromCamera(ndc, camera)
        const state = useEditorStore.getState()
        if (current.kind === 'object') {
          const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -current.planeY)
          if (raycaster.ray.intersectPlane(plane, hit)) {
            state.moveSelected({ x: hit.x - current.offset.x, z: hit.z - current.offset.z })
          }
        } else if (raycaster.ray.intersectPlane(planeOf(current.wall, state.room), hit)) {
          state.moveWindow(current.id, offsetFromPoint(current.wall, hit) - current.grab)
        }
      }

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', stop)
      window.addEventListener('pointercancel', stop)
      stopDragRef.current = stop
    },
    [camera, gl],
  )

  useEffect(() => () => stopDragRef.current?.(), [])

  const handleStartDrag = useCallback(
    (id: string, event: ThreeEvent<PointerEvent>) => {
      const state = useEditorStore.getState()
      if (state.placingDefinitionId) return
      const obj = state.objects.find((o) => o.id === id)
      const def = obj ? getDefinition(obj.definitionId) : undefined
      if (!obj || !def) return
      // Wall mounted items are dragged on a plane through their middle, so the
      // pointer tracks the item itself rather than the floor behind the wall.
      const planeY = def.mount ? obj.baseY + dimensionsOf(obj, def).height / 2 : 0
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -planeY)
      const hit = new THREE.Vector3()
      if (!event.ray.intersectPlane(plane, hit)) return
      state.beginMove()
      beginDrag({
        kind: 'object',
        offset: { x: hit.x - obj.position.x, z: hit.z - obj.position.z },
        planeY,
      })
    },
    [beginDrag],
  )

  const handleWindowDown = useCallback(
    (id: string, event: ThreeEvent<PointerEvent>) => {
      const state = useEditorStore.getState()
      if (state.placingWindow || state.placingDefinitionId) return
      event.stopPropagation()
      const win = state.windows.find((w) => w.id === id)
      const hit = new THREE.Vector3()
      state.selectWindow(id)
      if (!win || !event.ray.intersectPlane(planeOf(win.wall, state.room), hit)) return
      state.beginMove()
      beginDrag({ kind: 'window', id, wall: win.wall, grab: offsetFromPoint(win.wall, hit) - win.offset })
    },
    [beginDrag],
  )

  const handleFloorPointerDown = useCallback(
    (point: THREE.Vector3) => {
      if (placingDefinitionId) placeObject({ x: point.x, z: point.z })
    },
    [placingDefinitionId, placeObject],
  )

  const handleFloorPointerMove = useCallback(
    (point: THREE.Vector3) => {
      if (placingDefinitionId) setGhost({ x: point.x, z: point.z })
    },
    [placingDefinitionId],
  )

  const handleWallDown = useCallback(
    (wall: WindowWall, point: THREE.Vector3) => {
      placeWindow(wall, offsetFromPoint(wall, point))
    },
    [placeWindow],
  )

  const handleWallMove = useCallback((wall: WindowWall, point: THREE.Vector3) => {
    setWindowHover({ wall, offset: offsetFromPoint(wall, point) })
  }, [])

  const placingDef = placingDefinitionId ? getDefinition(placingDefinitionId) : undefined
  const placingDims = placingDef ? (placingSize ?? placingDef.dimensions) : null

  // Where a window would land if the user clicked now.
  const windowPreview = useMemo(() => {
    if (!placingWindow || !windowHover) return null
    const sized = clampWindowSize({ wall: windowHover.wall, offset: windowHover.offset, ...DEFAULT_WINDOW }, room)
    const offset = resolveOffset(sized, windows, room)
    return offset === null ? null : { ...sized, offset }
  }, [placingWindow, windowHover, room, windows])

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
        windows={windows}
        selectedWindowId={selectedWindowId}
        placingWindow={placingWindow}
        showGrid={showGrid}
        onFloorPointerDown={handleFloorPointerDown}
        onFloorPointerMove={handleFloorPointerMove}
        onWallPointerDown={handleWallDown}
        onWallPointerMove={handleWallMove}
        onWindowPointerDown={handleWindowDown}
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
            placing={Boolean(placingDefinitionId)}
            placingWindow={placingWindow}
            onPlaceAt={(p) => placeObject({ x: p.x, z: p.z })}
            onHoverAt={(p) => setGhost({ x: p.x, z: p.z })}
          />
        )
      })}

      {showNotes && <AnalysisMarkers markers={markers} />}

      {placingDims && ghost && (
        <PlacementGhost
          dims={placingDims}
          position={ghost}
          room={room}
          objects={objects}
          snap={snap}
          mounted={placingDef?.mount === 'wall'}
        />
      )}

      {windowPreview && (
        <group
          position={wallFrame(windowPreview.wall, room).position}
          rotation={[0, wallFrame(windowPreview.wall, room).rotationY, 0]}
        >
          <WindowModel win={windowPreview} wallH={wallDisplayHeight(room)} ghost />
        </group>
      )}
    </>
  )
}
