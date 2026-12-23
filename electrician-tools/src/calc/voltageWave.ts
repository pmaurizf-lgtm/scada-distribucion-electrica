import { formatQty } from "./format"
import { leadOf, phaseVoltage, waveSense, type LeadMode } from "./currentWave"
import { withWave, type Outcome } from "./outcome"
import { parseFactor, parseNum } from "./parse"
import { formulaNeeds } from "./sheetEval"
import { phiDeg, sinFromCos } from "./take"
import { formulaOfSheet } from "../data/sheetFormulas"

type SystemId = "1" | "2" | "3" | "dc"

function systemOf(values: Record<string, string>): SystemId {
  const raw = values.system || values.sys
  return raw === "2" || raw === "3" || raw === "dc" ? raw : "1"
}

function plainThreePhase(text: string): boolean {
  return text === "U = Z × I" || text === "U = (R × I) / cos φ"
}

function voltageAngleDeg(cosPhi: number, sense: LeadMode | "none", currentReference: boolean): number | null {
  if (!currentReference || sense === "none") return 0
  if (sense === "fixed") return null
  const phi = phiDeg(cosPhi)
  return sense === "lag" ? phi : -phi
}

function complexVoltageText(voltage: number, cosPhi: number, sense: LeadMode | "none", currentReference: boolean): string {
  if (!currentReference || sense === "none") return `${formatQty(voltage)} + j 0 V`
  const real = voltage * cosPhi
  const imagMag = voltage * sinFromCos(cosPhi)
  if (sense === "fixed" && imagMag > 1e-12) return `${formatQty(real)} ± j ${formatQty(imagMag)} V`
  const imag = sense === "lag" ? imagMag : -imagMag
  if (Math.abs(imag) < 1e-12) return `${formatQty(real)} + j 0 V`
  const sign = imag < 0 ? "−" : "+"
  return `${formatQty(real)} ${sign} j ${formatQty(Math.abs(imag))} V`
}

function polarVoltageText(voltage: number, cosPhi: number, sense: LeadMode | "none", currentReference: boolean): string {
  const angle = voltageAngleDeg(cosPhi, sense, currentReference)
  if (angle == null) {
    const phi = phiDeg(cosPhi)
    if (phi < 1e-9) return `${formatQty(voltage)} ∠ 0° V`
    return `${formatQty(voltage)} ∠ ±${formatQty(phi)}° V`
  }
  if (Math.abs(angle) < 1e-9) return `${formatQty(voltage)} ∠ 0° V`
  const sign = angle < 0 ? "−" : ""
  return `${formatQty(voltage)} ∠ ${sign}${formatQty(Math.abs(angle))}° V`
}

function entered(values: Record<string, string>, id: string): number | null {
  const value = id === "cos" ? parseFactor(values.cos) : parseNum(values[id])
  return value != null && value > 0 ? value : null
}

function graphCurrent(
  system: SystemId,
  voltage: number,
  values: Record<string, string>,
  plain: boolean,
): { current: number; derived: boolean } | null {
  const given = entered(values, "i")
  if (given != null) return { current: given, derived: false }
  const k = system === "3" && !plain ? Math.sqrt(3) : 1
  const phase = system === "3" && !plain ? phaseVoltage(system, voltage) : voltage
  const z = entered(values, "z")
  if (z != null) return { current: phase / z, derived: true }
  const r = entered(values, "r")
  const cos = system === "dc" ? 1 : parseFactor(values.cos)
  if (r != null && cos != null && cos > 0) return { current: (phase * cos) / r, derived: true }
  const s = entered(values, "s")
  if (s != null) return { current: s / (k * voltage), derived: true }
  const p = entered(values, "p")
  if (p != null && cos != null && cos > 0) return { current: p / (k * voltage * cos), derived: true }
  const q = entered(values, "q")
  if (q != null && cos != null && cos > 0 && cos < 1) return { current: q / (k * voltage * sinFromCos(cos)), derived: true }
  return null
}

