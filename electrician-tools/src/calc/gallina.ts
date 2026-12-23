import { kFactor, type Metal } from "./materials"
import { done, invalid, missing, type Line, type Outcome } from "./outcome"
import { parseFactor, parseNum } from "./parse"

export type Bag = Record<string, string>

const PI = 3.1415926535

function n(v: Bag, id: string): number | null {
  return parseNum(v[id])
}

function need(v: Bag, ids: string[], formula: string): { ok: true; n: Record<string, number> } | { ok: false; outcome: Outcome } {
  const out: Record<string, number> = {}
  for (const id of ids) {
    const value = n(v, id)
    if (value == null) return { ok: false, outcome: missing("Faltan datos.", formula) }
    out[id] = value
  }
  return { ok: true, n: out }
}

function listNums(raw: string | undefined): number[] | null {
  if (!raw?.trim()) return null
  const parts = raw.split(/[;\s]+/).filter(Boolean)
  const nums = parts.map((part) => parseNum(part))
  if (nums.some((value) => value == null || !(value > 0))) return null
  return nums as number[]
}

export function busbarCurrent(v: Bag): Outcome {
  const formula =
    "I = 24.9 × S^0.5 × p^0.39 × θ^0.61 / √[1 + α (θ + 25) ρ] × 1 / √(Rac/Rdc) × 1 / √[1 − 0.015 (θ + 25) / 10]"
  const got = need(v, ["s", "p", "th", "a", "rho", "skin"], formula)
  if (!got.ok) return got.outcome
  const { s, p, th, a, rho, skin } = got.n
  if (!(s > 0) || !(p > 0) || !(th > 0) || !(a > 0) || !(rho > 0) || !(skin > 0)) {
    return invalid("Sección, perímetro, sobrecalentamiento, α, ρ y Rac/Rdc tienen que ser mayores que cero.", formula)
  }
  const skinTerm = 1 - (0.015 * (th + 25)) / 10
  if (!(skinTerm > 0)) return invalid("El término de temperatura de la fórmula no es positivo con ese sobrecalentamiento.", formula)
  const current =
    (24.9 * s ** 0.5 * p ** 0.39 * th ** 0.61) /
    Math.sqrt(1 + a * (th + 25) * rho) /
    Math.sqrt(skin) /
    Math.sqrt(skinTerm)
  return done(formula, [{ label: "Corriente de la barra", value: current, unit: "A", primary: true }], {
    notes: ["S en cm², p en cm, θ en °C sobre 45 °C, ρ en μΩ·cm. La fórmula es la transcrita; no sustituye una tabla de fabricante."],
  })
}

export function deviceCheck(v: Bag): Outcome {
  const formula = "Comprobación de las desigualdades transcritas. No se elige In ni Iz."
  const code = v.code ?? "iec"
  const iz = n(v, "iz")
  const inn = n(v, "in")
  if (iz == null || inn == null) return missing("Faltan datos: In e Iz los escribe quien calcula. No se inventan amperios.", formula)
  if (!(iz > 0) || !(inn > 0)) return invalid("In e Iz tienen que ser mayores que cero.", formula)
  const lines: Line[] = [
    { label: "In introducida", value: inn, unit: "A" },
    { label: "Iz introducida", value: iz, unit: "A" },
  ]
  const badges: string[] = []
  if (code === "iec") {
    const ib = n(v, "ib")
    if (ib == null) return missing("Faltan datos: Ib.", formula)
    if (v.dev === "fuse") {
      const i2 = n(v, "i2")
      if (i2 == null) return missing("Faltan datos: I2 del fusible.", formula)
      const ifuse = 1.6 * inn
      const ok = ib <= i2 && i2 <= 0.906 * iz && ifuse <= 1.45 * iz
      badges.push(ok ? "Cumple IEC/CEI fusible" : "No cumple IEC/CEI fusible")
      lines.push({ label: "If = 1,6 In", value: ifuse, unit: "A", primary: true })
      lines.push({ label: "0,906 Iz", value: 0.906 * iz, unit: "A" })
      lines.push({ label: "1,45 Iz", value: 1.45 * iz, unit: "A" })
    } else {
      const ok = ib <= inn && inn <= iz
      badges.push(ok ? "Cumple Ib ≤ In ≤ Iz" : "No cumple Ib ≤ In ≤ Iz")
      lines.unshift({ label: "Ib", value: ib, unit: "A", primary: true })
    }
  } else {
    const cont = n(v, "ic")
    const non = n(v, "inc")
    if (cont == null || non == null) return missing("Faltan datos: carga continua y no continua.", formula)
    const hundred = v.rating === "100"
    let demand = non + cont
    if (code === "nec") demand = hundred ? non + cont : non + 1.25 * cont
    else if (v.place === "air") demand = hundred ? non + (100 / 85) * cont : non + (100 / 70) * cont
    else demand = hundred ? non + cont : non + (100 / 80) * cont
    const needsIn = !(code === "cec" && v.place === "air")
    const ok = needsIn ? demand <= inn && inn <= iz : demand <= iz
    badges.push(ok ? "Cumple la desigualdad" : "No cumple la desigualdad")
    lines.unshift({ label: "Corriente de cálculo", value: demand, unit: "A", primary: true })
  }
  return done(formula, lines, {
    badges,
    notes: ["In e Iz son datos de entrada. Esta ficha no consulta una tabla de ampacidad ni una serie de calibres."],
  })
}

export function shortCircuitProtect(v: Bag): Outcome {
  const formula = "(I²t) ≤ K²S² ;  Smin = (I × √t) / K"
  const got = need(v, ["i", "t", "k", "s"], formula)
  if (!got.ok) return got.outcome
  const { i, t, k, s } = got.n
  if (!(i > 0) || !(t > 0) || !(k > 0) || !(s > 0)) return invalid("I, t, K y S tienen que ser mayores que cero.", formula)
  const i2t = n(v, "i2t") ?? i * i * t
  const allow = k * k * s * s
  const smin = (i * Math.sqrt(t)) / k
  return done(
    formula,
    [
      { label: "I²t", value: i2t, unit: "A²s", primary: true },
      { label: "K²S²", value: allow, unit: "A²s" },
      { label: "Smin", value: smin, unit: "mm²" },
    ],
    {
      badges: [i2t <= allow ? "El cable aguanta la energía" : "La energía supera K²S²"],
      notes: ["K lo escribe quien calcula. Las tablas de K de IEC y CEI no están cargadas."],
    },
  )
}

