import type { Outcome } from "../calc/outcome"

export type Values = Record<string, string>

export type Field =
  | {
      kind: "number"
      id: string
      label: string
      unit?: string
      placeholder?: string
      hint?: string
      default?: string
      when?: (v: Values) => boolean
    }
  | {
      kind: "segment"
      id: string
      label: string
      options: { value: string; label: string }[]
      default: string
      when?: (v: Values) => boolean
    }

export type ToolKind = "form" | "resistors" | "capacitors" | "stardelta" | "converter"

export type Tool = {
  id: string
  group: string
  title: string
  blurb: string
  keywords: string
  kind: ToolKind
  fields?: Field[]
  compute?: (v: Values) => Outcome
}

export const GROUPS = [
  { id: "ley", title: "Ley y potencia" },
  { id: "cables", title: "Cables" },
  { id: "fp", title: "Factor de potencia" },
  { id: "componentes", title: "Componentes" },
  { id: "maquinas", title: "Máquinas" },
  { id: "energia", title: "Energía" },
  { id: "unidades", title: "Unidades" },
] as const
