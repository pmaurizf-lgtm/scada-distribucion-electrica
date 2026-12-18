import { done, invalid, missing, type Line, type Outcome } from "./outcome"
import { parseNum, type Values } from "./parse"
import { phiDeg, powerK, sinFromCos, SQRT3, take } from "./take"

const OHM = "U = I · R"

export function solveOhm(v: Values): Outcome {
  const u = parseNum(v.u)
  const i = parseNum(v.i)
  const r = parseNum(v.r)
  const present = [u, i, r].filter((x) => x != null)
  if (present.length < 2) {
    return missing("Faltan datos: introduce dos magnitudes. La tercera se calcula.", OHM)
  }
  const neg = [
    [u, "La tensión"],
    [i, "La intensidad"],
    [r, "La resistencia"],
  ].find(([n]) => n != null && (n as number) < 0)
  if (neg) return invalid(`${neg[1]} no puede ser negativa.`, OHM)

  if (u != null && i != null && r == null) {
    if (i === 0) return invalid("Con intensidad cero no se puede obtener la resistencia.", OHM)
    return done(OHM, [{ label: "Resistencia", value: u / i, unit: "Ω", primary: true }])
  }
  if (u != null && r != null && i == null) {
    if (r === 0) return invalid("Con resistencia cero la intensidad no está definida.", OHM)
    return done(OHM, [{ label: "Intensidad", value: u / r, unit: "A", primary: true }])
  }
  if (i != null && r != null && u == null) {
    return done(OHM, [{ label: "Tensión", value: i * r, unit: "V", primary: true }])
  }
  const expected = (i as number) * (r as number)
  const err = Math.abs((u as number) - expected)
  const scale = Math.max(Math.abs(u as number), 1)
  if (err / scale <= 0.01) {
    return done(
      OHM,
      [
        { label: "Tensión", value: u as number, unit: "V", primary: true },
        { label: "I · R", value: expected, unit: "V" },
      ],
      { badges: ["Los tres valores cuadran"] },
    )
  }
  return done(
    OHM,
    [
      { label: "U que cuadraría", value: expected, unit: "V", primary: true },
      { label: "U introducida", value: u as number, unit: "V" },
    ],
    { warnings: ["Los tres valores no cumplen la ley de Ohm."] },
  )
}

function powerBundle(s: number, cos: number, formula: string, note: string): Outcome {
  const sin = sinFromCos(cos)
  const p = s * cos
  const q = s * sin
  return done(
    formula,
    [
      { label: "Potencia activa", value: p, unit: "W", primary: true },
      { label: "Potencia activa", value: p / 1000, unit: "kW" },
      { label: "Potencia reactiva", value: q, unit: "var" },
      { label: "Potencia reactiva", value: q / 1000, unit: "kvar" },
      { label: "Potencia aparente", value: s, unit: "VA" },
      { label: "Potencia aparente", value: s / 1000, unit: "kVA" },
      { label: "Ángulo φ", value: phiDeg(cos), unit: "°" },
    ],
    { notes: [note, "Se supone carga inductiva: la potencia reactiva sale positiva."] },
  )
}

export function solvePower1(v: Values): Outcome {
  const mode = v.mode || "pqs"
  if (mode === "pqs") {
    const formula = "S = U · I ;  P = S · cos φ ;  Q = S · sen φ"
    const got = take(v, [
      { id: "u", label: "tensión", kind: "pos" },
      { id: "i", label: "intensidad", kind: "pos" },
      { id: "cos", label: "cos φ", kind: "factor" },
    ], formula)
    if (!got.ok) return got.outcome
    return powerBundle(got.n.u * got.n.i, got.n.cos, formula, "Monofásico: U entre fase y neutro.")
  }
  if (mode === "i") {
    const formula = "I = P / (U · cos φ)"
    const got = take(v, [
      { id: "p", label: "potencia activa", kind: "pos" },
      { id: "u", label: "tensión", kind: "pos" },
      { id: "cos", label: "cos φ", kind: "factor" },
    ], formula)
    if (!got.ok) return got.outcome
    const i = got.n.p / (got.n.u * got.n.cos)
    const s = got.n.u * i
    return done(formula, [
      { label: "Intensidad", value: i, unit: "A", primary: true },
      { label: "Potencia aparente", value: s, unit: "VA" },
      { label: "Potencia reactiva", value: s * sinFromCos(got.n.cos), unit: "var" },
    ], { notes: ["P en vatios. Si la tienes en kW, pásala a W (× 1000)."] })
  }
  if (mode === "u") {
    const formula = "U = P / (I · cos φ)"
    const got = take(v, [
      { id: "p", label: "potencia activa", kind: "pos" },
      { id: "i", label: "intensidad", kind: "pos" },
      { id: "cos", label: "cos φ", kind: "factor" },
    ], formula)
    if (!got.ok) return got.outcome
    const u = got.n.p / (got.n.i * got.n.cos)
    return done(formula, [
      { label: "Tensión", value: u, unit: "V", primary: true },
      { label: "Potencia aparente", value: u * got.n.i, unit: "VA" },
    ])
  }
  const formula = "cos φ = P / S ;  Q = √(S² − P²)"
  const got = take(v, [
    { id: "p", label: "potencia activa", kind: "pos" },
    { id: "s", label: "potencia aparente", kind: "pos" },
  ], formula)
  if (!got.ok) return got.outcome
  if (got.n.p > got.n.s + 1e-6) {
    return invalid("La potencia activa no puede ser mayor que la aparente.", formula)
  }
  const cos = got.n.p / got.n.s
  return done(formula, [
    { label: "cos φ", value: cos, unit: "", primary: true },
    { label: "Ángulo φ", value: phiDeg(cos), unit: "°" },
    { label: "Potencia reactiva", value: Math.sqrt(got.n.s ** 2 - got.n.p ** 2), unit: "var" },
  ])
}

