import { useMemo } from 'react'
import styles from './InspectorSidebar.module.css'
import { useEditorStore } from '../store/useEditorStore'
import { getDefinition } from '../data/catalog'
import { ROOM_LIMITS } from '../data/room'
import type { RoomDimensions } from '../types'
import { FurnitureIcon } from './FurnitureIcon'
import { analyze } from '../acoustics/analysis'
import { Rt60Chart } from './Rt60Chart'
import { ModesStrip } from './ModesStrip'
import { NotesList } from './NotesList'

export function InspectorSidebar() {
  const room = useEditorStore((s) => s.room)
  const setRoomDimensions = useEditorStore((s) => s.setRoomDimensions)
  const objects = useEditorStore((s) => s.objects)
  const selectedId = useEditorStore((s) => s.selectedId)
  const rotateSelected = useEditorStore((s) => s.rotateSelected)
  const deleteSelected = useEditorStore((s) => s.deleteSelected)
  const duplicateSelected = useEditorStore((s) => s.duplicateSelected)

  const selected = objects.find((o) => o.id === selectedId) ?? null
  const selectedDef = selected ? getDefinition(selected.definitionId) : undefined

  const floorArea = room.length * room.width

  // Recompute the RT60 estimate whenever the room or its contents change.
  const analysis = useMemo(() => analyze(room, objects), [room, objects])
  // Mid band average (500 Hz and 1 kHz) as a single summary number.
  const midAverage = ((analysis.rt60.seconds[2] ?? 0) + (analysis.rt60.seconds[3] ?? 0)) / 2

  const onDim = (key: keyof RoomDimensions, value: string) => {
    const n = Number(value)
    if (!Number.isFinite(n)) return
    setRoomDimensions({ [key]: n } as Partial<RoomDimensions>)
  }

  return (
    <aside className={styles.sidebar} aria-label="Inspector">
      <div className={styles.scroll}>
        <section className={styles.section}>
          <h2 className={styles.heading}>Room</h2>
          <div className={styles.dimGrid}>
            <DimField
              label="Length"
              value={room.length}
              min={ROOM_LIMITS.length.min}
              max={ROOM_LIMITS.length.max}
              onChange={(v) => onDim('length', v)}
            />
            <DimField
              label="Width"
              value={room.width}
              min={ROOM_LIMITS.width.min}
              max={ROOM_LIMITS.width.max}
              onChange={(v) => onDim('width', v)}
            />
            <DimField
              label="Height"
              value={room.height}
              min={ROOM_LIMITS.height.min}
              max={ROOM_LIMITS.height.max}
              onChange={(v) => onDim('height', v)}
            />
          </div>
          <dl className={styles.infoList}>
            <InfoRow label="Floor area" value={`${floorArea.toFixed(1)} m\u00b2`} />
          </dl>
        </section>

        <section className={styles.section}>
          <h2 className={styles.heading}>Selection</h2>
          {selected && selectedDef ? (
            <div className={styles.selection}>
              <div className={styles.selHeader}>
                <span className={styles.selIcon}>
                  <FurnitureIcon kind={selectedDef.kind} size={24} />
                </span>
                <div>
                  <div className={styles.selName}>{selectedDef.label}</div>
                  <div className={styles.selMeta}>
                    {selectedDef.dimensions.width} x {selectedDef.dimensions.depth} x{' '}
                    {selectedDef.dimensions.height} m
                  </div>
                </div>
              </div>
              <div className={styles.actions}>
                <button className={styles.btn} onClick={() => rotateSelected(-1)}>
                  Rotate left
                </button>
                <button className={styles.btn} onClick={() => rotateSelected(1)}>
                  Rotate right
                </button>
                <button className={`${styles.btn} ${styles.wide}`} onClick={() => duplicateSelected()}>
                  Duplicate
                </button>
                <button
                  className={`${styles.btn} ${styles.danger}`}
                  onClick={() => deleteSelected()}
                >
                  Delete
                </button>
              </div>
            </div>
          ) : (
            <p className={styles.muted}>Click an object to edit it.</p>
          )}
        </section>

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

function DimField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: string) => void
}) {
  return (
    <label className={styles.dimField}>
      <span className={styles.dimLabel}>{label}</span>
      <div className={styles.dimInputWrap}>
        <input
          className={styles.dimInput}
          type="number"
          step={0.1}
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <span className={styles.unit}>m</span>
      </div>
    </label>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.infoRow}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
