import { coordResultLines } from "./coordResults"
import { dropGamma, MATERIALS, type Metal } from "./materials"
import { done, invalid, type Outcome } from "./outcome"

/**
 * Intensidades de UNE-HD 60364-5-52 (tablas B.52.2 a B.52.13 y B.52.6 a B.52.9),
 * copiadas del extracto de métodos de instalación de Top Cable.
 * Una celda ilegible o ausente queda en null y el cálculo no la inventa.
 * «-» = la tabla trae un guion (ese método no da valor).
 */

export type MethodId = "A1" | "A2" | "B1" | "B2" | "C" | "E" | "F"
export type SystemId = "1" | "2" | "3" | "dc"
export type InsulationId = "pvc" | "xlpe"

export const IEC_METHODS: { id: MethodId; label: string }[] = [
  { id: "A1", label: "1 - A1 Unipolar" },
  { id: "A2", label: "2 - A2 Multipolar" },
  { id: "B1", label: "3 - B1 Unipolar" },
  { id: "B2", label: "4 - B2 Multipolar" },
  { id: "C", label: "5 - C En superficie" },
  { id: "E", label: "6 - E Multipolar al aire" },
  { id: "F", label: "7 - F Unipolar al aire, en contacto" },
]

type Abc = [number, number | null, number | null, number | null, number | null, number | null]
type Air = [number, number | null, number | null, number | null, number | null]

function cell(raw: string): number | null {
  return raw === "-" ? null : Number(raw)
}

function abc(text: string): Abc[] {
  return text
    .trim()
    .split("\n")
    .map((line) => {
      const [s, a1, a2, b1, b2, c] = line.trim().split(/\s+/)
      return [Number(s), cell(a1), cell(a2), cell(b1), cell(b2), cell(c)]
    })
}

function air(text: string): Air[] {
  return text
    .trim()
    .split("\n")
    .map((line) => {
      const [s, e2, e3, f2, f3] = line.trim().split(/\s+/)
      return [Number(s), cell(e2), cell(e3), cell(f2), cell(f3)]
    })
}

/** PVC, dos conductores cargados, cobre. Tabla B.52.2. */
const PVC2_CU = abc(`
1.5 14.5 14 17.5 16.5 19.5
2.5 19.5 18.5 24 23 27
4 26 25 32 30 36
6 34 32 41 38 46
10 46 43 57 52 63
16 61 57 76 69 85
25 80 75 101 90 112
35 99 92 125 111 138
50 119 110 151 133 168
70 151 139 192 168 213
95 182 167 232 201 258
120 210 192 269 232 299
150 240 219 300 258 344
185 273 248 341 294 392
240 321 291 400 344 461
300 367 334 458 394 530
`)

/** PVC, dos conductores cargados, aluminio. Tabla B.52.2. */
const PVC2_AL = abc(`
2.5 15 14.5 18.5 17.5 21
4 20 19.5 25 24 28
6 26 25 32 30 36
10 36 33 44 41 49
16 48 44 60 54 66
25 63 58 79 71 83
35 77 71 97 86 103
50 93 86 118 104 125
70 118 108 150 131 160
95 142 130 181 157 195
120 164 150 210 181 226
150 189 172 234 201 261
185 215 195 266 230 298
240 252 229 312 269 352
300 289 263 358 308 406
`)

/**
 * PVC, tres conductores cargados, cobre. Tabla B.52.4.
 * En 4 mm² el extracto pone B1 = 26, por debajo de B2 = 27. Se usa 28 A,
 * valor de la misma columna en reproducciones coherentes de la tabla.
 */
const PVC3_CU = abc(`
1.5 13.5 13 15.5 15 17.5
2.5 18 17.5 21 20 24
4 24 23 28 27 32
6 31 29 36 34 41
10 42 39 50 46 57
16 56 52 68 62 76
25 73 68 89 80 96
35 89 83 110 99 119
50 108 99 134 118 144
70 136 125 171 149 184
95 164 150 207 179 223
120 188 172 239 206 259
150 216 196 262 225 299
185 245 223 296 255 341
240 286 261 346 297 403
300 328 298 394 339 464
`)

