import { parseNum } from "./parse"
import { AWG, cToF, cToK, fToC, kToC, KCMIL_TO_MM2 } from "./units"

type Scale = Record<string, number>

const FAMILIES: Scale[] = [
  { mV: 0.001, V: 1, kV: 1000 },
  { mA: 0.001, A: 1, kA: 1000 },
  { W: 1, kW: 1000, MW: 1e6, CV: 735.49875, HP: 745.699871582 },
  { VA: 1, kVA: 1000, MVA: 1e6 },
  { var: 1, kvar: 1000, Mvar: 1e6 },
  { "mΩ": 0.001, "Ω": 1, "kΩ": 1000, "MΩ": 1e6 },
  { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144 },
  { "mm²": 1, kcmil: KCMIL_TO_MM2, AWG: 0 },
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

function familyOf(unit: string): Scale | null {
  if (unit === "cm²") return AREA_CM2
  return FAMILIES.find((family) => unit in family) ?? null
}

export function unitChoices(unit: string | undefined): string[] | null {
  if (!unit) return null
  const family = familyOf(unit)
  if (!family) return null
  return Object.keys(family)
}

function awgMm2(raw: string): number | null {
  const label = raw.trim().replace(",", ".")
  const row = AWG.find((item) => item.label === label)
  return row ? row.mm2 : null
}

function toCelsius(value: number, unit: string): number | null {
  if (unit === "°C") return value
  if (unit === "°F") return fToC(value)
  if (unit === "K") return kToC(value)
  return null
}

function fromCelsius(value: number, unit: string): number | null {
  if (unit === "°C") return value
  if (unit === "°F") return cToF(value)
  if (unit === "K") return cToK(value)
  return null
}

function sectionMm2(raw: string, unit: string): number | null {
  if (unit === "AWG") return awgMm2(raw)
  const n = parseNum(raw)
  if (n == null) return null
  if (unit === "mm²") return n
  if (unit === "kcmil") return n * KCMIL_TO_MM2
  if (unit === "cm²") return n * 100
  return null
}

function text(value: number): string {
  return String(Number(value.toPrecision(12)))
}

/** Pasa el texto escrito, en la unidad elegida, a la unidad que espera el cálculo. */
export function toInternal(raw: string, from: string, internal: string): string | null {
  if (raw.trim() === "") return ""
  if (from === internal) return raw
  if (internal === "°C" || internal === "°F" || internal === "K" || from === "°C" || from === "°F" || from === "K") {
    const n = parseNum(raw)
    if (n == null) return null
    const c = toCelsius(n, from)
    if (c == null) return null
    const out = fromCelsius(c, internal)
    return out == null ? null : text(out)
  }
  if (internal === "mm²" || internal === "kcmil" || internal === "cm²" || from === "AWG" || from === "kcmil" || from === "mm²" || from === "cm²") {
    const mm2 = sectionMm2(raw, from)
    if (mm2 == null) return null
    if (internal === "mm²") return text(mm2)
    if (internal === "kcmil") return text(mm2 / KCMIL_TO_MM2)
    if (internal === "cm²") return text(mm2 / 100)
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

export type UnitField = {
  kind: string
  id: string
  unit?: string
  passUnit?: string
}

export function applyUnits(
  fields: UnitField[],
  values: Record<string, string>,
): { ok: true; values: Record<string, string> } | { ok: false; message: string } {
  const next = { ...values }
  for (const field of fields) {
    if (field.kind !== "num" || !field.unit || field.passUnit) continue
    const from = values[`${field.id}__u`] ?? field.unit
    const raw = values[field.id] ?? ""
    const list = raw.includes(";")
    const converted = list ? convertList(raw, from, field.unit) : toInternal(raw, from, field.unit)
    if (converted == null) return { ok: false, message: "Hay un valor que no cuadra con la unidad elegida." }
    next[field.id] = converted
  }
  return { ok: true, values: next }
}
