import { formatQty } from "./format"
import { leadOf, phaseVoltage, waveSense, type LeadMode } from "./currentWave"
import { withWave, type Outcome } from "./outcome"
import { parseFactor, parseNum } from "./parse"
import { phiDeg, sinFromCos } from "./take"

type SystemId = "1" | "2" | "3" | "dc"

function systemOf(values: Record<string, string>): SystemId {
  const raw = values.system || values.sys
  return raw === "2" || raw === "3" || raw === "dc" ? raw : "1"
}

function entered(values: Record<string, string>, id: string): number | null {
  const value = id === "cos" ? parseFactor(values.cos) : parseNum(values[id])
  return value != null && Number.isFinite(value) ? value : null
}

function positive(value: number | null): value is number {
  return value != null && value > 0
}

function kOf(system: SystemId): number {
  return system === "3" ? Math.sqrt(3) : 1
}

function complexPowerText(p: number, q: number, sense: LeadMode | "none"): string {
  if (sense === "fixed" && Math.abs(q) > 1e-9) return `${formatQty(p)} ± j ${formatQty(Math.abs(q))} VA`
  if (Math.abs(q) < 1e-9) return `${formatQty(p)} + j 0 VA`
  const sign = q < 0 ? "−" : "+"
  return `${formatQty(p)} ${sign} j ${formatQty(Math.abs(q))} VA`
}

function polarPowerText(s: number, angle: number | null, phi: number): string {
  if (angle == null) {
    if (phi < 1e-9) return `${formatQty(s)} ∠ 0° VA`
    return `${formatQty(s)} ∠ ±${formatQty(phi)}° VA`
  }
  if (Math.abs(angle) < 1e-9) return `${formatQty(s)} ∠ 0° VA`
  const sign = angle < 0 ? "−" : ""
  return `${formatQty(s)} ∠ ${sign}${formatQty(Math.abs(angle))}° VA`
}

function powerAngle(cosPhi: number, sense: LeadMode | "none"): number | null {
  if (sense === "none") return 0
  if (sense === "fixed") return null
  const phi = phiDeg(cosPhi)
  return sense === "lead" ? -phi : phi
}

function signedQ(magnitude: number, sense: LeadMode | "none"): number {
  if (sense === "lead") return -Math.abs(magnitude)
  return Math.abs(magnitude)
}

function resolvePower(
  sheet: "apparent" | "reactive",
  result: number,
  values: Record<string, string>,
  system: SystemId,
  cos: number | null,
): { p: number; q: number; s: number } | null {
  const pIn = entered(values, "p")
  const qIn = entered(values, "q")
  const sIn = entered(values, "s")
  if (system === "dc") {
    const p = sheet === "apparent" ? result : (pIn ?? result)
    return { p, q: 0, s: Math.abs(p) }
  }
  if (sheet === "apparent") {
    const s = result
    if (positive(pIn) && pIn <= s + 1e-6) {
      const q = Math.sqrt(Math.max(0, s * s - pIn * pIn))
      return { p: pIn, q, s }
    }
    if (positive(qIn) && qIn <= s + 1e-6) {
      const p = Math.sqrt(Math.max(0, s * s - qIn * qIn))
      return { p, q: qIn, s }
    }
    if (cos != null && cos > 0 && cos <= 1) return { p: s * cos, q: s * sinFromCos(cos), s }
    return null
  }
  const q = Math.abs(result)
  if (positive(pIn)) return { p: pIn, q, s: Math.hypot(pIn, q) }
  if (positive(sIn) && sIn + 1e-6 >= q) return { p: Math.sqrt(Math.max(0, sIn * sIn - q * q)), q, s: sIn }
  if (cos != null && cos > 0 && cos < 1) {
    const p = (q * cos) / sinFromCos(cos)
    return { p, q, s: Math.hypot(p, q) }
  }
  if (cos != null && Math.abs(cos - 1) < 1e-12) return { p: 0, q: 0, s: 0 }
  return null
}

function graphPair(
  system: SystemId,
  values: Record<string, string>,
  power: { p: number; q: number; s: number },
  cos: number | null,
): { voltage: number; current: number; derivedU: boolean; derivedI: boolean } | null {
  const k = kOf(system)
  let voltage = entered(values, "u")
  let current = entered(values, "i")
  let derivedU = false
  let derivedI = false
  if (!positive(voltage) && positive(current) && power.s > 0) {
    voltage = power.s / (k * current)
    derivedU = true
  }
  if (!positive(current) && positive(voltage) && power.s > 0) {
    current = power.s / (k * voltage)
    derivedI = true
  }
  const z = entered(values, "z")
  if (!positive(voltage) && positive(current) && positive(z)) {
    voltage = k * current * z
    derivedU = true
  }
  if (!positive(current) && positive(voltage) && positive(z)) {
    current = voltage / (k * z)
    derivedI = true
  }
  const r = entered(values, "r")
  if (!positive(current) && positive(voltage) && positive(r) && cos != null && cos > 0) {
    current = (voltage * cos) / (k * r)
    derivedI = true
  }
  if (!positive(voltage) || !positive(current)) return null
  return { voltage, current, derivedU, derivedI }
}

