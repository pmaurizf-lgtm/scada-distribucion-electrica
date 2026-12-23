import { done, invalid, missing, type Outcome } from "./outcome"
import { parseNum } from "./parse"

export type Bag = Record<string, string>

const DIGIT: Record<string, number> = {
  negro: 0,
  marron: 1,
  rojo: 2,
  naranja: 3,
  amarillo: 4,
  verde: 5,
  azul: 6,
  violeta: 7,
  gris: 8,
  blanco: 9,
}

const MULT: Record<string, number> = {
  ...Object.fromEntries(Object.entries(DIGIT).map(([color, digit]) => [color, 10 ** digit])),
  oro: 0.1,
  plata: 0.01,
}

const RTOL: Record<string, number> = {
  marron: 1,
  rojo: 2,
  verde: 0.5,
  azul: 0.25,
  violeta: 0.1,
  gris: 0.05,
  oro: 5,
  plata: 10,
  ninguno: 20,
}

const LTOL: Record<string, number> = {
  negro: 20,
  marron: 1,
  rojo: 2,
  naranja: 3,
  amarillo: 4,
  oro: 5,
  plata: 10,
  ninguno: 20,
}

export const COLOR_OPTIONS = [
  { value: "negro", label: "Negro" },
  { value: "marron", label: "Marrón" },
  { value: "rojo", label: "Rojo" },
  { value: "naranja", label: "Naranja" },
  { value: "amarillo", label: "Amarillo" },
  { value: "verde", label: "Verde" },
  { value: "azul", label: "Azul" },
  { value: "violeta", label: "Violeta" },
  { value: "gris", label: "Gris" },
  { value: "blanco", label: "Blanco" },
  { value: "oro", label: "Oro" },
  { value: "plata", label: "Plata" },
]

function color(raw: string | undefined): string {
  return (raw ?? "negro").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
}

export function resistorColors(v: Bag): Outcome {
  const formula = "IEC 60062: dígitos × multiplicador; la última banda es la tolerancia"
  const bands = Number(v.bands ?? "4")
  const digits = bands === 4 ? 2 : 3
  let value = 0
  for (let i = 0; i < digits; i += 1) {
    const digit = DIGIT[color(v[`b${i + 1}`])]
    if (digit == null) return invalid("Una banda de dígito no es un color de dígito.", formula)
    value = value * 10 + digit
  }
  const mult = MULT[color(v.bm)]
  const tol = RTOL[color(v.bt ?? "oro")]
  if (mult == null || tol == null) return invalid("El multiplicador o la tolerancia no es un color válido.", formula)
  const ohms = value * mult
  return done(formula, [
    { label: "Resistencia", value: ohms, unit: "Ω", primary: true },
    { label: "Tolerancia", value: tol, unit: "%" },
  ], { notes: ["Código de colores IEC 60062. El caso Negro, Negro, Negro, Oro da 0 Ω ± 5 %."] })
}

export function resistorFromValue(v: Bag): Outcome {
  const formula = "El valor se escribe con las bandas IEC 60062 de la tolerancia elegida"
  const ohms = parseNum(v.r)
  if (ohms == null) return missing("Faltan datos.", formula)
  if (!(ohms >= 0)) return invalid("La resistencia no puede ser negativa.", formula)
  const tol = v.tol === "1" ? 1 : v.tol === "10" ? 10 : 5
  const names = ["Negro", "Marrón", "Rojo", "Naranja", "Amarillo", "Verde", "Azul", "Violeta", "Gris", "Blanco"]
  const tolName = tol === 1 ? "Marrón" : tol === 10 ? "Plata" : "Oro"
  if (ohms === 0) {
    return done(formula, [{ label: "Resistencia", value: 0, unit: "Ω", primary: true }], {
      badges: [`Negro · Negro · Negro · ${tolName}`],
      notes: [`${tol} %`],
    })
  }
  let scaled = ohms
  let exp = 0
  while (scaled >= 100) {
    scaled /= 10
    exp += 1
  }
  while (scaled < 10) {
    scaled *= 10
    exp -= 1
  }
  const digits = Math.round(scaled)
  const d1 = Math.floor(digits / 10)
  const d2 = digits % 10
  const multName = exp >= 0 ? names[exp] : exp === -1 ? "Oro" : exp === -2 ? "Plata" : null
  if (!multName || d1 < 1) return invalid("Ese valor no cabe en cuatro bandas.", formula)
  const shown = ohms >= 1000 ? `${(ohms / 1000).toLocaleString("es-ES")} kΩ` : `${ohms.toLocaleString("es-ES")} Ω`
  return done(formula, [{ label: "Resistencia", value: ohms, unit: "Ω", primary: true }], {
    badges: [`${names[d1]} · ${names[d2]} · ${multName} · ${tolName}`, `${shown} ± ${tol} %`],
  })
}

