import { useEffect } from 'react'
import { useEditorStore } from '../store/useEditorStore'

/**
 * Global editor keyboard shortcuts:
 *   Escape        cancel placement, else deselect
 *   R / Shift+R   rotate selected object 90° (Shift reverses direction)
 *   Delete/Backspace  delete selected object
 *   Ctrl or Cmd + Z, Shift+Z, Y   undo and redo
 *   Ctrl or Cmd + D   duplicate selected object
 *
 * Shortcuts are ignored while typing in an input/textarea so dimension
 * editing is not disrupted.
 */
export function useKeyboardShortcuts() {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return

      const store = useEditorStore.getState()

      if (e.metaKey || e.ctrlKey) {
        const key = e.key.toLowerCase()
        if (key === 'z') {
          e.preventDefault()
          if (e.shiftKey) store.redo()
          else store.undo()
        } else if (key === 'y') {
          e.preventDefault()
          store.redo()
        } else if (key === 'd') {
          e.preventDefault()
          store.duplicateSelected()
        }
        return
      }

      if (e.key === 'Escape') {
        if (store.placingDefinitionId || store.placingWindow) store.cancelPlacement()
        else if (store.selectedId || store.selectedWindowId) store.selectObject(null)
        return
      }

      if (!store.selectedId && !store.selectedWindowId) return

      if (store.selectedId && (e.key === 'r' || e.key === 'R')) {
        store.rotateSelected(e.shiftKey ? -1 : 1)
        e.preventDefault()
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        store.deleteSelected()
        e.preventDefault()
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])
}
