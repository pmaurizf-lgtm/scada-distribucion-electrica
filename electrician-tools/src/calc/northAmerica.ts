import { coordResultLines } from "./coordResults"
import { gammaAt } from "./materials"
import { done, invalid, type Outcome } from "./outcome"

/**
 * Ampacidades NEC y CEC copiadas solo de reproducciones citadas en el README.
 * Una talla que la tabla no publica queda fuera y el cálculo avisa.
 */

export type NaSystem = "1" | "2" | "3" | "dc"
export type NaCode = "nec" | "cec"

type SizeRow = { id: string; label: string; kcmil: number; mm2: number; amp60: number }

/** Sección geométrica: mm² = kcmil × 0,5067. No es una celda de ampacidad. */
function mm2Of(kcmil: number): number {
  return kcmil * 0.5067
}

/**
 * NEC Table 310.16, cobre, 60 °C, tipos TW y UF.
 * Reproducción: HELUKABEL, «Allowable Ampacity Tables», NFPA 70 NEC 2023.
 * CEC Table 2, cobre, 60 °C: los mismos amperios en hongbinli.ca (CSA C22.1:24)
 * y en ETEM Engineering. La tabla CEC no se copia de otra norma: se contrastó
 * fila a fila con esas dos reproducciones.
 */
const CU_60: SizeRow[] = [
  ["14", 4.11, 15],
  ["12", 6.53, 20],
  ["10", 10.38, 30],
  ["8", 16.51, 40],
  ["6", 26.24, 55],
  ["4", 41.74, 70],
  ["3", 52.62, 85],
  ["2", 66.36, 95],
  ["1", 83.69, 110],
  ["1/0", 105.6, 125],
  ["2/0", 133.1, 145],
  ["3/0", 167.8, 165],
  ["4/0", 211.6, 195],
  ["250", 250, 215],
  ["300", 300, 240],
  ["350", 350, 260],
  ["400", 400, 280],
  ["500", 500, 320],
  ["600", 600, 350],
  ["700", 700, 385],
  ["750", 750, 400],
  ["800", 800, 410],
  ["900", 900, 435],
  ["1000", 1000, 455],
  ["1250", 1250, 495],
  ["1500", 1500, 525],
  ["1750", 1750, 545],
  ["2000", 2000, 555],
].map(([id, kcmil, amp60]) => ({
  id: String(id),
  label: Number(id) >= 250 ? `${id} kcmil` : `${id} AWG`,
  kcmil: Number(kcmil),
  mm2: mm2Of(Number(kcmil)),
  amp60: Number(amp60),
}))

/** NEC 240.4(D) y CEC Rule 14-104 2): tope del dispositivo, cobre. */
const SMALL_CAP: Record<string, number> = { "14": 15, "12": 20, "10": 30 }

/** NEC 240.6(A). CEC Table 13, serie citada hasta 400 A en resúmenes públicos. */
const NEC_RATINGS = [15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 110, 125, 150, 175, 200, 225, 250, 300, 350, 400, 450, 500, 600, 700, 800, 1000, 1200, 1600, 2000, 2500, 3000, 4000, 5000, 6000]
const CEC_RATINGS = [15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 110, 125, 150, 175, 200, 225, 250, 300, 350, 400]

/**
 * NEC Table 310.21 / 310.15(B)(21), cobre desnudo, aire libre, 40 °C.
 * Reproducción: InspectApedia, Article 310, Table 310.21.
 * Tallas del formulario que la tabla no trae (14, 12, 10, 3, 1, 350…) no se rellenan.
 */
const NEC_BARE: Record<string, number> = {
  "8": 98,
  "6": 124,
  "4": 155,
  "2": 209,
  "1/0": 282,
  "2/0": 329,
  "3/0": 382,
  "4/0": 444,
  "250": 494,
  "300": 556,
  "500": 773,
  "750": 1000,
  "1000": 1193,
}

export function sizeRow(id: string): SizeRow | undefined {
  return CU_60.find((row) => row.id === id)
}

