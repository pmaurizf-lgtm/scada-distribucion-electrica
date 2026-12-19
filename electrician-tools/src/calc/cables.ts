import { ampacity, nextStandardSection, sectionForCurrent, type Insul, type Method } from "./ampacity"
import { asMetal, gammaAt, kFactor, MATERIALS, type Metal } from "./materials"
import { done, invalid, type Line, type Outcome } from "./outcome"
import type { Values } from "./parse"
import { sinFromCos, systemK, take, type Spec } from "./take"

function metalOf(v: Values): Metal {
  return asMetal(v.metal)
}
function insulOf(v: Values): Insul {
  return v.insul === "xlpe" ? "xlpe" : "pvc"
}
function methodOf(v: Values): Method {
  return v.method === "C" ? "C" : "B1"
}

function gammaOrFail(v: Values, formula: string): { ok: true; g: number; metal: Metal } | { ok: false; outcome: Outcome } {
  const got = take(v, [{ id: "temp", label: "temperatura", kind: "any" }], formula)
  if (!got.ok) return got
  const metal = metalOf(v)
  const g = gammaAt(metal, got.n.temp)
  if (g == null) {
    return { ok: false, outcome: invalid("La temperatura queda fuera del modelo del conductor (−50 °C a 250 °C).", formula) }
  }
  return { ok: true, g, metal }
}

export function solveVdrop(v: Values): Outcome {
  const withX = v.xmode === "si"
  const formula = withX
    ? "ΔU = k · I · L · (R′ cos φ + X′ sen φ) ;  k = 2 o √3"
    : "ΔU = k · L · I · cos φ / (γ · S) ;  k = 2 o √3"
  const g = gammaOrFail(v, formula)
  if (!g.ok) return g.outcome
  const specs: Spec[] = [
    { id: "l", label: "longitud", kind: "pos" },
    { id: "i", label: "intensidad", kind: "pos" },
    { id: "s", label: "sección", kind: "pos" },
    { id: "cos", label: "cos φ", kind: "factor" },
    { id: "u", label: "tensión", kind: "pos" },
  ]
  if (withX) specs.push({ id: "xkm", label: "reactancia", kind: "nonneg" as const })
  const got = take(v, specs, formula)
  if (!got.ok) return got.outcome
  const k = systemK(v.system)
  const xPerM = withX ? got.n.xkm / 1000 : 0
  const rPerM = 1 / (g.g * got.n.s)
  const dU = k * got.n.i * got.n.l * (rPerM * got.n.cos + xPerM * sinFromCos(got.n.cos))
  const pct = (dU / got.n.u) * 100
  const warnings: string[] = []
  if (pct > 5) warnings.push("La caída supera el 5 % habitual en fuerza.")
  else if (pct > 3) warnings.push("Supera el 3 % que el REBT suele reservar al alumbrado.")
  return done(
    formula,
    [
      { label: "Caída de tensión", value: dU, unit: "V", primary: true },
      { label: "Caída de tensión", value: pct, unit: "%" },
      { label: "Resistencia de un conductor", value: rPerM * got.n.l, unit: "Ω" },
    ],
    {
      warnings,
      notes: [
        `${MATERIALS[g.metal].label}, γ = ${g.g.toLocaleString("es-ES", { maximumFractionDigits: 2 })} m/(Ω·mm²) a la temperatura indicada.`,
        v.system === "1" ? "Monofásico: k = 2 (ida y vuelta)." : "Trifásico: k = √3.",
      ],
    },
  )
}

function dropAt(k: number, i: number, l: number, g: number, s: number, cos: number, xPerM: number): number {
  const rPerM = 1 / (g * s)
  return k * i * l * (rPerM * cos + xPerM * sinFromCos(cos))
}

