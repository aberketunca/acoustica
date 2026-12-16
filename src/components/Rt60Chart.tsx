import styles from './Rt60Chart.module.css'
import { FREQUENCY_BANDS } from '../types'
import { RT60_REFERENCE } from '../acoustics/analysis'

interface Props {
  /** RT60 seconds per octave band, aligned with FREQUENCY_BANDS. */
  seconds: readonly number[]
}

const W = 224
const H = 140
const PAD_L = 26
const PAD_R = 6
const PAD_T = 8
const PAD_B = 20
const PLOT_W = W - PAD_L - PAD_R
const PLOT_H = H - PAD_T - PAD_B

const Y_TICKS = [0, 0.5, 1.0, 1.5, 2.0]
const Y_MAX = 2.0

function bandLabel(hz: number): string {
  return hz >= 1000 ? `${hz / 1000}k` : String(hz)
}

/**
 * Estimated RT60 per octave band. The shaded strip is the usual range for a
 * small listening room. Bars inside it are green, above it orange, below blue.
 */
export function Rt60Chart({ seconds }: Props) {
  const slot = PLOT_W / FREQUENCY_BANDS.length
  const barW = slot * 0.62
  const yFor = (s: number) => PAD_T + PLOT_H * (1 - Math.min(s, Y_MAX) / Y_MAX)
  const refTop = yFor(RT60_REFERENCE.max)
  const refBottom = yFor(RT60_REFERENCE.min)

  const toneFor = (s: number): string => {
    if (s > RT60_REFERENCE.max) return styles.high ?? ''
    if (s < RT60_REFERENCE.min) return styles.low ?? ''
    return styles.ok ?? ''
  }

  return (
    <svg
      className={styles.chart}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Estimated reverberation time by frequency band"
      shapeRendering="crispEdges"
    >
      <rect x={PAD_L} y={refTop} width={PLOT_W} height={refBottom - refTop} className={styles.reference} />

      {Y_TICKS.map((t) => {
        const y = yFor(t)
        return (
          <g key={t}>
            <line x1={PAD_L} y1={y} x2={W - PAD_R} y2={y} className={styles.grid} />
            <text x={PAD_L - 4} y={y + 3} className={styles.yLabel}>
              {t.toFixed(1)}
            </text>
          </g>
        )
      })}

      {FREQUENCY_BANDS.map((hz, i) => {
        const s = seconds[i] ?? 0
        const x = PAD_L + slot * i + (slot - barW) / 2
        const yTop = yFor(s)
        return (
          <g key={hz}>
            <rect x={x} y={yTop} width={barW} height={Math.max(0, PAD_T + PLOT_H - yTop)} className={toneFor(s)} />
            <text x={x + barW / 2} y={H - PAD_B + 12} className={styles.xLabel}>
              {bandLabel(hz)}
            </text>
          </g>
        )
      })}

      <line x1={PAD_L} y1={PAD_T + PLOT_H} x2={W - PAD_R} y2={PAD_T + PLOT_H} className={styles.axis} />
    </svg>
  )
}