/** Solo una fila citada. Un mm² que no coincide con esa fila no recibe ampacidad. */
export function sizeIdFromMm2(mm2: number): string | null {
  const row = CU_60.find((item) => Math.abs(item.mm2 - mm2) <= 0.03)
  return row ? row.id : null
}

function loadedOf(system: NaSystem): number {
  return system === "3" ? 3 : 2
}

function currentOf(system: NaSystem, voltage: number, powerW: number, cosPhi: number): number | null {
  if (!(voltage > 0) || !(powerW >= 0) || !(cosPhi > 0)) return null
  if (system === "3") return powerW / (Math.sqrt(3) * voltage * cosPhi)
  if (system === "dc") return powerW / voltage
  return powerW / (voltage * cosPhi)
}

function necTempFactor(ambient: string): number | null {
  if (ambient === "26-30") return 1
  if (ambient === "36-40") return 0.82
  return null
}

/** CEC Table 5A: por encima de 30 °C. El formulario de canalización solo ofrece 26–30 °C. */
function cecTempFactor(ambient: string): number | null {
  if (ambient === "26-30") return 1
  return null
}

function necGroupFactor(count: string): number | null {
  if (count === "lt4") return 1
  if (count === "4-6") return 0.8
  return null
}

function cecGroupFactor(count: string): number | null {
  if (count === "1-3" || count === "lt4") return 1
  if (count === "4-6") return 0.8
  return null
}

function groupFactor(code: NaCode, count: string): number | null {
  return code === "nec" ? necGroupFactor(count) : cecGroupFactor(count)
}

function tempFactor(code: NaCode, ambient: string): number | null {
  return code === "nec" ? necTempFactor(ambient) : cecTempFactor(ambient)
}

/**
 * Corriente que debe cubrir el conductor.
 * NEC 210.19(A)(1): no continua + 125 % de la continua, salvo equipo al 100 %.
 * CEC 8-104: la carga continua no pasa del 80 % (o del 100 %) de la ampacidad,
 * y la carga total no pasa de la ampacidad. El 80 % equivale a 125 %.
 */
export function requiredAmpacity(code: NaCode, continuousA: number, noncontinuousA: number, rating: "80" | "100"): number {
  const total = continuousA + noncontinuousA
  if (rating === "100") return total
  if (code === "nec") return noncontinuousA + 1.25 * continuousA
  return Math.max(total, continuousA / 0.8)
}

function dropVolts(system: NaSystem, lengthM: number, current: number, cosPhi: number, mm2: number, parallel: number): number | null {
  const gamma = gammaAt("cu", 60)
  if (gamma == null || !(mm2 > 0) || !(parallel >= 1)) return null
  const k = system === "3" ? Math.sqrt(3) : 2
  const cos = system === "dc" ? 1 : cosPhi
  return (k * lengthM * current * cos) / (gamma * parallel * mm2)
}

function parallelAllowed(row: SizeRow): boolean {
  return row.kcmil + 1e-9 >= 105.6
}

export type RacewayJob = {
  code: NaCode
  system: NaSystem
  voltage: number
  continuousW: number
  noncontinuousW: number
  cosPhi: number
  lengthM: number | null
  dropPct: number | null
  ambient: string
  count: string
  maxKcmil: number
  sameConduit: boolean
  rating: "80" | "100"
  pickDevice: boolean
}

function corrected(row: SizeRow, kt: number, kg: number): number {
  return row.amp60 * kt * kg
}

type RacewayPick = {
  formula: string
  row: SizeRow
  parallel: number
  izTotal: number
  need: number
  employment: number
  dropV: number | null
  dropPct: number | null
  notes: string[]
}

function racewayFormula(job: RacewayJob): string {
  return job.code === "nec"
    ? "I = P / (U · cos φ); Iz = I_tabla · kt · kg; carga de cálculo = no continua + 125 % · continua"
    : "I = P / (U · cos φ); Iz = I_tabla · kt · kg; ampacidad ≥ máx(carga total, carga continua / 0,80)"
}