export function inductorColors(v: Bag): Outcome {
  const formula = "IEC 60062: L(µH) = (10 × d1 + d2) × multiplicador"
  const d1 = DIGIT[color(v.b1)]
  const d2 = DIGIT[color(v.b2)]
  const mult = MULT[color(v.bm)]
  const tol = LTOL[color(v.bt ?? "negro")]
  if (d1 == null || d2 == null || mult == null || tol == null) return invalid("Alguna banda no es un color válido.", formula)
  const uh = (10 * d1 + d2) * mult
  return done(formula, [
    { label: "Inductancia", value: uh / 1e6, unit: "H", primary: true },
    { label: "Inductancia", value: uh, unit: "µH" },
    { label: "Tolerancia", value: tol, unit: "%" },
  ], { notes: ["Cuatro bandas negras dan 0 H ± 20 %, como en el caso visto."] })
}

export function smdCode(v: Bag): Outcome {
  const formula = "3 cifras: las dos primeras × 10^tercera. BS 1852: la letra marca el decimal"
  const raw = (v.code ?? "").trim().toUpperCase().replace(",", ".")
  if (!raw) return missing("Introduzca todos los parámetros.", formula)
  if (v.bs === "1" || /[RKM]/.test(raw)) {
    const match = raw.match(/^(\d*)([RKM])(\d*)$/)
    if (!match) return invalid("El código BS 1852 no se reconoce.", formula)
    const scale = match[2] === "K" ? 1e3 : match[2] === "M" ? 1e6 : 1
    const whole = match[1] || "0"
    const frac = match[3] || "0"
    const ohms = Number(`${whole}.${frac}`) * scale
    if (!Number.isFinite(ohms)) return invalid("El código no es un número.", formula)
    return done(formula, [{ label: "Resistencia", value: ohms, unit: "Ω", primary: true }])
  }
  if (!/^\d{3,4}$/.test(raw)) return invalid("El código SMD tiene 3 o 4 cifras.", formula)
  const digits = raw.length === 3 ? raw.slice(0, 2) : raw.slice(0, 3)
  const exp = Number(raw.slice(-1))
  const ohms = Number(digits) * 10 ** exp
  return done(formula, [{ label: "Resistencia", value: ohms, unit: "Ω", primary: true }], {
    notes: ["103 da 10 kΩ. La barra sobre o bajo el código no cambia el valor en esta ficha."],
  })
}

export function capacitorCode(v: Bag): Outcome {
  const formula = "Código de 3 cifras: las dos primeras × 10^tercera, en pF"
  const raw = (v.code ?? "").trim()
  if (!raw) return missing("Faltan datos.", formula)
  if (!/^\d{3}$/.test(raw)) return invalid("El código tiene 3 cifras.", formula)
  const pf = Number(raw.slice(0, 2)) * 10 ** Number(raw.slice(2))
  const nf = pf / 1000
  return done(formula, [
    { label: "Capacidad", value: nf >= 1 ? nf : pf, unit: nf >= 1 ? "nF" : "pF", primary: true },
    { label: "Capacidad", value: pf, unit: "pF" },
  ], { notes: ["104 da 100 nF."] })
}

export function analogScale(v: Bag): Outcome {
  const formula = "Salida = Smin + (Valor − Emin) × (Smax − Smin) / (Emax − Emin)"
  const ids = ["imin", "imax", "val", "omin", "omax"] as const
  const n: Record<string, number> = {}
  for (const id of ids) {
    const value = parseNum(v[id])
    if (value == null) return missing("Faltan datos.", formula)
    n[id] = value
  }
  if (n.imax === n.imin) return invalid("El rango de entrada no puede ser cero.", formula)
  const out = n.omin + ((n.val - n.imin) * (n.omax - n.omin)) / (n.imax - n.imin)
  return done(formula, [{ label: "Valor de salida", value: out, unit: "", primary: true }], {
    notes: ["Entrada 0–10, valor 5, salida 4–20 da 12."],
  })
}

const MCB = [6, 10, 13, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125]