/** PVC, tres conductores, aluminio. En 6 mm² B1 del extracto (26) queda bajo B2; se usa 28 A. */
const PVC3_AL = abc(`
2.5 14 13.5 16.5 15.5 18.5
4 18.5 17.5 22 21 25
6 24 23 28 27 32
10 32 31 39 36 44
16 43 41 53 48 59
25 57 53 70 62 73
35 70 65 86 77 90
50 84 78 104 92 110
70 107 98 133 116 140
95 129 118 161 139 170
120 149 135 186 160 197
150 170 155 204 176 227
185 194 176 230 199 259
240 227 207 269 232 305
300 261 237 306 265 351
`)

/** XLPE, dos conductores, cobre. Tabla B.52.3. */
const XLPE2_CU = abc(`
1.5 19 18.5 23 22 24
2.5 26 25 31 30 33
4 35 33 42 40 45
6 45 42 54 51 58
10 61 57 75 69 80
16 81 76 100 91 107
25 106 99 133 119 138
35 131 121 164 146 171
50 158 145 198 175 209
70 200 183 253 221 269
95 241 220 306 265 328
120 278 253 354 305 382
150 318 290 393 334 441
185 362 329 449 384 506
240 424 386 528 459 599
300 486 442 603 532 693
`)

/** XLPE, dos conductores, aluminio. Tabla B.52.3. La columna C de 25 mm² es 101 A, como en la tabla. */
const XLPE2_AL = abc(`
2.5 20 19.5 25 23 26
4 27 26 33 31 35
6 35 33 43 40 45
10 48 45 59 54 62
16 64 60 79 72 84
25 84 78 105 94 101
35 103 96 130 115 126
50 125 115 157 138 154
70 158 145 200 175 198
95 191 175 242 210 241
120 220 201 281 242 280
150 253 230 307 261 324
185 288 262 351 300 371
240 338 307 412 358 439
300 387 352 471 415 508
`)

/** XLPE, tres conductores, cobre. Tabla B.52.5. */
const XLPE3_CU = abc(`
1.5 17 16.5 20 19.5 22
2.5 23 22 26 26 30
4 31 30 37 35 40
6 40 38 48 44 52
10 54 51 66 60 71
16 73 68 88 80 96
25 95 89 117 105 119
35 117 109 144 128 147
50 141 130 175 154 179
70 179 164 222 194 229
95 216 197 269 233 278
120 249 227 312 268 322
150 285 259 342 300 371
185 324 295 384 340 424
240 380 346 450 398 500
300 435 396 514 455 576
`)

/** XLPE, tres conductores, aluminio. La celda A2 de 35 mm² del extracto (67) es imposible y no se usa. */
const XLPE3_AL = abc(`
2.5 19 18 22 21 24
4 25 24 29 28 32
6 32 31 38 35 41
10 44 41 52 48 57
16 58 55 71 64 76
25 76 71 93 84 90
35 94 - 116 103 112
50 113 104 140 124 136
70 142 131 179 156 174
95 171 157 217 188 211
120 197 180 251 216 245
150 226 206 267 240 263
185 256 233 300 272 323
240 300 273 351 318 382
300 344 313 402 364 440
`)

/** Columnas: sección, E dos cargados, E tres, F dos en contacto, F tres en plano y en contacto. */
const AIR_PVC_CU = air(`
1.5 22 18.5 - -
2.5 30 25 - -
4 40 34 - -
6 51 43 - -
10 70 60 - -
16 94 80 - -
25 119 101 131 114
35 148 126 162 143
50 180 153 196 174
70 232 196 251 225
95 282 238 304 275
120 328 276 352 321
150 379 319 406 372
185 434 364 463 427
240 514 430 546 507
300 593 497 629 587
400 - - 754 689
500 - - 868 789
630 - - 1005 905
`)

const AIR_PVC_AL = air(`
2.5 23 19.5 - -
4 31 26 - -
6 39 33 - -
10 54 46 - -
16 73 61 - -
25 89 78 98 87
35 111 96 122 109
50 135 117 149 133
70 173 150 192 173
95 210 183 235 212
120 244 212 273 247
150 282 245 316 287
185 322 280 363 330
240 380 330 430 392
300 439 381 497 455
400 - - 600 552
500 - - 694 640
630 - - 808 746
`)