function searchRaceway(job: RacewayJob): { ok: true; pick: RacewayPick } | { ok: false; outcome: Outcome } {
  const formula = racewayFormula(job)
  if (!(job.voltage > 0)) return { ok: false, outcome: invalid("La tensión tiene que ser mayor que cero.", formula) }
  if (job.system !== "dc" && !(job.cosPhi > 0 && job.cosPhi <= 1)) {
    return { ok: false, outcome: invalid("El factor de potencia tiene que estar entre 0 y 1.", formula) }
  }
  if (job.continuousW < 0 || job.noncontinuousW < 0 || job.continuousW + job.noncontinuousW <= 0) {
    return { ok: false, outcome: invalid("Indica una carga continua, una no continua, o las dos.", formula) }
  }
  if (!(job.maxKcmil > 0)) return { ok: false, outcome: invalid("El tamaño máximo tiene que ser mayor que cero.", formula) }
  const kt = tempFactor(job.code, job.ambient)
  if (kt == null) {
    return { ok: false, outcome: invalid("Esa temperatura ambiente no está en la tabla de corrección cargada para esta norma.", formula) }
  }
  if (job.count !== "lt4" && job.count !== "1-3" && job.count !== "4-6") {
    return { ok: false, outcome: invalid("Ese número de conductores no está en la tabla de agrupamiento cargada.", formula) }
  }
  const baseCount = loadedOf(job.system)
  const iCont = currentOf(job.system, job.voltage, job.continuousW, job.cosPhi)
  const iNon = currentOf(job.system, job.voltage, job.noncontinuousW, job.cosPhi)
  if (iCont == null || iNon == null) return { ok: false, outcome: invalid("No se puede calcular la corriente.", formula) }
  const need = requiredAmpacity(job.code, iCont, iNon, job.rating)
  const iTotal = iCont + iNon
  const dropLimit = job.lengthM != null && job.dropPct != null ? (job.voltage * job.dropPct) / 100 : null

  for (let parallel = 1; parallel <= 6; parallel += 1) {
    for (const row of CU_60) {
      if (row.kcmil > job.maxKcmil + 1e-9) continue
      if (parallel > 1 && !parallelAllowed(row)) continue
      const conductors = job.sameConduit ? baseCount * parallel : baseCount
      const declaredHigh = job.count === "4-6"
      const countKey = conductors > 6 ? "" : declaredHigh || conductors >= 4 ? "4-6" : job.code === "cec" ? "1-3" : "lt4"
      const kg = countKey ? groupFactor(job.code, countKey) : null
      if (kg == null) continue
      const izOne = corrected(row, kt, kg)
      const izTotal = izOne * parallel
      if (izTotal + 1e-9 < need) continue
      let dropV: number | null = null
      if (dropLimit != null && job.lengthM != null) {
        dropV = dropVolts(job.system, job.lengthM, iTotal, job.cosPhi, row.mm2, parallel)
        if (dropV == null || dropV > dropLimit + 1e-6) continue
      }
      const notes = [
        job.system === "2" ? "Bifásica: I = P / (U · cos φ). No se usa √3." : "",
        `${row.label}. Cobre, 60 °C, TW/UF. ${job.code === "nec" ? "NEC Table 310.16" : "CEC Table 2"}.`,
        `kt = ${kt.toLocaleString("es-ES")} (${job.code === "nec" ? "NEC Table 310.15(B)(1)(1)" : "CEC: Table 5A no corrige a 30 °C o menos"}). kg = ${kg.toLocaleString("es-ES")}.`,
        job.rating === "80"
          ? "Carga continua al 125 % (protección al 80 %)."
          : "Equipo marcado al 100 %: la continua cuenta al 100 %.",
        "La caída usa la sección geométrica del calibre y γ del cobre a 60 °C, el mismo modelo de conductividad del resto de la app.",
      ]
      if (parallel > 1) {
        notes.push(job.code === "nec" ? "Paralelos desde 1/0 AWG, NEC 310.10(G)." : "Paralelos desde 1/0 AWG, CEC Rule 12-108.")
      }
      return {
        ok: true,
        pick: {
          formula,
          row,
          parallel,
          izTotal,
          need,
          employment: iTotal,
          dropV,
          dropPct: dropV == null ? null : (dropV / job.voltage) * 100,
          notes: notes.filter((note) => note !== ""),
        },
      }
    }
  }
  return {
    ok: false,
    outcome: invalid(
      "Ningún calibre de la tabla, hasta el máximo indicado, cubre la corriente de cálculo y la caída. Por debajo de 1/0 AWG no se ponen paralelos.",
      formula,
    ),
  }
}

