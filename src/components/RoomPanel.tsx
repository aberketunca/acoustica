import styles from './Panels.module.css'
import { useEditorStore } from '../store/useEditorStore'
import { useUiStore } from '../store/useUiStore'
import { getDefinition } from '../data/catalog'
import { ROOM_LIMITS, WINDOW_LIMITS } from '../data/room'
import type { RoomDimensions } from '../types'
import { dimensionsOf } from '../utils/geometry'
import { wallLength } from '../utils/windows'
import { FurnitureIcon } from './FurnitureIcon'
import { InfoRow, NumberField, SizeFields } from './fields'
import { PanelHeader } from './PanelHeader'

const WALL_LABELS = { back: 'Back wall', left: 'Left wall', right: 'Right wall' } as const

/** Room dimensions, and the selected object or window. */
export function RoomPanel() {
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
  const setOpen = useUiStore((s) => s.setOpen)

  const selected = objects.find((o) => o.id === selectedId) ?? null
  const selectedDef = selected ? getDefinition(selected.definitionId) : undefined
  const selectedWindow = windows.find((w) => w.id === selectedWindowId) ?? null
  const placingDef = placingDefinitionId ? getDefinition(placingDefinitionId) : undefined
  const selectedDims = selected && selectedDef ? dimensionsOf(selected, selectedDef) : null

  const floorArea = room.length * room.width

  return (
    <aside className={`${styles.sidebar} ${styles.roomPanel}`} aria-label="Room">
      <PanelHeader title="Room" onClose={() => setOpen('room', false)} />
      <div className={styles.scroll}>
        <section className={styles.section}>
          <h2 className={styles.heading}>Dimensions</h2>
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
      </div>
    </aside>
  )
}
