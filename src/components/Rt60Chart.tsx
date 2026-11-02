import styles from './Rt60Chart.module.css'
import { FREQUENCY_BANDS } from '../types'

interface Props {
  /** RT60 seconds per octave band, aligned with FREQUENCY_BANDS. */
  seconds: readonly number[]
}

// Chart geometry in SVG user units.
const W = 212
const H = 132
const PAD_L = 26
const PAD_R = 6
const PAD_T = 10
const PAD_B = 22

const PLOT_W = W - PAD_L - PAD_R
const PLOT_H = H - PAD_T - PAD_B

/** Y axis gridline values in seconds. */
const Y_TICKS = [0, 0.5, 1.0, 1.5]
const Y_MAX = 1.5

function bandLabel(hz: number): string {
  return hz >= 1000 ? `${hz / 1000}k` : String(hz)
}

/**
 * Inline SVG bar chart of estimated RT60 across the six octave bands. No
 * external chart dependency. The result is an estimate and is labelled as such
 * by the surrounding panel.
 */
export function Rt60Chart({ seconds }: Props) {
  const n = FREQUENCY_BANDS.length
  const slot = PLOT_W / n
  const barW = slot * 0.56

  const yFor = (s: number) => PAD_T + PLOT_H * (1 - Math.min(s, Y_MAX) / Y_MAX)

  return (
    <svg
      className={styles.chart}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Estimated reverberation time by frequency band"
    >
      {/* Y gridlines and labels */}
      {Y_TICKS.map((t) => {
        const y = yFor(t)
        return (
          <g key={t}>
            <line x1={PAD_L} y1={y} x2={W - PAD_R} y2={y} className={styles.grid} />
            <text x={PAD_L - 5} y={y + 3} className={styles.yLabel}>
              {t.toFixed(1)}
            </text>
          </g>
        )
      })}

      {/* Bars */}
      {FREQUENCY_BANDS.map((hz, i) => {
        const s = seconds[i] ?? 0
        const x = PAD_L + slot * i + (slot - barW) / 2
        const yTop = yFor(s)
        const h = PAD_T + PLOT_H - yTop
        const clipped = s > Y_MAX
        return (
          <g key={hz}>
            <rect
              x={x}
              y={yTop}
              width={barW}
              height={Math.max(0, h)}
              rx={2}
              className={clipped ? styles.barClipped : styles.bar}
            />
            <text x={x + barW / 2} y={H - PAD_B + 13} className={styles.xLabel}>
              {bandLabel(hz)}
            </text>
          </g>
        )
      })}

      {/* Baseline */}
      <line
        x1={PAD_L}
        y1={PAD_T + PLOT_H}
        x2={W - PAD_R}
        y2={PAD_T + PLOT_H}
        className={styles.axis}
      />
    </svg>
  )
}