const AIR_XLPE_CU = air(`
1.5 26 23 - -
2.5 36 32 - -
4 49 42 - -
6 63 54 - -
10 86 75 - -
16 115 100 - -
25 149 127 161 141
35 185 158 200 176
50 225 192 242 216
70 289 246 310 279
95 352 298 377 342
120 410 346 437 400
150 473 399 504 464
185 542 456 575 533
240 641 538 679 634
300 741 621 783 736
400 - - 940 868
500 - - 1083 998
630 - - 1254 1151
`)

const AIR_XLPE_AL = air(`
2.5 28 24 - -
4 38 32 - -
6 49 42 - -
10 67 58 - -
16 91 77 - -
25 108 97 121 107
35 135 120 150 135
50 164 146 184 165
70 211 187 237 215
95 257 227 289 264
120 300 263 337 308
150 346 304 389 358
185 397 347 447 413
240 470 409 530 492
300 543 471 613 571
400 - - 740 694
500 - - 856 806
630 - - 996 942
`)

const ABC_INDEX: Record<"A1" | "A2" | "B1" | "B2" | "C", 1 | 2 | 3 | 4 | 5> = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C: 5,
}

function abcTable(metal: Metal, insulation: InsulationId, loaded: 2 | 3): Abc[] {
  if (insulation === "pvc" && loaded === 2) return metal === "cu" ? PVC2_CU : PVC2_AL
  if (insulation === "pvc") return metal === "cu" ? PVC3_CU : PVC3_AL
  if (loaded === 2) return metal === "cu" ? XLPE2_CU : XLPE2_AL
  return metal === "cu" ? XLPE3_CU : XLPE3_AL
}

function airTable(metal: Metal, insulation: InsulationId): Air[] {
  if (insulation === "pvc") return metal === "cu" ? AIR_PVC_CU : AIR_PVC_AL
  return metal === "cu" ? AIR_XLPE_CU : AIR_XLPE_AL
}

/** Iz de tabla, sin factores. null si esa celda no existe. */
export function tableCurrent(input: {
  metal: Metal
  insulation: InsulationId
  loaded: 2 | 3
  method: MethodId
  section: number
}): number | null {
  if (input.method === "E" || input.method === "F") {
    const row = airTable(input.metal, input.insulation).find((item) => item[0] === input.section)
    if (!row) return null
    if (input.method === "E") return input.loaded === 2 ? row[1] : row[2]
    return input.loaded === 2 ? row[3] : row[4]
  }
  const row = abcTable(input.metal, input.insulation, input.loaded).find((item) => item[0] === input.section)
  if (!row) return null
  return row[ABC_INDEX[input.method]]
}

export function sectionsFor(input: {
  metal: Metal
  insulation: InsulationId
  loaded: 2 | 3
  method: MethodId
}): number[] {
  const source = input.method === "E" || input.method === "F" ? airTable(input.metal, input.insulation) : abcTable(input.metal, input.insulation, input.loaded)
  return source.map((row) => row[0]).filter((section) => tableCurrent({ ...input, section }) != null)
}

/** Tabla B.52.14, aire, referencia 30 °C. */
const KT: Record<"pvc" | "xlpe" | "mineral70" | "mineral105", [number, number][]> = {
  pvc: [
    [10, 1.22],
    [15, 1.17],
    [20, 1.12],
    [25, 1.06],
    [30, 1],
    [35, 0.94],
    [40, 0.87],
    [45, 0.79],
    [50, 0.71],
    [55, 0.61],
    [60, 0.5],
  ],
  xlpe: [
    [10, 1.15],
    [15, 1.12],
    [20, 1.08],
    [25, 1.04],
    [30, 1],
    [35, 0.96],
    [40, 0.91],
    [45, 0.87],
    [50, 0.82],
    [55, 0.76],
    [60, 0.71],
    [65, 0.65],
    [70, 0.58],
    [75, 0.5],
    [80, 0.41],
  ],
  mineral70: [
    [10, 1.26],
    [15, 1.2],
    [20, 1.14],
    [25, 1.07],
    [30, 1],
    [35, 0.93],
    [40, 0.85],
    [45, 0.78],
    [50, 0.67],
    [55, 0.57],
    [60, 0.45],
  ],
  mineral105: [
    [10, 1.14],
    [15, 1.11],
    [20, 1.07],
    [25, 1.04],
    [30, 1],
    [35, 0.96],
    [40, 0.92],
    [45, 0.88],
    [50, 0.84],
    [55, 0.8],
    [60, 0.75],
    [65, 0.7],
    [70, 0.65],
    [75, 0.6],
    [80, 0.54],
    [85, 0.47],
    [90, 0.4],
    [95, 0.32],
  ],
}

