import styles from './NotesList.module.css'
import type { Note } from '../acoustics/analysis'

interface Props {
  notes: Note[]
}

export function NotesList({ notes }: Props) {
  if (notes.length === 0) return <p className={styles.empty}>Nothing flagged.</p>
  return (
    <ul className={styles.list}>
      {notes.map((note) => (
        <li key={note.id} className={styles.note}>
          <span className={styles.area}>{note.area}</span>
          <span className={styles.text}>{note.text}</span>
        </li>
      ))}
    </ul>
  )
}