export function specificEnergy(v: Bag): Outcome {
  const formula = "E = K² S²"
  const s = n(v, "s")
  if (s == null) return missing("Faltan datos.", formula)
  if (!(s > 0)) return invalid("La sección tiene que ser mayor que cero.", formula)
  let k = n(v, "k")
  const notes = ["Las tablas de K de CEI no están cargadas: si la norma es CEI, hay que escribir K."]
  if (k == null && v.code !== "cei") {
    const metal: Metal = v.metal === "al" ? "al" : "cu"
    const insulation = v.ins === "xlpe" ? "xlpe" : "pvc"
    k = kFactor(metal, insulation)
    notes.push(`K = ${k} de IEC 60364-4-43, el mismo valor ya citado en esta app.`)
  }
  if (k == null) return missing("Faltan datos: escribe K. La tabla CEI no está cargada.", formula)
  if (!(k > 0)) return invalid("K tiene que ser mayor que cero.", formula)
  return done(formula, [{ label: "Energía específica", value: k * k * s * s, unit: "A²s", primary: true }, { label: "K", value: k, unit: "" }], { notes })
}

export function cableLosses(v: Bag): Outcome {
  const formula = "P = I² × R × n"
  const got = need(v, ["i", "r"], formula)
  if (!got.ok) return got.outcome
  if (!(got.n.i >= 0) || !(got.n.r >= 0)) return invalid("I y R no pueden ser negativas.", formula)
  const count = v.sys === "3" ? 3 : 2
  return done(formula, [{ label: "Pérdidas", value: got.n.i ** 2 * got.n.r * count, unit: "W", primary: true }], {
    notes: [count === 3 ? "n = 3, trifásico equilibrado." : "n = 2, continua o monofásica."],
  })
}

export function cableTemp(v: Bag): Outcome {
  const formula = "Δθc = Δθz (Ic / Iz)² ;  θc = θamb + Δθc"
  const got = need(v, ["ic", "iz", "tmax", "tamb"], formula)
  if (!got.ok) return got.outcome
  const { ic, iz, tmax, tamb } = got.n
  if (!(iz > 0) || !(ic >= 0)) return invalid("Iz tiene que ser mayor que cero e Ic no negativa.", formula)
  if (!(tmax > tamb)) return invalid("θmax tiene que ser mayor que θamb.", formula)
  const rise = (tmax - tamb) * (ic / iz) ** 2
  return done(
    formula,
    [
      { label: "Temperatura del cable", value: tamb + rise, unit: "°C", primary: true },
      { label: "Incremento", value: rise, unit: "°C" },
    ],
    { notes: ["Iz la escribe quien calcula. No se toma de una tabla de ampacidad."] },
  )
}

export function cableRxz(v: Bag): Outcome {
  const formula = "R = ρ × len / S ;  Rt = R20 × [1 + α (t − 20)] ;  X = 2 × π × f × L ;  Z = √(R² + X²)"
  const got = need(v, ["rho", "len", "s", "t", "f", "l"], formula)
  if (!got.ok) return got.outcome
  const { rho, len, s, t, f, l } = got.n
  if (!(rho > 0) || !(len > 0) || !(s > 0) || !(f >= 0) || !(l >= 0)) return invalid("ρ, longitud y sección tienen que ser mayores que cero.", formula)
  const alpha = v.metal === "al" ? 0.00403 : 0.00393
  const r20 = (rho * len) / s
  const rt = r20 * (1 + alpha * (t - 20))
  if (!(rt > 0)) return invalid("La resistencia a esa temperatura no es positiva.", formula)
  const x = 2 * PI * f * l
  return done(formula, [
    { label: "Impedancia", value: Math.hypot(rt, x), unit: "Ω", primary: true },
    { label: "R a 20 °C", value: r20, unit: "Ω" },
    { label: "R a la temperatura", value: rt, unit: "Ω" },
    { label: "Reactancia", value: x, unit: "Ω" },
  ], { notes: [`α = ${alpha}. L en henrios.`] })
}

export function neutralCurrent(v: Bag): Outcome {
  const formula = "IN = √(IA² + IB² + IC² − IAB − IBC − IAC) ;  IAB = IA × IB"
  const got = need(v, ["ia", "ib", "ic"], formula)
  if (!got.ok) return got.outcome
  const { ia, ib, ic } = got.n
  if (ia < 0 || ib < 0 || ic < 0) return invalid("Las corrientes de fase no pueden ser negativas.", formula)
  const inside = ia * ia + ib * ib + ic * ic - ia * ib - ib * ic - ia * ic
  if (inside < -1e-9) return invalid("La fórmula da un radicando negativo con esas corrientes.", formula)
  return done(formula, [{ label: "Corriente de neutro", value: Math.sqrt(Math.max(0, inside)), unit: "A", primary: true }])
}

export function resistivity(v: Bag): Outcome {
  const formula = "ρ = ρ20 × [1 + α (T − 20)] ;  σ = 1 / ρ"
  const got = need(v, ["rho", "a", "t"], formula)
  if (!got.ok) return got.outcome
  const rho = got.n.rho * (1 + got.n.a * (got.n.t - 20))
  if (!(rho > 0)) return invalid("La resistividad a esa temperatura no es positiva.", formula)
  return done(formula, [
    { label: "Resistividad", value: rho, unit: "Ω·mm²/m", primary: true },
    { label: "Conductividad", value: 1 / rho, unit: "S·m/mm²" },
  ])
}

export function designCurrent(v: Bag): Outcome {
  const formula = "I = P / (k × U × cos φ × η) ;  Ib = Fc × Σ (Ku × n × I)"
  const sys = v.sys ?? "3"
  const k = sys === "3" ? Math.sqrt(3) : 1
  const notes: string[] = []
  const lines: Line[] = []
  const p = n(v, "p")
  const u = n(v, "u")
  const s = n(v, "s")
  const cos = parseFactor(v.cos)
  const eta = parseFactor(v.eta)
  if (p != null) {
    if (u == null || cos == null || eta == null) return missing("Faltan datos: tensión, cos φ y η.", formula)
    if (!(u > 0) || !(cos > 0) || !(eta > 0) || !(p >= 0)) return invalid("Tensión, cos φ y η tienen que ser mayores que cero.", formula)
    lines.push({ label: "Corriente desde P", value: p / (k * u * cos * eta), unit: "A", primary: true })
  } else if (s != null) {
    if (u == null) return missing("Faltan datos: tensión.", formula)
    if (!(u > 0) || !(s >= 0)) return invalid("La tensión tiene que ser mayor que cero.", formula)
    lines.push({ label: "Corriente desde S", value: s / (k * u), unit: "A", primary: true })
  }
  const fc = n(v, "fc")
  const ku = parseFactor(v.ku)
  const qty = n(v, "qty")
  const load = n(v, "iload")
  if (fc != null && ku != null && qty != null && load != null) {
    if (!(fc > 0) || !(ku > 0) || !(qty > 0) || !(load >= 0)) return invalid("Fc, Ku, n e I tienen que ser válidos.", formula)
    lines.push({ label: "Ib de un grupo", value: fc * ku * qty * load, unit: "A", primary: lines.length === 0 })
    notes.push("Ib suma un solo grupo Ku × n × I. Varios grupos se suman a mano antes de multiplicar por Fc.")
  }
  if (lines.length === 0) return missing("Faltan datos: P o S, o bien Fc, Ku, n e I.", formula)
  return done(formula, lines, { notes })
}