export function withComplexVoltage(outcome: Outcome, values: Record<string, string>, chosen?: string | null): Outcome {
  if (outcome.status !== "ok") return outcome
  const voltage = outcome.lines.find((line) => line.label === "Tensión")?.value
  if (voltage == null || !(voltage > 0)) return outcome
  const system = systemOf(values)
  const formula = chosen ? formulaOfSheet("voltage", chosen) : undefined
  const text = formula?.text ?? outcome.formula
  const fromCurrent = formulaNeeds(text).includes("I")
  const plain = system === "3" && plainThreePhase(text)
  const cos = system === "dc" ? 1 : parseFactor(values.cos)
  const cosKnown = system === "dc" || (cos != null && cos > 0 && cos <= 1)
  const mode = leadOf(values.mode)
  const sense = waveSense(system, cosKnown, mode)
  const currentReference = fromCurrent && system !== "dc"
  const angle = cosKnown ? voltageAngleDeg(cos ?? 1, sense, currentReference) : null
  const currentAngle = !cosKnown || sense === "none" ? (sense === "none" ? 0 : null) : sense === "fixed" ? null : sense === "lead" ? phiDeg(cos ?? 1) : -phiDeg(cos ?? 1)
  const notes = [...outcome.notes]
  const lines = [...outcome.lines]
  if (cosKnown || sense === "fixed") {
    lines.push(
      { label: "Tensión compleja", value: voltage, unit: "V", text: complexVoltageText(voltage, cos ?? 1, sense, currentReference) },
      { label: "Tensión polar", value: voltage, unit: "V", text: polarVoltageText(voltage, cos ?? 1, sense, currentReference) },
    )
    if (angle != null) {
      const sign = angle < 0 ? "−" : ""
      lines.push({ label: "Ángulo φ", value: angle, unit: "°", text: `${sign}${formatQty(Math.abs(angle))}°` })
    } else lines.push({ label: "Ángulo φ", value: phiDeg(cos ?? 1), unit: "°", text: `±${formatQty(phiDeg(cos ?? 1))}°` })
  }
  if (system === "dc") notes.push("En continua la tensión es real: la parte imaginaria es cero.")
  else if (!cosKnown) notes.push("Sin factor de potencia, la forma compleja y el desfase no quedan determinados.")
  else if (sense === "fixed") notes.push("Valor fijo no indica adelanto o atraso. El signo del ángulo no queda determinado.")
  else if (currentReference) notes.push("La corriente se toma como referencia, ángulo 0. En atraso la tensión va delante; en adelanto, detrás.")
  else notes.push("La tensión se toma como referencia, ángulo 0. En atraso la corriente va detrás; en adelanto, delante.")
  const drawn = graphCurrent(system, voltage, values, plain)
  if (system === "3" && !plain) notes.push("La gráfica usa la tensión de fase, U / √3, y la corriente de línea.")
  if (drawn?.derived) notes.push("La corriente de la gráfica sale de la tensión calculada y de los datos introducidos.")
  if (!drawn) notes.push("Sin corriente introducida o deducible, la gráfica no dibuja la intensidad.")
  if (cosKnown || sense === "fixed") {
    notes.push("La gráfica recorre un periodo. El pico es el valor eficaz por √2. No hace falta la frecuencia para ver el desfase.")
  }
  const graphVoltage = system === "3" && !plain ? phaseVoltage(system, voltage) : voltage
  return withWave(
    { ...outcome, lines, notes },
    {
      kind: system === "dc" ? "dc" : "ac",
      voltageRms: graphVoltage,
      currentRms: drawn?.current ?? 0,
      voltageName: system === "3" && !plain ? "Tensión de fase" : "Tensión",
      angleDeg: currentAngle,
      sense: cosKnown || sense === "fixed" ? sense : "none",
      reference: currentReference ? "current" : "voltage",
      currentKnown: drawn != null,
    },
  )
}
