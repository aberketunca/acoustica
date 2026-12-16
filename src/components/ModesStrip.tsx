import styles from './ModesStrip.module.css'
import type { ModeAxis, RoomMode } from '../acoustics/modes'

const MIN_HZ = 20
const MAX_HZ = 300
const W = 224
const H = 44
const PAD = 8

const AXIS_COLOR: Record<ModeAxis, string> = {
  length: '#ffd34d',
  width: '#6fb0ff',
  height: '#ff7fb0',
}

const LABELS = [30, 50, 100, 200]

function xFor(hz: number): number {
  const t = (Math.log(hz) - Math.log(MIN_HZ)) / (Math.log(MAX_HZ) - Math.log(MIN_HZ))
  return PAD + t * (W - PAD * 2)
}

interface Props {
  modes: RoomMode[]
  modalLimitHz: number
}

/** Axial room modes on a log frequency strip, one color per room dimension. */
export function ModesStrip({ modes, modalLimitHz }: Props) {
  const limit = Math.min(Math.max(modalLimitHz, MIN_HZ), MAX_HZ)
  return (
    <div>
      <svg className={styles.strip} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Room modes" shapeRendering="crispEdges">
        <rect x={xFor(MIN_HZ)} y={4} width={xFor(limit) - xFor(MIN_HZ)} height={22} className={styles.modal} />
        {modes.map((m, i) => (
          <rect
            key={`${m.axis}-${m.order}-${i}`}
            x={Math.round(xFor(m.hz))}
            y={6}
            width={2}
            height={18}
            fill={AXIS_COLOR[m.axis]}
          />
        ))}
        <line x1={PAD} y1={26} x2={W - PAD} y2={26} className={styles.axis} />
        {LABELS.map((hz) => (
          <text key={hz} x={xFor(hz)} y={38} className={styles.label}>
            {hz}
          </text>
        ))}
      </svg>
      <ul className={styles.legend}>
        {(['length', 'width', 'height'] as const).map((axis) => (
          <li key={axis}>
            <span className={styles.swatch} style={{ background: AXIS_COLOR[axis] }} />
            {axis}
          </li>
        ))}
      </ul>
    </div>
  )
}