export function solveSection(v: Values): Outcome {
  const withX = v.xmode === "si"
  const formula = withX
    ? "S = (k · L · I · cos φ / γ) / (ΔU − k · I · L · X′ · sen φ)"
    : "S = k · L · I · cos φ / (γ · ΔU)"
  const g = gammaOrFail(v, formula)
  if (!g.ok) return g.outcome
  const specs: Spec[] = [
    { id: "l", label: "longitud", kind: "pos" },
    { id: "i", label: "intensidad", kind: "pos" },
    { id: "cos", label: "cos φ", kind: "factor" },
    { id: "u", label: "tensión", kind: "pos" },
    { id: "pct", label: "caída máxima", kind: "pos" },
  ]
  if (withX) specs.push({ id: "xkm", label: "reactancia", kind: "nonneg" as const })
  const got = take(v, specs, formula)
  if (!got.ok) return got.outcome
  if (got.n.pct > 20) return invalid("La caída máxima indicada es demasiado alta para dimensionar (más del 20 %).", formula)
  const k = systemK(v.system)
  const xPerM = withX ? got.n.xkm / 1000 : 0
  const dU = (got.n.u * got.n.pct) / 100
  const reactive = k * got.n.i * got.n.l * xPerM * sinFromCos(got.n.cos)
  if (reactive >= dU) {
    return invalid("Solo la reactancia ya gasta toda la caída admitida. Acorta el circuito o relaja el límite.", formula)
  }
  const sMin = (k * got.n.i * got.n.l * got.n.cos) / (g.g * (dU - reactive))
  const loaded: 2 | 3 = v.system === "1" ? 2 : 3
  const insul = insulOf(v)
  const method = methodOf(v)
  let floor = nextStandardSection(sMin)
  const notes = [
    `${MATERIALS[g.metal].label}, γ = ${g.g.toLocaleString("es-ES", { maximumFractionDigits: 2 })} m/(Ω·mm²).`,
    "La intensidad admisible es orientativa (IEC 60364-5-52, 30 °C, un circuito). No aplica factores de corrección.",
  ]
  const warnings: string[] = []
  if (floor == null) {
    return done(formula, [{ label: "Sección mínima por caída", value: sMin, unit: "mm²", primary: true }], {
      warnings: ["Supera 300 mm². Hay que repartir la carga o revisar los datos."],
      notes,
    })
  }
  if (g.metal === "al" && floor < 16) {
    notes.push("La tabla de aluminio usada aquí empieza en 16 mm².")
    floor = 16
  }
  const byCurrent = sectionForCurrent(g.metal, insul, loaded, method, got.n.i, floor)
  let recommended = floor
  if (byCurrent == null) {
    warnings.push("Ninguna sección de la tabla (hasta 300 mm²) admite esta intensidad en el método elegido.")
  } else if (byCurrent > floor) {
    recommended = byCurrent
    warnings.push("Por intensidad admisible hace falta más sección que por caída de tensión.")
  }
  const iz = ampacity(g.metal, insul, loaded, method, recommended)
  const real = dropAt(k, got.n.i, got.n.l, g.g, recommended, got.n.cos, xPerM)
  const realPct = (real / got.n.u) * 100
  const lines: Line[] = [
    { label: "Sección mínima por caída", value: sMin, unit: "mm²" },
    { label: "Sección recomendada", value: recommended, unit: "mm²", primary: true },
    { label: "Caída con esa sección", value: real, unit: "V" },
    { label: "Caída con esa sección", value: realPct, unit: "%" },
  ]
  if (iz != null) lines.push({ label: "Iz orientativa", value: iz, unit: "A" })
  return done(formula, lines, { warnings, notes })
}

export function solveMaxLength(v: Values): Outcome {
  const withX = v.xmode === "si"
  const formula = "L = ΔU / (k · I · (cos φ / (γ S) + X′ sen φ))"
  const g = gammaOrFail(v, formula)
  if (!g.ok) return g.outcome
  const specs: Spec[] = [
    { id: "s", label: "sección", kind: "pos" },
    { id: "i", label: "intensidad", kind: "pos" },
    { id: "cos", label: "cos φ", kind: "factor" },
    { id: "u", label: "tensión", kind: "pos" },
    { id: "pct", label: "caída máxima", kind: "pos" },
  ]
  if (withX) specs.push({ id: "xkm", label: "reactancia", kind: "nonneg" as const })
  const got = take(v, specs, formula)
  if (!got.ok) return got.outcome
  const k = systemK(v.system)
  const xPerM = withX ? got.n.xkm / 1000 : 0
  const dU = (got.n.u * got.n.pct) / 100
  const perM = k * got.n.i * (got.n.cos / (g.g * got.n.s) + xPerM * sinFromCos(got.n.cos))
  if (perM <= 0) return invalid("Con estos datos la caída por metro no es positiva.", formula)
  const l = dU / perM
  return done(formula, [
    { label: "Longitud máxima", value: l, unit: "m", primary: true },
  ], {
    notes: [
      "Longitud de un solo sentido, hasta el límite de caída indicado.",
      `${MATERIALS[g.metal].label}, γ = ${g.g.toLocaleString("es-ES", { maximumFractionDigits: 2 })} m/(Ω·mm²).`,
    ],
  })
}