export function temperatureFactor(kind: keyof typeof KT, tempC: number): { factor: number; interpolated: boolean } | null {
  const table = KT[kind]
  if (tempC < table[0][0] || tempC > table[table.length - 1][0]) return null
  for (let i = 0; i < table.length - 1; i += 1) {
    const [t0, f0] = table[i]
    const [t1, f1] = table[i + 1]
    if (tempC === t0) return { factor: f0, interpolated: false }
    if (tempC > t0 && tempC < t1) {
      return { factor: f0 + ((f1 - f0) * (tempC - t0)) / (t1 - t0), interpolated: true }
    }
  }
  return { factor: table[table.length - 1][1], interpolated: false }
}

/**
 * Tabla B.52.17, disposición 1 (cables juntos). Hasta 16 circuitos, celdas legibles.
 * Entre dos columnas se usa la superior, que es más estricta.
 */
const KG: [number, number][] = [
  [1, 1],
  [2, 0.8],
  [3, 0.7],
  [4, 0.65],
  [5, 0.6],
  [6, 0.57],
  [7, 0.54],
  [8, 0.52],
  [9, 0.5],
  [12, 0.45],
  [16, 0.41],
]

export function groupingFactor(circuits: number): number | null {
  if (!Number.isInteger(circuits) || circuits < 1 || circuits > 16) return null
  const exact = KG.find((item) => item[0] === circuits)
  if (exact) return exact[1]
  const next = KG.find((item) => item[0] > circuits)
  return next ? next[1] : null
}

const MCB = [6, 10, 13, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600]
const FUSE = [2, 4, 6, 8, 10, 12, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250]
const MAX_PARALLEL = 8

export type CableJob = {
  system: SystemId
  voltage: number
  powerW: number
  cosPhi: number
  lengthM: number
  dropLimitV: number
  method: MethodId
  ambientC: number
  metal: Metal
  insulation: InsulationId
  circuits: number
  maxSection: number
  parallelSameConduit: boolean
  allowSmall: boolean
}

export type CoordJob = CableJob & {
  loadIncreasePct: number
  device: "mcb" | "fuse"
}

function loadedOf(system: SystemId): 2 | 3 {
  return system === "3" ? 3 : 2
}

function kDrop(system: SystemId): number {
  return system === "3" ? Math.sqrt(3) : 2
}

function designCurrent(job: Pick<CableJob, "system" | "voltage" | "powerW" | "cosPhi">): number {
  if (job.system === "dc") return job.powerW / job.voltage
  if (job.system === "3") return job.powerW / (Math.sqrt(3) * job.voltage * job.cosPhi)
  return job.powerW / (job.voltage * job.cosPhi)
}

function checkBasics(job: CableJob, formula: string): Outcome | null {
  if (!(job.voltage > 0) || !(job.powerW > 0) || !(job.lengthM > 0) || !(job.dropLimitV > 0) || !(job.maxSection > 0)) {
    return invalid("Tensión, carga, longitud, caída máxima y sección máxima tienen que ser mayores que cero.", formula)
  }
  if (job.system !== "dc" && !(job.cosPhi > 0 && job.cosPhi <= 1)) {
    return invalid("El factor de potencia tiene que estar entre 0 y 1.", formula)
  }
  if (!Number.isInteger(job.circuits) || job.circuits < 1) {
    return invalid("Los circuitos en el mismo conducto tienen que ser un entero, como mínimo 1.", formula)
  }
  return null
}

type Candidate = {
  section: number
  parallel: number
  ib: number
  izOne: number
  izTotal: number
  kt: number
  kg: number
  interpolated: boolean
  dropV: number
  dropPct: number
  gamma: number
  condTemp: number
}