export function reactance(v: Bag): Outcome {
  const formula = "XL = ω × L ;  XC = 1 / (ω × C) ;  ω = 2 × π × f"
  const f = n(v, "f")
  const xl = n(v, "xl")
  const xc = n(v, "xc")
  const l = n(v, "l")
  const c = n(v, "c")
  if (f == null && xl == null && xc == null) return missing("Faltan datos: frecuencia o reactancia.", formula)
  const lines: Line[] = []
  const omega = f != null && f > 0 ? 2 * PI * f : null
  if (f != null && !(f > 0)) return invalid("La frecuencia tiene que ser mayor que cero.", formula)
  if (omega != null) lines.push({ label: "Frecuencia angular", value: omega, unit: "rad/s" })
  if (l != null) {
    if (!(l > 0)) return invalid("L tiene que ser mayor que cero.", formula)
    if (omega != null) lines.push({ label: "Reactancia inductiva", value: omega * l, unit: "Ω", primary: true })
    else if (xl != null && xl > 0) lines.push({ label: "Frecuencia", value: xl / (2 * PI * l), unit: "Hz", primary: true })
  } else if (xl != null && omega != null) {
    if (!(xl > 0)) return invalid("XL tiene que ser mayor que cero.", formula)
    lines.push({ label: "Inductancia", value: xl / omega, unit: "H", primary: true })
  }
  if (c != null) {
    if (!(c > 0)) return invalid("C tiene que ser mayor que cero.", formula)
    if (omega != null) lines.push({ label: "Reactancia capacitiva", value: 1 / (omega * c), unit: "Ω", primary: true })
    else if (xc != null && xc > 0) lines.push({ label: "Frecuencia", value: 1 / (2 * PI * c * xc), unit: "Hz", primary: true })
  } else if (xc != null && omega != null) {
    if (!(xc > 0)) return invalid("XC tiene que ser mayor que cero.", formula)
    lines.push({ label: "Capacidad", value: 1 / (omega * xc), unit: "F", primary: true })
  }
  if (lines.length === 0) return missing("Faltan datos: L, C, XL o XC.", formula)
  return done(formula, lines, { notes: ["L en henrios y C en faradios, como en la fórmula transcrita."] })
}

export function impedanceRx(v: Bag): Outcome {
  const formula = "Serie: Z = √(R² + X²) o Z = √(R² + |XL − XC|²) ;  Paralelo: Z = (R × X) / √(R² + X²)"
  const r = n(v, "r")
  if (r == null) return missing("Faltan datos: R.", formula)
  if (!(r >= 0)) return invalid("R no puede ser negativa.", formula)
  const xl = n(v, "xl")
  const xc = n(v, "xc")
  const x = xl != null || xc != null ? Math.abs((xl ?? 0) - (xc ?? 0)) : n(v, "x")
  if (x == null) return missing("Faltan datos: X, o XL y XC.", formula)
  if (!(x >= 0)) return invalid("X no puede ser negativa.", formula)
  const series = Math.hypot(r, x)
  const lines: Line[] = [{ label: "Z en serie", value: series, unit: "Ω", primary: true }]
  if (r > 0 && x > 0) lines.push({ label: "Z en paralelo", value: (r * x) / Math.hypot(r, x), unit: "Ω" })
  return done(formula, lines)
}

export function powerFactorFix(v: Bag): Outcome {
  const formula = "Qc = P (tan φ − tan φdes) ;  C = Qr / (2 π f U²) ;  Δ: C = Qr / (2 π f U² × 3)"
  const got = need(v, ["p", "u", "f"], formula)
  if (!got.ok) return got.outcome
  const cos1 = parseFactor(v.cos1)
  const cos2 = parseFactor(v.cos2)
  if (cos1 == null || cos2 == null) return missing("Faltan datos: los dos factores de potencia.", formula)
  const { p, u, f } = got.n
  if (!(p > 0) || !(u > 0) || !(f > 0) || !(cos1 > 0 && cos1 <= 1) || !(cos2 > 0 && cos2 <= 1)) {
    return invalid("P, U, f y los factores de potencia tienen que ser válidos.", formula)
  }
  const tan1 = Math.tan(Math.acos(cos1))
  const tan2 = Math.tan(Math.acos(cos2))
  const qr = p * (tan1 - tan2)
  const den = v.conn === "d" ? 2 * PI * f * u * u * 3 : 2 * PI * f * u * u
  return done(
    formula,
    [
      { label: "Potencia reactiva a compensar", value: qr, unit: "var", primary: true },
      { label: "Condensador", value: (qr / den) * 1e6, unit: "µF" },
    ],
    { notes: [qr < 0 ? "El factor deseado es menor que el actual: la fórmula da una potencia negativa." : "Qc en la fórmula de capacidad es la capacidad en faradios; aquí se muestra en µF."] },
  )
}

export function transformerQc(v: Bag): Outcome {
  const formula = "Q = (S × I0) / 100"
  const got = need(v, ["s", "i0"], formula)
  if (!got.ok) return got.outcome
  if (!(got.n.s > 0) || !(got.n.i0 >= 0)) return invalid("S tiene que ser mayor que cero e I0 no negativa.", formula)
  return done(formula, [{ label: "Potencia reactiva en vacío", value: (got.n.s * got.n.i0) / 100, unit: "kvar", primary: true }], {
    notes: ["I0 es la corriente sin carga en %."],
  })
}

export function capacitorOtherU(v: Bag): Outcome {
  const formula = "Qf = Qc (Uin / Uc)² × fin / fc"
  const got = need(v, ["qc", "uin", "uc", "fin", "fc"], formula)
  if (!got.ok) return got.outcome
  const { qc, uin, uc, fin, fc } = got.n
  if (!(qc > 0) || !(uin > 0) || !(uc > 0) || !(fin > 0) || !(fc > 0)) return invalid("Todas las magnitudes tienen que ser mayores que cero.", formula)
  return done(formula, [{ label: "Potencia a la otra tensión", value: qc * (uin / uc) ** 2 * (fin / fc), unit: "kvar", primary: true }])
}

