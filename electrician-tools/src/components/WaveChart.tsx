import { formatQty } from "../calc/format"
import type { CurrentWave } from "../calc/outcome"
import { useLang } from "../i18n/Lang"

const WIDTH = 320
const HEIGHT = 168
const PAD = { left: 36, right: 36, top: 16, bottom: 28 }

function pathOf(sample: (turn: number) => number, peak: number): string {
  const innerW = WIDTH - PAD.left - PAD.right
  const innerH = HEIGHT - PAD.top - PAD.bottom
  const mid = PAD.top + innerH / 2
  const scale = peak > 0 ? (innerH / 2 - 4) / peak : 0
  const points: string[] = []
  for (let i = 0; i <= 96; i += 1) {
    const turn = i / 96
    const x = PAD.left + turn * innerW
    const y = mid - sample(turn) * scale
    points.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
  }
  return points.join(" ")
}

export function WaveChart({ wave }: { wave: CurrentWave }) {
  const { t } = useLang()
  const unknown = wave.kind === "ac" && wave.angleDeg == null && wave.sense !== "fixed"
  if (unknown) return null
  const vPeak = wave.voltageRms * Math.SQRT2
  const iPeak = wave.currentRms * Math.SQRT2
  const shift = wave.kind === "dc" || wave.angleDeg == null ? 0 : (wave.angleDeg * Math.PI) / 180
  const voltage = (turn: number) => (wave.kind === "dc" ? wave.voltageRms : vPeak * Math.sin(2 * Math.PI * turn))
  const current = (turn: number) => (wave.kind === "dc" ? wave.currentRms : iPeak * Math.sin(2 * Math.PI * turn + shift))
  const fixed = wave.sense === "fixed" && wave.kind === "ac" && wave.angleDeg == null
  return (
    <figure className="wave">
      <figcaption>{t("Tensión e intensidad")}</figcaption>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={t("Tensión e intensidad")}>
        <line className="wave-axis" x1={PAD.left} y1={HEIGHT / 2} x2={WIDTH - PAD.right} y2={HEIGHT / 2} />
        <line className="wave-axis" x1={PAD.left} y1={PAD.top} x2={PAD.left} y2={HEIGHT - PAD.bottom} />
        <path className="wave-u" d={pathOf(voltage, wave.kind === "dc" ? wave.voltageRms : vPeak)} />
        {fixed ? null : <path className="wave-i" d={pathOf(current, wave.kind === "dc" ? wave.currentRms : iPeak)} />}
        <text className="wave-label" x={PAD.left} y={HEIGHT - 8}>
          {wave.kind === "dc" ? t("Continua") : t("Un periodo")}
        </text>
      </svg>
      <p className="wave-legend">
        <span className="wave-u-key">{t(wave.voltageName)}</span>
        <span>
          {formatQty(wave.voltageRms)} V{wave.kind === "ac" ? ` · ${t("pico")} ${formatQty(vPeak)} V` : ""}
        </span>
      </p>
      <p className="wave-legend">
        <span className="wave-i-key">{t("Corriente")}</span>
        <span>
          {formatQty(wave.currentRms)} A{wave.kind === "ac" ? ` · ${t("pico")} ${formatQty(iPeak)} A` : ""}
        </span>
      </p>
      {fixed ? <p className="wave-note">{t("Valor fijo no indica el sentido del desfase. La gráfica muestra solo la tensión.")}</p> : null}
      {wave.angleDeg != null && wave.kind === "ac" ? (
        <p className="wave-note">
          {t("Desfase")} {`${wave.angleDeg < 0 ? "−" : ""}${formatQty(Math.abs(wave.angleDeg))}°`}
        </p>
      ) : null}
    </figure>
  )
}