function search(job: CableJob, ib: number, formula: string): { ok: true; pick: Candidate } | { ok: false; outcome: Outcome } {
  const basic = checkBasics(job, formula)
  if (basic) return { ok: false, outcome: basic }
  const ktKind = job.insulation === "xlpe" ? "xlpe" : "pvc"
  const kt = temperatureFactor(ktKind, job.ambientC)
  if (!kt) {
    return {
      ok: false,
      outcome: invalid("La temperatura ambiente queda fuera de la tabla B.52.14 para este aislamiento.", formula),
    }
  }
  const condTemp = job.insulation === "xlpe" ? 90 : 70
  const gamma = dropGamma(job.metal, condTemp)
  if (gamma == null) return { ok: false, outcome: invalid("No se puede calcular la conductividad.", formula) }
  const loaded = loadedOf(job.system)
  const sections = sectionsFor({ metal: job.metal, insulation: job.insulation, loaded, method: job.method }).filter(
    (section) => section <= job.maxSection + 1e-9 && (job.allowSmall || section >= 1.5),
  )
  if (sections.length === 0) {
    return {
      ok: false,
      outcome: invalid("No queda ningún calibre de la tabla dentro del tamaño máximo.", formula),
    }
  }
  const cos = job.system === "dc" ? 1 : job.cosPhi
  const k = kDrop(job.system)
  for (let parallel = 1; parallel <= MAX_PARALLEL; parallel += 1) {
    const groupCount = job.parallelSameConduit ? job.circuits * parallel : job.circuits
    const kg = groupingFactor(groupCount)
    if (kg == null) continue
    for (const section of sections) {
      const base = tableCurrent({ metal: job.metal, insulation: job.insulation, loaded, method: job.method, section })
      if (base == null) continue
      const izOne = base * kt.factor * kg
      const izTotal = izOne * parallel
      if (izTotal + 1e-9 < ib) continue
      const dropV = (k * job.lengthM * ib * cos) / (gamma * parallel * section)
      if (dropV > job.dropLimitV + 1e-6) continue
      return {
        ok: true,
        pick: {
          section,
          parallel,
          ib,
          izOne,
          izTotal,
          kt: kt.factor,
          kg,
          interpolated: kt.interpolated,
          dropV,
          dropPct: (dropV / job.voltage) * 100,
          gamma,
          condTemp,
        },
      }
    }
  }
  return {
    ok: false,
    outcome: invalid(
      "Ningún calibre publicado, hasta el máximo indicado y 8 conductores en paralelo, cumple a la vez la intensidad y la caída. Por encima de 16 circuitos juntos no hay factor en este extracto.",
      formula,
    ),
  }
}

function commonNotes(job: CableJob, pick: Candidate): string[] {
  const method = IEC_METHODS.find((item) => item.id === job.method)?.label ?? job.method
  const notes = [
    job.system === "2"
      ? "Bifásica: Ib = P / (U · cos φ). No se usa √3. Iz sale de la columna citada de 2 conductores cargados."
      : `${method}. ${MATERIALS[job.metal].label}, ${job.insulation === "xlpe" ? "XLPE" : "PVC"}, ${loadedOf(job.system)} conductores cargados.`,
    job.system === "2" ? `${method}. ${MATERIALS[job.metal].label}, ${job.insulation === "xlpe" ? "XLPE" : "PVC"}, 2 conductores cargados.` : "",
    `Iz de tabla corregida con kt = ${pick.kt.toLocaleString("es-ES", { maximumFractionDigits: 3 })} y kg = ${pick.kg.toLocaleString("es-ES", { maximumFractionDigits: 2 })} (tablas B.52.14 y B.52.17).`,
    pick.gamma === 1 / 0.0239
      ? "La caída y la pérdida usan ρ = 0,0239 Ω·mm²/m del cobre (γ ≈ 41,84)."
      : `La caída usa γ = ${pick.gamma.toLocaleString("es-ES", { maximumFractionDigits: 2 })} m/(Ω·mm²) a ${pick.condTemp} °C del conductor, distinta de la temperatura ambiente.`,
    "Valores de UNE-HD 60364-5-52 en el extracto usado. No se rellenan celdas que la tabla no publica.",
  ]
  if (pick.interpolated) notes.push("kt está interpolado entre dos escalones de 5 °C de la tabla B.52.14.")
  if (job.allowSmall) {
    notes.push("Pedir calibres por debajo de 1,5 mm² no añade filas: este extracto no las trae.")
  }
  if (pick.parallel > 1 && job.parallelSameConduit) {
    notes.push("Los paralelos cuentan en el mismo conducto y entran en el factor de agrupamiento.")
  }
  return notes.filter((note) => note !== "")
}

