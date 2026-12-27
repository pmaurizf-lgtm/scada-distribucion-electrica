import { parseEquation } from "../calc/formulaParse"
import type { MathNode } from "./currentFormulas"
import {
  COORD_BOOK,
  INSULATED_BOOK,
  MINERAL_BOOK,
  SIZING_BOOK,
  type FlowNode,
  type FormulaBook,
  type LegendItem,
} from "./screenFormulas"

export type SheetFormula = {
  id: string
  text: string
  lhs: MathNode
  rel: string
  math: MathNode
  needs?: string[]
  system?: string
  eval?: boolean
  resultLabel?: string
  resultUnit?: string
}

export type SheetGroup = {
  id: string
  label: string
  short: string
  formulas: SheetFormula[]
  notes?: string[]
  legend?: LegendItem[]
  flow?: FlowNode[]
}

export type SheetBook = {
  tabs?: { id: string; label: string; short: string }[]
  groups: SheetGroup[]
}

function formula(id: string, text: string, extra: Partial<SheetFormula> = {}): SheetFormula {
  const parsed = parseEquation(text)
  if (!parsed) throw new Error(`No se pudo leer la fórmula citada: ${text}`)
  return { id, text, lhs: parsed.lhs, rel: parsed.rel, math: parsed.rhs, ...extra }
}

function group(id: string, label: string, short: string, lines: string[], extra: Partial<SheetGroup> = {}, formulaExtra: Partial<SheetFormula> = {}): SheetGroup {
  return {
    id,
    label,
    short,
    formulas: lines.map((text, index) => formula(`${id}-${index}`, text, { system: id === "dc" || id === "1" || id === "2" || id === "3" ? id : undefined, ...formulaExtra })),
    ...extra,
  }
}

function bookOf(groups: SheetGroup[]): SheetBook {
  const tabs = groups.map((item) => ({ id: item.id, label: item.label, short: item.short }))
  return { tabs: tabs.length > 1 ? tabs : undefined, groups }
}

function citedLine(card: string): string | null {
  if (parseEquation(card)) return card
  const cut = card.indexOf(":")
  if (cut < 0) return null
  const rest = card.slice(cut + 1).trim()
  return parseEquation(rest) ? rest : null
}

function formulasInNote(note: string): string[] {
  const found: string[] = []
  const pattern = /(?:Ib|I) = [^,]+/g
  for (const match of note.match(pattern) ?? []) {
    const text = match.trim()
    if (parseEquation(text)) found.push(text)
  }
  return found
}

function proseNote(note: string): string | null {
  let text = note
  for (const formula of formulasInNote(note)) text = text.replace(formula, "").replace("Bifásica: ,", "").replace("Bifásica:", "")
  text = text.replace(/\s+/g, " ").replace(/^[,.\s]+/, "").replace(/^sin √3/, "Bifásica, sin √3").trim()
  return text || null
}

function fromBook(book: FormulaBook): SheetBook {
  const tabs = book.tabs?.map((tab) => ({ id: tab.id, label: tab.label, short: tab.label }))
  return {
    tabs,
    groups: Object.entries(book.pages).map(([id, page]) => {
      const extracted = page.note ? formulasInNote(page.note) : []
      const note = page.note ? proseNote(page.note) : null
      return group(
        id,
        book.tabs?.find((tab) => tab.id === id)?.label ?? "Fórmulas",
        book.tabs?.find((tab) => tab.id === id)?.label ?? "Fórmulas",
        [...new Set([...page.cards.map(citedLine).filter((card): card is string => card != null), ...extracted])],
        {
          notes: [...page.cards.filter((card) => citedLine(card) == null), ...(note ? [note] : [])],
          legend: page.legend,
          flow: page.flow,
        },
      )
    }),
  }
}

const IB_LEGEND = [
  { symbol: "Ib", text: "Corriente de empleo (A)" },
  { symbol: "Fc", text: "Factor de simultaneidad" },
  { symbol: "Ku", text: "Factor de utilización" },
  { symbol: "n", text: "Cantidad" },
  { symbol: "I", text: "Intensidad de carga (A)" },
  { symbol: "S", text: "Potencia aparente (VA)" },
  { symbol: "P", text: "Potencia activa (W)" },
  { symbol: "Q", text: "Potencia reactiva (var)" },
  { symbol: "U0", text: "Tensión [L-N] (V)" },
  { symbol: "U", text: "Tensión [L-L] (V)" },
  { symbol: "cos φ", text: "Factor de potencia" },
  { symbol: "η", text: "Eficiencia" },
]