export function solvePower3(v: Values): Outcome {
  const mode = v.mode || "pqs"
  if (mode === "pqs") {
    const formula = "S = √3 · U · I ;  P = S · cos φ ;  Q = S · sen φ"
    const got = take(v, [
      { id: "u", label: "tensión de línea", kind: "pos" },
      { id: "i", label: "intensidad de línea", kind: "pos" },
      { id: "cos", label: "cos φ", kind: "factor" },
    ], formula)
    if (!got.ok) return got.outcome
    return powerBundle(SQRT3 * got.n.u * got.n.i, got.n.cos, formula, "Trifásico: U entre fases e I de línea.")
  }
  if (mode === "i") {
    const formula = "I = P / (√3 · U · cos φ)"
    const got = take(v, [
      { id: "p", label: "potencia activa", kind: "pos" },
      { id: "u", label: "tensión de línea", kind: "pos" },
      { id: "cos", label: "cos φ", kind: "factor" },
    ], formula)
    if (!got.ok) return got.outcome
    const i = got.n.p / (SQRT3 * got.n.u * got.n.cos)
    const s = SQRT3 * got.n.u * i
    return done(formula, [
      { label: "Intensidad de línea", value: i, unit: "A", primary: true },
      { label: "Potencia aparente", value: s / 1000, unit: "kVA" },
      { label: "Potencia reactiva", value: (s * sinFromCos(got.n.cos)) / 1000, unit: "kvar" },
    ], { notes: ["P en vatios."] })
  }
  if (mode === "u") {
    const formula = "U = P / (√3 · I · cos φ)"
    const got = take(v, [
      { id: "p", label: "potencia activa", kind: "pos" },
      { id: "i", label: "intensidad de línea", kind: "pos" },
      { id: "cos", label: "cos φ", kind: "factor" },
    ], formula)
    if (!got.ok) return got.outcome
    const u = got.n.p / (SQRT3 * got.n.i * got.n.cos)
    return done(formula, [{ label: "Tensión de línea", value: u, unit: "V", primary: true }])
  }
  const formula = "cos φ = P / S ;  Q = √(S² − P²)"
  const got = take(v, [
    { id: "p", label: "potencia activa", kind: "pos" },
    { id: "s", label: "potencia aparente", kind: "pos" },
  ], formula)
  if (!got.ok) return got.outcome
  if (got.n.p > got.n.s + 1e-6) {
    return invalid("La potencia activa no puede ser mayor que la aparente.", formula)
  }
  const cos = got.n.p / got.n.s
  return done(formula, [
    { label: "cos φ", value: cos, unit: "", primary: true },
    { label: "Ángulo φ", value: phiDeg(cos), unit: "°" },
    { label: "Potencia reactiva", value: Math.sqrt(got.n.s ** 2 - got.n.p ** 2) / 1000, unit: "kvar" },
  ])
}

export function solveImpedance(v: Values): Outcome {
  const mode = v.mode || "rx"
  if (mode === "rx") {
    const formula = "Z = √(R² + X²) ;  cos φ = R / Z"
    const got = take(v, [
      { id: "r", label: "resistencia", kind: "nonneg" },
      { id: "x", label: "reactancia", kind: "any" },
    ], formula)
    if (!got.ok) return got.outcome
    const z = Math.hypot(got.n.r, got.n.x)
    if (z === 0) return invalid("R y X no pueden ser las dos cero.", formula)
    const phi = (Math.atan2(got.n.x, got.n.r) * 180) / Math.PI
    return done(formula, [
      { label: "Impedancia", value: z, unit: "Ω", primary: true },
      { label: "Ángulo φ", value: phi, unit: "°" },
      { label: "cos φ", value: got.n.r / z, unit: "" },
    ], { notes: ["X positiva = inductiva; X negativa = capacitiva."] })
  }
  const formula = "R = Z · cos φ ;  X = Z · sen φ"
  const got = take(v, [
    { id: "z", label: "impedancia", kind: "pos" },
    { id: "phi", label: "ángulo φ", kind: "any" },
  ], formula)
  if (!got.ok) return got.outcome
  const rad = (got.n.phi * Math.PI) / 180
  return done(formula, [
    { label: "Resistencia", value: got.n.z * Math.cos(rad), unit: "Ω", primary: true },
    { label: "Reactancia", value: got.n.z * Math.sin(rad), unit: "Ω" },
  ])
}

