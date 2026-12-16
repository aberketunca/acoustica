import { useEffect, useState } from 'react'
import styles from './Toolbar.module.css'
import { useEditorStore } from '../store/useEditorStore'

export function Toolbar() {
  const saveToStorage = useEditorStore((s) => s.saveToStorage)
  const loadFromStorage = useEditorStore((s) => s.loadFromStorage)
  const clearRoom = useEditorStore((s) => s.clearRoom)
  const objectCount = useEditorStore((s) => s.objects.length)
  const undo = useEditorStore((s) => s.undo)
  const redo = useEditorStore((s) => s.redo)
  const canUndo = useEditorStore((s) => s.past.length > 0)
  const canRedo = useEditorStore((s) => s.future.length > 0)

  const [canLoad, setCanLoad] = useState(false)
  const [saveLabel, setSaveLabel] = useState('Save')

  useEffect(() => {
    setCanLoad(useEditorStore.getState().hasSavedRoom())
  }, [])

  const handleSave = () => {
    const ok = saveToStorage()
    setCanLoad(true)
    setSaveLabel(ok ? 'Saved' : 'Save failed')
    window.setTimeout(() => setSaveLabel('Save'), 1200)
  }

  return (
    <header className={styles.toolbar}>
      <div className={styles.brand}>
        <span className={styles.mark} aria-hidden />
        <span className={styles.name}>akustikko</span>
      </div>

      <div className={styles.actions}>
        <button className={styles.btn} onClick={undo} disabled={!canUndo} title="Undo">
          Undo
        </button>
        <button className={styles.btn} onClick={redo} disabled={!canRedo} title="Redo">
          Redo
        </button>
        <button
          className={styles.btn}
          onClick={() => loadFromStorage()}
          disabled={!canLoad}
          title="Load the saved room"
        >
          Load
        </button>
        <button
          className={styles.btn}
          onClick={clearRoom}
          disabled={objectCount === 0}
          title="Remove all objects"
        >
          Clear
        </button>
        <button className={styles.save} onClick={handleSave}>
          {saveLabel}
        </button>
      </div>
    </header>
  )
}
