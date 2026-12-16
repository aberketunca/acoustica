import { useMemo, useState } from 'react'
import styles from './InspectorSidebar.module.css'
import { useEditorStore } from '../store/useEditorStore'
import { getDefinition } from '../data/catalog'
import { ROOM_LIMITS, WINDOW_LIMITS } from '../data/room'
import type { Dimensions, FurnitureDefinition, RoomDimensions } from '../types'
import { dimensionsOf } from '../utils/geometry'
import { wallLength } from '../utils/windows'
import { FurnitureIcon } from './FurnitureIcon'
import { analyze } from '../acoustics/analysis'
import { Rt60Chart } from './Rt60Chart'
import { ModesStrip } from './ModesStrip'
import { NotesList } from './NotesList'

const SIZE_KEYS = ['width', 'depth', 'height'] as const
const SIZE_LABELS: Record<(typeof SIZE_KEYS)[number], string> = {
  width: 'Width',
  depth: 'Depth',
  height: 'Height',
}
const WALL_LABELS = { back: 'Back wall', left: 'Left wall', right: 'Right wall' } as const

export function InspectorSidebar() {
  const room = useEditorStore((s) => s.room)
  const setRoomDimensions = useEditorStore((s) => s.setRoomDimensions)
  const objects = useEditorStore((s) => s.objects)
  const windows = useEditorStore((s) => s.windows)
  const selectedId = useEditorStore((s) => s.selectedId)
  const selectedWindowId = useEditorStore((s) => s.selectedWindowId)
  const placingDefinitionId = useEditorStore((s) => s.placingDefinitionId)
  const placingSize = useEditorStore((s) => s.placingSize)
  const rotateSelected = useEditorStore((s) => s.rotateSelected)
  const deleteSelected = useEditorStore((s) => s.deleteSelected)
  const duplicateSelected = useEditorStore((s) => s.duplicateSelected)
  const setSelectedSize = useEditorStore((s) => s.setSelectedSize)
  const setSelectedMountY = useEditorStore((s) => s.setSelectedMountY)
  const setPlacingSize = useEditorStore((s) => s.setPlacingSize)
  const updateSelectedWindow = useEditorStore((s) => s.updateSelectedWindow)

  const selected = objects.find((o) => o.id === selectedId) ?? null
  const selectedDef = selected ? getDefinition(selected.definitionId) : undefined
  const selectedWindow = windows.find((w) => w.id === selectedWindowId) ?? null
  const placingDef = placingDefinitionId ? getDefinition(placingDefinitionId) : undefined

  const floorArea = room.length * room.width

  // Recompute the estimates whenever the room or its contents change.
  const analysis = useMemo(() => analyze(room, objects, windows), [room, objects, windows])
  // Mid band average (500 Hz and 1 kHz) as a single summary number.
  const midAverage = ((analysis.rt60.seconds[2] ?? 0) + (analysis.rt60.seconds[3] ?? 0)) / 2

  const selectedDims = selected && selectedDef ? dimensionsOf(selected, selectedDef) : null

  return (
    <aside className={styles.sidebar} aria-label="Inspector">
      <div className={styles.scroll}>
        <section className={styles.section}>
          <h2 className={styles.heading}>Room</h2>
          <div className={styles.dimGrid}>
            {(['length', 'width', 'height'] as const).map((key) => (
              <NumberField
                key={key}
                label={key === 'length' ? 'Length' : key === 'width' ? 'Width' : 'Height'}
                value={room[key]}
                min={ROOM_LIMITS[key].min}
                max={ROOM_LIMITS[key].max}
                onCommit={(v) => setRoomDimensions({ [key]: v } as Partial<RoomDimensions>)}
              />
            ))}
          </div>
          <dl className={styles.infoList}>
            <InfoRow label="Floor area" value={`${floorArea.toFixed(1)} m\u00b2`} />
          </dl>
        </section>

        {selectedWindow ? (
          <section className={styles.section}>
            <h2 className={styles.heading}>Window</h2>
            <div className={styles.selection}>
              <div className={styles.selHeader}>
                <span className={styles.selIcon}>
                  <FurnitureIcon kind="window" size={24} />
                </span>
                <div>
                  <div className={styles.selName}>Window</div>
                  <div className={styles.selMeta}>{WALL_LABELS[selectedWindow.wall]}</div>
                </div>
              </div>
              <div className={styles.dimGrid}>
                <NumberField
                  label="Width"
                  value={selectedWindow.width}
                  min={WINDOW_LIMITS.width.min}
                  max={WINDOW_LIMITS.width.max}
                  onCommit={(v) => updateSelectedWindow({ width: v })}
                />
                <NumberField
                  label="Height"
                  value={selectedWindow.height}
                  min={WINDOW_LIMITS.height.min}
                  max={WINDOW_LIMITS.height.max}
                  onCommit={(v) => updateSelectedWindow({ height: v })}
                />
                <NumberField
                  label="Sill"
                  value={selectedWindow.sill}
                  min={WINDOW_LIMITS.sill.min}
                  max={WINDOW_LIMITS.sill.max}
                  onCommit={(v) => updateSelectedWindow({ sill: v })}
                />
                <NumberField
                  label="Position"
                  value={selectedWindow.offset}
                  min={-wallLength(selectedWindow.wall, room) / 2}
                  max={wallLength(selectedWindow.wall, room) / 2}
                  onCommit={(v) => updateSelectedWindow({ offset: v })}
                />
              </div>
              <div className={styles.actions}>
                <button className={`${styles.btn} ${styles.danger}`} onClick={() => deleteSelected()}>
                  Delete
                </button>
              </div>
            </div>
          </section>
        ) : selected && selectedDef && selectedDims ? (
          <section className={styles.section}>
            <h2 className={styles.heading}>Selection</h2>
            <div className={styles.selection}>
              <div className={styles.selHeader}>
                <span className={styles.selIcon}>
                  <FurnitureIcon kind={selectedDef.kind} size={24} />
                </span>
                <div>
                  <div className={styles.selName}>{selectedDef.label}</div>
                  <div className={styles.selMeta}>
                    {selectedDims.width.toFixed(2)} x {selectedDims.depth.toFixed(2)} x{' '}
                    {selectedDims.height.toFixed(2)} m
                  </div>
                </div>
              </div>
              {selectedDef.resize && (
                <SizeFields def={selectedDef} dims={selectedDims} onChange={setSelectedSize} />
              )}
              {selectedDef.mount === 'wall' && selected && (
                <div className={styles.dimGrid}>
                  <NumberField
                    label="Mount height"
                    value={selected.mountY ?? selected.baseY}
                    min={0.05}
                    max={Math.max(0.05, room.height - selectedDims.height - 0.05)}
                    onCommit={setSelectedMountY}
                  />
                </div>
              )}
              <div className={styles.actions}>
                {selectedDef.mount !== 'wall' && (
                  <>
                    <button className={styles.btn} onClick={() => rotateSelected(-1)}>
                      Rotate left
                    </button>
                    <button className={styles.btn} onClick={() => rotateSelected(1)}>
                      Rotate right
                    </button>
                  </>
                )}
                <button className={`${styles.btn} ${styles.wide}`} onClick={() => duplicateSelected()}>
                  Duplicate
                </button>
                <button className={`${styles.btn} ${styles.danger}`} onClick={() => deleteSelected()}>
                  Delete
                </button>
              </div>
            </div>
          </section>
        ) : placingDef?.resize ? (
          <section className={styles.section}>
            <h2 className={styles.heading}>Size</h2>
            <div className={styles.selection}>
              <div className={styles.selMeta}>{placingDef.label}</div>
              <SizeFields def={placingDef} dims={placingSize ?? placingDef.dimensions} onChange={setPlacingSize} />
            </div>
          </section>
        ) : (
          <section className={styles.section}>
            <h2 className={styles.heading}>Selection</h2>
            <p className={styles.muted}>Click an object or window to edit it.</p>
          </section>
        )}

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

interface SizeFieldsProps {
  def: FurnitureDefinition
  dims: Dimensions
  onChange: (patch: Partial<Dimensions>) => void
}

/** One number field per dimension the item allows changing. */
function SizeFields({ def, dims, onChange }: SizeFieldsProps) {
  return (
    <div className={styles.dimGrid}>
      {SIZE_KEYS.map((key) => {
        const range = def.resize?.[key]
        if (!range) return null
        return (
          <NumberField
            key={key}
            label={SIZE_LABELS[key]}
            value={dims[key]}
            min={range.min}
            max={range.max}
            onCommit={(v) => onChange({ [key]: v })}
          />
        )
      })}
    </div>
  )
}

interface NumberFieldProps {
  label: string
  value: number
  min: number
  max: number
  onCommit: (value: number) => void
}

/**
 * Meter field. Typed values apply on Enter or when you leave the field. The
 * step arrows apply at once.
 */
function NumberField({ label, value, min, max, onCommit }: NumberFieldProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const shown = draft ?? String(Math.round(value * 100) / 100)

  const finish = () => {
    if (draft !== null && draft.trim() !== '') {
      const n = Number(draft)
      if (Number.isFinite(n)) onCommit(Math.min(Math.max(n, min), max))
    }
    setDraft(null)
  }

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
          value={shown}
          onChange={(e) => {
            const typed = Boolean((e.nativeEvent as Partial<InputEvent>).inputType)
            const n = Number(e.target.value)
            if (typed) {
              // Typing waits for Enter or leaving the field, so passing through
              // a number like 3 on the way to 3.2 does not push the furniture.
              setDraft(e.target.value)
            } else if (e.target.value.trim() !== '' && Number.isFinite(n)) {
              setDraft(null)
              onCommit(Math.min(Math.max(n, min), max))
            }
          }}
          onBlur={finish}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              finish()
              e.currentTarget.blur()
            }
          }}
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
