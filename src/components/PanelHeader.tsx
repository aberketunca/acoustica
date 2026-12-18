import styles from './PanelHeader.module.css'

interface Props {
  title: string
  onClose: () => void
}

/** Title bar of a tool panel, with a close button. */
export function PanelHeader({ title, onClose }: Props) {
  return (
    <div className={styles.bar}>
      <h2 className={styles.title}>{title}</h2>
      <button className={styles.close} onClick={onClose} aria-label={`Close ${title}`} title="Close">
        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden>
          <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="square" fill="none" />
        </svg>
      </button>
    </div>
  )
}
