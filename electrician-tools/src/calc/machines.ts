import { done, invalid, type Line, type Outcome } from "./outcome"
import { parseNum, type Values } from "./parse"
import { powerK, take } from "./take"

export function solveTransformer(v: Values): Outcome {
  const mode = v.mode || "ratio"
  if (mode === "ratio") {
    const formula = "U1 / U2 = N1 / N2 = I2 / I1"
    const u1 = parseNum(v.u1)
    const u2 = parseNum(v.u2)
    if (u1 == null || u2 == null) return missingRatio(formula)
    return ratioFromVoltages(v, formula, u1, u2)
  }
  const formula = "I = S / (k · U) ;  k = 1 o √3"
  const got = take(v, [
    { id: "s", label: "potencia aparente", kind: "pos" },
    { id: "u1", label: "tensión primaria", kind: "pos" },
    { id: "u2", label: "tensión secundaria", kind: "pos" },
  ], formula)
  if (!got.ok) return got.outcome
  const k = powerK(v.system)
  const i1 = (got.n.s * 1000) / (k * got.n.u1)
  const i2 = (got.n.s * 1000) / (k * got.n.u2)
  return done(formula, [
    { label: "Intensidad primaria", value: i1, unit: "A", primary: true },
    { label: "Intensidad secundaria", value: i2, unit: "A", primary: true },
    { label: "Relación U1/U2", value: got.n.u1 / got.n.u2, unit: "" },
  ], { notes: ["S en kVA. Se desprecia la corriente de vacío y las pérdidas."] })
}

function missingRatio(formula: string): Outcome {
  return {
    status: "missing",
    message: "Faltan datos: tensión primaria y tensión secundaria.",
    formula,
    warnings: [],
    notes: [],
    badges: [],
    lines: [],
  }
}

function ratioFromVoltages(v: Values, formula: string, u1: number, u2: number): Outcome {
  if (!(u1 > 0) || !(u2 > 0)) return invalid("Las tensiones tienen que ser mayores que cero.", formula)
  const a = u1 / u2
  const lines: Line[] = [{ label: "Relación U1/U2", value: a, unit: "", primary: true }]
  const warnings: string[] = []
  const n1 = parseNum(v.n1)
  const n2 = parseNum(v.n2)
  if (v.n1?.trim() && n1 == null) return invalid("Las espiras primarias no son un número.", formula)
  if (v.n2?.trim() && n2 == null) return invalid("Las espiras secundarias no son un número.", formula)
  if (n1 != null && !(n1 > 0)) return invalid("Las espiras primarias tienen que ser mayores que cero.", formula)
  if (n2 != null && !(n2 > 0)) return invalid("Las espiras secundarias tienen que ser mayores que cero.", formula)
  if (n1 != null) lines.push({ label: "Espiras secundarias", value: n1 / a, unit: "espiras" })
  if (n2 != null && n1 == null) lines.push({ label: "Espiras primarias", value: n2 * a, unit: "espiras" })
  if (n1 != null && n2 != null) {
    const fromTurns = n1 / n2
    if (Math.abs(fromTurns - a) / a > 0.02) warnings.push("La relación de espiras no coincide con la de tensiones (más de un 2 %).")
  }
  const i1 = parseNum(v.i1)
  if (v.i1?.trim()) {
    if (i1 == null || !(i1 > 0)) return invalid("La intensidad primaria tiene que ser mayor que cero.", formula)
    lines.push({ label: "Intensidad secundaria", value: i1 * a, unit: "A" })
  }
  return done(formula, lines, {
    warnings,
    notes: ["Transformador ideal: la intensidad secundaria es la primaria multiplicada por U1/U2."],
  })
}

