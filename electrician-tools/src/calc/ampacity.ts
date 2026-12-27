import type { Metal } from "./materials"

export type Insul = "pvc" | "xlpe"
export type Method = "B1" | "C"

/** Secciones normalizadas habituales en instalación fija (mm²). */
export const STANDARD_SECTIONS = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300]

/**
 * Intensidad admisible (A) según IEC 60364-5-52, tablas reproducidas por EUPEN
 * (PVC 70 °C / XLPE 90 °C, ambiente 30 °C, un circuito).
 * Columnas: sección, B1, C.
 * Dos conductores cargados (monofásico) o tres (trifásico).
 */
const CU_PVC_2: Row[] = [
  [1.5, 17.5, 19.5],
  [2.5, 24, 27],
  [4, 32, 36],
  [6, 41, 46],
  [10, 57, 63],
  [16, 76, 85],
  [25, 101, 112],
  [35, 125, 138],
  [50, 151, 168],
  [70, 192, 213],
  [95, 232, 258],
  [120, 269, 299],
  [150, 300, 344],
  [185, 341, 392],
  [240, 400, 461],
  [300, 458, 530],
]
const CU_PVC_3: Row[] = [
  [1.5, 15.5, 17.5],
  [2.5, 21, 24],
  [4, 28, 32],
  [6, 36, 41],
  [10, 50, 57],
  [16, 68, 76],
  [25, 89, 96],
  [35, 110, 119],
  [50, 134, 144],
  [70, 171, 184],
  [95, 207, 223],
  [120, 239, 259],
  [150, 262, 299],
  [185, 296, 341],
  [240, 346, 403],
  [300, 394, 464],
]
const CU_XLPE_2: Row[] = [
  [1.5, 23, 24],
  [2.5, 31, 33],
  [4, 42, 45],
  [6, 54, 58],
  [10, 75, 80],
  [16, 100, 107],
  [25, 133, 138],
  [35, 164, 171],
  [50, 198, 209],
  [70, 253, 269],
  [95, 306, 328],
  [120, 354, 382],
  [150, 393, 441],
  [185, 449, 506],
  [240, 528, 599],
  [300, 603, 693],
]
const CU_XLPE_3: Row[] = [
  [1.5, 20, 22],
  [2.5, 28, 30],
  [4, 37, 40],
  [6, 48, 52],
  [10, 66, 71],
  [16, 88, 96],
  [25, 117, 119],
  [35, 144, 147],
  [50, 175, 179],
  [70, 222, 229],
  [95, 269, 278],
  [120, 312, 322],
  [150, 342, 371],
  [185, 384, 424],
  [240, 450, 500],
  [300, 514, 576],
]
const AL_PVC_2: Row[] = [
  [16, 60, 66],
  [25, 79, 83],
  [35, 97, 103],
  [50, 118, 125],
  [70, 150, 160],
  [95, 181, 195],
  [120, 210, 226],
  [150, 234, 261],
  [185, 266, 298],
  [240, 312, 352],
  [300, 358, 406],
]
const AL_PVC_3: Row[] = [
  [16, 53, 59],
  [25, 70, 73],
  [35, 86, 90],
  [50, 104, 110],
  [70, 133, 140],
  [95, 161, 170],
  [120, 186, 197],
  [150, 204, 227],
  [185, 230, 259],
  [240, 269, 305],
  [300, 306, 351],
]
const AL_XLPE_2: Row[] = [
  [16, 79, 84],
  [25, 105, 101],
  [35, 130, 126],
  [50, 157, 154],
  [70, 200, 198],
  [95, 242, 241],
  [120, 281, 280],
  [150, 307, 324],
  [185, 351, 371],
  [240, 412, 439],
  [300, 471, 508],
]
const AL_XLPE_3: Row[] = [
  [16, 71, 76],
  [25, 93, 90],
  [35, 116, 112],
  [50, 140, 136],
  [70, 179, 174],
  [95, 217, 211],
  [120, 251, 245],
  [150, 267, 283],
  [185, 300, 323],
  [240, 351, 382],
  [300, 402, 440],
]

type Row = [number, number, number]

function table(metal: Metal, insul: Insul, loaded: 2 | 3): Row[] {
  if (metal === "cu" && insul === "pvc" && loaded === 2) return CU_PVC_2
  if (metal === "cu" && insul === "pvc" && loaded === 3) return CU_PVC_3
  if (metal === "cu" && insul === "xlpe" && loaded === 2) return CU_XLPE_2
  if (metal === "cu" && insul === "xlpe" && loaded === 3) return CU_XLPE_3
  if (metal === "al" && insul === "pvc" && loaded === 2) return AL_PVC_2
  if (metal === "al" && insul === "pvc" && loaded === 3) return AL_PVC_3
  if (metal === "al" && insul === "xlpe" && loaded === 2) return AL_XLPE_2
  return AL_XLPE_3
}

export function ampacity(
  metal: Metal,
  insul: Insul,
  loaded: 2 | 3,
  method: Method,
  section: number,
): number | null {
  const col = method === "B1" ? 1 : 2
  const row = table(metal, insul, loaded).find((r) => r[0] === section)
  return row ? row[col] : null
}

export function nextStandardSection(sectionMin: number): number | null {
  return STANDARD_SECTIONS.find((s) => s + 1e-9 >= sectionMin) ?? null
}

/** Menor sección de tabla cuya Iz admite la intensidad, a partir de un mínimo. */
export function sectionForCurrent(
  metal: Metal,
  insul: Insul,
  loaded: 2 | 3,
  method: Method,
  current: number,
  atLeast: number,
): number | null {
  const rows = table(metal, insul, loaded)
  const col = method === "B1" ? 1 : 2
  const hit = rows.find((r) => r[0] + 1e-9 >= atLeast && r[col] + 1e-9 >= current)
  return hit ? hit[0] : null
}