export function withComplexPower(
  sheet: "apparent" | "reactive",
  outcome: Outcome,
  values: Record<string, string>,
): Outcome {
  if (outcome.status !== "ok") return outcome
  const label = sheet === "apparent" ? "Potencia aparente" : "Potencia reactiva"
  const result = outcome.lines.find((line) => line.label === label)?.value
  if (result == null || !Number.isFinite(result)) return outcome
  const system = systemOf(values)
  const cos = system === "dc" ? 1 : parseFactor(values.cos)
  const cosKnown = system === "dc" || (cos != null && cos > 0 && cos <= 1)
  const mode = leadOf(values.mode)
  const sense = waveSense(system, cosKnown, mode)
  const power = resolvePower(sheet, result, values, system, cos)
  const notes = [...outcome.notes]
  const lines = [...outcome.lines]
  const phi = cosKnown ? phiDeg(cos ?? 1) : 0
  const angle = power && cosKnown ? powerAngle(cos ?? 1, sense) : null
  if (power && (cosKnown || sense === "fixed")) {
    const q = sense === "fixed" ? power.q : signedQ(power.q, sense)
    lines.push(
      { label: "Potencia compleja", value: power.s, unit: "VA", text: complexPowerText(power.p, q, sense) },
      { label: "Potencia polar", value: power.s, unit: "VA", text: polarPowerText(power.s, angle, phi) },
    )
    if (angle != null) {
      const sign = angle < 0 ? "−" : ""
      lines.push({ label: "Ángulo φ", value: angle, unit: "°", text: `${sign}${formatQty(Math.abs(angle))}°` })
    } else lines.push({ label: "Ángulo φ", value: phi, unit: "°", text: `±${formatQty(phi)}°` })
  } else if (system !== "dc") {
    notes.push("Sin P, Q o factor de potencia, la potencia compleja no queda determinada.")
  }
  const voltageEntered = positive(entered(values, "u"))
  const currentEntered = positive(entered(values, "i"))
  const currentReference = !voltageEntered && currentEntered && system !== "dc"
  if (system === "dc") notes.push("En continua la potencia reactiva es cero.")
  else if (!cosKnown) notes.push("Sin factor de potencia, la forma compleja y el desfase no quedan determinados.")
  else if (sense === "fixed") notes.push("Valor fijo no indica adelanto o atraso. El signo del ángulo no queda determinado.")
  else if (currentReference) notes.push("La corriente se toma como referencia, ángulo 0. En atraso la tensión va delante; en adelanto, detrás.")
  else notes.push("La tensión se toma como referencia, ángulo 0. En atraso la corriente va detrás; en adelanto, delante.")
  if (system !== "dc" && cosKnown && sense !== "fixed") {
    notes.push("En atraso Q es positiva; en adelanto, negativa.")
  }
  const drawn = power ? graphPair(system, values, power, cos) : null
  if (system === "3") notes.push("La gráfica usa la tensión de fase, U / √3, y la corriente de línea.")
  if (drawn?.derivedU) notes.push("La tensión de la gráfica sale de la potencia y de la corriente.")
  if (drawn?.derivedI) notes.push("La corriente de la gráfica sale de la potencia y de la tensión.")
  if (!drawn) notes.push("Sin tensión y corriente introducidas o deducibles, la gráfica no se dibuja.")
  if (drawn && (cosKnown || sense === "fixed")) {
    notes.push("La gráfica recorre un periodo. El pico es el valor eficaz por √2. No hace falta la frecuencia para ver el desfase.")
  }
  if (!drawn) return { ...outcome, lines, notes }
  const currentAngle =
    !cosKnown || sense === "none" ? (sense === "none" ? 0 : null) : sense === "fixed" ? null : sense === "lead" ? phiDeg(cos ?? 1) : -phiDeg(cos ?? 1)
  return withWave(
    { ...outcome, lines, notes },
    {
      kind: system === "dc" ? "dc" : "ac",
      voltageRms: phaseVoltage(system, drawn.voltage),
      currentRms: drawn.current,
      voltageName: system === "3" ? "Tensión de fase" : "Tensión",
      angleDeg: currentAngle,
      sense: cosKnown || sense === "fixed" ? sense : "none",
      reference: currentReference ? "current" : "voltage",
      currentKnown: true,
    },
  )
}
