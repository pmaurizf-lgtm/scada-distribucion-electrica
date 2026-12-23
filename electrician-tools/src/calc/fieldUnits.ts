import { parseNum } from "./parse"
import { cToF, fToC, KCMIL_TO_MM2 } from "./units"

type Scale = Record<string, number>

export const POWER_ANY = ["W", "kW", "MW", "HP", "CV", "VA", "kVA", "MVA", "var", "kvar", "Mvar"]
export const POWER_ACTIVE = ["W", "kW", "MW", "HP", "CV"]
export const POWER_APPARENT = ["VA", "kVA", "MVA"]
export const POWER_REACTIVE = ["var", "kvar", "Mvar"]
export const PF_CHOICES = ["Cos φ", "Sen φ", "Tan φ", "φ (rad)", "φ (grados)"]
export const LENGTH_CHOICES = ["m", "ft", "yd"]
export const SECTION_CHOICES = ["mm²", "awg"]
export const TEMP_CHOICES = ["°C", "°F"]

const ACTIVE: Scale = { W: 1, kW: 1000, MW: 1e6, CV: 735.49875, HP: 745.699871582 }
const APPARENT: Scale = { VA: 1, kVA: 1000, MVA: 1e6 }
const REACTIVE: Scale = { var: 1, kvar: 1000, Mvar: 1e6 }

const FAMILIES: Scale[] = [
  { mV: 0.001, V: 1, kV: 1000 },
  { mA: 0.001, A: 1, kA: 1000 },
  ACTIVE,
  APPARENT,
  REACTIVE,
  { "mΩ": 0.001, "Ω": 1, "kΩ": 1000, "MΩ": 1e6 },
  { mm: 0.001, cm: 0.01, m: 1, km: 1000, ft: 0.3048, yd: 0.9144 },
  { "mm²": 1, kcmil: KCMIL_TO_MM2 },
  { Hz: 1, kHz: 1000, MHz: 1e6 },
  { J: 1, kJ: 1000, MJ: 1e6, Wh: 3600, kWh: 3.6e6, MWh: 3.6e9, kcal: 4184 },
  { ms: 0.001, s: 1, min: 60, h: 3600 },
  { pF: 1e-12, nF: 1e-9, "µF": 1e-6, mF: 0.001, F: 1 },
  { "µH": 1e-6, mH: 0.001, H: 1 },
  { mAh: 0.001, Ah: 1 },
  { "°C": 1, "°F": 1, K: 1 },
  { "Ω/km": 1, "Ω/m": 1000 },
  { "Ω·m": 1, "Ω·cm": 0.01 },
]

const AREA_CM2: Scale = { "mm²": 1, "cm²": 100 }
const LENGTH_UNITS = new Set(["mm", "cm", "m", "km", "ft", "yd"])

export type PowerKind = "any" | "active" | "apparent" | "reactive"

export type UnitField = {
  kind: string
  id: string
  unit?: string
  passUnit?: string
  pf?: boolean
  power?: PowerKind
  choices?: string[]
}

function familyOf(unit: string): Scale | null {
  if (unit === "cm²") return AREA_CM2
  return FAMILIES.find((family) => unit in family) ?? null
}

function powerKindOf(field: UnitField): PowerKind | null {
  if (field.power) return field.power
  if (!field.unit) return null
  if (field.unit in ACTIVE) return "any"
  if (field.unit in APPARENT) return "apparent"
  if (field.unit in REACTIVE) return "reactive"
  return null
}

export function unitChoices(unit: string | undefined, field?: UnitField): string[] | null {
  if (field?.choices) return field.choices
  if (field?.pf) return PF_CHOICES
  const kind = field ? powerKindOf(field) : unit && unit in ACTIVE ? "any" : unit && unit in APPARENT ? "apparent" : unit && unit in REACTIVE ? "reactive" : null
  if (kind === "any") return POWER_ANY
  if (kind === "active") return POWER_ACTIVE
  if (kind === "apparent") return POWER_APPARENT
  if (kind === "reactive") return POWER_REACTIVE
  if (!unit) return null
  if (unit === "mm²" || unit === "kcmil" || unit === "awg" || unit === "AWG") return unit === "kcmil" ? ["mm²", "awg", "kcmil"] : SECTION_CHOICES
  if (LENGTH_UNITS.has(unit)) return LENGTH_CHOICES
  if (unit === "°C" || unit === "°F") return TEMP_CHOICES
  if (unit === "K") return ["°C", "°F", "K"]
  const family = familyOf(unit)
  if (!family) return null
  return Object.keys(family)
}

/** Diámetro AWG: d = 0,127 × 92^((36 − n) / 39) mm. 1/0 = 0, 2/0 = −1, 3/0 = −2, 4/0 = −3. */
export function awgIndex(raw: string): number | null {
  const label = raw.trim().toLowerCase().replace(/\s+/g, "").replace(/awg$/, "")
  if (label === "4/0" || label === "0000") return -3
  if (label === "3/0" || label === "000") return -2
  if (label === "2/0" || label === "00") return -1
  if (label === "1/0" || label === "0") return 0
  if (!/^\d+$/.test(label)) return null
  return Number(label)
}