const VOLTAGE_DC = ["U = P / I", "U = R × I", "U = √(P × R)"]
const VOLTAGE_1 = [
  "U0 = P / (I × cos φ)",
  "U0 = Z × I",
  "U0 = (R × I) / cos φ",
  "U0 = √((P × Z) / cos φ)",
  "U0 = √((P × R) / cos φ)",
  "U0 = S / I",
  "U0 = √(S × Z)",
  "U0 = √((S × R) / cos φ)",
  "U0 = Q / (I × sin φ)",
  "U0 = √((Q × Z) / sin φ)",
  "U0 = √((Q × R) / (sin φ × cos φ))",
]
const VOLTAGE_3 = [
  "U = P / (√3 × I × cos φ)",
  "U = Z × I",
  "U = (R × I) / cos φ",
  "U = √((P × Z) / (√3 × cos φ))",
  "U = √((P × R) / (√3 × cos² φ))",
  "U = S / (√3 × I)",
  "U = √((S × Z) / √3)",
  "U = √((S × R) / (√3 × cos φ))",
  "U = Q / (√3 × I × sin φ)",
  "U = √((Q × Z) / (√3 × sin φ))",
  "U = √((Q × R) / (√3 × sin φ × cos φ))",
]

const RES_DC = ["R = U / I", "R = P / I²", "R = U² / P"]
const RES_1 = [
  "R = (U0 × cos φ) / I",
  "R = P / I²",
  "R = (U0² × cos² φ) / P",
  "R = (S × cos φ) / I²",
  "R = (U0² × cos φ) / S",
  "R = (Q × cos φ) / (I² × sin φ)",
  "R = (U0² × sin φ × cos φ) / Q",
  "R = Z × cos φ",
]
const RES_3_APP = ["R = (U / (√3 × I)) × cos φ"]
const RES_3 = [
  "R = (U × cos φ) / I",
  "R = P / (√3 × I²)",
  "R = (√3 × U² × cos² φ) / P",
  "R = (S × cos φ) / (√3 × I²)",
  "R = (√3 × U² × cos φ) / S",
  "R = (Q × cos φ) / (√3 × I² × sin φ)",
  "R = (√3 × U² × sin φ × cos φ) / Q",
  "R = Z × cos φ",
]

const Z_1 = [
  "Z = U0 / I",
  "Z = P / (I² × cos φ)",
  "Z = (U0² × cos φ) / P",
  "Z = S / I²",
  "Z = U0² / S",
  "Z = Q / (I² × sin φ)",
  "Z = (U0² × sin φ) / Q",
  "Z = R / cos φ",
]
const Z_3_APP = ["Z = U / (√3 × I)"]
const Z_3 = [
  "Z = U / I",
  "Z = P / (√3 × I² × cos φ)",
  "Z = (√3 × U² × cos φ) / P",
  "Z = S / (√3 × I²)",
  "Z = (√3 × U²) / S",
  "Z = Q / (√3 × I² × sin φ)",
  "Z = (√3 × U² × sin φ) / Q",
  "Z = R / cos φ",
]

const P_DC = ["P = U × I", "P = R × I²", "P = U² / R"]
const P_1 = [
  "P = U0 × I × cos φ",
  "P = Z × I² × cos φ",
  "P = R × I²",
  "P = (U0² × cos φ) / Z",
  "P = (U0² × cos² φ) / R",
  "P = S × cos φ",
  "P = Q / tan φ",
  "P = √(S² − Q²)",
]
const P_3 = [
  "P = √3 × U × I × cos φ",
  "P = √3 × Z × I² × cos φ",
  "P = √3 × R × I²",
  "P = (√3 × U² × cos φ) / Z",
  "P = (√3 × U² × cos² φ) / R",
  "P = S × cos φ",
  "P = Q / tan φ",
  "P = √(S² − Q²)",
]