export function earthing(v: Bag): Outcome {
  const formula = "Re según electrodo;  Re ≤ UL / Idn"
  const rho = n(v, "rho")
  const kind = v.kind ?? "rod"
  if (rho == null) return missing("Faltan datos: ρ.", formula)
  if (!(rho > 0)) return invalid("ρ tiene que ser mayor que cero.", formula)
  let re: number | null = null
  if (kind === "rod" || kind === "horiz") {
    const l = n(v, "l")
    if (l == null) return missing("Faltan datos: L.", formula)
    if (!(l > 0)) return invalid("L tiene que ser mayor que cero.", formula)
    re = kind === "rod" ? rho / l : (2 * rho) / l
  } else if (kind === "plate" || kind === "ring") {
    const p = n(v, "p")
    if (p == null) return missing("Faltan datos: perímetro.", formula)
    if (!(p > 0)) return invalid("El perímetro tiene que ser mayor que cero.", formula)
    re = kind === "plate" ? (0.8 * rho) / p : (2 * rho) / p
  } else if (kind === "pile") {
    const l = n(v, "l")
    const d = n(v, "d")
    if (l == null || d == null) return missing("Faltan datos: L y d.", formula)
    if (!(l > 0) || !(d > 0) || !(3 * l > d)) return invalid("L y d tienen que ser válidos.", formula)
    re = 0.366 * (rho / l) * Math.log10((3 * l) / d)
  } else {
    const a = n(v, "a")
    const b = n(v, "b")
    if (a == null || b == null) return missing("Faltan datos: lados a y b.", formula)
    if (!(a > 0) || !(b > 0)) return invalid("Los lados tienen que ser mayores que cero.", formula)
    const r = Math.sqrt((a * b) / PI)
    re = rho / (4 * r)
  }
  const lines: Line[] = [{ label: "Resistencia de tierra", value: re, unit: "Ω", primary: true }]
  const ul = n(v, "ul")
  const idn = n(v, "idn")
  const badges: string[] = []
  if (ul != null && idn != null) {
    if (!(ul > 0) || !(idn > 0)) return invalid("UL e Idn tienen que ser mayores que cero.", formula)
    const limit = ul / idn
    lines.push({ label: "Re máxima del diferencial", value: limit, unit: "Ω" })
    badges.push(re <= limit ? "El diferencial coordina" : "Re supera UL / Idn")
  }
  return done(formula, lines, { badges, notes: ["ρ en Ω·m. Fórmulas aproximadas transcritas, no un estudio de terreno."] })
}

export function shortAtPoint(v: Bag): Outcome {
  const formula = "Isc = (c × U) / (k × √[(RQ + RL)² + (XQ + XL)²]) ;  c = 1,1"
  const got = need(v, ["u", "iscq", "cos", "rl", "xl"], formula)
  if (!got.ok) return got.outcome
  const { u, iscq, rl, xl } = got.n
  const cos = parseFactor(v.cos)
  if (cos == null) return missing("Faltan datos: cos φsc.", formula)
  if (!(u > 0) || !(iscq > 0) || !(cos > 0 && cos <= 1) || rl < 0 || xl < 0) return invalid("U, IscQ y cos φsc tienen que ser válidos.", formula)
  const kind = v.kind ?? "3"
  const c = 1.1
  const zq = kind === "n" ? (c * u) / iscq : (c * u) / (Math.sqrt(3) * iscq)
  const rq = zq * cos
  const xq = zq * Math.sin(Math.acos(cos))
  const rn = kind === "n" ? (n(v, "rn") ?? 0) : 0
  const xn = kind === "n" ? (n(v, "xn") ?? 0) : 0
  if (kind === "n" && (n(v, "rn") == null || n(v, "xn") == null)) return missing("Faltan datos: RN y XN.", formula)
  const z = Math.hypot(rq + rl + rn, xq + xl + xn)
  const k = kind === "3" ? Math.sqrt(3) : kind === "2" ? 2 : 1
  return done(formula, [
    { label: "Corriente de cortocircuito", value: (c * u) / (k * z), unit: "A", primary: true },
    { label: "ZQ", value: zq, unit: "Ω" },
    { label: "RQ", value: rq, unit: "Ω" },
    { label: "XQ", value: xq, unit: "Ω" },
  ], { notes: ["En L1–L2–L3 y L–L, U es la tensión de línea. En L–N, U es U0."] })
}

export function shortWithTransformer(v: Bag): Outcome {
  const formula = "Ik3F = (c × U2n) / (√3 × ZTk) ;  c = 1,1"
  const ids = ["u1", "u2", "rk", "xk", "rcm", "xcm", "rtr", "xtr", "rcl", "xcl"]
  const got = need(v, ids, formula)
  if (!got.ok) return got.outcome
  const g = got.n
  if (!(g.u1 > 0) || !(g.u2 > 0)) return invalid("Las tensiones tienen que ser mayores que cero.", formula)
  const ratio = (g.u2 / g.u1) ** 2
  const r = (g.rk + g.rcm) * ratio + g.rtr + g.rcl
  const x = (g.xk + g.xcm) * ratio + g.xtr + g.xcl
  const z = Math.hypot(r, x)
  if (!(z > 0)) return invalid("La impedancia total tiene que ser mayor que cero.", formula)
  return done(formula, [
    { label: "Ik3F", value: (1.1 * g.u2) / (Math.sqrt(3) * z), unit: "A", primary: true },
    { label: "ZTk", value: z, unit: "Ω" },
    { label: "RTk", value: r, unit: "Ω" },
    { label: "XTk", value: x, unit: "Ω" },
  ])
}

export function shortMinimum(v: Bag): Outcome {
  const formula = "L–L: Isc = (0.8 × U × SL) / (1.5 × ρ × 2 × L) ;  L–N: Isc = (0.8 × U0 × SL) / (1.5 × ρ × (SL/SN + 1) × L)"
  const kind = v.kind ?? "n"
  const got = need(v, kind === "n" ? ["u", "sl", "sn", "rho", "l"] : ["u", "sl", "rho", "l"], formula)
  if (!got.ok) return got.outcome
  const g = got.n
  if (!(g.u > 0) || !(g.sl > 0) || !(g.rho > 0) || !(g.l > 0) || (kind === "n" && !(g.sn > 0))) {
    return invalid("Tensión, secciones, ρ y L tienen que ser mayores que cero.", formula)
  }
  const isc = kind === "n" ? (0.8 * g.u * g.sl) / (1.5 * g.rho * (g.sl / g.sn + 1) * g.l) : (0.8 * g.u * g.sl) / (1.5 * g.rho * 2 * g.l)
  return done(formula, [{ label: "Cortocircuito mínimo", value: isc, unit: "A", primary: true }], {
    notes: ["No se aplica el factor de reducción por reactancia: esa tabla no se copió."],
  })
}

