import { coordResultLines } from "./coordResults"
import { gammaAt } from "./materials"
import { done, invalid, type Outcome } from "./outcome"

/**
 * Portate CEI-UNEL 35024/1 y 35024/2. Solo celdas leídas en las fuentes del README.
 * Una sección, temperatura o número de circuitos que la tabla no publica avisa.
 */

type SystemId = "1" | "2" | "3" | "dc"

/** CEI-UNEL 35024/1, método 1U, cobre, PVC, 30 °C. Pose CEI 64-8 n.º 1. */
const PVC_1U: Record<string, { two: number; three: number }> = {
  "1.5": { two: 14.5, three: 13.5 },
  "2.5": { two: 19.5, three: 18 },
  "4": { two: 26, three: 24 },
  "6": { two: 34, three: 31 },
  "10": { two: 46, three: 42 },
  "16": { two: 61, three: 56 },
  "25": { two: 80, three: 73 },
  "35": { two: 99, three: 89 },
  "50": { two: 119, three: 108 },
  "70": { two: 151, three: 136 },
  "95": { two: 182, three: 164 },
  "120": { two: 210, three: 188 },
  "150": { two: 240, three: 216 },
  "185": { two: 273, three: 245 },
  "240": { two: 320, three: 286 },
}

/** k1 en aire, PVC. Tabla 6 del extracto ministerial de CEI-UNEL 35024/1. */
const K1_PVC: Record<string, number> = {
  "10": 1.22,
  "15": 1.17,
  "20": 1.12,
  "25": 1.06,
  "30": 1,
  "35": 0.94,
  "40": 0.87,
  "45": 0.79,
  "50": 0.71,
  "55": 0.61,
  "60": 0.5,
}

/** k2 en fascio. CEI-UNEL 35024/1, tabla de raggruppamento. Pose 1 va en tubo. */
const K2_BUNDLE: Record<string, number> = {
  "1": 1,
  "2": 0.8,
  "3": 0.7,
  "4": 0.65,
  "5": 0.6,
  "6": 0.57,
  "7": 0.54,
  "8": 0.52,
  "9": 0.5,
  "12": 0.45,
  "16": 0.41,
  "20": 0.38,
}

/**
 * CEI-UNEL 35024/2, Tabla I/1, unipolar H 750 V, revestido, pose 11,
 * cables en plano fijados a pared o techo, 2 cables. Columna leída en el manual KME.
 */
const MINERAL_POSE11: Record<string, number> = {
  "1.5": 25,
  "2.5": 34,
  "4": 45,
  "6": 57,
  "10": 77,
  "16": 102,
  "25": 133,
  "35": 163,
  "50": 202,
  "70": 247,
  "95": 296,
  "120": 340,
  "150": 388,
  "185": 440,
  "240": 514,
}

/** Tabla III, cable revestido expuesto al tacto, vaina 70 °C. 30 °C es la base. */
const K1_MINERAL: Record<string, number> = {
  "10": 1.26,
  "15": 1.2,
  "20": 1.14,
  "25": 1.07,
  "30": 1,
  "35": 0.93,
  "40": 0.85,
  "45": 0.76,
  "50": 0.67,
  "55": 0.57,
  "60": 0.45,
}

/** Tabla IV, pose 11, un solo estrato en pared. Hasta 9 circuitos. */
const K2_WALL: Record<string, number> = {
  "1": 1,
  "2": 0.85,
  "3": 0.79,
  "4": 0.75,
  "5": 0.73,
  "6": 0.72,
  "7": 0.72,
  "8": 0.71,
  "9": 0.7,
}

/** Serie comercial de la app, la misma que la ficha IEC. No es una tabla CEI. */
const MCB = [6, 10, 13, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400]
const FUSE = [2, 4, 6, 8, 10, 12, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400]

function keyOf(value: number): string {
  return String(value)
}

function k1Pvc(tempC: number): number | null {
  if (!Number.isInteger(tempC)) return null
  return K1_PVC[keyOf(tempC)] ?? null
}

function k2Bundle(circuits: number): number | null {
  if (!Number.isInteger(circuits)) return null
  return K2_BUNDLE[keyOf(circuits)] ?? null
}

function basePvc(section: number, loaded: 2 | 3): number | null {
  const row = PVC_1U[keyOf(section)]
  if (!row) return null
  return loaded === 3 ? row.three : row.two
}

export type CeiInsulatedJob = {
  method: string
  metal: string
  insulation: string
  section: number
  ambientC: number
  loaded: 2 | 3
  parallel: number
  circuits: number
  reduceParallels: boolean
}