const Q_1 = [
  "Q = U0 × I × sin φ",
  "Q = P × tan φ",
  "Q = S × sin φ",
  "Q = √(S² − P²)",
  "Q = I² × Z × sin φ",
  "Q = (I² × R × sin φ) / cos φ",
  "Q = (U0² × sin φ) / Z",
  "Q = (U0² × sin φ × cos φ) / R",
]
const Q_3 = [
  "Q = √3 × U × I × sin φ",
  "Q = P × tan φ",
  "Q = S × sin φ",
  "Q = √(S² − P²)",
  "Q = √3 × I² × Z × sin φ",
  "Q = (√3 × I² × R × sin φ) / cos φ",
  "Q = (√3 × U² × sin φ) / Z",
  "Q = (√3 × U² × sin φ × cos φ) / R",
]

const S_1 = [
  "S = U0 × I",
  "S = P / cos φ",
  "S = Q / sin φ",
  "S = √(P² + Q²)",
  "S = I² × Z",
  "S = (I² × R) / cos φ",
  "S = U0² / Z",
  "S = (U0² × cos φ) / R",
]
const S_3 = [
  "S = √3 × U × I",
  "S = P / cos φ",
  "S = Q / sin φ",
  "S = √(P² + Q²)",
  "S = √3 × I² × Z",
  "S = (√3 × I² × R) / cos φ",
  "S = (√3 × U²) / Z",
  "S = (√3 × U² × cos φ) / R",
]

const PF_1 = [
  "cos φ = P / (U0 × I)",
  "cos φ = (P × Z) / U0²",
  "cos φ = P / (I² × Z)",
  "cos φ = P / S",
  "cos φ = R / Z",
  "sin φ = Q / S",
  "sin φ = Q / (U0 × I)",
  "tan φ = Q / P",
]
const PF_3 = [
  "cos φ = P / (√3 × U × I)",
  "cos φ = (P × Z) / (√3 × U²)",
  "cos φ = P / (√3 × I² × Z)",
  "cos φ = P / S",
  "cos φ = R / Z",
  "sin φ = Q / S",
  "sin φ = Q / (√3 × U × I)",
  "tan φ = Q / P",
]

const EVAL = { eval: true }

function quantity(label: string, unit: string, dc: string[] | null, mono: string[], tri: string[], triFirst: string[] = []): SheetBook {
  const extra = { ...EVAL, resultLabel: label, resultUnit: unit }
  const groups: SheetGroup[] = []
  if (dc) groups.push(group("dc", "Continua", "Continua", dc, {}, extra))
  groups.push(group("1", "Alterna monofásica", "Monofásica", mono, {}, extra))
  groups.push(group("2", "Alterna bifásica", "Bifásica", mono.map((line) => line.replace(/U0/g, "U")), {}, extra))
  groups.push(group("3", "Alterna trifásica", "Trifásica", [...triFirst, ...tri], {}, extra))
  return bookOf(groups)
}