export function distributedDrop(v: Bag): Outcome {
  const formula = "ΔU = k × I × (R cos φ + X sin φ) × L × (n + 1) / 2"
  const got = need(v, ["i", "r", "l", "qty"], formula)
  if (!got.ok) return got.outcome
  const x = n(v, "x") ?? 0
  const cos = v.sys === "dc" ? 1 : parseFactor(v.cos)
  if (cos == null) return missing("Faltan datos: cos φ.", formula)
  const { i, r, l, qty } = got.n
  if (!(i >= 0) || !(r >= 0) || !(l >= 0) || !(qty >= 1) || !Number.isInteger(qty) || x < 0 || !(cos > 0 && cos <= 1)) {
    return invalid("I, R, L, n y cos φ tienen que ser válidos. n es un entero.", formula)
  }
  const sin = Math.sin(Math.acos(cos))
  const k = v.sys === "3" ? Math.sqrt(3) : 2
  const drop = k * i * (r * cos + x * sin) * l * ((qty + 1) / 2)
  return done(formula, [{ label: "Caída de tensión", value: drop, unit: "V", primary: true }], {
    notes: ["R y X en Ω/km, L en km. La ficha calcula la caída; no elige sección ni ampacidad."],
  })
}

export function sumResistors(v: Bag): Outcome {
  const formula = "Serie: R = Σ Ri ;  Paralelo: R = 1 / Σ (1/Ri)"
  const ohms = listNums(v.list)
  if (!ohms) return missing("Faltan datos: escribe las resistencias separadas por coma.", formula)
  const series = ohms.reduce((a, b) => a + b, 0)
  const parallel = 1 / ohms.reduce((a, b) => a + 1 / b, 0)
  return done(formula, [
    { label: "Serie", value: series, unit: "Ω", primary: true },
    { label: "Paralelo", value: parallel, unit: "Ω" },
  ])
}

export function sumCapacitors(v: Bag): Outcome {
  const formula = "Serie: C = 1 / Σ (1/Ci) ;  Paralelo: C = Σ Ci"
  const caps = listNums(v.list)
  if (!caps) return missing("Faltan datos: escribe las capacidades separadas por coma.", formula)
  const parallel = caps.reduce((a, b) => a + b, 0)
  const series = 1 / caps.reduce((a, b) => a + 1 / b, 0)
  return done(formula, [
    { label: "Paralelo", value: parallel, unit: "µF", primary: true },
    { label: "Serie", value: series, unit: "µF" },
  ])
}

export function resonance(v: Bag): Outcome {
  const formula = "f = 1 / (2 × π × √(L × C))"
  const got = need(v, ["l", "c"], formula)
  if (!got.ok) return got.outcome
  if (!(got.n.l > 0) || !(got.n.c > 0)) return invalid("L y C tienen que ser mayores que cero.", formula)
  return done(formula, [{ label: "Frecuencia de resonancia", value: 1 / (2 * PI * Math.sqrt(got.n.l * got.n.c)), unit: "Hz", primary: true }], {
    notes: ["L en henrios y C en faradios."],
  })
}

export function angular(v: Bag): Outcome {
  const formula = "ω = 2 × π × f ;  f = ω / (2 × π)"
  const f = n(v, "f")
  const w = n(v, "w")
  if (f == null && w == null) return missing("Faltan datos: f o ω.", formula)
  if (f != null) {
    if (!(f >= 0)) return invalid("La frecuencia no puede ser negativa.", formula)
    return done(formula, [{ label: "Frecuencia angular", value: 2 * PI * f, unit: "rad/s", primary: true }])
  }
  if (!(w! >= 0)) return invalid("ω no puede ser negativa.", formula)
  return done(formula, [{ label: "Frecuencia", value: w! / (2 * PI), unit: "Hz", primary: true }])
}

export function voltageDivider(v: Bag): Outcome {
  const formula = "Vout = (Vin × R2) / (R1 + R2)"
  const got = need(v, ["vin", "r1", "r2"], formula)
  if (!got.ok) return got.outcome
  const { vin, r1, r2 } = got.n
  if (!(r1 >= 0) || !(r2 > 0)) return invalid("R2 tiene que ser mayor que cero.", formula)
  return done(formula, [{ label: "Tensión de salida", value: (vin * r2) / (r1 + r2), unit: "V", primary: true }])
}

export function currentDivider(v: Bag): Outcome {
  const formula = "I1 = (R2 × I) / (R1 + R2) ;  I2 = (R1 × I) / (R1 + R2)"
  const got = need(v, ["i", "r1", "r2"], formula)
  if (!got.ok) return got.outcome
  const { i, r1, r2 } = got.n
  if (!(r1 > 0) || !(r2 > 0)) return invalid("R1 y R2 tienen que ser mayores que cero.", formula)
  return done(formula, [
    { label: "I1", value: (r2 * i) / (r1 + r2), unit: "A", primary: true },
    { label: "I2", value: (r1 * i) / (r1 + r2), unit: "A" },
  ])
}

export function zener(v: Bag): Outcome {
  const formula = "R = (Uin − Uz) / A"
  const got = need(v, ["uin", "uz", "a"], formula)
  if (!got.ok) return got.outcome
  const { uin, uz, a } = got.n
  if (!(a > 0) || !(uin > uz)) return invalid("A tiene que ser mayor que cero y Uin mayor que Uz.", formula)
  return done(formula, [{ label: "Resistencia", value: (uin - uz) / a, unit: "Ω", primary: true }])
}

export function dropResistor(v: Bag): Outcome {
  const formula = "R = (Uin − Uout) / A"
  const got = need(v, ["uin", "uout", "a"], formula)
  if (!got.ok) return got.outcome
  const { uin, uout, a } = got.n
  if (!(a > 0) || !(uin > uout)) return invalid("A tiene que ser mayor que cero y Uin mayor que Uout.", formula)
  const r = (uin - uout) / a
  return done(formula, [
    { label: "Resistencia", value: r, unit: "Ω", primary: true },
    { label: "Potencia en la resistencia", value: a * a * r, unit: "W" },
  ])
}

export function transformerTurns(v: Bag): Outcome {
  const formula = "Up / Us = Np / Ns"
  const up = n(v, "up")
  const us = n(v, "us")
  const np = n(v, "np")
  const ns = n(v, "ns")
  const known = [up, us, np, ns].filter((value) => value != null).length
  if (known < 3) return missing("Faltan datos: deja en blanco una sola magnitud.", formula)
  if (us == null && up != null && np != null && ns != null) {
    if (!(np > 0)) return invalid("Np tiene que ser mayor que cero.", formula)
    return done(formula, [{ label: "Tensión secundaria", value: (up * ns) / np, unit: "V", primary: true }])
  }
  if (up == null && us != null && np != null && ns != null) {
    if (!(ns > 0)) return invalid("Ns tiene que ser mayor que cero.", formula)
    return done(formula, [{ label: "Tensión primaria", value: (us * np) / ns, unit: "V", primary: true }])
  }
  if (ns == null && up != null && us != null && np != null) {
    if (!(up > 0)) return invalid("Up tiene que ser mayor que cero.", formula)
    return done(formula, [{ label: "Espiras secundarias", value: (np * us) / up, unit: "", primary: true }])
  }
  if (np == null && up != null && us != null && ns != null) {
    if (!(us > 0)) return invalid("Us tiene que ser mayor que cero.", formula)
    return done(formula, [{ label: "Espiras primarias", value: (up * ns) / us, unit: "", primary: true }])
  }
  return invalid("Deja en blanco exactamente una magnitud.", formula)
}