function racewayShown(job: RacewayJob, pick: RacewayPick) {
  const ratings = job.code === "nec" ? NEC_RATINGS : CEC_RATINGS
  const cap = SMALL_CAP[pick.row.id]
  const ceiling = cap == null ? pick.izTotal : Math.min(pick.izTotal, cap)
  return {
    ratings,
    cap,
    ceiling,
    shown: coordResultLines({
      section: pick.row.mm2,
      parallel: pick.parallel,
      employmentA: pick.employment,
      ratings,
      designA: pick.need,
      ampacityA: pick.izTotal,
      rangeCeilingA: ceiling,
      dropV: pick.dropV,
      dropPct: pick.dropPct,
      voltage: job.voltage,
      lengthM: job.lengthM,
      gamma: gammaAt("cu", 60),
      system: job.system,
      powerW: job.continuousW + job.noncontinuousW,
      metal: "cu",
      insulation: "pvc",
      energy: "na",
    }),
  }
}

export function sizeRaceway(job: RacewayJob): Outcome {
  const found = searchRaceway(job)
  if (!found.ok) return found.outcome
  const pick = found.pick
  const { shown } = racewayShown(job, pick)
  return done(`${pick.formula}.  P = n · I² · R`, shown.lines, {
    notes: [
      ...pick.notes,
      "La corriente nominal muestra los calibres con la corriente de cálculo ≤ In y el tope de ampacidad o de conductor pequeño. El formulario de dimensionamiento no pide el dispositivo.",
      ...shown.notes,
    ],
    badges: [pick.row.label],
  })
}

export function coordinateRaceway(job: RacewayJob): Outcome {
  const found = searchRaceway({ ...job, pickDevice: true })
  if (!found.ok) return found.outcome
  const pick = found.pick
  const { ratings, cap, ceiling, shown } = racewayShown(job, pick)
  const device = ratings.find((rating) => rating + 1e-9 >= pick.need && rating <= ceiling + 1e-9)
  if (device == null) {
    if (job.code === "cec" && pick.need > 400) {
      return invalid("La serie de Table 13 cargada llega a 400 A. Por encima no se elige un calibre de dispositivo.", pick.formula)
    }
    return invalid(
      "Ningún calibre deja un dispositivo normalizado entre la corriente de cálculo y la ampacidad corregida. No se aplica el salto al calibre superior.",
      pick.formula,
    )
  }
  return done(pick.formula + "; In entre la corriente de cálculo y la ampacidad.  P = n · I² · R", shown.lines, {
    notes: [
      ...pick.notes,
      job.code === "nec"
        ? "La corriente nominal sale de NEC 240.6(A). No se usa el permiso de 240.4(B) de subir al calibre siguiente."
        : "La corriente nominal sale de la serie de CEC Table 13 citada hasta 400 A. No se usa el salto de Rule 14-104 1) a).",
      cap != null ? `Tope de conductor pequeño: ${cap} A.` : "Sin tope de conductor pequeño para este calibre.",
      job.lengthM != null && job.dropPct != null
        ? "La caída se comprueba con la longitud y el límite del formulario."
        : "Sin longitud no se comprueba la caída.",
      job.rating === "100" ? "Selector al 100 % de la corriente nominal." : "Selector al 80 % de la corriente nominal.",
      ...shown.notes,
    ],
    badges: [pick.row.label],
  })
}

