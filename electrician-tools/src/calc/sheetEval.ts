import type { MathNode } from "../data/currentFormulas"
import { parseEquation } from "./formulaParse"
import { done, invalid, missing, type Outcome } from "./outcome"
import { parseFactor, parseNum } from "./parse"
import { sinFromCos } from "./take"

const PI = 3.1415926535

export type SheetBag = Record<string, string>

const ALIAS: Record<string, string[]> = {
  U: ["u"],
  U0: ["u"],
  I: ["i"],
  P: ["p"],
  S: ["s"],
  Q: ["q"],
  R: ["r"],
  Z: ["z"],
  L: ["l", "len"],
  f: ["f"],
  C: ["c"],
  η: ["eta"],
  "cos φ": ["cos"],
  "sin φ": ["cos"],
  "tan φ": ["cos"],
  "cos² φ": ["cos"],
  "sin² φ": ["cos"],
  φ: ["cos"],
}

function numOf(values: SheetBag, ids: string[]): number | null {
  for (const id of ids) {
    const raw = values[id]
    if (raw == null || raw.trim() === "") continue
    const n = id === "cos" || id === "eta" ? parseFactor(raw) : parseNum(raw)
    if (n != null) return n
  }
  return null
}

function cosOf(values: SheetBag): number | null {
  const system = values.system || values.sys
  if (system === "dc") return 1
  return parseFactor(values.cos)
}

export function symbolValue(name: string, values: SheetBag): number | null {
  if (name === "π") return PI
  if (name === "√3") return Math.sqrt(3)
  if (name === "e") return Math.E
  if (name === "k") {
    const system = values.system || values.sys
    return system === "3" ? Math.sqrt(3) : 1
  }
  if (name === "cos φ" || name === "cos² φ") {
    const cos = cosOf(values)
    if (cos == null) return null
    return name === "cos² φ" ? cos * cos : cos
  }
  if (name === "sin φ" || name === "sin² φ") {
    const cos = cosOf(values)
    if (cos == null || !(cos > 0) || cos > 1) return null
    const sin = sinFromCos(cos)
    return name === "sin² φ" ? sin * sin : sin
  }
  if (name === "tan φ") {
    const cos = cosOf(values)
    if (cos == null || !(cos > 0) || cos > 1) return null
    return sinFromCos(cos) / cos
  }
  if (name === "tan φdes") {
    const cos = parseFactor(values.cos2)
    if (cos == null || !(cos > 0) || cos > 1) return null
    return sinFromCos(cos) / cos
  }
  const ids = ALIAS[name] ?? [name, name.toLowerCase()]
  return numOf(values, ids)
}

function evalNode(node: MathNode, values: SheetBag): number | null {
  if (node.kind === "text") {
    if (/^[0-9.]+$/.test(node.value)) return Number(node.value)
    return symbolValue(node.value, values)
  }
  if (node.kind === "frac") {
    const num = evalNode(node.num, values)
    const den = evalNode(node.den, values)
    if (num == null || den == null || den === 0) return null
    return num / den
  }
  if (node.kind === "sqrt") {
    const inner = evalNode(node.inner, values)
    if (inner == null || inner < 0) return null
    return Math.sqrt(inner)
  }
  if (node.kind === "sup") {
    const base = evalNode(node.base, values)
    const exp = evalNode(node.exp, values)
    if (base == null || exp == null) return null
    return base ** exp
  }
  if (node.kind === "abs") {
    const inner = evalNode(node.inner, values)
    return inner == null ? null : Math.abs(inner)
  }
  if (node.kind === "paren") return evalNode(node.inner, values)
  const items = node.items
  if (items.length === 2 && items[0].kind === "text" && (items[0].value === "−" || items[0].value === "-")) {
    const inner = evalNode(items[1], values)
    return inner == null ? null : -inner
  }
  if (items.length === 2 && items[0].kind === "text" && (items[0].value === "log10" || items[0].value === "log92")) {
    const inner = evalNode(items[1], values)
    if (inner == null || !(inner > 0)) return null
    return items[0].value === "log10" ? Math.log10(inner) : Math.log(inner) / Math.log(92)
  }
  let acc: number | null = null
  let op: string | null = null
  let pendingTimes = false
  for (const item of items) {
    if (item.kind === "text" && (item.value === "+" || item.value === "−" || item.value === "-" || item.value === "×" || item.value === "≤" || item.value === "≥")) {
      op = item.value
      pendingTimes = item.value === "×"
      continue
    }
    const value = evalNode(item, values)
    if (value == null) return null
    if (acc == null) {
      acc = value
      continue
    }
    if (op === "+" ) acc += value
    else if (op === "−" || op === "-") acc -= value
    else if (op === "×" || pendingTimes || op == null) acc *= value
    else return null
    op = null
    pendingTimes = false
  }
  return acc
}

export function formulaNeeds(text: string): string[] {
  const parsed = parseEquation(text)
  if (!parsed) return []
  const names = new Set<string>()
  const walk = (node: MathNode) => {
    if (node.kind === "text") {
      if (!/^[0-9.]+$/.test(node.value) && !["π", "e", "k", "+", "-", "−", "×", "≤", "≥", "log10", "log92"].includes(node.value)) names.add(node.value)
      return
    }
    if (node.kind === "row") node.items.forEach(walk)
    else if (node.kind === "frac") {
      walk(node.num)
      walk(node.den)
    } else if (node.kind === "sup") {
      walk(node.base)
      walk(node.exp)
    } else walk(node.inner)
  }
  walk(parsed.rhs)
  return [...names]
}

export function formulaReady(text: string, values: SheetBag, needs?: string[]): boolean {
  const keys = needs ?? formulaNeeds(text)
  return keys.every((name) => {
    if (name === "sin φ" || name === "sin² φ" || name === "tan φ") {
      const cos = cosOf(values)
      return cos != null && cos > 0 && cos < 1
    }
    if (name === "cos φ" || name === "cos² φ") {
      const cos = cosOf(values)
      return cos != null && cos > 0 && cos <= 1
    }
    return symbolValue(name, values) != null
  })
}

export function evalFormula(text: string, values: SheetBag, label: string, unit: string): Outcome {
  const parsed = parseEquation(text)
  if (!parsed) return invalid("Esa fórmula no se puede leer.", text)
  if (parsed.rel !== "=") return invalid("Esa línea es una comprobación, no un cálculo.", text)
  if (!formulaReady(text, values)) return missing("Faltan datos para esa fórmula.", text)
  let value = evalNode(parsed.rhs, values)
  if (value == null || !Number.isFinite(value)) return invalid("Con esos datos la fórmula no queda definida.", text)
  if (unit === "%") value *= 100
  return done(text, [{ label, value, unit, primary: true }])
}

export function chosenEval(
  sheetId: string,
  values: SheetBag,
  chosen: string | null | undefined,
  lookup: (id: string, formulaId: string) => { text: string; eval?: boolean; resultLabel?: string; resultUnit?: string; rel: string } | undefined,
): Outcome | null {
  if (!chosen) return null
  const formula = lookup(sheetId, chosen)
  if (!formula?.eval || formula.rel !== "=") return null
  return evalFormula(formula.text, values, formula.resultLabel ?? "Resultado", formula.resultUnit ?? "")
}