export function solvePf(v: Values): Outcome {
  const mode = v.mode || "ps"
  if (mode === "ps") {
    const formula = "cos φ = P / S"
    const got = take(v, [
      { id: "p", label: "potencia activa", kind: "pos" },
      { id: "s", label: "potencia aparente", kind: "pos" },
    ], formula)
    if (!got.ok) return got.outcome
    if (got.n.p > got.n.s + 1e-9) return invalid("P no puede superar a S.", formula)
    const cos = got.n.p / got.n.s
    return done(formula, [
      { label: "cos φ", value: cos, unit: "", primary: true },
      { label: "φ", value: phiDeg(cos), unit: "°" },
      { label: "tg φ", value: Math.tan((phiDeg(cos) * Math.PI) / 180), unit: "" },
      { label: "Q", value: Math.sqrt(got.n.s ** 2 - got.n.p ** 2), unit: "var" },
    ])
  }
  if (mode === "pq") {
    const formula = "S = √(P² + Q²) ;  cos φ = P / S"
    const got = take(v, [
      { id: "p", label: "potencia activa", kind: "pos" },
      { id: "q", label: "potencia reactiva", kind: "any" },
    ], formula)
    if (!got.ok) return got.outcome
    const s = Math.hypot(got.n.p, got.n.q)
    const cos = got.n.p / s
    return done(formula, [
      { label: "cos φ", value: cos, unit: "", primary: true },
      { label: "Potencia aparente", value: s, unit: "VA" },
      { label: "φ", value: phiDeg(cos), unit: "°" },
    ])
  }
  const formula = "cos φ = P / (k · U · I) ;  k = 1 o √3"
  const got = take(v, [
    { id: "p", label: "potencia activa", kind: "pos" },
    { id: "u", label: "tensión", kind: "pos" },
    { id: "i", label: "intensidad", kind: "pos" },
  ], formula)
  if (!got.ok) return got.outcome
  const s = powerK(v.system) * got.n.u * got.n.i
  if (got.n.p > s + 1e-6) return invalid("P supera a la potencia aparente U·I. Revisa si el circuito es monofásico o trifásico.", formula)
  const cos = got.n.p / s
  return done(formula, [
    { label: "cos φ", value: cos, unit: "", primary: true },
    { label: "Potencia aparente", value: s / 1000, unit: "kVA" },
    { label: "φ", value: phiDeg(cos), unit: "°" },
  ], { notes: [v.system === "1" ? "Monofásico: S = U · I." : "Trifásico: S = √3 · U · I."] })
}

export function solvePfc(v: Values): Outcome {
  const formula = "Qc = P · (tg φ1 − tg φ2)"
  const got = take(v, [
    { id: "p", label: "potencia activa", kind: "pos" },
    { id: "c1", label: "cos φ actual", kind: "factor" },
    { id: "c2", label: "cos φ deseado", kind: "factor" },
    { id: "u", label: "tensión", kind: "pos" },
    { id: "f", label: "frecuencia", kind: "pos" },
  ], formula)
  if (!got.ok) return got.outcome
  const t1 = Math.tan(Math.acos(got.n.c1))
  const t2 = Math.tan(Math.acos(got.n.c2))
  const qc = got.n.p * (t1 - t2)
  if (qc <= 0) {
    return invalid("El cos φ deseado no es mejor que el actual: no hace falta batería de condensadores.", formula)
  }
  const w = 2 * Math.PI * got.n.f
  const lines: Line[] = [
    { label: "Potencia reactiva a compensar", value: qc / 1000, unit: "kvar", primary: true },
  ]
  const notes = ["P en vatios. Carga inductiva. La batería aporta kvar, no cambia P."]
  if (v.system === "1") {
    const cUf = (qc / (w * got.n.u * got.n.u)) * 1e6
    lines.push({ label: "Condensador", value: cUf, unit: "µF" })
    notes.push("Monofásico: el condensador ve la tensión de fase.")
  } else {
    const cDelta = (qc / (3 * w * got.n.u * got.n.u)) * 1e6
    const cStar = (qc / (w * got.n.u * got.n.u)) * 1e6
    lines.push({ label: "C por fase, triángulo", value: cDelta, unit: "µF" })
    lines.push({ label: "C por fase, estrella", value: cStar, unit: "µF" })
    notes.push("En baja tensión lo habitual es conectar la batería en triángulo.")
  }
  return done(formula, lines, { notes })
}

export function solveCapVoltage(v: Values): Outcome {
  const formula = "Q2 = Q1 · (U2 / U1)²"
  const got = take(v, [
    { id: "q1", label: "potencia del condensador", kind: "pos" },
    { id: "u1", label: "tensión nominal", kind: "pos" },
    { id: "u2", label: "tensión real", kind: "pos" },
  ], formula)
  if (!got.ok) return got.outcome
  const q2 = got.n.q1 * (got.n.u2 / got.n.u1) ** 2
  return done(formula, [
    { label: "Potencia a la tensión real", value: q2, unit: "kvar", primary: true },
  ], { notes: ["Q1 y el resultado están en las mismas unidades (kvar si introduces kvar)."] })
}
