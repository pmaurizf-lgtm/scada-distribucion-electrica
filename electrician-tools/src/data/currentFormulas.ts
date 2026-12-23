import type { SystemId } from "../calc/linecalcs"

export type CurrentNeed = "u" | "p" | "s" | "q" | "r" | "z" | "cos" | "sin"

export type MathNode =
  | { kind: "text"; value: string }
  | { kind: "row"; items: MathNode[] }
  | { kind: "frac"; num: MathNode; den: MathNode }
  | { kind: "sqrt"; inner: MathNode }
  | { kind: "sup"; base: MathNode; exp: MathNode }
  | { kind: "abs"; inner: MathNode }
  | { kind: "paren"; inner: MathNode }

export type CurrentFormula = {
  id: string
  system: SystemId
  text: string
  math: MathNode
  needs: CurrentNeed[]
}

const t = (value: string): MathNode => ({ kind: "text", value })
const row = (...items: MathNode[]): MathNode => ({ kind: "row", items })
const frac = (num: MathNode, den: MathNode): MathNode => ({ kind: "frac", num, den })
const sqrt = (inner: MathNode): MathNode => ({ kind: "sqrt", inner })
const times = (left: MathNode, right: MathNode): MathNode => row(left, t("×"), right)

export const CURRENT_GROUPS: { id: SystemId; label: string; short: string }[] = [
  { id: "dc", label: "Continua", short: "Continua" },
  { id: "1", label: "Alterna monofásica", short: "Monofásica" },
  { id: "2", label: "Alterna bifásica", short: "Bifásica" },
  { id: "3", label: "Alterna trifásica", short: "Trifásica" },
]

const AC_1: Omit<CurrentFormula, "system">[] = [
  { id: "p-u", text: "I = P / (U × cos φ)", math: frac(t("P"), times(t("U"), t("cos φ"))), needs: ["p", "u", "cos"] },
  { id: "p-z", text: "I = √(P / (Z × cos φ))", math: sqrt(frac(t("P"), times(t("Z"), t("cos φ")))), needs: ["p", "z", "cos"] },
  { id: "p-r", text: "I = √(P / R)", math: sqrt(frac(t("P"), t("R"))), needs: ["p", "r"] },
  { id: "u-z", text: "I = U / Z", math: frac(t("U"), t("Z")), needs: ["u", "z"] },
  { id: "u-r", text: "I = (U × cos φ) / R", math: frac(times(t("U"), t("cos φ")), t("R")), needs: ["u", "cos", "r"] },
  { id: "s-u", text: "I = S / U", math: frac(t("S"), t("U")), needs: ["s", "u"] },
  { id: "s-z", text: "I = √(S / Z)", math: sqrt(frac(t("S"), t("Z"))), needs: ["s", "z"] },
  { id: "s-r", text: "I = √((S × cos φ) / R)", math: sqrt(frac(times(t("S"), t("cos φ")), t("R"))), needs: ["s", "cos", "r"] },
  { id: "q-u", text: "I = Q / (U × sin φ)", math: frac(t("Q"), times(t("U"), t("sin φ"))), needs: ["q", "u", "sin"] },
  { id: "q-z", text: "I = √(Q / (Z × sin φ))", math: sqrt(frac(t("Q"), times(t("Z"), t("sin φ")))), needs: ["q", "z", "sin"] },
  {
    id: "q-r",
    text: "I = √((Q × cos φ) / (R × sin φ))",
    math: sqrt(frac(times(t("Q"), t("cos φ")), times(t("R"), t("sin φ")))),
    needs: ["q", "cos", "r", "sin"],
  },
]

const AC_3: Omit<CurrentFormula, "system">[] = [
  {
    id: "p-u",
    text: "I = P / (√3 × U × cos φ)",
    math: frac(t("P"), row(t("√3"), t("×"), t("U"), t("×"), t("cos φ"))),
    needs: ["p", "u", "cos"],
  },
  {
    id: "p-z",
    text: "I = √(P / (√3 × Z × cos φ))",
    math: sqrt(frac(t("P"), row(t("√3"), t("×"), t("Z"), t("×"), t("cos φ")))),
    needs: ["p", "z", "cos"],
  },
  { id: "p-r", text: "I = √(P / (√3 × R))", math: sqrt(frac(t("P"), times(t("√3"), t("R")))), needs: ["p", "r"] },
  { id: "u-z", text: "I = U / Z", math: frac(t("U"), t("Z")), needs: ["u", "z"] },
  { id: "u-r", text: "I = (U × cos φ) / R", math: frac(times(t("U"), t("cos φ")), t("R")), needs: ["u", "cos", "r"] },
  { id: "s-u", text: "I = S / (√3 × U)", math: frac(t("S"), times(t("√3"), t("U"))), needs: ["s", "u"] },
  { id: "s-z", text: "I = √(S / (√3 × Z))", math: sqrt(frac(t("S"), times(t("√3"), t("Z")))), needs: ["s", "z"] },
  {
    id: "s-r",
    text: "I = √((S × cos φ) / (√3 × R))",
    math: sqrt(frac(times(t("S"), t("cos φ")), times(t("√3"), t("R")))),
    needs: ["s", "cos", "r"],
  },
  {
    id: "q-u",
    text: "I = Q / (√3 × U × sin φ)",
    math: frac(t("Q"), row(t("√3"), t("×"), t("U"), t("×"), t("sin φ"))),
    needs: ["q", "u", "sin"],
  },
  {
    id: "q-z",
    text: "I = √(Q / (√3 × Z × sin φ))",
    math: sqrt(frac(t("Q"), row(t("√3"), t("×"), t("Z"), t("×"), t("sin φ")))),
    needs: ["q", "z", "sin"],
  },
  {
    id: "q-r",
    text: "I = √((Q × cos φ) / (√3 × R × sin φ))",
    math: sqrt(frac(times(t("Q"), t("cos φ")), row(t("√3"), t("×"), t("R"), t("×"), t("sin φ")))),
    needs: ["q", "cos", "r", "sin"],
  },
]

export const CURRENT_FORMULAS: CurrentFormula[] = [
  { id: "p-u", system: "dc", text: "I = P / U", math: frac(t("P"), t("U")), needs: ["p", "u"] },
  { id: "p-r", system: "dc", text: "I = √(P / R)", math: sqrt(frac(t("P"), t("R"))), needs: ["p", "r"] },
  { id: "u-r", system: "dc", text: "I = U / R", math: frac(t("U"), t("R")), needs: ["u", "r"] },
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