export function solveMotorElectric(v: Values): Outcome {
  const mode = v.mode || "i"
  const kNote = v.system === "1" ? "Monofásico: k = 1." : "Trifásico: k = √3."
  const k = powerK(v.system)
  if (mode === "i") {
    const formula = "I = P / (k · U · η · cos φ)"
    const got = take(v, [
      { id: "p", label: "potencia útil", kind: "pos" },
      { id: "u", label: "tensión", kind: "pos" },
      { id: "eta", label: "rendimiento", kind: "factor" },
      { id: "cos", label: "cos φ", kind: "factor" },
    ], formula)
    if (!got.ok) return got.outcome
    const i = got.n.p / (k * got.n.u * got.n.eta * got.n.cos)
    return done(formula, [{ label: "Intensidad", value: i, unit: "A", primary: true }], {
      notes: ["P en vatios (potencia mecánica de salida).", kNote],
    })
  }
  if (mode === "p") {
    const formula = "P = k · U · I · η · cos φ"
    const got = take(v, [
      { id: "i", label: "intensidad", kind: "pos" },
      { id: "u", label: "tensión", kind: "pos" },
      { id: "eta", label: "rendimiento", kind: "factor" },
      { id: "cos", label: "cos φ", kind: "factor" },
    ], formula)
    if (!got.ok) return got.outcome
    const p = k * got.n.u * got.n.i * got.n.eta * got.n.cos
    return done(formula, [
      { label: "Potencia útil", value: p, unit: "W", primary: true },
      { label: "Potencia útil", value: p / 1000, unit: "kW" },
    ], { notes: [kNote] })
  }
  if (mode === "u") {
    const formula = "U = P / (k · I · η · cos φ)"
    const got = take(v, [
      { id: "p", label: "potencia útil", kind: "pos" },
      { id: "i", label: "intensidad", kind: "pos" },
      { id: "eta", label: "rendimiento", kind: "factor" },
      { id: "cos", label: "cos φ", kind: "factor" },
    ], formula)
    if (!got.ok) return got.outcome
    return done(formula, [{ label: "Tensión", value: got.n.p / (k * got.n.i * got.n.eta * got.n.cos), unit: "V", primary: true }], { notes: [kNote] })
  }
  if (mode === "eta") {
    const formula = "η = P / (k · U · I · cos φ)"
    const got = take(v, [
      { id: "p", label: "potencia útil", kind: "pos" },
      { id: "u", label: "tensión", kind: "pos" },
      { id: "i", label: "intensidad", kind: "pos" },
      { id: "cos", label: "cos φ", kind: "factor" },
    ], formula)
    if (!got.ok) return got.outcome
    const eta = got.n.p / (k * got.n.u * got.n.i * got.n.cos)
    const warnings = eta > 1 ? ["El rendimiento sale mayor que 1: revisa potencia, tensión o intensidad."] : []
    return done(formula, [
      { label: "Rendimiento", value: eta, unit: "" , primary: true },
      { label: "Rendimiento", value: eta * 100, unit: "%" },
    ], { warnings, notes: [kNote] })
  }
  const formula = "cos φ = P / (k · U · I · η)"
  const got = take(v, [
    { id: "p", label: "potencia útil", kind: "pos" },
    { id: "u", label: "tensión", kind: "pos" },
    { id: "i", label: "intensidad", kind: "pos" },
    { id: "eta", label: "rendimiento", kind: "factor" },
  ], formula)
  if (!got.ok) return got.outcome
  const cos = got.n.p / (k * got.n.u * got.n.i * got.n.eta)
  const warnings = cos > 1 ? ["El cos φ sale mayor que 1: revisa los datos."] : []
  return done(formula, [{ label: "cos φ", value: cos, unit: "", primary: true }], { warnings, notes: [kNote] })
}

export function solveMotorMech(v: Values): Outcome {
  const formula = "ns = 120 · f / polos ;  s = (ns − n) / ns ;  T = P / ω"
  const got = take(v, [{ id: "f", label: "frecuencia", kind: "pos" }], formula)
  if (!got.ok) return got.outcome
  const poles = Number(v.poles || "4")
  if (![2, 4, 6, 8, 10, 12].includes(poles)) return invalid("Elige un número de polos válido.", formula)
  const ns = (120 * got.n.f) / poles
  const lines: Line[] = [{ label: "Velocidad síncrona", value: ns, unit: "rpm", primary: true }]
  const warnings: string[] = []
  const notes = [
    "El par es P/ω (par en el eje a partir de la potencia y la velocidad). No es el par máximo de catálogo.",
  ]
  let rpm: number | null = null
  if (v.know === "rpm") {
    const speed = take(v, [{ id: "n", label: "velocidad real", kind: "pos" }], formula)
    if (!speed.ok) {
      return { ...speed.outcome, lines, notes }
    }
    if (speed.n.n > ns) warnings.push("La velocidad real no puede superar a la síncrona en un motor de inducción.")
    rpm = speed.n.n
    const slip = (ns - rpm) / ns
    lines.push({ label: "Deslizamiento", value: slip * 100, unit: "%" })
    lines.push({ label: "Velocidad real", value: rpm, unit: "rpm" })
  } else if (v.know === "slip") {
    const slip = take(v, [{ id: "slip", label: "deslizamiento", kind: "nonneg" }], formula)
    if (!slip.ok) return { ...slip.outcome, lines, notes }
    if (slip.n.slip >= 100) return invalid("El deslizamiento tiene que ser menor del 100 %.", formula)
    rpm = ns * (1 - slip.n.slip / 100)
    lines.push({ label: "Velocidad real", value: rpm, unit: "rpm" })
  } else {
    return {
      status: "missing",
      message: "Indica la velocidad real o el deslizamiento.",
      formula,
      warnings: [],
      notes,
      badges: [],
      lines,
    }
  }
  if (v.p?.trim()) {
    const p = take(v, [{ id: "p", label: "potencia", kind: "pos" }], formula)
    if (!p.ok) return p.outcome
    const omega = (2 * Math.PI * (rpm ?? 0)) / 60
    if (omega > 0) lines.push({ label: "Par", value: p.n.p / omega, unit: "N·m", primary: true })
  }
  return done(formula, lines, { warnings, notes })
}
