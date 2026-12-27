import { invalid, missing, type Outcome } from "./outcome"
import { parseFactor, parseNum, type Values } from "./parse"

export type Spec = {
  id: string
  label: string
  kind: "pos" | "nonneg" | "factor" | "any"
}

export function take(
  values: Values,
  specs: Spec[],
  formula: string,
): { ok: true; n: Record<string, number> } | { ok: false; outcome: Outcome } {
  const parsed = specs.map((spec) => ({
    spec,
    v: spec.kind === "factor" ? parseFactor(values[spec.id]) : parseNum(values[spec.id]),
  }))
  const miss = parsed.filter((p) => p.v == null).map((p) => p.spec.label)
  if (miss.length) {
    return { ok: false, outcome: missing(`Faltan datos: ${miss.join(", ")}.`, formula) }
  }
  const n: Record<string, number> = {}
  for (const p of parsed) {
    const v = p.v as number
    if (p.spec.kind === "pos" && !(v > 0)) {
      return { ok: false, outcome: invalid(`${p.spec.label} tiene que ser mayor que cero.`, formula) }
    }
    if (p.spec.kind === "nonneg" && v < 0) {
      return { ok: false, outcome: invalid(`${p.spec.label} no puede ser negativo.`, formula) }
    }
    if (p.spec.kind === "factor" && !(v > 0 && v <= 1)) {
      return {
        ok: false,
        outcome: invalid(
          `${p.spec.label} tiene que estar entre 0 y 1. También vale el tanto por ciento (por ejemplo 85).`,
          formula,
        ),
      }
    }
    n[p.spec.id] = v
  }
  return { ok: true, n }
}

export function sinFromCos(cos: number): number {
  const s2 = 1 - cos * cos
  return Math.sqrt(s2 > 0 ? s2 : 0)
}

export function phiDeg(cos: number): number {
  const c = Math.min(1, Math.max(-1, cos))
  return (Math.acos(c) * 180) / Math.PI
}

export const SQRT3 = Math.sqrt(3)

export function systemK(system: string | undefined): number {
  return system === "1" || system === "2" || system === "dc" ? 2 : SQRT3
}

/** 1 en continua, monofásica y bifásica; √3 en trifásica. */
export function powerK(system: string | undefined): number {
  return system === "3" ? SQRT3 : 1
}