export function antenna(v: Bag): Outcome {
  const formula = "λ = (k × c) / f ;  c = 299792.458 km/s ;  f en kHz"
  const got = need(v, ["k", "f"], formula)
  if (!got.ok) return got.outcome
  if (!(got.n.k > 0) || !(got.n.f > 0)) return invalid("k y f tienen que ser mayores que cero.", formula)
  const wave = (got.n.k * 299792.458) / got.n.f
  return done(formula, [
    { label: "Longitud de onda", value: wave, unit: "m", primary: true },
    { label: "Media onda", value: wave / 2, unit: "m" },
    { label: "Cuarto de onda", value: wave / 4, unit: "m" },
  ])
}

export function batteryLife(v: Bag): Outcome {
  const formula = "t = H × (C / (I × H))^k ;  H = 20 h"
  const got = need(v, ["c", "i", "k"], formula)
  if (!got.ok) return got.outcome
  const { c, i, k } = got.n
  if (!(c > 0) || !(i > 0) || !(k >= 1 && k <= 1.5)) return invalid("C e I tienen que ser mayores que cero y k entre 1 y 1,5.", formula)
  return done(formula, [{ label: "Duración", value: 20 * (c / (i * 20)) ** k, unit: "h", primary: true }])
}

export function joule(v: Bag): Outcome {
  const formula = "P = R × I² ;  Ep = R × I² × t"
  const got = need(v, ["r", "i", "t"], formula)
  if (!got.ok) return got.outcome
  if (!(got.n.r >= 0) || !(got.n.t >= 0)) return invalid("R y t no pueden ser negativos.", formula)
  const p = got.n.r * got.n.i ** 2
  return done(formula, [
    { label: "Potencia", value: p, unit: "W", primary: true },
    { label: "Energía", value: p * got.n.t, unit: "J" },
  ])
}

export function sensor(v: Bag): Outcome {
  const formula = "R(t) del sensor elegido"
  const kind = v.kind ?? "pt"
  const t = n(v, "t")
  if (kind === "tc") return missing("Los coeficientes ci del termopar no están transcritos. No se inventa la tensión.", formula)
  if (t == null) return missing("Faltan datos: temperatura.", formula)
  if (kind === "ntc") {
    const got = need(v, ["r0", "beta", "tref"], formula)
    if (!got.ok) return got.outcome
    const tk = t + 273.15
    if (!(got.n.r0 > 0) || !(got.n.beta > 0) || !(got.n.tref > 0) || !(tk > 0)) return invalid("R0, β y Tref tienen que ser válidos.", formula)
    const r = got.n.r0 * Math.exp(got.n.beta * (1 / tk - 1 / got.n.tref))
    return done("R = R0 e^(β (1/tk − 1/tref))", [{ label: "Resistencia", value: r, unit: "Ω", primary: true }])
  }
  const r0 = n(v, "r0")
  if (r0 == null) return missing("Faltan datos: R0.", formula)
  if (!(r0 > 0)) return invalid("R0 tiene que ser mayor que cero.", formula)
  let r: number
  if (kind === "ni") {
    r = r0 * (1 + 5.485e-3 * t + 6.65e-6 * t ** 2 + 2.805e-11 * t ** 4 + -2e-17 * t ** 6)
  } else if (kind === "cu") {
    const b = t < 0 ? -6.2032e-7 : 0
    const c = t < 0 ? 8.5154e-10 : 0
    r = r0 * (1 + 4.28e-3 * t + b * t * (t + 6.7) + c * t ** 3)
  } else {
    const c = t < 0 ? -4.183e-12 : 0
    r = r0 * (1 + 3.9083e-3 * t + -5.775e-7 * t ** 2 + c * (t - 100) * t ** 3)
  }
  return done(formula, [{ label: "Resistencia", value: r, unit: "Ω", primary: true }])
}

export function surgeRisk(v: Bag): Outcome {
  const formula = "CRL = fenv / (Lp × Ng) ;  Lp = 2 LPAL + LPCL + 0.4 LPAH + 0.2 LPCH"
  const got = need(v, ["ng", "lpal", "lpcl", "lpah", "lpch"], formula)
  if (!got.ok) return got.outcome
  const fenv = v.env === "urban" ? 850 : 85
  let lp = 2 * got.n.lpal + got.n.lpcl + 0.4 * got.n.lpah + 0.2 * got.n.lpch
  if (!(got.n.ng > 0) || lp < 0) return invalid("Ng tiene que ser mayor que cero y las longitudes no negativas.", formula)
  const notes = ["Longitudes en km. fenv = 85 rural o suburbano, 850 urbano."]
  if (lp > 1) {
    lp = 1
    notes.push("La longitud total se limita a 1 km.")
  }
  if (!(lp > 0)) return invalid("Lp tiene que ser mayor que cero.", formula)
  const crl = fenv / (lp * got.n.ng)
  return done(
    formula,
    [
      { label: "CRL", value: crl, unit: "", primary: true },
      { label: "Lp", value: lp, unit: "km" },
    ],
    { badges: [crl >= 1000 ? "SPD no requerido" : "SPD requerido"], notes },
  )
}

export function motorCurrent(v: Bag): Outcome {
  return designCurrent({ ...v, fc: "", ku: "", qty: "", iload: "" })
}

export function motorPower(v: Bag): Outcome {
  const formula = "P = η × k × U × I × cos φ"
  const sys = v.sys ?? "3"
  const k = sys === "dc" ? 1 : sys === "3" ? Math.sqrt(3) : 1
  const got = need(v, ["u", "i"], formula)
  if (!got.ok) return got.outcome
  const eta = parseFactor(v.eta)
  const cos = sys === "dc" ? 1 : parseFactor(v.cos)
  if (eta == null || cos == null) return missing("Faltan datos: η y cos φ.", formula)
  if (!(got.n.u > 0) || !(got.n.i >= 0) || !(eta > 0) || !(cos > 0)) return invalid("U, η y cos φ tienen que ser válidos.", formula)
  const input = k * got.n.u * got.n.i * cos
  return done(formula, [
    { label: "Potencia en el eje", value: eta * input, unit: "W", primary: true },
    { label: "Potencia absorbida", value: input, unit: "W" },
  ])
}

