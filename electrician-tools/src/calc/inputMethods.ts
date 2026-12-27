import type { SystemId } from "./linecalcs"
import { formulasOf } from "../data/currentFormulas"
import { formulasOfSheet } from "../data/sheetFormulas"
import { formulaNeeds } from "./sheetEval"

export type InputMethod = {
  id: string
  label: string
  fields: string[]
  cos: boolean
  formula: string
  formulaId: string
}

const FIELD: Record<string, string> = {
  U: "u",
  U0: "u",
  I: "i",
  P: "p",
  S: "s",
  Q: "q",
  R: "r",
  Z: "z",
  "cos φ": "cos",
  "sin φ": "cos",
  "tan φ": "cos",
  "cos² φ": "cos",
  "sin² φ": "cos",
  η: "eta",
}

const LABEL: Record<string, string> = {
  u: "Tensión",
  i: "Corriente",
  p: "Potencia",
  s: "Potencia aparente",
  q: "Potencia reactiva",
  r: "Resistencia",
  z: "Impedancia",
  eta: "η",
}

const ORDER = ["u", "i", "p", "s", "q", "r", "z", "eta"]
const SKIP = new Set(["π", "e", "k", "√3", "-", "−"])

function systemOf(values: Record<string, string>): string {
  const raw = values.system || values.sys || "1"
  return raw === "2" || raw === "3" || raw === "dc" ? raw : "1"
}

function methodFromNeeds(needs: string[], formula: string, formulaId: string): InputMethod | null {
  const fields: string[] = []
  let cos = false
  for (const name of needs) {
    if (SKIP.has(name)) continue
    const id = FIELD[name]
    if (!id) return null
    if (id === "cos") cos = true
    else if (!fields.includes(id)) fields.push(id)
  }
  fields.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))
  const label = fields.map((id) => LABEL[id] ?? id).join(" / ") || "Datos"
  return { id: fields.concat(cos ? ["cos"] : []).join("-") || "none", label, fields, cos, formula, formulaId }
}

function unique(methods: InputMethod[]): InputMethod[] {
  const seen = new Set<string>()
  const out: InputMethod[] = []
  for (const method of methods) {
    if (seen.has(method.id)) continue
    seen.add(method.id)
    out.push(method)
  }
  return out
}

export function methodsOfSheet(sheetId: string, system: string): InputMethod[] {
  const methods: InputMethod[] = []
  for (const formula of formulasOfSheet(sheetId, system)) {
    if (formula.rel !== "=") continue
    const method = methodFromNeeds(formulaNeeds(formula.text), formula.text, formula.id)
    if (method) methods.push(method)
  }
  return unique(methods)
}

export function methodsOfCurrent(system: string): InputMethod[] {
  const sys = (system === "2" || system === "3" || system === "dc" ? system : "1") as SystemId
  const methods: InputMethod[] = []
  for (const formula of formulasOf(sys)) {
    const needs = formula.needs.map((need) => (need === "sin" ? "cos φ" : need === "cos" ? "cos φ" : need.toUpperCase()))
    const method = methodFromNeeds(needs, formula.text, formula.id)
    if (method) methods.push(method)
  }
  return unique(methods)
}

export function methodOf(methods: InputMethod[], values: Record<string, string>): InputMethod | null {
  if (!methods.length) return null
  return methods.find((method) => method.id === values.method) ?? methods[0]
}

export function sheetMethods(sheetId: string, values: Record<string, string>): InputMethod[] {
  return methodsOfSheet(sheetId, systemOf(values))
}

export function currentMethods(values: Record<string, string>): InputMethod[] {
  return methodsOfCurrent(systemOf(values))
}
