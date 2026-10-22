import { useEffect } from 'react'
import { useEditorStore } from '../store/useEditorStore'

/**
 * Global editor keyboard shortcuts:
 *   Escape        cancel placement, else deselect
 *   R / Shift+R   rotate selected object 90° (Shift reverses direction)
 *   Delete/Backspace  delete selected object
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

      if (e.key === 'Escape') {
        if (store.placingDefinitionId) store.cancelPlacement()
        else if (store.selectedId) store.selectObject(null)
        return
      }

      if (!store.selectedId) return

      if (e.key === 'r' || e.key === 'R') {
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