export function emergencyLight(v: Bag): Outcome {
  const formula = "Ib = n × P / (U × cos φ) ;  Ib ≤ 0,6 In"
  const p = parseNum(v.p)
  const qty = parseNum(v.n)
  const u = parseNum(v.u)
  const cos = parseNum(v.cos)
  if (p == null || qty == null || u == null || cos == null) return missing("Faltan datos.", formula)
  if (!(p > 0) || !(qty > 0) || !(u > 0) || !(cos > 0 && cos <= 1)) return invalid("Potencia, cantidad, tensión y cos φ tienen que ser válidos.", formula)
  const ib = (qty * p) / (u * cos)
  const imin = ib / 0.6
  const rating = MCB.find((amp) => amp + 1e-9 >= imin)
  if (rating == null) return invalid("La corriente mínima supera la serie 6–125 A ya usada en esta app.", formula)
  return done(
    formula,
    [
      { label: "Corriente de empleo", value: ib * 1000, unit: "mA", primary: true },
      { label: "Corriente mínima del dispositivo", value: imin * 1000, unit: "mA" },
      { label: "Corriente nominal", value: rating, unit: "A" },
    ],
    { notes: ["8 W, 10 aparatos, 230 V y 0,9 dan 386,47 mA, 644,12 mA y 6 A. In sale de la serie 6, 10, 13… A."] },
  )
}

/** NEC Chapter 9 Table 5, THHN/THWN/THWN-2, área in². PDF NEC 2017, lorisweb. */
const THHN: Record<string, number> = {
  "14": 0.0097,
  "12": 0.0133,
  "10": 0.0211,
  "8": 0.0366,
  "6": 0.0507,
  "4": 0.0824,
  "3": 0.0973,
  "2": 0.1158,
  "1": 0.1562,
  "1/0": 0.1855,
  "2/0": 0.2223,
  "3/0": 0.2679,
  "4/0": 0.3237,
  "250": 0.397,
  "300": 0.4608,
  "350": 0.5242,
  "400": 0.5863,
  "500": 0.7073,
  "600": 0.8676,
  "700": 0.9887,
  "750": 1.0496,
  "800": 1.1085,
  "900": 1.2311,
  "1000": 1.3478,
}

/** NEC Chapter 9 Table 4, área total in² y designador métrico. tradesmanmath y el PDF NEC 2017. */
const RACEWAY: Record<string, { trade: string; metric: string; area: number }[]> = {
  emt: [
    { trade: "1/2", metric: "16", area: 0.304 },
    { trade: "3/4", metric: "21", area: 0.533 },
    { trade: "1", metric: "27", area: 0.864 },
    { trade: "1 1/4", metric: "35", area: 1.496 },
    { trade: "1 1/2", metric: "41", area: 2.036 },
    { trade: "2", metric: "53", area: 3.356 },
    { trade: "2 1/2", metric: "63", area: 5.858 },
    { trade: "3", metric: "78", area: 8.846 },
    { trade: "3 1/2", metric: "91", area: 11.545 },
    { trade: "4", metric: "103", area: 14.753 },
  ],
  rmc: [
    { trade: "1/2", metric: "16", area: 0.314 },
    { trade: "3/4", metric: "21", area: 0.549 },
    { trade: "1", metric: "27", area: 0.887 },
    { trade: "1 1/4", metric: "35", area: 1.526 },
    { trade: "1 1/2", metric: "41", area: 2.071 },
    { trade: "2", metric: "53", area: 3.408 },
    { trade: "2 1/2", metric: "63", area: 4.866 },
    { trade: "3", metric: "78", area: 7.499 },
    { trade: "3 1/2", metric: "91", area: 10.01 },
    { trade: "4", metric: "103", area: 12.882 },
  ],
}