export function awgToMm2(raw: string): number | null {
  const n = awgIndex(raw)
  if (n == null) return null
  const d = 0.127 * 92 ** ((36 - n) / 39)
  return (Math.PI / 4) * d * d
}

function text(value: number): string {
  return String(Number(value.toPrecision(12)))
}

function sectionMm2(raw: string, unit: string): number | null {
  const key = unit.toLowerCase()
  if (key === "awg") return awgToMm2(raw)
  const n = parseNum(raw)
  if (n == null) return null
  if (unit === "mm²") return n
  if (unit === "kcmil") return n * KCMIL_TO_MM2
  if (unit === "cm²") return n * 100
  return null
}

function toCelsius(value: number, unit: string): number | null {
  if (unit === "°C") return value
  if (unit === "°F") return fToC(value)
  if (unit === "K") return value - 273.15
  return null
}

function fromCelsius(value: number, unit: string): number | null {
  if (unit === "°C") return value
  if (unit === "°F") return cToF(value)
  if (unit === "K") return value + 273.15
  return null
}

export type PfResult = { ok: true; cos: number } | { ok: false; message: string }

/** Pasa Cos φ, Sen φ, Tan φ o el ángulo a cos φ. */
export function toCosPhi(raw: string, mode: string): PfResult {
  const n = parseNum(raw.replace("%", ""))
  if (n == null) return { ok: false, message: "El factor de potencia no es un número." }
  const key = mode.trim()
  if (key === "Cos φ" || key === "cos" || key === "") {
    if (n < -1 || n > 1) return { ok: false, message: "Cos φ tiene que estar entre -1 y 1." }
    return { ok: true, cos: n }
  }
  if (key === "Sen φ" || key === "sen") {
    if (n < -1 || n > 1) return { ok: false, message: "Sen φ tiene que estar entre -1 y 1." }
    const cos = Math.sqrt(Math.max(0, 1 - n * n))
    return { ok: true, cos }
  }
  if (key === "Tan φ" || key === "tan") {
    const cos = 1 / Math.sqrt(1 + n * n)
    return { ok: true, cos }
  }
  if (key === "φ (rad)" || key === "rad") {
    if (n < -Math.PI || n > Math.PI) return { ok: false, message: "El ángulo en radianes tiene que estar entre -π y π." }
    return { ok: true, cos: Math.cos(n) }
  }
  if (key === "φ (grados)" || key === "deg" || key === "°") {
    if (n < -180 || n > 180) return { ok: false, message: "El ángulo en grados tiene que estar entre -180 y 180." }
    return { ok: true, cos: Math.cos((n * Math.PI) / 180) }
  }
  return { ok: false, message: "Esa forma del factor de potencia no está reconocida." }
}

function baseWatts(value: number, unit: string): { kind: "active" | "apparent" | "reactive"; watts: number } | null {
  if (unit in ACTIVE) return { kind: "active", watts: value * ACTIVE[unit] }
  if (unit in APPARENT) return { kind: "apparent", watts: value * APPARENT[unit] }
  if (unit in REACTIVE) return { kind: "reactive", watts: value * REACTIVE[unit] }
  return null
}

/** Convierte una potencia a la unidad interna. VA y var usan cos φ; no se tratan como W. */
export function powerToInternal(raw: string, from: string, internal: string, cosPhi: number | null): { ok: true; value: string } | { ok: false; message: string } {
  if (raw.trim() === "") return { ok: true, value: "" }
  const n = parseNum(raw)
  if (n == null) return { ok: false, message: "Hay un valor que no cuadra con la unidad elegida." }
  const src = baseWatts(n, from)
  if (!src) return { ok: false, message: "Hay un valor que no cuadra con la unidad elegida." }
  const needsCos = src.kind !== "active" || !(internal in ACTIVE)
  let active = src.watts
  if (src.kind === "apparent" || src.kind === "reactive" || !(internal in ACTIVE)) {
    if (cosPhi == null || !(cosPhi > 0) || cosPhi > 1) {
      if (needsCos && src.kind !== (internal in APPARENT ? "apparent" : internal in REACTIVE ? "reactive" : "active")) {
        return { ok: false, message: "Para pasar entre W, VA y var hace falta un factor de potencia entre 0 y 1." }
      }
    }
  }
  if (src.kind === "apparent") {
    if (internal in APPARENT) return { ok: true, value: text(src.watts / APPARENT[internal]) }
    if (cosPhi == null || !(cosPhi > 0 && cosPhi <= 1)) return { ok: false, message: "Para pasar entre W, VA y var hace falta un factor de potencia entre 0 y 1." }
    active = src.watts * cosPhi
  } else if (src.kind === "reactive") {
    if (internal in REACTIVE) return { ok: true, value: text(src.watts / REACTIVE[internal]) }
    if (cosPhi == null || !(cosPhi > 0 && cosPhi <= 1)) return { ok: false, message: "Para pasar entre W, VA y var hace falta un factor de potencia entre 0 y 1." }
    const sin = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi))
    if (!(sin > 0)) return { ok: false, message: "Con cos φ = 1 no se puede pasar de var a W o VA." }
    active = (src.watts * cosPhi) / sin
  }
  if (internal in ACTIVE) return { ok: true, value: text(active / ACTIVE[internal]) }
  if (cosPhi == null || !(cosPhi > 0 && cosPhi <= 1)) return { ok: false, message: "Para pasar entre W, VA y var hace falta un factor de potencia entre 0 y 1." }
  if (internal in APPARENT) return { ok: true, value: text(active / cosPhi / APPARENT[internal]) }
  if (internal in REACTIVE) {
    const sin = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi))
    return { ok: true, value: text((active * sin) / cosPhi / REACTIVE[internal]) }
  }
  return { ok: false, message: "Hay un valor que no cuadra con la unidad elegida." }
}