const SIZE_FORMULA = "Ib = P / (U · cos φ)  o  P / (√3 · U · cos φ);  Iz = Iz_tabla · kt · kg;  ΔU = k · L · Ib · cos φ / (γ · n · S)"

export function sizeCable(job: CableJob): Outcome {
  const ib = designCurrent(job)
  const found = search(job, ib, SIZE_FORMULA)
  if (!found.ok) return found.outcome
  const pick = found.pick
  const shown = coordResultLines({
    section: pick.section,
    parallel: pick.parallel,
    employmentA: pick.ib,
    ratings: MCB,
    designA: pick.ib,
    ampacityA: pick.izTotal,
    dropV: pick.dropV,
    dropPct: pick.dropPct,
    voltage: job.voltage,
    lengthM: job.lengthM,
    gamma: pick.gamma,
    system: job.system,
    powerW: job.powerW,
    metal: job.metal,
    insulation: job.insulation,
    energy: "iec",
  })
  return done(`${SIZE_FORMULA}.  P = n · I² · R.  E = k²S²`, shown.lines, {
    notes: [
      ...commonNotes(job, pick),
      "La corriente nominal muestra los calibres de interruptor con Ib ≤ In ≤ Iz. El formulario de dimensionamiento no pide el dispositivo.",
      ...shown.notes,
    ],
  })
}

export function coordinateCable(job: CoordJob): Outcome {
  const formula = `${SIZE_FORMULA}.  Ib ≤ In ≤ Iz.  P = n · I² · R.  E = k²S²`
  if (!(job.loadIncreasePct >= 0)) return invalid("El aumento de carga no puede ser negativo.", formula)
  const ib = designCurrent(job) * (1 + job.loadIncreasePct / 100)
  const ratings = job.device === "fuse" ? FUSE : MCB
  const basic = checkBasics(job, formula)
  if (basic) return basic
  const ktKind = job.insulation === "xlpe" ? "xlpe" : "pvc"
  const kt = temperatureFactor(ktKind, job.ambientC)
  if (!kt) return invalid("La temperatura ambiente queda fuera de la tabla B.52.14 para este aislamiento.", formula)
  const condTemp = job.insulation === "xlpe" ? 90 : 70
  const gamma = dropGamma(job.metal, condTemp)
  if (gamma == null) return invalid("No se puede calcular la conductividad.", formula)
  const loaded = loadedOf(job.system)
  const sections = sectionsFor({ metal: job.metal, insulation: job.insulation, loaded, method: job.method }).filter(
    (section) => section <= job.maxSection + 1e-9 && (job.allowSmall || section >= 1.5),
  )
  const cos = job.system === "dc" ? 1 : job.cosPhi
  const k = kDrop(job.system)
  for (let parallel = 1; parallel <= MAX_PARALLEL; parallel += 1) {
    const groupCount = job.parallelSameConduit ? job.circuits * parallel : job.circuits
    const kg = groupingFactor(groupCount)
    if (kg == null) continue
    for (const section of sections) {
      const base = tableCurrent({ metal: job.metal, insulation: job.insulation, loaded, method: job.method, section })
      if (base == null) continue
      const izOne = base * kt.factor * kg
      const izTotal = izOne * parallel
      if (izTotal + 1e-9 < ib) continue
      const dropV = (k * job.lengthM * ib * cos) / (gamma * parallel * section)
      if (dropV > job.dropLimitV + 1e-6) continue
      const dropPct = (dropV / job.voltage) * 100
      if (!ratings.some((rating) => rating + 1e-9 >= ib && rating <= izTotal + 1e-6)) continue
      const pick: Candidate = {
        section,
        parallel,
        ib,
        izOne,
        izTotal,
        kt: kt.factor,
        kg,
        interpolated: kt.interpolated,
        dropV,
        dropPct: (dropV / job.voltage) * 100,
        gamma,
        condTemp,
      }
      const employment = designCurrent(job)
      const shown = coordResultLines({
        section,
        parallel,
        employmentA: employment,
        ratings,
        designA: ib,
        ampacityA: izTotal,
        dropV,
        dropPct,
        voltage: job.voltage,
        lengthM: job.lengthM,
        gamma,
        system: job.system,
        powerW: job.powerW,
        metal: job.metal,
        insulation: job.insulation,
        energy: "iec",
      })
      const device = job.device === "fuse" ? "Fusible gG, calibres comerciales." : "Interruptor termomagnético, calibres comerciales."
      return done(formula, shown.lines, {
        notes: [
          ...commonNotes(job, pick),
          device,
          "La corriente nominal muestra todos los calibres con Ib ≤ In ≤ Iz.",
          job.loadIncreasePct > 0 ? `Ib incluye el aumento de carga del ${job.loadIncreasePct} %.` : "Aumento de carga: 0 %.",
          job.loadIncreasePct > 0 ? "La caída usa la corriente con el aumento de carga. La pérdida usa la corriente de empleo." : "",
          ...shown.notes,
        ].filter((note) => note !== ""),
      })
    }
  }
  return invalid(
    "Ningún calibre de la tabla deja sitio a un In comercial con Ib ≤ In ≤ Iz y la caída dentro del límite.",
    formula,
  )
}

