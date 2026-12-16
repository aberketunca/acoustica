import { useCallback, useRef, useState } from 'react'
import styles from './Viewport.module.css'
import { Scene, type SceneHandle } from '../scene/Scene'
import { useEditorStore } from '../store/useEditorStore'
import { useHoverStore } from '../store/useHoverStore'
import { getDefinition } from '../data/catalog'

export function Viewport() {
  const [showGrid, setShowGrid] = useState(true)
  const [showNotes, setShowNotes] = useState(true)
  const sceneRef = useRef<SceneHandle | null>(null)

  const objectCount = useEditorStore((s) => s.objects.length)
  const placing = useEditorStore((s) => s.placingDefinitionId)
  const placingWindow = useEditorStore((s) => s.placingWindow)
  const snap = useEditorStore((s) => s.snap)
  const setSnap = useEditorStore((s) => s.setSnap)
  const tip = useHoverStore((s) => s.tip)

  const handleReady = useCallback((handle: SceneHandle) => {
    sceneRef.current = handle
  }, [])

  return (
    <div className={styles.viewport}>
      <Scene showGrid={showGrid} showNotes={showNotes} onReady={handleReady} />

      <div className={styles.controls}>
        <button
          className={styles.ctrl}
          onClick={() => sceneRef.current?.resetCamera()}
          title="Reset the camera"
        >
          Reset view
        </button>
        <button
          className={`${styles.ctrl} ${showGrid ? styles.ctrlActive : ''}`}
          onClick={() => setShowGrid((g) => !g)}
          aria-pressed={showGrid}
          title="Toggle the floor grid"
        >
          Grid
        </button>
        <button
          className={`${styles.ctrl} ${snap ? styles.ctrlActive : ''}`}
          onClick={() => setSnap(!snap)}
          aria-pressed={snap}
          title="Snap to walls, corners and the grid"
        >
          Snap
        </button>
        <button
          className={`${styles.ctrl} ${showNotes ? styles.ctrlActive : ''}`}
          onClick={() => setShowNotes((n) => !n)}
          aria-pressed={showNotes}
          title="Show note markers in the room"
        >
          Markers
        </button>
      </div>

      {tip && (
        <div className={styles.tooltip} style={{ left: tip.x + 14, top: tip.y + 14 }}>
          {tip.text}
        </div>
      )}

      {objectCount === 0 && !placing && !placingWindow && (
        <div className={styles.hint}>Pick an object from the catalog, then click the floor.</div>
      )}

      {placing && (
        <div className={styles.hint}>
          {getDefinition(placing)?.mount === 'wall'
            ? 'Click near a wall to mount it. Esc to cancel.'
            : 'Click the floor to place. Esc to cancel.'}
        </div>
      )}

      {placingWindow && (
        <div className={styles.hint}>Click a wall to place the window. Esc to cancel.</div>
      )}
    </div>
  )
}
