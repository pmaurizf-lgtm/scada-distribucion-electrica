import type { SystemId } from "../calc/linecalcs"

export type CurrentNeed = "u" | "p" | "s" | "q" | "r" | "z" | "cos" | "sin"

export type CurrentFormula = {
  id: string
  system: SystemId
  text: string
  needs: CurrentNeed[]
}

export const CURRENT_GROUPS: { id: SystemId; label: string; short: string }[] = [
  { id: "dc", label: "Continua", short: "Continua" },
  { id: "1", label: "Alterna monofásica", short: "Monofásica" },
  { id: "2", label: "Alterna bifásica", short: "Bifásica" },
  { id: "3", label: "Alterna trifásica", short: "Trifásica" },
]

const AC_1: Omit<CurrentFormula, "system">[] = [
  { id: "p-u", text: "I = P / (U × cos φ)", needs: ["p", "u", "cos"] },
  { id: "p-z", text: "I = √(P / (Z × cos φ))", needs: ["p", "z", "cos"] },
  { id: "p-r", text: "I = √(P / R)", needs: ["p", "r"] },
  { id: "u-z", text: "I = U / Z", needs: ["u", "z"] },
  { id: "u-r", text: "I = (U × cos φ) / R", needs: ["u", "cos", "r"] },
  { id: "s-u", text: "I = S / U", needs: ["s", "u"] },
  { id: "s-z", text: "I = √(S / Z)", needs: ["s", "z"] },
  { id: "s-r", text: "I = √((S × cos φ) / R)", needs: ["s", "cos", "r"] },
  { id: "q-u", text: "I = Q / (U × sin φ)", needs: ["q", "u", "sin"] },
  { id: "q-z", text: "I = √(Q / (Z × sin φ))", needs: ["q", "z", "sin"] },
  { id: "q-r", text: "I = √((Q × cos φ) / (R × sin φ))", needs: ["q", "cos", "r", "sin"] },
]

const AC_3: Omit<CurrentFormula, "system">[] = [
  { id: "p-u", text: "I = P / (√3 × U × cos φ)", needs: ["p", "u", "cos"] },
  { id: "p-z", text: "I = √(P / (√3 × Z × cos φ))", needs: ["p", "z", "cos"] },
  { id: "p-r", text: "I = √(P / (√3 × R))", needs: ["p", "r"] },
  { id: "u-z", text: "I = U / Z", needs: ["u", "z"] },
  { id: "u-r", text: "I = (U × cos φ) / R", needs: ["u", "cos", "r"] },
  { id: "s-u", text: "I = S / (√3 × U)", needs: ["s", "u"] },
  { id: "s-z", text: "I = √(S / (√3 × Z))", needs: ["s", "z"] },
  { id: "s-r", text: "I = √((S × cos φ) / (√3 × R))", needs: ["s", "cos", "r"] },
  { id: "q-u", text: "I = Q / (√3 × U × sin φ)", needs: ["q", "u", "sin"] },
  { id: "q-z", text: "I = √(Q / (√3 × Z × sin φ))", needs: ["q", "z", "sin"] },
  { id: "q-r", text: "I = √((Q × cos φ) / (√3 × R × sin φ))", needs: ["q", "cos", "r", "sin"] },
]

export const CURRENT_FORMULAS: CurrentFormula[] = [
  { id: "p-u", system: "dc", text: "I = P / U", needs: ["p", "u"] },
  { id: "p-r", system: "dc", text: "I = √(P / R)", needs: ["p", "r"] },
  { id: "u-r", system: "dc", text: "I = U / R", needs: ["u", "r"] },
  ...AC_1.map((item) => ({ ...item, system: "1" as const })),
  ...AC_1.map((item) => ({ ...item, system: "2" as const })),
  ...AC_3.map((item) => ({ ...item, system: "3" as const })),
]

export function formulasOf(system: SystemId): CurrentFormula[] {
  return CURRENT_FORMULAS.filter((item) => item.system === system)
}

export function formulaOf(system: SystemId, id: string): CurrentFormula | undefined {
  return CURRENT_FORMULAS.find((item) => item.system === system && item.id === id)
}