export type InsulatedNaJob = {
  code: NaCode
  sizeId: string
  ambient: string
  count: string
  parallel: number
  reduceParallels: boolean
}

export function insulatedNa(job: InsulatedNaJob): Outcome {
  const formula = "Iz = I_tabla · kt · kg · n"
  const row = sizeRow(job.sizeId)
  if (!row) return invalid("Ese calibre no está en la tabla de 60 °C cargada. No se inventa la celda.", formula)
  if (!Number.isInteger(job.parallel) || job.parallel < 1) return invalid("Los paralelos tienen que ser un entero, como mínimo 1.", formula)
  if (job.parallel > 1 && !parallelAllowed(row)) {
    return invalid("Los paralelos empiezan en 1/0 AWG. Por debajo no se calcula un conjunto en paralelo.", formula)
  }
  const kt = tempFactor(job.code, job.ambient)
  if (kt == null) return invalid("Esa temperatura ambiente no está en la tabla de corrección cargada.", formula)
  const kg = groupFactor(job.code, job.count)
  if (kg == null) return invalid("Ese número de conductores no está en la tabla de agrupamiento cargada.", formula)
  const izOne = corrected(row, kt, kg)
  const n = job.parallel
  const lines = [
    { label: "Iz corregida", value: izOne * n, unit: "A", primary: true },
    { label: "Iz de tabla", value: row.amp60, unit: "A" },
  ]
  if (n > 1) lines.push({ label: "Iz de un conductor", value: izOne, unit: "A" })
  return done(formula, lines, {
    notes: [
      `${row.label}, cobre, 60 °C. ${job.code === "nec" ? "NEC Table 310.16" : "CEC Table 2"}.`,
      `kt = ${kt.toLocaleString("es-ES")}, kg = ${kg.toLocaleString("es-ES")}.`,
      job.reduceParallels
        ? "El interruptor de reducción está activo. El recuento del formulario ya es el total de conductores; no se vuelve a multiplicar."
        : "Sin reducción adicional por paralelos: se usa el recuento de conductores del formulario.",
    ],
  })
}

export function bareNec(job: { sizeId: string; ambient: string; parallel: number }): Outcome {
  const formula = "Iz = I_tabla 310.21 · n"
  const base = NEC_BARE[job.sizeId]
  if (base == null) {
    return invalid("Este calibre no está en NEC Table 310.21. No se inventa la celda.", formula)
  }
  if (job.ambient !== "36-40") {
    return invalid(
      "Table 310.21 está dada a 40 °C. El factor para 26–30 °C no se aplica: no quedó citada la columna de temperatura del conductor desnudo.",
      formula,
    )
  }
  if (!Number.isInteger(job.parallel) || job.parallel < 1) return invalid("Los paralelos tienen que ser un entero, como mínimo 1.", formula)
  const row = sizeRow(job.sizeId)
  if (job.parallel > 1 && (!row || !parallelAllowed(row))) {
    return invalid("Los paralelos empiezan en 1/0 AWG.", formula)
  }
  return done(formula, [
    { label: "Iz", value: base * job.parallel, unit: "A", primary: true },
    { label: "Iz de tabla", value: base, unit: "A" },
  ], {
    notes: [
      "NEC Table 310.21, cobre desnudo, aire libre, 40 °C, conductor a 80 °C, viento de 2 ft/s.",
      "La banda 36–40 °C del formulario se toma como la base de 40 °C de la tabla, factor 1.",
      "Menos de 4 conductores: no entra el factor de agrupamiento de canalización.",
    ],
  })
}

export function bareCec(): Outcome {
  return invalid(
    "No hay una reproducción citada de CEC Table 66 con los amperios de cada calibre. No se copian los valores de la tabla NEC ni se inventan amperios.",
    "Iz de conductor desnudo CEC",
  )
}
