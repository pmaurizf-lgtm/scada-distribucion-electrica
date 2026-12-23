import { done, invalid, missing, type Line, type Outcome } from "./outcome"
import { parseNum, type Values } from "./parse"
import { take } from "./take"

export function seriesParallelResistors(ohms: number[]): { series: number; parallel: number } {
  const series = ohms.reduce((a, b) => a + b, 0)
  const parallel = 1 / ohms.reduce((a, b) => a + 1 / b, 0)
  return { series, parallel }
}

export function seriesParallelCapacitors(farads: number[]): { series: number; parallel: number } {
  const parallel = farads.reduce((a, b) => a + b, 0)
  const series = 1 / farads.reduce((a, b) => a + 1 / b, 0)
  return { series, parallel }
}

export function deltaToStar(ab: number, bc: number, ca: number): { a: number; b: number; c: number } {
  const sum = ab + bc + ca
  return { a: (ab * ca) / sum, b: (ab * bc) / sum, c: (bc * ca) / sum }
}

export function starToDelta(a: number, b: number, c: number): { ab: number; bc: number; ca: number } {
  const prod = a * b + b * c + c * a
  return { ab: prod / c, bc: prod / a, ca: prod / b }
}

export function solveReactance(v: Values): Outcome {
  const formula = "XL = 2 π f L ;  XC = 1 / (2 π f C)"
  const got = take(v, [{ id: "f", label: "frecuencia", kind: "pos" }], formula)
  if (!got.ok) return got.outcome
  const c = v.c?.trim() ? parseNum(v.c) : null
  const l = v.l?.trim() ? parseNum(v.l) : null
  if (c == null && l == null) return missing("Faltan datos: capacidad o inductancia.", formula)
  if (v.c?.trim() && (c == null || !(c > 0))) return invalid("La capacidad tiene que ser mayor que cero.", formula)
  if (v.l?.trim() && (l == null || !(l > 0))) return invalid("La inductancia tiene que ser mayor que cero.", formula)
  const w = 2 * Math.PI * got.n.f
  const lines: Line[] = []
  if (l != null) lines.push({ label: "Reactancia inductiva", value: w * l * 1e-3, unit: "Ω", primary: true })
  if (c != null) lines.push({ label: "Reactancia capacitiva", value: 1 / (w * c * 1e-6), unit: "Ω", primary: true })
  return done(formula, lines, { notes: ["L en milihenrios y C en microfaradios."] })
}

export function solveResonance(v: Values): Outcome {
  const mode = v.mode || "f"
  if (mode === "f") {
    const formula = "f = 1 / (2 π √(L C))"
    const got = take(v, [
      { id: "l", label: "inductancia", kind: "pos" },
      { id: "c", label: "capacidad", kind: "pos" },
    ], formula)
    if (!got.ok) return got.outcome
    const f = 1 / (2 * Math.PI * Math.sqrt(got.n.l * 1e-3 * got.n.c * 1e-6))
    return done(formula, [{ label: "Frecuencia de resonancia", value: f, unit: "Hz", primary: true }], {
      notes: ["L en mH y C en µF."],
    })
  }
  if (mode === "l") {
    const formula = "L = 1 / ((2 π f)² C)"
    const got = take(v, [
      { id: "f", label: "frecuencia", kind: "pos" },
      { id: "c", label: "capacidad", kind: "pos" },
    ], formula)
    if (!got.ok) return got.outcome
    const lH = 1 / ((2 * Math.PI * got.n.f) ** 2 * got.n.c * 1e-6)
    return done(formula, [{ label: "Inductancia", value: lH * 1e3, unit: "mH", primary: true }])
  }
  const formula = "C = 1 / ((2 π f)² L)"
  const got = take(v, [
    { id: "f", label: "frecuencia", kind: "pos" },
    { id: "l", label: "inductancia", kind: "pos" },
  ], formula)
  if (!got.ok) return got.outcome
  const cF = 1 / ((2 * Math.PI * got.n.f) ** 2 * got.n.l * 1e-3)
  return done(formula, [{ label: "Capacidad", value: cF * 1e6, unit: "µF", primary: true }])
}

export function solveDivider(v: Values): Outcome {
  if ((v.mode || "v") === "v") {
    const formula = "U2 = U · R2 / (R1 + R2)"
    const got = take(v, [
      { id: "u", label: "tensión de entrada", kind: "pos" },
      { id: "r1", label: "R1", kind: "pos" },
      { id: "r2", label: "R2", kind: "pos" },
    ], formula)
    if (!got.ok) return got.outcome
    const u2 = (got.n.u * got.n.r2) / (got.n.r1 + got.n.r2)
    const i = got.n.u / (got.n.r1 + got.n.r2)
    return done(formula, [
      { label: "Tensión en R2", value: u2, unit: "V", primary: true },
      { label: "Intensidad", value: i, unit: "A" },
    ], { notes: ["R1 está del lado de la fuente y R2 hacia el común."] })
  }
  const formula = "I1 = I · R2 / (R1 + R2)"
  const got = take(v, [
    { id: "i", label: "intensidad total", kind: "pos" },
    { id: "r1", label: "R1", kind: "pos" },
    { id: "r2", label: "R2", kind: "pos" },
  ], formula)
  if (!got.ok) return got.outcome
  const i1 = (got.n.i * got.n.r2) / (got.n.r1 + got.n.r2)
  const i2 = (got.n.i * got.n.r1) / (got.n.r1 + got.n.r2)
  return done(formula, [
    { label: "Intensidad por R1", value: i1, unit: "A", primary: true },
    { label: "Intensidad por R2", value: i2, unit: "A" },
  ])
}

export function solveBattery(v: Values): Outcome {
  const formula = "t = Ah · (DoD / 100) / I"
  const got = take(v, [
    { id: "ah", label: "capacidad", kind: "pos" },
    { id: "i", label: "intensidad de descarga", kind: "pos" },
    { id: "dod", label: "profundidad de descarga", kind: "pos" },
  ], formula)
  if (!got.ok) return got.outcome
  if (got.n.dod > 100) return invalid("La profundidad de descarga no puede pasar del 100 %.", formula)
  const hours = (got.n.ah * (got.n.dod / 100)) / got.n.i
  return done(formula, [
    { label: "Duración", value: hours, unit: "h", primary: true },
    { label: "Duración", value: hours * 60, unit: "min" },
  ], { notes: ["Cálculo a intensidad constante, sin efecto Peukert."] })
}

export function solveEnergy(v: Values): Outcome {
  const formula = "E = P · t"
  const got = take(v, [
    { id: "p", label: "potencia", kind: "pos" },
    { id: "hours", label: "tiempo", kind: "pos" },
  ], formula)
  if (!got.ok) return got.outcome
  const kwh = (got.n.p / 1000) * got.n.hours
  const lines: Line[] = [
    { label: "Energía", value: kwh, unit: "kWh", primary: true },
    { label: "Energía", value: got.n.p * got.n.hours * 3600, unit: "J" },
  ]
  const notes = ["P en vatios y el tiempo en horas."]
  if (v.price?.trim()) {
    const price = take(v, [{ id: "price", label: "precio", kind: "nonneg" }], formula)
    if (!price.ok) return price.outcome
    lines.push({ label: "Coste", value: kwh * price.n.price, unit: "€" })
    notes.push("El coste en euros es una ayuda de obra. La app de Gallina documenta la conversión de energía, no esta tarifa.")
  }
  return done(formula, lines, { notes })
}
