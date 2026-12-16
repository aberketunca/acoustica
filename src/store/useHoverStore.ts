import { create } from 'zustand'

interface HoverState {
  /** Note whose markers or list entry the pointer is over. */
  noteId: string | null
  /** Text shown beside the pointer while over a marker. */
  tip: { text: string; x: number; y: number } | null
  setNote: (id: string | null) => void
  setTip: (tip: { text: string; x: number; y: number } | null) => void
}

/** Hover state shared by the room markers and the notes list. Not undoable. */
export const useHoverStore = create<HoverState>((set) => ({
  noteId: null,
  tip: null,
  setNote: (noteId) => set({ noteId }),
  setTip: (tip) => set({ tip }),
}))