export function insulatedCei(job: CeiInsulatedJob): Outcome {
  const formula = "Iz = I0 · k1 · k2 · n"
  if (job.method !== "1") return invalid("Solo está cargada la pose 1 unipolar, método 1U.", formula)
  if (job.metal !== "cu") return invalid("La tabla 1U cargada es de cobre. El aluminio no está en esa reproducción.", formula)
  if (job.insulation !== "pvc") {
    return invalid("El formulario pide XLPE y la tabla cargada distingue EPR, no XLPE. No se igualan los dos aislantes.", formula)
  }
  if (!Number.isInteger(job.parallel) || job.parallel < 1) return invalid("Los paralelos tienen que ser un entero, como mínimo 1.", formula)
  if (!Number.isInteger(job.circuits) || job.circuits < 1) return invalid("Los circuitos tienen que ser un entero, como mínimo 1.", formula)
  const base = basePvc(job.section, job.loaded)
  if (base == null) {
    return invalid("Esa sección no tiene portata en el método 1U de cobre PVC. La tabla marca un guion y no se inventa el amperio.", formula)
  }
  const k1 = k1Pvc(job.ambientC)
  if (k1 == null) return invalid("Esa temperatura no está en la tabla k1 de PVC. No se interpola.", formula)
  const grouped = job.reduceParallels ? job.circuits * job.parallel : job.circuits
  const k2 = k2Bundle(grouped)
  if (k2 == null) return invalid("Ese número de circuitos no está en la tabla k2 de fascio. No se interpola.", formula)
  const izOne = base * k1 * k2
  const lines = [
    { label: "Iz corregida", value: izOne * job.parallel, unit: "A", primary: true },
    { label: "Iz de tabla", value: base, unit: "A" },
  ]
  if (job.parallel > 1) lines.push({ label: "Iz de un conductor", value: izOne, unit: "A" })
  return done(formula, lines, {
    notes: [
      "CEI 64-8 pose 1, unipolar sin vaina en tubo dentro de muro aislante, método CEI-UNEL 35024/1 1U, cobre PVC, 30 °C.",
      `k1 = ${k1.toLocaleString("es-ES")} y k2 = ${k2.toLocaleString("es-ES")} para ${grouped} circuito${grouped === 1 ? "" : "s"}.`,
      job.reduceParallels
        ? "Los paralelos entran en el recuento de circuitos del factor k2."
        : "Sin reducción por paralelos: k2 usa solo los circuitos indicados.",
    ],
  })
}

export type CeiMineralJob = {
  method: string
  kind: string
  series: string
  section: number
  loaded: string
  ambientC: number
  parallel: number
  circuits: number
}

export function mineralCei(job: CeiMineralJob): Outcome {
  const formula = "Iz = I0 · k1 · k2 · n"
  if (job.method !== "11") return invalid("Solo está cargada la pose 11 unipolar.", formula)
  if (job.kind !== "pvc") return invalid("El formulario CEI de mineral es cable revestido de PVC.", formula)
  if (job.series !== "750") return invalid("Solo está cargada la serie de trabajo pesado hasta 750 V.", formula)
  if (job.loaded !== "2") return invalid("Solo está cargada la columna de 2 cables en plano.", formula)
  if (!Number.isInteger(job.parallel) || job.parallel < 1) return invalid("Los paralelos tienen que ser un entero, como mínimo 1.", formula)
  if (!Number.isInteger(job.circuits) || job.circuits < 1) return invalid("Los circuitos tienen que ser un entero, como mínimo 1.", formula)
  const base = MINERAL_POSE11[keyOf(job.section)]
  if (base == null) return invalid("Esa sección no está en la tabla mineral cargada.", formula)
  const k1 = Number.isInteger(job.ambientC) ? (K1_MINERAL[keyOf(job.ambientC)] ?? null) : null
  if (k1 == null) return invalid("Esa temperatura no está en la Tabla III del cable revestido. No se interpola.", formula)
  const grouped = job.circuits * job.parallel
  const k2 = K2_WALL[keyOf(grouped)] ?? null
  if (k2 == null) return invalid("La tabla de pose 11 llega a 9 circuitos. Por encima no se inventa el factor.", formula)
  const izOne = base * k1 * k2
  return done(formula, [
    { label: "Iz corregida", value: izOne * job.parallel, unit: "A", primary: true },
    { label: "Iz de tabla", value: base, unit: "A" },
  ], {
    notes: [
      "CEI-UNEL 35024/2, Tabla I/1, unipolar H 750 V revestido, pose 11, 2 cables en plano fijados a pared o techo, 30 °C.",
      `k1 = ${k1.toLocaleString("es-ES")} (Tabla III, revestido expuesto al tacto). k2 = ${k2.toLocaleString("es-ES")} (Tabla IV, pose 11).`,
      "El factor 0,9 de cable desnudo no se aplica: el formulario es cable revestido.",
    ],
  })
}

export type CeiCoordJob = {
  system: SystemId
  voltage: number
  powerW: number
  cosPhi: number
  lengthM: number
  dropPct: number
  method: string
  ambientC: number
  metal: string
  insulation: string
  circuits: number
  maxSection: number
  sameConduit: boolean
  increasePct: number
  device: "mcb" | "fuse"
}