export function necConduit(v: Bag): Outcome {
  const formula = "Área de cables ≤ área del tubo × porcentaje de llenado (NEC Chapter 9, tablas 1, 4 y 5)"
  const size = v.awg ?? "14"
  const qty = parseNum(v.qty)
  const areaEach = THHN[size]
  if (qty == null) return missing("Faltan datos: cantidad.", formula)
  if (areaEach == null) return missing("Ese calibre THHN no está en las celdas citadas de Table 5.", formula)
  if (!(qty >= 1) || !Number.isInteger(qty)) return invalid("La cantidad tiene que ser un entero.", formula)
  const fill = qty === 1 ? 0.53 : qty === 2 ? 0.31 : (parseNum(v.fill) ?? 40) / 100
  if (!(fill > 0) || fill > 0.6) return invalid("El llenado tiene que estar entre 0 y 60 %.", formula)
  const kind = v.race === "rmc" ? "rmc" : "emt"
  const total = areaEach * qty
  const chosen = RACEWAY[kind].find((row) => row.area * fill + 1e-12 >= total)
  if (!chosen) return missing("Ningún tamaño citado de Table 4 admite esa área.", formula)
  return done(
    formula,
    [
      { label: "Tamaño nominal", value: Number(chosen.metric), unit: `[${chosen.metric}]`, primary: true },
      { label: "Área total del cable", value: total, unit: "in²" },
      { label: "Área del conducto", value: chosen.area, unit: "in²" },
    ],
    {
      badges: [`${chosen.trade} [${chosen.metric}]`],
      notes: [
        "THHN 14 AWG = 0,0097 in² (Table 5). EMT 1/2 = 0,304 in² (Table 4). 3 × 14 AWG da 0,0291 in² y ½ [16].",
        "El porcentaje por defecto es el de Table 1: 53 % un cable, 31 % dos, 40 % más de dos.",
      ],
    },
  )
}

/** NEC Table 430.248, monofásico. Reproducción necwire / Elliott, 1/6 HP 115 V = 4,4 A. */
const FLC1: Record<string, Record<string, number>> = {
  "1/6": { "115": 4.4, "200": 2.5, "208": 2.4, "230": 2.2 },
  "1/4": { "115": 5.8, "200": 3.3, "208": 3.2, "230": 2.9 },
  "1/3": { "115": 7.2, "200": 4.1, "208": 4.0, "230": 3.6 },
  "1/2": { "115": 9.8, "200": 5.6, "208": 5.4, "230": 4.9 },
  "3/4": { "115": 13.8, "200": 7.9, "208": 7.6, "230": 6.9 },
  "1": { "115": 16, "200": 9.2, "208": 8.8, "230": 8 },
  "1.5": { "115": 20, "200": 11.5, "208": 11, "230": 10 },
  "2": { "115": 24, "200": 13.8, "208": 13.2, "230": 12 },
  "3": { "115": 34, "200": 19.6, "208": 18.7, "230": 17 },
  "5": { "115": 56, "200": 32.2, "208": 30.8, "230": 28 },
  "7.5": { "115": 80, "200": 46, "208": 44, "230": 40 },
  "10": { "115": 100, "200": 57.5, "208": 55, "230": 50 },
}

/** NEC Table 430.250, trifásico de inducción. Reproducción wiresizing. */
const FLC3: Record<string, Record<string, number>> = {
  "0.5": { "115": 4.4, "200": 2.5, "208": 2.4, "230": 2.2, "460": 1.1, "575": 0.9 },
  "0.75": { "115": 6.4, "200": 3.7, "208": 3.5, "230": 3.2, "460": 1.6, "575": 1.3 },
  "1": { "115": 8.4, "200": 4.8, "208": 4.6, "230": 4.2, "460": 2.1, "575": 1.7 },
  "1.5": { "115": 12, "200": 6.9, "208": 6.6, "230": 6, "460": 3, "575": 2.4 },
  "2": { "115": 13.6, "200": 7.8, "208": 7.5, "230": 6.8, "460": 3.4, "575": 2.7 },
  "3": { "200": 11, "208": 10.6, "230": 9.6, "460": 4.8, "575": 3.9 },
  "5": { "200": 17.5, "208": 16.7, "230": 15.2, "460": 7.6, "575": 6.1 },
  "7.5": { "200": 25.3, "208": 24.2, "230": 22, "460": 11, "575": 9 },
  "10": { "200": 32.2, "208": 30.8, "230": 28, "460": 14, "575": 11 },
  "15": { "200": 48.3, "208": 46.2, "230": 42, "460": 21, "575": 17 },
  "20": { "200": 62.1, "208": 59.4, "230": 54, "460": 27, "575": 22 },
  "25": { "200": 78.2, "208": 74.8, "230": 68, "460": 34, "575": 27 },
  "30": { "200": 92, "208": 88, "230": 80, "460": 40, "575": 32 },
  "40": { "200": 120, "208": 114, "230": 104, "460": 52, "575": 41 },
  "50": { "200": 150, "208": 143, "230": 130, "460": 65, "575": 52 },
  "60": { "200": 177, "208": 169, "230": 154, "460": 77, "575": 62 },
  "75": { "200": 221, "208": 211, "230": 192, "460": 96, "575": 77 },
  "100": { "200": 285, "208": 273, "230": 248, "460": 124, "575": 99 },
  "125": { "200": 359, "208": 343, "230": 312, "460": 156, "575": 125 },
  "150": { "200": 414, "208": 396, "230": 360, "460": 180, "575": 144 },
  "200": { "200": 552, "208": 528, "230": 480, "460": 240, "575": 192 },
  "250": { "460": 302, "575": 242 },
  "300": { "460": 361, "575": 289 },
  "350": { "460": 414, "575": 336 },
  "400": { "460": 477, "575": 382 },
  "450": { "460": 515, "575": 412 },
  "500": { "460": 590, "575": 472 },
}

