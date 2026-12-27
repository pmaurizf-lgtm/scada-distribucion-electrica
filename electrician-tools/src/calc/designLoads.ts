import { parseFactor, parseNum } from "./parse"

/** Pares fase-fase / fase-neutro del desplegable de Corriente de empleo, en el orden de la captura. */
export const SUPPLY_PAIRS = [
  { id: "690/400", label: "690V / 400V", line: 690, phase: 400 },
  { id: "500/290", label: "500V / 290V", line: 500, phase: 290 },
  { id: "415/240", label: "415V / 240V", line: 415, phase: 240 },
  { id: "400/230", label: "400V / 230V", line: 400, phase: 230 },
  { id: "380/220", label: "380V / 220V", line: 380, phase: 220 },
  { id: "230/132", label: "230V / 132V", line: 230, phase: 132 },
  { id: "220/127", label: "220V / 127V", line: 220, phase: 127 },
  { id: "208/120", label: "208V / 120V", line: 208, phase: 120 },
  { id: "200/115", label: "200V / 115V", line: 200, phase: 115 },
  { id: "190/110", label: "190V / 110V", line: 190, phase: 110 },
  { id: "173/100", label: "173V / 100V", line: 173, phase: 100 },
] as const

export const CUSTOM_SUPPLY = "custom"

export type SupplyId = (typeof SUPPLY_PAIRS)[number]["id"] | typeof CUSTOM_SUPPLY

export type SupplyVolts = { line: number; phase: number }

export type LoadSys = "dc" | "1" | "2" | "3"

const ACTIVE: Record<string, number> = { W: 1, kW: 1000, MW: 1e6, CV: 735.49875, HP: 745.699871582 }

export function supplyOf(id: string) {
  return SUPPLY_PAIRS.find((item) => item.id === id) ?? SUPPLY_PAIRS[0]
}

/** Personalizado: el primer valor es fase-fase y el segundo fase-neutro. */
export function resolveSupply(id: string, lineRaw: string, phaseRaw: string): { ok: true; supply: SupplyVolts } | { ok: false; message: string } {
  if (id !== CUSTOM_SUPPLY) {
    const preset = supplyOf(id)
    return { ok: true, supply: { line: preset.line, phase: preset.phase } }
  }
  const line = parseNum(lineRaw)
  const phase = parseNum(phaseRaw)
  if (line == null || phase == null) return { ok: false, message: "Faltan datos: tensión de línea y tensión fase-neutro." }
  if (!(line > 0) || !(phase > 0)) return { ok: false, message: "Las tensiones tienen que ser mayores que cero." }
  return { ok: true, supply: { line, phase } }
}

export function wattsOf(raw: string, unit: string): number | null {
  const n = parseNum(raw)
  const scale = ACTIVE[unit]
  if (n == null || scale == null) return null
  return n * scale
}

export function powerInUnit(watts: number, unit: string): number | null {
  const scale = ACTIVE[unit]
  if (scale == null) return null
  return watts / scale
}

function localeOf(lang: "es" | "en") {
  return lang === "en" ? "en-US" : "es-ES"
}

function fixed(value: number, digits: number, lang: "es" | "en") {
  return new Intl.NumberFormat(localeOf(lang), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: true,
  }).format(value)
}

/** Tres cifras significativas, como 0,278 A y 1,39 A en el formulario. */
export function formatFormCurrent(amps: number, lang: "es" | "en" = "es"): string {
  if (!Number.isFinite(amps)) return "—"
  if (amps === 0) return "0"
  const rounded = Number(amps.toPrecision(3))
  const text = String(rounded)
  return lang === "en" ? text : text.replace(".", ",")
}

export function formatListCurrent(amps: number, lang: "es" | "en" = "es"): string {
  if (!Number.isFinite(amps)) return "—"
  if (Math.abs(amps) < 1) return `${fixed(amps * 1000, 3, lang)} mA`
  return `${fixed(amps, 3, lang)} A`
}

export function formatTotalCurrent(amps: number, lang: "es" | "en" = "es"): string {
  if (!Number.isFinite(amps)) return "—"
  if (amps === 0) return "0 A"
  return `${fixed(amps, 3, lang)} A`
}