export type InsulatedJob = {
  method: MethodId
  metal: Metal
  insulation: InsulationId
  section: number
  ambientC: number
  loaded: 2 | 3
  parallel: number
  circuits: number
  reduceParallels: boolean
}

export function insulatedCapacity(job: InsulatedJob): Outcome {
  const formula = "Iz = Iz_tabla · kt · kg · n"
  if (!(job.section > 0) || !Number.isInteger(job.parallel) || job.parallel < 1 || !Number.isInteger(job.circuits) || job.circuits < 1) {
    return invalid("Calibre, paralelos y circuitos tienen que ser válidos.", formula)
  }
  const ktKind = job.insulation === "xlpe" ? "xlpe" : "pvc"
  const kt = temperatureFactor(ktKind, job.ambientC)
  if (!kt) return invalid("La temperatura ambiente queda fuera de la tabla B.52.14.", formula)
  const base = tableCurrent(job)
  if (base == null) {
    return invalid(
      "Este calibre no está en la tabla UNE-HD 60364-5-52 para ese método, metal y aislamiento. No se inventa la celda.",
      formula,
    )
  }
  const groupCount = job.reduceParallels ? job.circuits * job.parallel : job.circuits
  const kg = groupingFactor(groupCount)
  if (kg == null) {
    return invalid("El agrupamiento supera los 16 circuitos de este extracto de la tabla B.52.17.", formula)
  }
  const izOne = base * kt.factor * kg
  const lines = [
    { label: "Iz corregida", value: izOne * job.parallel, unit: "A", primary: true },
    { label: "Iz de tabla", value: base, unit: "A" },
  ]
  if (job.parallel > 1) lines.push({ label: "Iz de un conductor", value: izOne, unit: "A" })
  return done(formula, lines, {
    notes: [
      `kt = ${kt.factor.toLocaleString("es-ES", { maximumFractionDigits: 3 })}, kg = ${kg.toLocaleString("es-ES", { maximumFractionDigits: 2 })}.`,
      kt.interpolated ? "kt interpolado entre escalones de 5 °C." : "kt tomado del escalón de la tabla B.52.14.",
      job.reduceParallels
        ? "El factor de reducción cuenta los cables paralelos en el agrupamiento."
        : "El factor de reducción de paralelos está quitado: kg solo usa los circuitos indicados.",
    ],
  })
}

type MineralKind = "pvc" | "bare-touch" | "bare-free"
type MineralFormation = "2" | "trefoil" | "flat"
type MineralMethod = "C" | "EF"

type MinRow = [number, number, number, number]

function minRows(text: string): MinRow[] {
  return text
    .trim()
    .split("\n")
    .map((line) => {
      const [s, a, b, c] = line.trim().split(/\s+/).map(Number)
      return [s, a, b, c]
    })
}

const C750 = minRows(`
1.5 25 21 23
2.5 34 28 31
4 45 37 41
6 57 48 52
10 77 65 70
16 102 86 92
25 133 112 120
35 163 137 147
50 202 169 181
70 247 207 221
95 296 249 264
120 340 286 303
150 388 327 346
185 440 371 392
240 514 434 457
`)

const C500 = minRows(`
1.5 23 19 21
2.5 31 26 29
4 40 35 38
`)

const C750_BARE = minRows(`
1.5 31 26 30
2.5 42 35 41
4 55 47 53
6 70 59 67
10 96 81 91
16 127 107 119
25 166 140 154
35 203 171 187
50 251 212 230
70 307 260 280
95 369 312 334
120 424 359 383
150 485 410 435
185 550 465 492
240 643 544 572
`)