/** Pasa el texto escrito, en la unidad elegida, a la unidad que espera el cálculo. */
export function toInternal(raw: string, from: string, internal: string): string | null {
  if (raw.trim() === "") return ""
  if (from === internal) return raw
  if (from.toLowerCase() === "awg" && internal.toLowerCase() === "awg") return raw
  if (internal === "°C" || internal === "°F" || internal === "K" || from === "°C" || from === "°F" || from === "K") {
    const n = parseNum(raw)
    if (n == null) return null
    const c = toCelsius(n, from)
    if (c == null) return null
    const out = fromCelsius(c, internal)
    return out == null ? null : text(out)
  }
  if (
    internal === "mm²" ||
    internal === "kcmil" ||
    internal === "cm²" ||
    from.toLowerCase() === "awg" ||
    from === "kcmil" ||
    from === "mm²" ||
    from === "cm²"
  ) {
    const mm2 = sectionMm2(raw, from)
    if (mm2 == null) return null
    if (internal === "mm²") return text(mm2)
    if (internal === "kcmil") return text(mm2 / KCMIL_TO_MM2)
    if (internal === "cm²") return text(mm2 / 100)
    if (internal.toLowerCase() === "awg") return null
  }
  const family = familyOf(internal)
  const n = parseNum(raw)
  if (!family || n == null || !(from in family) || !(internal in family)) return null
  return text((n * family[from]) / family[internal])
}

export function convertList(raw: string, from: string, internal: string): string | null {
  if (from === internal || raw.trim() === "") return raw
  const parts = raw.split(";")
  const converted: string[] = []
  for (const part of parts) {
    if (part.trim() === "") {
      converted.push(part)
      continue
    }
    const next = toInternal(part, from, internal)
    if (next == null) return null
    converted.push(next)
  }
  return converted.join(";")
}

function formCos(fields: UnitField[], values: Record<string, string>): number | null {
  if (values.system === "dc" || values.sys === "dc") return 1
  for (const field of fields) {
    if (!field.pf) continue
    const raw = values[field.id] ?? ""
    if (raw.trim() === "") continue
    const mode = values[`${field.id}__u`] ?? "Cos φ"
    const got = toCosPhi(raw, mode)
    if (got.ok) return got.cos
  }
  const fallback = values.cos ?? values.cos1
  if (!fallback) return null
  const n = parseNum(fallback)
  if (n == null) return null
  return n > 0 && n <= 1 ? n : null
}

export function applyUnits(
  fields: UnitField[],
  values: Record<string, string>,
): { ok: true; values: Record<string, string> } | { ok: false; message: string } {
  const next = { ...values }
  for (const field of fields) {
    if (field.kind !== "num" || !field.pf) continue
    const raw = values[field.id] ?? ""
    if (raw.trim() === "") continue
    const mode = values[`${field.id}__u`] ?? "Cos φ"
    const got = toCosPhi(raw, mode)
    if (!got.ok) return got
    next[field.id] = text(got.cos)
  }
  const cos = formCos(fields, next)
  for (const field of fields) {
    if (field.kind !== "num" || !field.unit || field.passUnit || field.pf) continue
    const from = values[`${field.id}__u`] ?? field.unit
    const raw = values[field.id] ?? ""
    const kind = powerKindOf(field)
    if (kind) {
      const converted = powerToInternal(raw, from, field.unit, cos)
      if (!converted.ok) return converted
      next[field.id] = converted.value
      continue
    }
    const list = raw.includes(";")
    const converted = list ? convertList(raw, from, field.unit) : toInternal(raw, from, field.unit)
    if (converted == null) return { ok: false, message: "Hay un valor que no cuadra con la unidad elegida." }
    next[field.id] = converted
  }
  return { ok: true, values: next }
}