export function solveConductorR(v: Values): Outcome {
  const formula = "R = L / (γθ · S) ;  γθ = γ20 / (1 + α (θ − 20))"
  const g = gammaOrFail(v, formula)
  if (!g.ok) return g.outcome
  const got = take(v, [
    { id: "l", label: "longitud", kind: "pos" },
    { id: "s", label: "sección", kind: "pos" },
  ], formula)
  if (!got.ok) return got.outcome
  const loop = v.loop === "loop" ? 2 : 1
  const r20 = (loop * got.n.l) / (MATERIALS[g.metal].gamma20 * got.n.s)
  const rt = (loop * got.n.l) / (g.g * got.n.s)
  return done(formula, [
    { label: "Resistencia a la temperatura", value: rt, unit: "Ω", primary: true },
    { label: "Resistencia a 20 °C", value: r20, unit: "Ω" },
    { label: "Conductividad usada", value: g.g, unit: "m/(Ω·mm²)" },
  ], {
    notes: [
      loop === 2 ? "Ida y vuelta: se cuentan los dos conductores." : "Un solo conductor.",
      `${MATERIALS[g.metal].label}. α = ${MATERIALS[g.metal].alpha} /°C.`,
    ],
  })
}

export function solveLosses(v: Values): Outcome {
  const formula = "P = n · I² · R ;  R = L / (γθ · S)"
  const g = gammaOrFail(v, formula)
  if (!g.ok) return g.outcome
  const got = take(v, [
    { id: "l", label: "longitud", kind: "pos" },
    { id: "s", label: "sección", kind: "pos" },
    { id: "i", label: "intensidad", kind: "pos" },
  ], formula)
  if (!got.ok) return got.outcome
  const n = v.system === "1" ? 2 : 3
  const r = got.n.l / (g.g * got.n.s)
  const p = n * got.n.i * got.n.i * r
  const lines: Line[] = [
    { label: "Pérdidas", value: p, unit: "W", primary: true },
    { label: "R de un conductor", value: r, unit: "Ω" },
  ]
  const notes = [v.system === "1" ? "Monofásico: n = 2." : "Trifásico: n = 3."]
  const hours = v.hours?.trim() ? take(v, [{ id: "hours", label: "tiempo", kind: "pos" }], formula) : null
  if (hours && !hours.ok) return hours.outcome
  if (hours && hours.ok) {
    lines.push({ label: "Energía perdida", value: (p * hours.n.hours) / 1000, unit: "kWh" })
    lines.push({ label: "Energía perdida", value: p * hours.n.hours * 3600, unit: "J" })
  }
  return done(formula, lines, { notes })
}

export function solveScc(v: Values): Outcome {
  const mode = v.mode || "z"
  if (mode === "z") {
    const formula = v.system === "1" ? "Icc = U / Z" : "Icc = U / (√3 · Z)"
    const got = take(v, [
      { id: "u", label: "tensión", kind: "pos" },
      { id: "z", label: "impedancia", kind: "pos" },
    ], formula)
    if (!got.ok) return got.outcome
    const icc = v.system === "1" ? got.n.u / got.n.z : got.n.u / (Math.sqrt(3) * got.n.z)
    return done(formula, [
      { label: "Corriente de cortocircuito", value: icc, unit: "A", primary: true },
      { label: "Corriente de cortocircuito", value: icc / 1000, unit: "kA" },
    ], {
      notes: [
        v.system === "1"
          ? "Monofásico: Z es la impedancia del bucle fase-neutro."
          : "Trifásico: Z es la impedancia de fase en el punto.",
      ],
    })
  }
  if (mode === "trafo") {
    const formula = "Icc = In · 100 / uk ;  In = S / (k · U)"
    const got = take(v, [
      { id: "skva", label: "potencia del transformador", kind: "pos" },
      { id: "u", label: "tensión secundaria", kind: "pos" },
      { id: "uk", label: "uk", kind: "pos" },
    ], formula)
    if (!got.ok) return got.outcome
    if (got.n.uk > 30) return invalid("uk parece un tanto por ciento fuera de lo normal (más del 30 %).", formula)
    const k = v.system === "1" ? 1 : Math.sqrt(3)
    const inn = (got.n.skva * 1000) / (k * got.n.u)
    const icc = (inn * 100) / got.n.uk
    return done(formula, [
      { label: "Icc en bornes", value: icc, unit: "A", primary: true },
      { label: "Icc en bornes", value: icc / 1000, unit: "kA" },
      { label: "Intensidad nominal", value: inn, unit: "A" },
    ], {
      notes: [
        "Red de potencia infinita: no incluye la impedancia de la red aguas arriba.",
        "S en kVA y uk en tanto por ciento (4 para un 4 %).",
      ],
    })
  }
  const formula = "Icc = U / (√3 · √(Rc² + (Xf + Xc)²))"
  const g = gammaOrFail(v, formula)
  if (!g.ok) return g.outcome
  const got = take(v, [
    { id: "u", label: "tensión de línea", kind: "pos" },
    { id: "icc0", label: "Icc aguas arriba", kind: "pos" },
    { id: "l", label: "longitud", kind: "pos" },
    { id: "s", label: "sección", kind: "pos" },
    { id: "xkm", label: "reactancia", kind: "nonneg" },
  ], formula)
  if (!got.ok) return got.outcome
  const xf = got.n.u / (Math.sqrt(3) * got.n.icc0)
  const rc = got.n.l / (g.g * got.n.s)
  const xc = (got.n.xkm * got.n.l) / 1000
  const z = Math.hypot(rc, xf + xc)
  const icc = got.n.u / (Math.sqrt(3) * z)
  return done(formula, [
    { label: "Icc al final de la línea", value: icc, unit: "A", primary: true },
    { label: "Icc al final de la línea", value: icc / 1000, unit: "kA" },
    { label: "R del conductor", value: rc, unit: "Ω" },
    { label: "X de la fuente", value: xf, unit: "Ω" },
  ], {
    notes: [
      "Estimación trifásica. La fuente se toma como reactancia pura (R de red ≈ 0).",
      "No es un cálculo IEC 60909 (no aplica el factor c ni la temperatura máxima de cortocircuito).",
    ],
  })
}

