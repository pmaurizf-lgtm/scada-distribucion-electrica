/** Acepta coma o punto decimal. Vacío o texto no numérico → null. */
export function parseNum(raw: string | undefined | null): number | null {
  if (raw == null) return null
  const t = raw.trim().replace(/\s/g, "").replace(",", ".")
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(t)) return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

/**
 * Factor 0–1. Acepta tanto por uno (0,85) o tanto por ciento (85 o 85 %).
 * El 1 y el 100 % valen como unidad.
 */
export function parseFactor(raw: string | undefined | null): number | null {
  if (raw == null) return null
  const n = parseNum(raw.replace("%", ""))
  if (n == null) return null
  if (n > 1 && n <= 100) return n / 100
  return n
}

export type Values = Record<string, string>
