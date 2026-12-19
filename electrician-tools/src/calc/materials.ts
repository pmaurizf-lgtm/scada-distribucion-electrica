export type Metal = "cu" | "al"

export const MATERIALS: Record<Metal, { label: string; gamma20: number; alpha: number }> = {
  cu: { label: "Cobre", gamma20: 56, alpha: 0.00393 },
  al: { label: "Aluminio", gamma20: 35, alpha: 0.00403 },
}

/** Conductividad m/(Ω·mm²) a la temperatura dada. Modelo lineal desde 20 °C. */
export function gammaAt(metal: Metal, tempC: number): number | null {
  if (tempC < -50 || tempC > 250) return null
  const m = MATERIALS[metal]
  const factor = 1 + m.alpha * (tempC - 20)
  if (factor <= 0.2) return null
  return m.gamma20 / factor
}

export function asMetal(raw: string | undefined): Metal {
  return raw === "al" ? "al" : "cu"
}

/** k de IEC 60364-4-43 para I²t admisible, valores habituales de BT. */
export function kFactor(metal: Metal, insulation: "pvc" | "xlpe"): number {
  if (metal === "cu") return insulation === "xlpe" ? 143 : 115
  return insulation === "xlpe" ? 94 : 76
}