const C500_BARE = minRows(`
1.5 28 24 27
2.5 38 33 36
4 51 44 47
`)

const EF750 = minRows(`
1.5 26 22 26
2.5 36 30 34
4 47 40 45
6 60 51 57
10 82 69 77
16 109 92 102
25 142 120 132
35 174 147 161
50 215 182 198
70 264 223 241
95 317 267 289
120 364 308 331
150 416 352 377
185 472 399 426
240 552 466 496
`)

const EF500 = minRows(`
1.5 25 21 23
2.5 33 28 31
4 44 37 41
`)

const EF750_BARE = minRows(`
1.5 33 28 32
2.5 45 38 43
4 60 50 56
6 76 64 71
10 104 87 96
16 137 115 127
25 179 150 164
35 220 184 200
50 272 228 247
70 333 279 300
95 400 335 359
120 460 385 411
150 526 441 469
185 596 500 530
240 697 584 617
`)

const EF500_BARE = minRows(`
1.5 31 26 29
2.5 41 35 39
4 54 46 51
`)

function mineralBase(input: {
  kind: MineralKind
  method: MineralMethod
  series: 500 | 750
  formation: MineralFormation
  section: number
}): number | null {
  const bare = input.kind === "bare-free"
  let rows: MinRow[]
  if (input.method === "C") {
    if (bare) rows = input.series === 500 ? C500_BARE : C750_BARE
    else rows = input.series === 500 ? C500 : C750
  } else if (bare) rows = input.series === 500 ? EF500_BARE : EF750_BARE
  else rows = input.series === 500 ? EF500 : EF750
  const row = rows.find((item) => item[0] === input.section)
  if (!row) return null
  const index = input.formation === "2" ? 1 : input.formation === "trefoil" ? 2 : 3
  const value = row[index]
  return input.kind === "bare-touch" ? value * 0.9 : value
}

export type MineralJob = {
  method: MineralMethod
  kind: MineralKind
  series: 500 | 750
  formation: MineralFormation
  section: number
  ambientC: number
  parallel: number
  circuits: number
}

export function mineralCapacity(job: MineralJob): Outcome {
  const formula = "Iz = Iz_tabla · kt · kg · n"
  if (!(job.section > 0) || !Number.isInteger(job.parallel) || job.parallel < 1 || !Number.isInteger(job.circuits) || job.circuits < 1) {
    return invalid("Calibre, paralelos y circuitos tienen que ser válidos.", formula)
  }
  const base = mineralBase(job)
  if (base == null) {
    return invalid(
      "Ese calibre no está en la tabla de aislamiento mineral (B.52.6 a B.52.9) para la serie y la formación elegidas.",
      formula,
    )
  }
  const ktKind = job.kind === "bare-free" ? "mineral105" : "mineral70"
  const kt = temperatureFactor(ktKind, job.ambientC)
  if (!kt) return invalid("La temperatura ambiente queda fuera de la columna mineral de la tabla B.52.14.", formula)
  const free = job.kind === "bare-free"
  const kg = free ? 1 : groupingFactor(job.circuits)
  if (kg == null) return invalid("El agrupamiento supera los 16 circuitos de este extracto.", formula)
  const izOne = base * kt.factor * kg
  const tableName = job.kind === "bare-free" ? "B.52.7 o B.52.9" : "B.52.6 o B.52.8"
  return done(formula, [{ label: "Iz corregida", value: izOne * job.parallel, unit: "A", primary: true }, { label: "Iz de tabla", value: base, unit: "A" }], {
    notes: [
      `Cobre, aislamiento mineral, serie ${job.series} V, tabla ${tableName}.`,
      job.kind === "bare-touch" ? "Desnudo expuesto al tacto: la tabla indica multiplicar por 0,9." : "Revestido de PVC, sin el factor 0,9.",
      free
        ? "La tabla del desnudo no expuesto dice que no se aplica agrupamiento."
        : `kg = ${kg.toLocaleString("es-ES", { maximumFractionDigits: 2 })} por los circuitos indicados.`,
      `kt = ${kt.factor.toLocaleString("es-ES", { maximumFractionDigits: 3 })}${kt.interpolated ? " (interpolado)" : ""}.`,
    ],
  })
}