const BOOKS: Record<string, SheetBook> = {
  sizing: fromBook(SIZING_BOOK),
  coord: fromBook(COORD_BOOK),
  insulated: fromBook(INSULATED_BOOK),
  mineral: fromBook(MINERAL_BOOK),
  drop: bookOf([
    group("dc", "Continua", "Continua", ["ΔU = 2 × I × R × L", "I = P / U"], { notes: ["k = 2 en continua, monofásica y bifásica."] }, { needs: ["u", "p", "section", "l"] }),
    group("1", "Alterna monofásica", "Monofásica", ["ΔU = 2 × I × (R × cos φ + X × sin φ) × L", "I = P / (U × cos φ)"], { notes: ["En cobre, R es la resistencia máxima IEC 60228 clase 5, corregida a la temperatura de funcionamiento. X = 0 si no hay reactancia citada."] }, { needs: ["u", "p", "cos", "section", "l"] }),
    group("2", "Alterna bifásica", "Bifásica", ["ΔU = 2 × I × (R × cos φ + X × sin φ) × L", "I = P / (U × cos φ)"], {}, { needs: ["u", "p", "cos", "section", "l"] }),
    group("3", "Alterna trifásica", "Trifásica", ["ΔU = √3 × I × (R × cos φ + X × sin φ) × L", "I = P / (√3 × U × cos φ)"], { notes: ["k = √3 en trifásica."] }, { needs: ["u", "p", "cos", "section", "l"] }),
  ]),
  voltage: quantity("Tensión", "V", VOLTAGE_DC, VOLTAGE_1, VOLTAGE_3),
  active: quantity("Potencia activa", "W", P_DC, P_1, P_3),
  apparent: quantity("Potencia aparente", "VA", ["S = U × I"], S_1, S_3),
  reactive: quantity("Potencia reactiva", "var", ["Q = 0"], Q_1, Q_3),
  pf: quantity("Factor de potencia", "", null, PF_1, PF_3),
  resistance: quantity("Resistencia", "Ω", RES_DC, RES_1, RES_3, RES_3_APP),
  impedance: quantity("Impedancia", "Ω", null, Z_1, Z_3, Z_3_APP),
  lmax: bookOf([
    group("dc", "Continua", "Continua", ["Lmax = ΔU / (2 × I × R)", "I = P / U"], { notes: ["k = 2 en continua, monofásica y bifásica."] }, { needs: ["u", "p", "section", "drop"] }),
    group("1", "Alterna monofásica", "Monofásica", ["Lmax = ΔU / (2 × I × (R × cos φ + X × sin φ))", "I = P / (U × cos φ)"], {}, { needs: ["u", "p", "cos", "section", "drop"] }),
    group("2", "Alterna bifásica", "Bifásica", ["Lmax = ΔU / (2 × I × (R × cos φ + X × sin φ))", "I = P / (U × cos φ)"], {}, { needs: ["u", "p", "cos", "section", "drop"] }),
    group("3", "Alterna trifásica", "Trifásica", ["Lmax = ΔU / (√3 × I × (R × cos φ + X × sin φ))", "I = P / (√3 × U × cos φ)"], {}, { needs: ["u", "p", "cos", "section", "drop"] }),
  ]),
  lisc: bookOf([
    group("ll", "Fase-fase y monofásico", "L–L", ["Lmax = (0.8 × U × SL) / (1.5 × ρ × 2 × Im)"], { notes: ["La tabla de reducción por reactancia no se copia."] }),
    group("ln", "Fase-neutro", "L–N", ["Lmax = (0.8 × U0 × SL) / (1.5 × ρ × (SL/SN + 1) × Im)"]),
  ]),
  bus: bookOf([group("main", "Barras", "Barras", ["I = 24.9 × S^0.5 × p^0.39 × θ^0.61 / √[1 + α (θ + 25) ρ] × 1 / √(Rac/Rdc) × 1 / √[1 − 0.015 (θ + 25) / 10]"])]),
  tray: bookOf([group("main", "Llenado", "Llenado", [], { notes: ["Área de cables ≤ área del tubo × porcentaje de llenado (NEC Chapter 9, tablas 1, 4 y 5).", "IEC, CEI y CEC no calculan: no hay tabla citada."] })]),
  devices: bookOf([
    group("main", "Dispositivos", "Dispositivos", [
      "Ib ≤ In ≤ Iz",
      "Ib ≤ I2 ≤ 0.906 Iz",
      "If = 1.6 In",
      "If ≤ 1.45 Iz",
      "Inon-cont + 1.25 Icont ≤ In ≤ Iz",
      "Inon-cont + Icont ≤ In ≤ Iz",
      "Inon-cont + (100/80) Icont ≤ In ≤ Iz",
      "Inon-cont + (100/70) Icont ≤ Iz",
      "Inon-cont + (100/85) Icont ≤ Iz",
    ]),
  ]),
  scable: bookOf([group("main", "Cortocircuito", "Cortocircuito", ["(I²t) ≤ K²S²", "Smin = (I × √t) / K"], {}, { eval: true, resultLabel: "Smin", resultUnit: "mm²" })]),
  k2s2: bookOf([group("main", "Energía específica", "K²S²", ["E = K² S²"], { notes: ["Las tablas de K de IEC y CEI no se copian."] }, { eval: true, resultLabel: "Energía específica", resultUnit: "A²s" })]),
  ib: bookOf([
    group("1", "Alterna monofásica", "Monofásica", ["I = P / (U0 × cos φ × η)", "I = S / U0"], { legend: IB_LEGEND }, { eval: true, resultLabel: "Corriente", resultUnit: "A" }),
    group("2", "Alterna bifásica", "Bifásica", ["I = P / (U × cos φ × η)", "I = S / U"], { legend: IB_LEGEND }, { eval: true, resultLabel: "Corriente", resultUnit: "A" }),
    group("3", "Alterna trifásica", "Trifásica", ["I = P / (√3 × U × cos φ × η)", "I = S / (√3 × U)"], { legend: IB_LEGEND }, { eval: true, resultLabel: "Corriente", resultUnit: "A" }),
    group("sum", "Suma de cargas", "Suma", ["Ib = Fc × Σ (Ku × n × I)", "S = √(P² + Q²)"], { legend: IB_LEGEND }),
  ]),
  reactance: bookOf([
    group("main", "Reactancia", "Reactancia", ["XL = ω × L", "f = XL / (2 × π × L)", "L = XL / ω", "XC = 1 / (ω × C)", "f = 1 / (2 × π × C × XC)", "C = 1 / (ω × XC)", "ω = 2 × π × f"]),
  ]),
  zrx: bookOf([group("main", "Impedancia", "Impedancia", ["Z = √(R² + X²)", "Z = √(R² + |XL − XC|²)", "Z = (R × X) / √(R² + X²)"])]),
  pfc: bookOf([
    group("main", "Corrección", "Corrección", ["Qc = P (tan φ − tan φdes)", "Qc = Qr / (2 × π × f × U²)", "Qc = Qr / (2 × π × f × U² × 3)"], {
      notes: ["La pantalla de corrección calcula Qc = P (tan φ − tan φdes) y el condensador C. La nota escribe Qc también para el condensador en faradios."],
    }),
  ]),
  trqc: bookOf([group("main", "Transformador", "Transformador", ["Q = (S × I0) / 100"], {}, { eval: true, resultLabel: "Q", resultUnit: "kvar" })]),
  capu: bookOf([group("main", "Condensador", "Condensador", ["Qf = Qc (Uin / Uc)² × fin / fc", "Qc = Qf (Uc / Uin)² × fc / fin"])]),
  earth: bookOf([
    group("main", "Tierra", "Tierra", [
      "Re = ρ / L",
      "Re = 2 ρ / L",
      "Re = 0.8 ρ / P",
      "Re = 0.366 (ρ / L) log10 (3L / d)",
      "Re = 2 ρ / P",
      "Re = ρ / (4 r)",
      "r = √(a × b / π)",
      "Re ≤ UL / Idn",
    ]),
  ]),
  scp: bookOf([
    group("main", "Cortocircuito", "Cortocircuito", [
      "Isc = (c × U) / (√3 × √[(RQ + RL)² + (XQ + XL)²])",
      "Isc = (c × U) / (2 × √[(RQ + RL)² + (XQ + XL)²])",
      "Isc = (c × U0) / √[(RQ + RL + RN)² + (XQ + XL + XN)²]",
      "ZQ = (c × U) / (√3 × IscQ)",
      "ZQ = (c × U0) / IscQ",
      "RQ = ZQ × cos φsc",
      "XQ = ZQ × sin φsc",
    ], { notes: ["c = 1.1"] }),
  ]),
  sct: bookOf([
    group("main", "Subestación", "Subestación", [
      "Ik3F = (c × U2n) / (√3 × ZTk)",
      "ZTk = √(RTk² + XTk²)",
      "RTk = (Rknet + RCableMV) × (U2n / U1n)² + RTr + RCableLV",
      "XTk = (Xknet + XCableMV) × (U2n / U1n)² + XTr + XCableLV",
    ], { notes: ["c = 1.1"] }),
  ]),
  scmin: bookOf([
    group("ll", "Fase-fase", "L–L", ["Isc = (0.8 × U × SL) / (1.5 × ρ × 2 × L)"]),
    group("ln", "Fase-neutro", "L–N", ["Isc = (0.8 × U0 × SL) / (1.5 × ρ × (SL/SN + 1) × L)"]),
  ]),
  rxz: bookOf([group("main", "Cable", "Cable", ["R = ρ × len / S", "Rt = R20 × [1 + α (t − 20)]", "X = 2 × π × f × L", "Z = √(R² + X²)"])]),
  cabletemp: bookOf([group("main", "Temperatura", "Temperatura", ["Δθc = Δθz (Ic / Iz)²", "θc = θamb + Δθc"])]),
  loss: bookOf([group("main", "Pérdidas", "Pérdidas", ["P = I² × R × n"], { notes: ["n = 2 en continua o monofásica; n = 3 en trifásica equilibrada."] })]),
  neut: bookOf([group("main", "Neutro", "Neutro", ["IN = √(IA² + IB² + IC² − IAB − IBC − IAC)", "IAB = IA × IB", "IBC = IB × IC", "IAC = IA × IC"])]),
  dist: bookOf([
    group("dc", "Continua", "Continua", ["ΔU = 2 × I × R × L × (n + 1) / 2"]),
    group("1", "Alterna monofásica", "Monofásica", ["ΔU = 2 × I × (R × cos φ + X × sin φ) × L × (n + 1) / 2"]),
    group("2", "Alterna bifásica", "Bifásica", ["ΔU = 2 × I × (R × cos φ + X × sin φ) × L × (n + 1) / 2"]),
    group("3", "Alterna trifásica", "Trifásica", ["ΔU = √3 × I × (R × cos φ + X × sin φ) × L × (n + 1) / 2"]),
  ]),
  sumr: bookOf([group("main", "Resistencias", "Resistencias", ["Rtotal = R1 + R2 + R3", "Rtotal = 1 / (1/R1 + 1/R2 + 1/R3)"])]),
  sumc: bookOf([group("main", "Condensadores", "Condensadores", ["Ctotal = C1 + C2 + C3", "Ctotal = 1 / (1/C1 + 1/C2 + 1/C3)"])]),
  reson: bookOf([group("main", "Resonancia", "Resonancia", ["f = 1 / (2 × π × √(L × C))"], {}, { eval: true, resultLabel: "Frecuencia de resonancia", resultUnit: "Hz" })]),
  vdiv: bookOf([
    group("main", "Divisor", "Divisor", ["Vout = (Vin × R2) / (R1 + R2)", "Vin = Vout × (R1 + R2) / R2", "R1 = (Vin × R2) / Vout − R2", "R2 = (Vout × R1) / (Vin − Vout)"]),
  ]),
  idiv: bookOf([
    group("main", "Divisor", "Divisor", [
      "I1 = (R2 × I) / (R1 + R2)",
      "I2 = (R1 × I) / (R1 + R2)",
      "R1 = (I2 × R2) / (I − I2)",
      "R2 = (I1 × R1) / (I − I1)",
      "I = I1 × (R1 + R2) / R2",
      "I = I2 × (R1 + R2) / R1",
    ]),
  ]),
  zener: bookOf([group("main", "Zener", "Zener", ["R = (Uin − Uz) / A", "Uin = A × R + Uz", "Uz = Uin − A × R", "A = (Uin − Uz) / R"])]),
  rdrop: bookOf([group("main", "Caída", "Caída", ["R = (Uin − Uout) / A"], {}, { eval: true, resultLabel: "Resistencia", resultUnit: "Ω" })]),
  led: bookOf([group("main", "LED", "LED", ["R = (Uin − Uled) / A"])]),
  batt: bookOf([group("main", "Batería", "Batería", ["t = H × (C / (I × H))^k"], { notes: ["H = 20 h ; k entre 1 y 1,5"] })]),
  xfmr: bookOf([group("main", "Transformador", "Transformador", ["Up / Us = Np / Ns", "Up = (Us × Np) / Ns", "Us = (Up × Ns) / Np", "Np = (Up × Ns) / Us", "Ns = (Np × Us) / Up"])]),
  ant: bookOf([group("main", "Antena", "Antena", ["λ = (k × c) / f"], { notes: ["c = 299792.458 km/s ; f en kHz"] })]),
  sensor: bookOf([
    group("main", "Sensores", "Sensores", ["R = R0 (1 + At + Bt² + C(t − 100) t³)", "R = R0 (1 + At + Bt² + Ct⁴ + Dt⁶)", "R = R0 (1 + At + Bt(t + 6.7) + Ct³)", "R = R0 e^(β (1/tk − 1/tref))"], {
      notes: ["Termopar: E = Σ ci (t)^i. Los ci no están transcritos."],
    }),
  ]),
  analog: bookOf([group("main", "Analógico", "Analógico", ["Salida = Smin + (Valor − Emin) × (Smax − Smin) / (Emax − Emin)"])]),
  joule: bookOf([group("main", "Joule", "Joule", ["P = R × I²", "Ep = R × I² × t"], {}, { eval: true, resultLabel: "Potencia", resultUnit: "W" })]),
  spd: bookOf([group("main", "Rayos", "Rayos", ["CRL = fenv / (Lp × Ng)", "Lp = 2 LPAL + LPCL + 0.4 LPAH + 0.2 LPCH", "CRL ≥ 1000"], { notes: ["CRL ≥ 1000 = SPD no requerido", "CRL < 1000 = SPD requerido"] })]),
  emerg: bookOf([group("main", "Emergencia", "Emergencia", ["Ib = n × P / (U × cos φ)", "Ib ≤ 0.6 In"])]),
  mi: bookOf([
    group("1", "Alterna monofásica", "Monofásica", ["I = P / (U0 × cos φ × η)", "I = S / U0"], {}, { eval: true, resultLabel: "Corriente", resultUnit: "A" }),
    group("2", "Alterna bifásica", "Bifásica", ["I = P / (U × cos φ × η)", "I = S / U"], {}, { eval: true, resultLabel: "Corriente", resultUnit: "A" }),
    group("3", "Alterna trifásica", "Trifásica", ["I = P / (√3 × U × cos φ × η)", "I = S / (√3 × U)"], {}, { eval: true, resultLabel: "Corriente", resultUnit: "A" }),
  ]),
  mp: bookOf([
    group("dc", "Continua", "Continua", ["P = η × U × I"]),
    group("1", "Alterna monofásica", "Monofásica", ["P = η × U × I × cos φ"]),
    group("2", "Alterna bifásica", "Bifásica", ["P = η × U × I × cos φ"]),
    group("3", "Alterna trifásica", "Trifásica", ["P = η × √3 × U × I × cos φ"]),
  ]),
  mu: bookOf([
    group("1", "Alterna monofásica", "Monofásica", ["U = P / (I × cos φ × η)"]),
    group("2", "Alterna bifásica", "Bifásica", ["U = P / (I × cos φ × η)"]),
    group("3", "Alterna trifásica", "Trifásica", ["U = P / (√3 × I × cos φ × η)"]),
  ]),
  mpf: bookOf([
    group("1", "Alterna monofásica", "Monofásica", ["cos φ = P / (U × I × η)"]),
    group("2", "Alterna bifásica", "Bifásica", ["cos φ = P / (U × I × η)"]),
    group("3", "Alterna trifásica", "Trifásica", ["cos φ = P / (√3 × U × I × η)"]),
  ]),
  meta: bookOf([
    group("dc", "Continua", "Continua", ["η = P / (U × I)"], {}, { eval: true, resultLabel: "Rendimiento", resultUnit: "%" }),
    group("1", "Alterna monofásica", "Monofásica", ["η = P / (U0 × I × cos φ)"], {}, { eval: true, resultLabel: "Rendimiento", resultUnit: "%" }),
    group("2", "Alterna bifásica", "Bifásica", ["η = P / (U × I × cos φ)"], {}, { eval: true, resultLabel: "Rendimiento", resultUnit: "%" }),
    group("3", "Alterna trifásica", "Trifásica", ["η = P / (√3 × U × I × cos φ)"], {}, { eval: true, resultLabel: "Rendimiento", resultUnit: "%" }),
  ]),
  m31: bookOf([group("main", "Motor", "Motor", ["C = P / (2 × π × f × U0²) × 10⁶"], {}, { eval: true, resultLabel: "Condensador", resultUnit: "µF" })]),
  mrun: bookOf([group("main", "Marcha", "Marcha", ["C = P / (4 × π × η × f × U0²) × 10⁶"], {}, { eval: true, resultLabel: "Condensador de marcha", resultUnit: "µF" })]),
  mspd: bookOf([group("main", "Velocidad", "Velocidad", ["Ns = 60 f / p", "Nr = 60 f (1 − s) / p"])]),
  mslip: bookOf([group("main", "Deslizamiento", "Deslizamiento", ["S% = (Ns − Nr) / Ns × 100", "SRPM = Ns − Nr"])]),
  mtq: bookOf([group("main", "Par", "Par", ["NM = (60 × P) / (2 × π × RPM)", "P = (NM × 2 × π × RPM) / 60"])]),
  yd: bookOf([
    group("dy", "Triángulo a estrella", "Δ → Y", [
      "Ra = (Rab × Rac) / (Rab + Rbc + Rac)",
      "Rb = (Rab × Rbc) / (Rab + Rbc + Rac)",
      "Rc = (Rbc × Rac) / (Rab + Rbc + Rac)",
    ]),
    group("yd", "Estrella a triángulo", "Y → Δ", [
      "Rab = (Ra × Rb + Rb × Rc + Ra × Rc) / Rc",
      "Rbc = (Ra × Rb + Rb × Rc + Ra × Rc) / Ra",
      "Rac = (Ra × Rb + Rb × Rc + Ra × Rc) / Rb",
    ]),
  ]),
  csec: bookOf([group("main", "Sección", "Sección", ["d = 0.127 × 92^((36 − n) / 39)", "A = (π / 4) × d²", "dn = √(4A / π)", "n = −39 × log92 (dn / 0.127) + 36"])]),
  crms: bookOf([group("main", "Eficaz", "Eficaz", ["Upp = 2 Up", "URMS = Up / √2"])]),
  ctrig: bookOf([
    group("main", "Trigonometría", "Trigonometría", [
      "sin α = sin α",
      "sin α = √(1 − cos² α)",
      "sin α = tg α / √(1 + tg² α)",
      "sin α = 1 / √(1 + cotg² α)",
      "cos α = √(1 − sin² α)",
      "cos α = cos α",
      "cos α = 1 / √(1 + tg² α)",
      "cos α = cotg α / √(1 + cotg² α)",
      "tg α = sin α / √(1 − sin² α)",
      "tg α = √(1 − cos² α) / cos α",
      "tg α = tg α",
      "tg α = 1 / cotg α",
      "cotg α = √(1 − sin² α) / sin α",
      "cotg α = cos α / √(1 − cos² α)",
      "cotg α = 1 / tg α",
      "cotg α = cotg α",
    ]),
  ]),
  ctemp: bookOf([group("main", "Temperatura", "Temperatura", ["C = (F − 32) / 1.8", "C = K − 273.15", "F = C × 1.8 + 32", "K = C + 273.15"])]),
  cah: bookOf([group("main", "Ah", "Ah", ["E = (C × U) / 1000", "C = (E × 1000) / U"])]),
  cvar: bookOf([group("main", "var", "var", ["Qc = Qr / (2 × π × f × U²)", "Qr = Qc × 2 × π × f × U²"])]),
  crpm: bookOf([group("main", "RPM", "RPM", ["RPM = (60 α) / (2π)", "ω = (RPM / 60) × 2π", "ω = mps / r", "mps = r × ω"])]),
  cang: bookOf([group("main", "Angular", "Angular", ["ω = 2 × π × f", "f = ω / (2 × π)"])]),
  cdeg: bookOf([group("main", "Ángulo", "Ángulo", ["rad = (deg × π) / 180", "deg = (rad × 180) / π", "grad = (deg × 200) / 180"])]),
}

export const NO_CITED_FORMULA = [
  "rcode",
  "rvalue",
  "smd",
  "ccode",
  "lcode",
  "fuses",
  "mnec",
  "cpow",
  "clen",
  "cene",
  "cpre",
  "cgau",
  "ctor",
  "cbyt",
  "cvolt",
  "camp",
  "cres",
]

export function sheetBook(id: string): SheetBook | null {
  return BOOKS[id] ?? null
}

export function formulasOfSheet(id: string, groupId?: string): SheetFormula[] {
  const book = sheetBook(id)
  if (!book) return []
  if (!groupId) return book.groups[0]?.formulas ?? []
  return book.groups.find((item) => item.id === groupId)?.formulas ?? []
}

export function formulaOfSheet(id: string, formulaId: string): SheetFormula | undefined {
  return sheetBook(id)?.groups.flatMap((item) => item.formulas).find((item) => item.id === formulaId)
}