function currentOf(system: SystemId, voltage: number, powerW: number, cosPhi: number): number | null {
  if (!(voltage > 0) || !(powerW > 0) || !(cosPhi > 0)) return null
  if (system === "3") return powerW / (Math.sqrt(3) * voltage * cosPhi)
  if (system === "dc") return powerW / voltage
  return powerW / (voltage * cosPhi)
}

export function coordinateCei(job: CeiCoordJob): Outcome {
  const formula = "Ib ≤ In ≤ Iz; Iz = I0 · k1 · k2 · n.  P = n · I² · R"
  if (job.method !== "1") return invalid("Solo está cargada la pose 1 unipolar.", formula)
  if (job.metal !== "cu") return invalid("La coordinación CEI cargada usa la tabla de cobre. El aluminio no está en esa reproducción.", formula)
  if (job.insulation !== "pvc") {
    return invalid("El formulario ofrece XLPE y la tabla cargada es EPR o PVC. No se toma XLPE como EPR.", formula)
  }
  if (!(job.voltage > 0) || !(job.lengthM > 0) || !(job.dropPct > 0)) {
    return invalid("Tensión, longitud y caída máxima tienen que ser mayores que cero.", formula)
  }
  if (job.system !== "dc" && !(job.cosPhi > 0 && job.cosPhi <= 1)) {
    return invalid("El factor de potencia tiene que estar entre 0 y 1.", formula)
  }
  if (!(job.increasePct >= 0)) return invalid("El aumento de carga no puede ser negativo.", formula)
  if (!Number.isInteger(job.circuits) || job.circuits < 1) return invalid("Los circuitos tienen que ser un entero, como mínimo 1.", formula)
  const k1 = k1Pvc(job.ambientC)
  if (k1 == null) return invalid("Esa temperatura no está en la tabla k1 de PVC. No se interpola.", formula)
  const ib0 = currentOf(job.system, job.voltage, job.powerW, job.cosPhi)
  if (ib0 == null) return invalid("No se puede calcular la corriente de empleo.", formula)
  const ib = ib0 * (1 + job.increasePct / 100)
  const loaded: 2 | 3 = job.system === "3" ? 3 : 2
  const gamma = gammaAt("cu", 70)
  if (gamma == null) return invalid("No se puede calcular la conductividad.", formula)
  const ratings = job.device === "fuse" ? FUSE : MCB
  const dropLimit = (job.voltage * job.dropPct) / 100
  const kDrop = job.system === "3" ? Math.sqrt(3) : 2
  const cos = job.system === "dc" ? 1 : job.cosPhi

  for (let parallel = 1; parallel <= 6; parallel += 1) {
    for (const section of Object.keys(PVC_1U).map(Number).sort((a, b) => a - b)) {
      if (section > job.maxSection + 1e-9) continue
      const base = basePvc(section, loaded)
      if (base == null) continue
      const grouped = job.sameConduit ? job.circuits * parallel : job.circuits
      const k2 = k2Bundle(grouped)
      if (k2 == null) continue
      const iz = base * k1 * k2 * parallel
      const device = ratings.find((rating) => rating + 1e-9 >= ib && rating <= iz + 1e-9)
      if (device == null) continue
      const dropV = (kDrop * job.lengthM * ib * cos) / (gamma * parallel * section)
      if (dropV > dropLimit + 1e-6) continue
      const shown = coordResultLines({
        section,
        parallel,
        employmentA: ib0,
        ratings,
        designA: ib,
        ampacityA: iz,
        dropV,
        dropPct: (dropV / job.voltage) * 100,
        voltage: job.voltage,
        lengthM: job.lengthM,
        gamma,
        system: job.system,
        powerW: job.powerW,
        metal: "cu",
        insulation: "pvc",
        energy: "cei",
      })
      return done(formula, shown.lines, {
        notes: [
          "CEI 64-8, coordinación Ib ≤ In ≤ Iz. Portata de CEI-UNEL 35024/1, método 1U, cobre PVC.",
          `k1 = ${k1.toLocaleString("es-ES")}, k2 = ${k2.toLocaleString("es-ES")}.`,
          "La corriente nominal muestra los calibres de la serie comercial ya usada en la ficha IEC. No es una tabla de calibres CEI.",
          "La caída usa γ del cobre a 70 °C, el modelo de conductividad del resto de la app.",
          job.increasePct > 0 ? "La caída usa la corriente con el aumento de carga. La pérdida usa la corriente de empleo." : "",
          ...shown.notes,
        ].filter((note) => note !== ""),
      })
    }
  }
  return invalid("Ninguna sección de la tabla 1U, hasta el máximo indicado, cumple Ib ≤ In ≤ Iz y la caída.", formula)
}
