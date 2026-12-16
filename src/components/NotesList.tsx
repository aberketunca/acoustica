import styles from './NotesList.module.css'
import type { Note } from '../acoustics/analysis'
import { useHoverStore } from '../store/useHoverStore'

interface Props {
  notes: Note[]
}

export function NotesList({ notes }: Props) {
  const hovered = useHoverStore((s) => s.noteId)
  const setNote = useHoverStore((s) => s.setNote)
  if (notes.length === 0) return <p className={styles.empty}>Nothing flagged.</p>
  return (
    <ul className={styles.list}>
      {notes.map((note) => (
        <li
          key={note.id}
          className={`${styles.note} ${hovered === note.id ? styles.hot : ''}`}
          onMouseEnter={() => setNote(note.id)}
          onMouseLeave={() => setNote(null)}
        >
          <span className={styles.area}>{note.area}</span>
          <span className={styles.text}>{note.text}</span>
        </li>
      ))}
    </ul>
  )
}