export function motorVoltage(v: Bag): Outcome {
  const formula = "U = P / (k × I × cos φ × η)"
  const sys = v.sys ?? "3"
  const k = sys === "3" ? Math.sqrt(3) : 1
  const got = need(v, ["p", "i"], formula)
  if (!got.ok) return got.outcome
  const eta = parseFactor(v.eta)
  const cos = sys === "dc" ? 1 : parseFactor(v.cos)
  if (eta == null || cos == null) return missing("Faltan datos: η y cos φ.", formula)
  if (!(got.n.i > 0) || !(eta > 0) || !(cos > 0) || !(got.n.p >= 0)) return invalid("I, η y cos φ tienen que ser válidos.", formula)
  return done(formula, [{ label: "Tensión", value: got.n.p / (k * got.n.i * cos * eta), unit: "V", primary: true }])
}

export function motorPf(v: Bag): Outcome {
  const formula = "cos φ = P / (k × U × I × η)"
  const sys = v.sys ?? "3"
  const k = sys === "3" ? Math.sqrt(3) : 1
  const got = need(v, ["p", "u", "i"], formula)
  if (!got.ok) return got.outcome
  const eta = parseFactor(v.eta)
  if (eta == null) return missing("Faltan datos: η.", formula)
  const den = k * got.n.u * got.n.i * eta
  if (!(den > 0)) return invalid("U, I y η tienen que ser mayores que cero.", formula)
  const cos = got.n.p / den
  if (cos < 0 || cos > 1.0001) return invalid("Esos datos dan un factor de potencia fuera de 0–1.", formula)
  return done(formula, [{ label: "Factor de potencia", value: Math.min(1, cos), unit: "", primary: true }])
}

export function motorEfficiency(v: Bag): Outcome {
  const formula = "η = P / (k × U × I × cos φ)"
  const sys = v.sys ?? "3"
  const k = sys === "dc" ? 1 : sys === "3" ? Math.sqrt(3) : 1
  const got = need(v, ["p", "u", "i"], formula)
  if (!got.ok) return got.outcome
  const cos = sys === "dc" ? 1 : parseFactor(v.cos)
  if (cos == null) return missing("Faltan datos: cos φ.", formula)
  const den = k * got.n.u * got.n.i * cos
  if (!(den > 0) || !(got.n.p >= 0)) return invalid("U, I y cos φ tienen que ser válidos.", formula)
  return done(formula, [{ label: "Rendimiento", value: (got.n.p / den) * 100, unit: "%", primary: true }])
}

export function motorToSingle(v: Bag): Outcome {
  const formula = "C = P / (2 × π × f × U0²) × 10⁶"
  const got = need(v, ["p", "f", "u"], formula)
  if (!got.ok) return got.outcome
  if (!(got.n.p > 0) || !(got.n.f > 0) || !(got.n.u > 0)) return invalid("P, f y U0 tienen que ser mayores que cero.", formula)
  return done(formula, [{ label: "Condensador", value: (got.n.p / (2 * PI * got.n.f * got.n.u ** 2)) * 1e6, unit: "µF", primary: true }])
}

export function runCapacitor(v: Bag): Outcome {
  const formula = "C = P / (4 × π × η × f × U0²) × 10⁶"
  const got = need(v, ["p", "f", "u"], formula)
  if (!got.ok) return got.outcome
  const eta = parseFactor(v.eta)
  if (eta == null) return missing("Faltan datos: η.", formula)
  if (!(got.n.p > 0) || !(got.n.f > 0) || !(got.n.u > 0) || !(eta > 0)) return invalid("P, f, U0 y η tienen que ser mayores que cero.", formula)
  return done(formula, [{ label: "Condensador de marcha", value: (got.n.p / (4 * PI * eta * got.n.f * got.n.u ** 2)) * 1e6, unit: "µF", primary: true }], {
    notes: ["η se escribe en tanto por uno o en %."],
  })
}

export function motorSpeed(v: Bag): Outcome {
  const formula = "Ns = 60 f / p ;  Nr = 60 f (1 − s) / p"
  const got = need(v, ["f", "p"], formula)
  if (!got.ok) return got.outcome
  if (!(got.n.f > 0) || !(got.n.p > 0)) return invalid("f y los pares de polos tienen que ser mayores que cero.", formula)
  const slip = n(v, "s") ?? 0
  if (slip < 0 || slip >= 1) return invalid("El deslizamiento s va de 0 a menos de 1.", formula)
  const ns = (60 * got.n.f) / got.n.p
  return done(formula, [
    { label: "Velocidad síncrona", value: ns, unit: "rpm", primary: true },
    { label: "Velocidad del rotor", value: ns * (1 - slip), unit: "rpm" },
  ])
}

export function motorSlip(v: Bag): Outcome {
  const formula = "S% = (Ns − Nr) / Ns × 100 ;  SRPM = Ns − Nr"
  const got = need(v, ["ns", "nr"], formula)
  if (!got.ok) return got.outcome
  if (!(got.n.ns > 0)) return invalid("Ns tiene que ser mayor que cero.", formula)
  return done(formula, [
    { label: "Deslizamiento", value: ((got.n.ns - got.n.nr) / got.n.ns) * 100, unit: "%", primary: true },
    { label: "Deslizamiento", value: got.n.ns - got.n.nr, unit: "rpm" },
  ])
}

export function motorTorque(v: Bag): Outcome {
  const formula = "NM = (60 × P) / (2 × π × RPM) ;  P = (NM × 2 × π × RPM) / 60"
  const rpm = n(v, "rpm")
  const p = n(v, "p")
  const nm = n(v, "nm")
  if (rpm == null) return missing("Faltan datos: RPM.", formula)
  if (!(rpm > 0)) return invalid("RPM tiene que ser mayor que cero.", formula)
  if (p != null) return done(formula, [{ label: "Par", value: (60 * p) / (2 * PI * rpm), unit: "N·m", primary: true }])
  if (nm != null) return done(formula, [{ label: "Potencia", value: (nm * 2 * PI * rpm) / 60, unit: "W", primary: true }])
  return missing("Faltan datos: P o par.", formula)
}

export function starDelta(v: Bag): Outcome {
  const formula = "Δ→Y: Ra = (Rab × Rac) / (Rab + Rbc + Rac) ;  Y→Δ: Rab = (Ra Rb + Rb Rc + Ra Rc) / Rc"
  if (v.dir === "yd") {
    const got = need(v, ["ra", "rb", "rc"], formula)
    if (!got.ok) return got.outcome
    const { ra, rb, rc } = got.n
    if (!(ra > 0) || !(rb > 0) || !(rc > 0)) return invalid("Las resistencias tienen que ser mayores que cero.", formula)
    const sum = ra * rb + rb * rc + ra * rc
    return done(formula, [
      { label: "Rab", value: sum / rc, unit: "Ω", primary: true },
      { label: "Rbc", value: sum / ra, unit: "Ω" },
      { label: "Rac", value: sum / rb, unit: "Ω" },
    ])
  }
  const got = need(v, ["rab", "rbc", "rac"], formula)
  if (!got.ok) return got.outcome
  const { rab, rbc, rac } = got.n
  if (!(rab > 0) || !(rbc > 0) || !(rac > 0)) return invalid("Las resistencias tienen que ser mayores que cero.", formula)
  const sum = rab + rbc + rac
  return done(formula, [
    { label: "Ra", value: (rab * rac) / sum, unit: "Ω", primary: true },
    { label: "Rb", value: (rab * rbc) / sum, unit: "Ω" },
    { label: "Rc", value: (rbc * rac) / sum, unit: "Ω" },
  ])
}

