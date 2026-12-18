import { useMemo } from 'react'
import styles from './Panels.module.css'
import { useEditorStore } from '../store/useEditorStore'
import { useUiStore } from '../store/useUiStore'
import { analyze } from '../acoustics/analysis'
import { InfoRow } from './fields'
import { ModesStrip } from './ModesStrip'
import { NotesList } from './NotesList'
import { PanelHeader } from './PanelHeader'
import { Rt60Chart } from './Rt60Chart'

/** Estimates for the room as it is now: notes, reverb time, and room modes. */
export function ReportPanel() {
  const room = useEditorStore((s) => s.room)
  const objects = useEditorStore((s) => s.objects)
  const windows = useEditorStore((s) => s.windows)
  const setOpen = useUiStore((s) => s.setOpen)

  // Recompute the estimates whenever the room or its contents change.
  const analysis = useMemo(() => analyze(room, objects, windows), [room, objects, windows])
  // Mid band average (500 Hz and 1 kHz) as a single summary number.
  const midAverage = ((analysis.rt60.seconds[2] ?? 0) + (analysis.rt60.seconds[3] ?? 0)) / 2

  return (
    <aside className={`${styles.sidebar} ${styles.reportPanel}`} aria-label="Report">
      <PanelHeader title="Report" onClose={() => setOpen('report', false)} />
      <div className={styles.scroll}>
        <section className={styles.section}>
          <h2 className={styles.heading}>Notes</h2>
          <NotesList notes={analysis.notes} />
        </section>

        <section className={styles.section}>
          <h2 className={styles.heading}>Reverb</h2>
          <Rt60Chart seconds={analysis.rt60.seconds} />
          <dl className={styles.infoList}>
            <InfoRow label="Mid RT60" value={`${midAverage.toFixed(2)} s`} />
          </dl>
          <p className={styles.estimateNote}>
            Shaded band is 0.2 to 0.5 s. Estimate from room size and typical materials.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.heading}>Modes</h2>
          <ModesStrip modes={analysis.modes} modalLimitHz={analysis.modalLimitHz} />
          <dl className={styles.infoList}>
            <InfoRow label="Modal below" value={`${Math.round(analysis.modalLimitHz)} Hz`} />
          </dl>
        </section>
      </div>
    </aside>
  )
}
