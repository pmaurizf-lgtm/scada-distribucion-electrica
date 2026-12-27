/**
 * Resistencia máxima en c.c. a 20 °C, Ω/km, cobre recocido desnudo.
 * IEC 60228: clase 5 (flexible) hasta 400 mm²; clase 2 por encima, donde la clase 5 ya no está tabulada.
 * No es una tabla inventada: son los máximos publicados de la norma.
 */
const CU_CLASS5_20: Record<string, number> = {
  "0.5": 39,
  "0.75": 26,
  "1": 19.5,
  "1.5": 13.3,
  "2.5": 7.98,
  "4": 4.95,
  "6": 3.3,
  "10": 1.91,
  "16": 1.21,
  "25": 0.78,
  "35": 0.554,
  "50": 0.386,
  "70": 0.272,
  "95": 0.206,
  "120": 0.161,
  "150": 0.129,
  "185": 0.106,
  "240": 0.0801,
  "300": 0.0641,
  "400": 0.0486,
  "500": 0.0384,
  "630": 0.0287,
}

export function copperClass5Resistance20(sectionMm2: number): number | null {
  const key = String(sectionMm2)
  const direct = CU_CLASS5_20[key]
  if (direct != null) return direct
  const found = Object.entries(CU_CLASS5_20).find(([size]) => Math.abs(Number(size) - sectionMm2) < 1e-9)
  return found ? found[1] : null
}

/** Rθ = R20 · [1 + α (θ − 20)], con α del cobre a 20 °C. */
export function resistanceAtTemp(r20OhmPerKm: number, tempC: number, alpha: number): number | null {
  const factor = 1 + alpha * (tempC - 20)
  if (factor <= 0.2) return null
  return r20OhmPerKm * factor
}
