import { useState } from 'react'
import styles from './Panels.module.css'
import type { Dimensions, FurnitureDefinition } from '../types'

const SIZE_KEYS = ['width', 'depth', 'height'] as const
const SIZE_LABELS: Record<(typeof SIZE_KEYS)[number], string> = {
  width: 'Width',
  depth: 'Depth',
  height: 'Height',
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
export function NumberField({ label, value, min, max, onCommit }: NumberFieldProps) {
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
          inputMode="decimal"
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

export function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.infoRow}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

interface SizeFieldsProps {
  def: FurnitureDefinition
  dims: Dimensions
  onChange: (patch: Partial<Dimensions>) => void
}

/** One number field per dimension the item allows changing. */
export function SizeFields({ def, dims, onChange }: SizeFieldsProps) {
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
