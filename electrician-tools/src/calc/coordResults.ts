import { kFactor, type Metal } from "./materials"
import type { Line } from "./outcome"

const PE_TEXT = "No se calcula: no hay una regla citada de esa sección en esta norma."
const PE_AL = "No se calcula: la tabla citada de IEC 60364-5-54 está en mm² de cobre."
const ENERGY_CEI = "No se calcula: la tabla de K de CEI no está cargada y el formulario no pide K."
const ENERGY_NA = "No se calcula: no hay un k citado de esta norma. El k de IEC no se aplica aquí."
const DROP_MISSING = "No se calcula: falta la longitud."

export function employmentLine(amps: number): Line {
  if (amps > 0 && amps < 1) {
    const milli = amps * 1000
    const text = `${milli.toLocaleString("es-ES", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} mA`
    return { label: "Corriente de empleo", value: milli, unit: "mA", text, primary: true }
  }
  return { label: "Corriente de empleo", value: amps, unit: "A", primary: true }
}

/** IEC 60364-5-54, tabla 54.2, mismo material. Reproducción Siemens, mm² Cu. */
export function iecProtectiveSection(phaseMm2: number): number {
  if (phaseMm2 <= 16) return phaseMm2
  if (phaseMm2 <= 35) return 16
  return phaseMm2 / 2
}

export function ratingRange(ratings: number[], current: number, ceiling: number): string {
  return ratings
    .filter((rating) => rating + 1e-9 >= current && rating <= ceiling + 1e-6)
    .map((rating) => rating.toLocaleString("es-ES"))
    .join(" - ")
}

export function coordResultLines(input: {
  section: number
  parallel: number
  employmentA: number
  ratings: number[]
  designA: number
  ampacityA: number
  rangeCeilingA?: number
  dropV: number | null
  dropPct: number | null
  voltage: number
  lengthM: number | null
  gamma: number | null
  system: "1" | "2" | "3" | "dc"
  powerW: number
  metal: Metal
  insulation: "pvc" | "xlpe"
  energy: "iec" | "cei" | "na"
}): { lines: Line[]; notes: string[] } {
  const ceiling = input.rangeCeilingA ?? input.ampacityA
  const range = ratingRange(input.ratings, input.designA, ceiling)
  const first = input.ratings.find((rating) => rating + 1e-9 >= input.designA && rating <= ceiling + 1e-6) ?? 0
  const lines: Line[] = [
    { label: "Sección de fase", value: input.section, unit: "mm²", primary: true },
    { label: "Sección de neutro", value: input.section, unit: "mm²" },
    input.energy === "iec" && input.metal === "cu"
      ? { label: "Sección del conductor de protección", value: iecProtectiveSection(input.section), unit: "mm²" }
      : {
          label: "Sección del conductor de protección",
          value: 0,
          unit: "",
          text: input.energy === "iec" ? PE_AL : PE_TEXT,
        },
    employmentLine(input.employmentA),
    {
      label: "Corriente nominal del dispositivo de protección",
      value: first,
      unit: "A",
      text: range ? `${range} A` : "Sin calibre en el rango.",
      primary: true,
    },
    { label: "Ampacidad", value: input.ampacityA, unit: "A" },
  ]
  const notes = [
    input.system === "3"
      ? "El neutro queda igual que la fase: no hay una regla citada de neutro reducido."
      : "El neutro o el retorno tiene la misma sección que la fase.",
    input.energy === "iec" && input.metal === "cu"
      ? "Conductor de protección según IEC 60364-5-54, tabla 54.2, mismo material: S si la fase es 16 mm² o menos, 16 mm² hasta 35 mm² de fase, y la mitad de la fase por encima."
      : "",
    "No se comprueba I2 ni la energía que deja pasar el dispositivo: el formulario no pide la curva.",
  ].filter((note) => note !== "")
  const canLoss = input.dropV != null && input.dropPct != null && input.lengthM != null && input.lengthM > 0 && input.gamma != null
  if (canLoss && input.dropV != null && input.dropPct != null && input.lengthM != null && input.gamma != null) {
    const conductors = input.system === "3" ? 3 : 2
    const resistance = input.lengthM / (input.gamma * input.section * input.parallel)
    const lossW = conductors * input.employmentA * input.employmentA * resistance
    const lossPct = input.powerW > 0 ? (lossW / input.powerW) * 100 : 0
    const loadedV = input.voltage - input.dropV
    lines.push(
      { label: "Caída de tensión", value: input.dropV, unit: "V" },
      {
        label: "Caída de tensión",
        value: input.dropPct,
        unit: "%",
        text: `${input.dropPct.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`,
      },
      {
        label: "Tensión con carga",
        value: loadedV,
        unit: "V",
        text: `${loadedV.toLocaleString("es-ES", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} V`,
      },
      {
        label: "Pérdida de potencia",
        value: lossW,
        unit: "W",
        text: `${lossW.toLocaleString("es-ES", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} W`,
      },
      {
        label: "Pérdida de potencia",
        value: lossPct,
        unit: "%",
        text: `${lossPct.toLocaleString("es-ES", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} %`,
      },
    )
    notes.push("La pérdida usa P = n · I² · R, con R = L / (γ · S · nparalelos) y la corriente de empleo.")
  } else {
    lines.push(
      { label: "Caída de tensión", value: 0, unit: "", text: DROP_MISSING },
      { label: "Tensión con carga", value: 0, unit: "", text: DROP_MISSING },
      { label: "Pérdida de potencia", value: 0, unit: "", text: DROP_MISSING },
    )
  }
  if (input.energy === "iec") {
    const k = kFactor(input.metal, input.insulation)
    const energy = k * k * input.section * input.section
    lines.push({
      label: "Energía específica tolerable",
      value: energy,
      unit: "A²s",
      text: `${energy.toLocaleString("es-ES", { useGrouping: false, maximumFractionDigits: 2 })} A²s`,
    })
    notes.push(`Energía específica tolerable = k²S², con k = ${k} de IEC 60364-4-43 y S de un conductor.`)
  } else {
    lines.push({
      label: "Energía específica tolerable",
      value: 0,
      unit: "",
      text: input.energy === "cei" ? ENERGY_CEI : ENERGY_NA,
    })
  }
  if (input.parallel > 1) notes.push(`${input.parallel} conductores en paralelo por fase.`)
  return { lines, notes }
}