export function solveK2s2(v: Values): Outcome {
  const formula = "I²t = (k · S)² ;  Smin = I · √t / k"
  const got = take(v, [{ id: "s", label: "sección", kind: "pos" }], formula)
  if (!got.ok) return got.outcome
  const k = kFactor(metalOf(v), insulOf(v))
  const i2t = (k * got.n.s) ** 2
  const lines: Line[] = [
    { label: "Energía específica admisible", value: i2t, unit: "A²s", primary: true },
    { label: "k", value: k, unit: "" },
  ]
  const warnings: string[] = []
  const badges: string[] = []
  const hasFault = Boolean(v.ifault?.trim() || v.tfault?.trim())
  if (hasFault) {
    const fault = take(v, [
      { id: "ifault", label: "intensidad de defecto", kind: "pos" },
      { id: "tfault", label: "tiempo de disparo", kind: "pos" },
    ], formula)
    if (!fault.ok) return fault.outcome
    const letThrough = fault.n.ifault ** 2 * fault.n.tfault
    const sMin = (fault.n.ifault * Math.sqrt(fault.n.tfault)) / k
    lines.push({ label: "I²t del defecto", value: letThrough, unit: "A²s" })
    lines.push({ label: "Sección mínima", value: sMin, unit: "mm²" })
    if (letThrough > i2t) warnings.push("El cable no aguanta este defecto el tiempo indicado.")
    else badges.push("El I²t del defecto cabe en el cable")
  }
  return done(formula, lines, {
    warnings,
    badges,
    notes: ["k de IEC 60364-4-43: Cu PVC 115, Cu XLPE 143, Al PVC 76, Al XLPE 94."],
  })
}

export function solveEarth(v: Values): Outcome {
  const formula = "RA ≤ UL / IΔn"
  const got = take(v, [{ id: "idn", label: "sensibilidad del diferencial", kind: "pos" }], formula)
  if (!got.ok) return got.outcome
  const ul = v.ul === "25" ? 25 : 50
  const raMax = ul / got.n.idn
  const lines: Line[] = [{ label: "Resistencia de tierra máxima", value: raMax, unit: "Ω", primary: true }]
  const warnings: string[] = []
  const badges: string[] = []
  if (v.ra?.trim()) {
    const ra = take(v, [{ id: "ra", label: "resistencia de tierra", kind: "pos" }], formula)
    if (!ra.ok) return ra.outcome
    lines.push({ label: "RA medida", value: ra.n.ra, unit: "Ω" })
    if (ra.n.ra <= raMax) badges.push("Coordina con el diferencial")
    else warnings.push("RA es alta para este diferencial: no se garantiza UL.")
  }
  return done(formula, lines, {
    warnings,
    badges,
    notes: [`Tensión límite de contacto ${ul} V. IΔn en amperios (0,03 para 30 mA).`],
  })
}

export function solveNeutral(v: Values): Outcome {
  const formula = "In = √(Ia² + Ib² + Ic² − Ia·Ib − Ib·Ic − Ic·Ia)"
  const got = take(v, [
    { id: "ia", label: "intensidad fase A", kind: "nonneg" },
    { id: "ib", label: "intensidad fase B", kind: "nonneg" },
    { id: "ic", label: "intensidad fase C", kind: "nonneg" },
  ], formula)
  if (!got.ok) return got.outcome
  const { ia, ib, ic } = got.n
  const inside = ia * ia + ib * ib + ic * ic - ia * ib - ib * ic - ic * ia
  const inn = Math.sqrt(inside > 0 ? inside : 0)
  return done(formula, [{ label: "Intensidad de neutro", value: inn, unit: "A", primary: true }], {
    notes: ["Supone las tres fases a 120°. Si las intensidades son iguales, el neutro sale ~0."],
  })
}