export function formatPower(watts: number, lang: "es" | "en" = "es"): string {
  if (!Number.isFinite(watts)) return "—"
  const abs = Math.abs(watts)
  const digits = abs >= 100 || Number.isInteger(watts) ? 0 : abs >= 10 ? 1 : 2
  return new Intl.NumberFormat(localeOf(lang), { maximumFractionDigits: digits, useGrouping: true }).format(watts)
}

export type LoadInput = {
  sys: LoadSys
  powerW: number | null
  currentA: number | null
  source: "p" | "i"
  cos: number | null
  eta: number | null
  qty: number | null
  ku: number | null
}

export type LoadCalc =
  | { ok: true; powerW: number; currentA: number; effectiveW: number; voltage: number }
  | { ok: false; message: string }

function voltageOf(sys: LoadSys, supply: SupplyVolts): number {
  return sys === "1" || sys === "dc" ? supply.phase : supply.line
}

function kOf(sys: LoadSys): number {
  return sys === "3" ? Math.sqrt(3) : 1
}

export function calcLoad(input: LoadInput, supply: SupplyVolts | string): LoadCalc {
  const volts = typeof supply === "string" ? supplyOf(supply) : supply
  if (input.sys === "dc") {
    return { ok: false, message: "Esta ficha no tiene una fórmula citada para continua." }
  }
  const qty = input.qty
  const ku = input.ku
  if (qty == null || ku == null) return { ok: false, message: "Faltan datos: cantidad y factor de utilización." }
  if (!(qty > 0)) return { ok: false, message: "La cantidad tiene que ser mayor que cero." }
  if (ku < 0 || ku > 1) return { ok: false, message: "El factor de utilización tiene que estar entre 0 y 1." }

  const u = voltageOf(input.sys, volts)
  if (!(u > 0)) return { ok: false, message: "Las tensiones tienen que ser mayores que cero." }
  const k = kOf(input.sys)
  const cos = input.cos
  const eta = input.eta
  if (cos == null || eta == null) return { ok: false, message: "Faltan datos: factor de potencia y eficiencia." }
  if (!(cos > 0) || cos > 1) return { ok: false, message: "El factor de potencia tiene que estar entre 0 y 1." }
  if (!(eta > 0) || eta > 1) return { ok: false, message: "La eficiencia tiene que estar entre 0 y 1." }

  let powerW: number
  let currentA: number
  if (input.source === "i") {
    if (input.currentA == null) return { ok: false, message: "Faltan datos: corriente." }
    if (!(input.currentA >= 0)) return { ok: false, message: "La corriente no puede ser negativa." }
    currentA = input.currentA
    powerW = currentA * k * u * cos * eta
  } else {
    if (input.powerW == null) return { ok: false, message: "Faltan datos: potencia o corriente." }
    if (!(input.powerW >= 0)) return { ok: false, message: "La potencia no puede ser negativa." }
    powerW = input.powerW
    currentA = powerW / (k * u * cos * eta)
  }
  return { ok: true, powerW, currentA, effectiveW: powerW * ku * qty, voltage: u }
}

export function parseLoadFactors(cosRaw: string, etaRaw: string, qtyRaw: string, kuRaw: string) {
  return {
    cos: parseFactor(cosRaw),
    eta: parseFactor(etaRaw),
    qty: parseNum(qtyRaw),
    ku: parseFactor(kuRaw),
  }
}

export function designTotal(
  loads: { currentA: number; ku: number; qty: number }[],
  fcRaw: string,
): { ok: true; ib: number; fc: number } | { ok: false; message: string } {
  const fc = parseNum(fcRaw)
  if (fc == null) return { ok: false, message: "Faltan datos: factor de simultaneidad." }
  if (fc < 0 || fc > 1) return { ok: false, message: "El factor de simultaneidad tiene que estar entre 0 y 1." }
  const sum = loads.reduce((acc, load) => acc + load.ku * load.qty * load.currentA, 0)
  return { ok: true, ib: fc * sum, fc }
}
