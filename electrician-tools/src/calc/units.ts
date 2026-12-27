/** Factores «a unidad base». El valor en base es cantidad × factor. */

export type Unit = { id: string; label: string; factor: number }

export const VOLTAGE: Unit[] = [
  { id: "mV", label: "mV", factor: 0.001 },
  { id: "V", label: "V", factor: 1 },
  { id: "kV", label: "kV", factor: 1000 },
]

export const CURRENT: Unit[] = [
  { id: "mA", label: "mA", factor: 0.001 },
  { id: "A", label: "A", factor: 1 },
  { id: "kA", label: "kA", factor: 1000 },
]

export const POWER: Unit[] = [
  { id: "W", label: "W", factor: 1 },
  { id: "kW", label: "kW", factor: 1000 },
  { id: "MW", label: "MW", factor: 1e6 },
  { id: "CV", label: "CV", factor: 735.49875 },
  { id: "HP", label: "HP", factor: 745.699871582 },
]

export const ENERGY: Unit[] = [
  { id: "J", label: "J", factor: 1 },
  { id: "kJ", label: "kJ", factor: 1000 },
  { id: "MJ", label: "MJ", factor: 1e6 },
  { id: "Wh", label: "Wh", factor: 3600 },
  { id: "kWh", label: "kWh", factor: 3.6e6 },
  { id: "MWh", label: "MWh", factor: 3.6e9 },
  { id: "kcal", label: "kcal", factor: 4184 },
]

export const RESISTANCE: Unit[] = [
  { id: "mOhm", label: "mΩ", factor: 0.001 },
  { id: "Ohm", label: "Ω", factor: 1 },
  { id: "kOhm", label: "kΩ", factor: 1000 },
  { id: "MOhm", label: "MΩ", factor: 1e6 },
]

export const LENGTH: Unit[] = [
  { id: "mm", label: "mm", factor: 0.001 },
  { id: "cm", label: "cm", factor: 0.01 },
  { id: "m", label: "m", factor: 1 },
  { id: "km", label: "km", factor: 1000 },
  { id: "in", label: "in", factor: 0.0254 },
  { id: "ft", label: "ft", factor: 0.3048 },
  { id: "yd", label: "yd", factor: 0.9144 },
]

export const FREQUENCY: Unit[] = [
  { id: "Hz", label: "Hz", factor: 1 },
  { id: "kHz", label: "kHz", factor: 1e3 },
  { id: "MHz", label: "MHz", factor: 1e6 },
  { id: "rad/s", label: "rad/s", factor: 1 / (2 * Math.PI) },
]

/** 1 kcmil = 0,5067075 mm² (equivalencia habitual). */
export const KCMIL_TO_MM2 = 0.5067075

export const SECTION_LINEAR: Unit[] = [
  { id: "mm2", label: "mm²", factor: 1 },
  { id: "kcmil", label: "kcmil", factor: KCMIL_TO_MM2 },
]

/** Calibres AWG (sección nominal del conductor, ASTM). */
export const AWG: { label: string; mm2: number }[] = [
  { label: "4/0", mm2: 107.2193 },
  { label: "3/0", mm2: 85.0288 },
  { label: "2/0", mm2: 67.4309 },
  { label: "1/0", mm2: 53.4751 },
  { label: "1", mm2: 42.4077 },
  { label: "2", mm2: 33.6308 },
  { label: "3", mm2: 26.6705 },
  { label: "4", mm2: 21.1506 },
  { label: "5", mm2: 16.7732 },
  { label: "6", mm2: 13.3018 },
  { label: "7", mm2: 10.5494 },
  { label: "8", mm2: 8.3656 },
  { label: "9", mm2: 6.6342 },
  { label: "10", mm2: 5.2612 },
  { label: "11", mm2: 4.1723 },
  { label: "12", mm2: 3.3088 },
  { label: "13", mm2: 2.624 },
  { label: "14", mm2: 2.0809 },
  { label: "15", mm2: 1.6502 },
  { label: "16", mm2: 1.3087 },
  { label: "17", mm2: 1.0378 },
  { label: "18", mm2: 0.823 },
  { label: "19", mm2: 0.6527 },
  { label: "20", mm2: 0.5176 },
  { label: "21", mm2: 0.4105 },
  { label: "22", mm2: 0.3247 },
  { label: "23", mm2: 0.2588 },
  { label: "24", mm2: 0.2047 },
  { label: "25", mm2: 0.1624 },
  { label: "26", mm2: 0.1288 },
]

export function convertLinear(value: number, from: Unit, to: Unit): number {
  return (value * from.factor) / to.factor
}

export function cToF(c: number): number {
  return (c * 9) / 5 + 32
}
export function fToC(f: number): number {
  return ((f - 32) * 5) / 9
}
export function cToK(c: number): number {
  return c + 273.15
}
export function kToC(k: number): number {
  return k - 273.15
}

export function temperatureToC(value: number, unit: "C" | "F" | "K"): number | null {
  if (unit === "C") return value
  if (unit === "F") return fToC(value)
  return kToC(value)
}

export function rmsPeak(value: number, from: "rms" | "peak" | "pp"): { rms: number; peak: number; pp: number } {
  const rms = from === "rms" ? value : from === "peak" ? value / Math.SQRT2 : value / (2 * Math.SQRT2)
  const peak = rms * Math.SQRT2
  return { rms, peak, pp: 2 * peak }
}

export function nearestAwg(mm2: number): { label: string; mm2: number } {
  let best = AWG[0]
  let bestD = Infinity
  for (const row of AWG) {
    const d = Math.abs(Math.log(row.mm2) - Math.log(mm2))
    if (d < bestD) {
      best = row
      bestD = d
    }
  }
  return best
}

export function ahToKwh(ah: number, volts: number): number {
  return (ah * volts) / 1000
}

export function kwhToAh(kwh: number, volts: number): number {
  return (kwh * 1000) / volts
}

/** Un condensador: Q = 2 π f C U². C en µF, Q en var. */
export function varToUf(varQ: number, volts: number, hz: number): number {
  const cF = varQ / (2 * Math.PI * hz * volts * volts)
  return cF * 1e6
}

export function ufToVar(uf: number, volts: number, hz: number): number {
  const cF = uf * 1e-6
  return 2 * Math.PI * hz * cF * volts * volts
}

export function angleFrom(
  value: number,
  kind: "deg" | "cos" | "sin" | "tan",
): { deg: number; cos: number; sin: number; tan: number } | null {
  let deg: number
  if (kind === "deg") deg = value
  else if (kind === "cos") {
    if (value < -1 || value > 1) return null
    deg = (Math.acos(value) * 180) / Math.PI
  } else if (kind === "sin") {
    if (value < -1 || value > 1) return null
    deg = (Math.asin(value) * 180) / Math.PI
  } else {
    deg = (Math.atan(value) * 180) / Math.PI
  }
  const rad = (deg * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const tan = Math.tan(rad)
  return { deg, cos, sin, tan }
}