export function awgSection(v: Bag): Outcome {
  const formula = "d = 0.127 × 92^((36 − n) / 39) ;  A = (π / 4) × d²"
  const awg = n(v, "n")
  const area = n(v, "a")
  if (awg == null && area == null) return missing("Faltan datos: calibre AWG o sección.", formula)
  if (awg != null) {
    const d = 0.127 * 92 ** ((36 - awg) / 39)
    return done(formula, [
      { label: "Sección", value: (PI / 4) * d * d, unit: "mm²", primary: true },
      { label: "Diámetro", value: d, unit: "mm" },
    ])
  }
  if (!(area! > 0)) return invalid("La sección tiene que ser mayor que cero.", formula)
  const d = Math.sqrt((4 * area!) / PI)
  const gauge = -39 * (Math.log(d / 0.127) / Math.log(92)) + 36
  return done(formula, [
    { label: "AWG", value: gauge, unit: "", primary: true },
    { label: "Diámetro", value: d, unit: "mm" },
  ])
}

export function rpmConvert(v: Bag): Outcome {
  const formula = "ω = (RPM / 60) × 2π ;  m/s = r × ω"
  const rpm = n(v, "rpm")
  if (rpm == null) return missing("Faltan datos: RPM.", formula)
  const w = (rpm / 60) * 2 * PI
  const lines: Line[] = [
    { label: "Velocidad angular", value: w, unit: "rad/s", primary: true },
    { label: "RPM", value: rpm, unit: "rpm" },
  ]
  const r = n(v, "r")
  if (r != null) {
    if (!(r > 0)) return invalid("El radio tiene que ser mayor que cero.", formula)
    lines.push({ label: "Velocidad lineal", value: r * w, unit: "m/s" })
  }
  return done(formula, lines)
}

export function angleConvert(v: Bag): Outcome {
  const formula = "rad = (deg × π) / 180 ;  grad = (deg × 200) / 180"
  const deg = n(v, "deg")
  if (deg == null) return missing("Faltan datos: grados.", formula)
  return done(formula, [
    { label: "Grados", value: deg, unit: "°", primary: true },
    { label: "Radianes", value: (deg * PI) / 180, unit: "rad" },
    { label: "Grados centesimales", value: (deg * 200) / 180, unit: "grad" },
  ])
}

export function trigConvert(v: Bag): Outcome {
  const formula = "sin, cos, tan y cotan a partir del ángulo"
  const deg = n(v, "deg")
  if (deg == null) return missing("Faltan datos: ángulo.", formula)
  const rad = (deg * Math.PI) / 180
  const sin = Math.sin(rad)
  const cos = Math.cos(rad)
  if (Math.abs(cos) < 1e-12) return invalid("La tangente no está definida en ese ángulo.", formula)
  return done(formula, [
    { label: "Seno", value: sin, unit: "", primary: true },
    { label: "Coseno", value: cos, unit: "" },
    { label: "Tangente", value: sin / cos, unit: "" },
    { label: "Cotangente", value: Math.abs(sin) < 1e-12 ? Number.POSITIVE_INFINITY : cos / sin, unit: "" },
  ])
}

const PRESSURE: Record<string, number> = { Pa: 1, kPa: 1000, bar: 1e5, mbar: 100, atm: 101325, psi: 6894.757293168, mmHg: 133.322387415 }

export function pressureConvert(v: Bag): Outcome {
  const formula = "Cambio de unidad de presión con factores SI"
  const value = n(v, "p")
  const from = PRESSURE[v.u ?? "bar"]
  if (value == null || from == null) return missing("Faltan datos.", formula)
  const pa = value * from
  return done(
    formula,
    Object.entries(PRESSURE).map(([unit, factor], index) => ({ label: unit, value: pa / factor, unit, primary: index === 0 })),
    { notes: ["1 atm = 101325 Pa, 1 bar = 100000 Pa, 1 psi = 6894,757 Pa, 1 mmHg = 133,322 Pa."] },
  )
}

export function gaussTesla(v: Bag): Outcome {
  const formula = "1 T = 10000 G"
  const value = n(v, "b")
  if (value == null) return missing("Faltan datos.", formula)
  const tesla = v.u === "G" ? value / 10000 : value
  return done(formula, [
    { label: "Tesla", value: tesla, unit: "T", primary: true },
    { label: "Gauss", value: tesla * 10000, unit: "G" },
  ])
}

export function torqueUnits(v: Bag): Outcome {
  const formula = "1 kgf·m = 9,80665 N·m ;  1 lbf·ft = 1,3558179483314 N·m"
  const value = n(v, "m")
  if (value == null) return missing("Faltan datos.", formula)
  const nm = v.u === "kgfm" ? value * 9.80665 : v.u === "lbft" ? value * 1.3558179483314 : value
  return done(formula, [
    { label: "N·m", value: nm, unit: "N·m", primary: true },
    { label: "kgf·m", value: nm / 9.80665, unit: "kgf·m" },
    { label: "lbf·ft", value: nm / 1.3558179483314, unit: "lbf·ft" },
  ])
}

export function byteConvert(v: Bag): Outcome {
  const formula = "1 kB = 1000 B ;  1 KiB = 1024 B"
  const value = n(v, "b")
  if (value == null) return missing("Faltan datos.", formula)
  const bytes = v.u === "KiB" ? value * 1024 : v.u === "kB" ? value * 1000 : v.u === "MiB" ? value * 1024 ** 2 : v.u === "MB" ? value * 1e6 : value
  return done(formula, [
    { label: "B", value: bytes, unit: "B", primary: true },
    { label: "kB", value: bytes / 1000, unit: "kB" },
    { label: "KiB", value: bytes / 1024, unit: "KiB" },
    { label: "MB", value: bytes / 1e6, unit: "MB" },
    { label: "MiB", value: bytes / 1024 ** 2, unit: "MiB" },
  ])
}

export function linearUnits(v: Bag, units: { id: string; factor: number }[], label: string): Outcome {
  const formula = `Cambio de ${label}`
  const value = n(v, "x")
  const from = units.find((unit) => unit.id === v.u) ?? units[0]
  if (value == null) return missing("Faltan datos.", formula)
  const base = value * from.factor
  return done(
    formula,
    units.map((unit, index) => ({ label: unit.id, value: base / unit.factor, unit: unit.id, primary: index === 0 })),
  )
}

export function pendingTable(message: string): Outcome {
  return missing(message, "Sin tabla citada no se calcula.")
}