function hpKey(raw: string): string {
  if (raw === "1/6" || raw === "1/4" || raw === "1/3" || raw === "1/2" || raw === "3/4") return raw
  return raw
}

function voltKey(volts: number, three: boolean): string | null {
  if (!three) {
    if (volts >= 110 && volts <= 120) return "115"
    if (volts === 200 || volts === 208) return String(volts)
    if (volts >= 220 && volts <= 240) return "230"
    return null
  }
  if (volts >= 110 && volts <= 120) return "115"
  if (volts === 200 || volts === 208) return String(volts)
  if (volts >= 220 && volts <= 240) return "230"
  if (volts >= 440 && volts <= 480) return "460"
  if (volts >= 550 && volts <= 600) return "575"
  return null
}

export function necMotorFlc(v: Bag): Outcome {
  const formula = "Corriente de tabla NEC 430.248 o 430.250, no la de placa"
  const three = v.sys === "3"
  const volts = parseNum(v.u)
  if (volts == null) return missing("Faltan datos: tensión.", formula)
  const hp = hpKey(v.hp ?? "1/6")
  const column = voltKey(volts, three)
  if (!column) return missing("Esa tensión no está en las columnas citadas de la tabla NEC.", formula)
  const table = three ? FLC3 : FLC1
  const key = three ? String(hp === "1/2" ? "0.5" : hp === "3/4" ? "0.75" : hp === "1/6" || hp === "1/4" || hp === "1/3" ? "" : hp) : hp
  const row = table[key]
  const amp = row?.[column]
  if (amp == null) return missing("Esa potencia y tensión no están en las celdas citadas. No se inventan amperios.", formula)
  return done(formula, [{ label: "Corriente a plena carga", value: amp, unit: "A", primary: true }], {
    notes: [
      three ? "NEC Table 430.250, reproducción pública." : "NEC Table 430.248. Monofásica, 115 V, 1/6 HP = 4,4 A.",
      "115 V vale para 110–120 V; 230 V para 220–240 V; 460 V para 440–480 V.",
    ],
  })
}

const DIAZED: Record<string, number> = {
  rosa: 2,
  marron: 4,
  verde: 6,
  rojo: 10,
  gris: 16,
  azul: 20,
  amarillo: 25,
}

const BLADE: Record<string, number> = {
  "azul oscuro": 0.5,
  negro: 1,
  gris: 2,
  violeta: 3,
  rosa: 4,
  beige: 5,
  marron: 7.5,
  rojo: 10,
  azul: 15,
  amarillo: 20,
  transparente: 25,
  verde: 30,
  cian: 35,
  naranja: 40,
}

export function diazedFuse(v: Bag): Outcome {
  const formula = "Color del indicador Diazed DI → corriente nominal"
  const amp = DIAZED[color(v.color ?? "rosa")]
  if (amp == null) return missing("Ese color no está en las celdas citadas del fusible DI.", formula)
  return done(formula, [{ label: "Corriente nominal", value: amp, unit: "A", primary: true }], {
    notes: ["DI, rosa: 2 A. Colores leídos en la ficha Rankin del fusible D I, paso E16."],
  })
}

export function bladeFuse(v: Bag): Outcome {
  const formula = "Color del fusible de cuchilla normal → corriente nominal"
  const raw = color(v.color ?? "azul oscuro")
  const amp = BLADE[raw]
  if (amp == null) return missing("Ese color no está en las celdas citadas del fusible normal.", formula)
  const milli = amp < 1
  return done(formula, [{ label: "Corriente nominal", value: milli ? amp * 1000 : amp, unit: milli ? "mA" : "A", primary: true }], {
    notes: ["Normal, azul oscuro: 500 mA. Tabla de colores de fusible de cuchilla, Electrical Technology."],
  })
}
