import { create } from 'zustand'

export type PanelId = 'catalog' | 'room' | 'report'

/** Phones and small tablets. Panels cover the whole width here. */
export function isCompactScreen(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches
}

interface UiState {
  open: Record<PanelId, boolean>
  setOpen: (id: PanelId, open: boolean) => void
  toggle: (id: PanelId) => void
}

const ALL_CLOSED: Record<PanelId, boolean> = { catalog: false, room: false, report: false }
const ALL_OPEN: Record<PanelId, boolean> = { catalog: true, room: true, report: true }

/**
 * Which tool panels are showing. On small screens they start closed so the room
 * fills the screen, and opening one closes the others.
 */
export const useUiStore = create<UiState>((set) => ({
  open: isCompactScreen() ? { ...ALL_CLOSED } : { ...ALL_OPEN },
  setOpen: (id, open) =>
    set((state) => ({
      open: open && isCompactScreen() ? { ...ALL_CLOSED, [id]: true } : { ...state.open, [id]: open },
    })),
  toggle: (id) =>
    set((state) => {
      const next = !state.open[id]
      return { open: next && isCompactScreen() ? { ...ALL_CLOSED, [id]: true } : { ...state.open, [id]: next } }
    }),
}))
