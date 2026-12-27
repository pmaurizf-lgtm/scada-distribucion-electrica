import type { MathNode } from "../data/currentFormulas"

const t = (value: string): MathNode => ({ kind: "text", value })
const row = (...items: MathNode[]): MathNode => {
  const flat: MathNode[] = []
  for (const item of items) {
    if (item.kind === "row") flat.push(...item.items)
    else flat.push(item)
  }
  if (flat.length === 1) return flat[0]
  return { kind: "row", items: flat }
}
const frac = (num: MathNode, den: MathNode): MathNode => ({ kind: "frac", num, den })
const sqrt = (inner: MathNode): MathNode => ({ kind: "sqrt", inner })
const sup = (base: MathNode, exp: MathNode): MathNode => ({ kind: "sup", base, exp })
const abs = (inner: MathNode): MathNode => ({ kind: "abs", inner })
const paren = (inner: MathNode): MathNode => ({ kind: "paren", inner })

const SUPER: Record<string, string> = {
  "⁰": "0",
  "¹": "1",
  "²": "2",
  "³": "3",
  "⁴": "4",
  "⁵": "5",
  "⁶": "6",
  "⁷": "7",
  "⁸": "8",
  "⁹": "9",
}

type Tok =
  | { kind: "num"; value: string }
  | { kind: "id"; value: string }
  | { kind: "op"; value: string }
  | { kind: "sup"; value: string }

export type ParsedEquation = {
  lhs: MathNode
  lhsText: string
  rel: string
  rhs: MathNode
  text: string
}

function normalize(raw: string): string {
  return raw
    .replace(/sen φ/g, "sin φ")
    .replace(/sen²/g, "sin²")
    .replace(/·/g, "×")
    .replace(/[−–]/g, "-")
    .replace(/,/g, ".")
    .replace(/\s+/g, " ")
    .trim()
}

function tokenize(src: string): Tok[] {
  const out: Tok[] = []
  let i = 0
  while (i < src.length) {
    const ch = src[i]
    if (ch === " ") {
      i += 1
      continue
    }
    if (src.startsWith("cos² φ", i) || src.startsWith("sin² φ", i)) {
      out.push({ kind: "id", value: src.slice(i, i + 6) })
      i += 6
      continue
    }
    if (src.startsWith("cos φ", i) || src.startsWith("sin φ", i) || src.startsWith("tan φ", i)) {
      const fn = src.slice(i, i + 3)
      if (src.startsWith("tan φdes", i)) {
        out.push({ kind: "id", value: "tan φdes" })
        i += 8
        continue
      }
      out.push({ kind: "id", value: `${fn} φ` })
      i += 5
      continue
    }
    if (src.startsWith("log10", i) || src.startsWith("log92", i)) {
      out.push({ kind: "id", value: src.slice(i, i + 5) })
      i += 5
      continue
    }
    if ("×/+-^=≤≥()[]|".includes(ch) || ch === "√") {
      out.push({ kind: "op", value: ch })
      i += 1
      continue
    }
    if (SUPER[ch]) {
      let digits = ""
      while (i < src.length && SUPER[src[i]]) {
        digits += SUPER[src[i]]
        i += 1
      }
      out.push({ kind: "sup", value: digits })
      continue
    }
    if (/[0-9.]/.test(ch)) {
      let value = ""
      while (i < src.length && /[0-9.]/.test(src[i])) {
        value += src[i]
        i += 1
      }
      out.push({ kind: "num", value })
      continue
    }
    if (/[A-Za-zΔθηφΩαβγλπρσωµμ%Σ]/.test(ch) || ch === "_") {
      let value = ""
      while (i < src.length && /[A-Za-z0-9ΔθηφΩαβγλπρσωµμ%Σ_]/.test(src[i])) {
        value += src[i]
        i += 1
      }
      while (src[i] === "-" && /[A-Za-z]/.test(src[i + 1] ?? "")) {
        value += "-"
        i += 1
        while (i < src.length && /[A-Za-z0-9]/.test(src[i])) {
          value += src[i]
          i += 1
        }
      }
      out.push({ kind: "id", value })
      continue
    }
    throw new Error(`Símbolo no reconocido: ${ch} en ${src}`)
  }
  return out
}

class Parser {
  private i = 0
  private readonly tokens: Tok[]
  constructor(tokens: Tok[]) {
    this.tokens = tokens
  }

  peek(): Tok | undefined {
    return this.tokens[this.i]
  }

  take(): Tok {
    const tok = this.tokens[this.i]
    if (!tok) throw new Error("Fórmula incompleta")
    this.i += 1
    return tok
  }

  eatOp(value: string): boolean {
    const tok = this.peek()
    if (tok?.kind === "op" && tok.value === value) {
      this.i += 1
      return true
    }
    return false
  }

  startsFactor(): boolean {
    const tok = this.peek()
    if (!tok) return false
    if (tok.kind === "num" || tok.kind === "id") return true
    return tok.kind === "op" && (tok.value === "(" || tok.value === "[" || tok.value === "√")
  }

  parseSum(): MathNode {
    let left = this.parseProduct()
    while (this.peek()?.kind === "op" && (this.peek()?.value === "+" || this.peek()?.value === "-" || this.peek()?.value === "≤" || this.peek()?.value === "≥")) {
      const op = this.take().value
      const right = this.parseProduct()
      left = row(left, t(op), right)
    }
    return left
  }

  parseProduct(): MathNode {
    let left = this.parsePower()
    while (true) {
      if (this.eatOp("×")) {
        left = row(left, t("×"), this.parsePower())
        continue
      }
      if (this.eatOp("/")) {
        left = frac(left, this.parsePower())
        continue
      }
      if (this.startsFactor()) {
        const next = this.peek()
        const sigmaCall = endsWithSigma(left) && next?.kind === "op" && next.value === "("
        left = sigmaCall ? row(left, this.parsePower()) : row(left, t("×"), this.parsePower())
        continue
      }
      break
    }
    return left
  }

  parsePower(): MathNode {
    let base = this.parseUnary()
    while (this.peek()?.kind === "sup" || (this.peek()?.kind === "op" && this.peek()?.value === "^")) {
      if (this.peek()?.kind === "sup") {
        const exp = this.take()
        base = sup(base, t(exp.value))
        continue
      }
      this.take()
      base = sup(base, this.parseUnary())
    }
    return base
  }

  parseUnary(): MathNode {
    if (this.eatOp("-")) return row(t("−"), this.parseUnary())
    return this.parsePrimary()
  }

  parsePrimary(): MathNode {
    const tok = this.peek()
    if (!tok) throw new Error("Fórmula incompleta")
    if (tok.kind === "num") {
      this.take()
      return t(tok.value)
    }
    if (tok.kind === "id") {
      this.take()
      if ((tok.value === "log10" || tok.value === "log92") && this.startsFactor()) {
        return row(t(tok.value), this.parsePrimary())
      }
      return t(tok.value)
    }
    if (tok.kind === "op" && tok.value === "√") {
      this.take()
      if (this.eatOp("(")) {
        const inner = this.parseSum()
        if (!this.eatOp(")")) throw new Error("Falta )")
        return sqrt(inner)
      }
      if (this.eatOp("[")) {
        const inner = this.parseSum()
        if (!this.eatOp("]")) throw new Error("Falta ]")
        return sqrt(inner)
      }
      return sqrt(this.parsePower())
    }
    if (tok.kind === "op" && (tok.value === "(" || tok.value === "[")) {
      const close = tok.value === "(" ? ")" : "]"
      this.take()
      const inner = this.parseSum()
      if (!this.eatOp(close)) throw new Error(`Falta ${close}`)
      return paren(inner)
    }
    if (tok.kind === "op" && tok.value === "|") {
      this.take()
      const inner = this.parseSum()
      if (!this.eatOp("|")) throw new Error("Falta |")
      return abs(inner)
    }
    throw new Error(`No se pudo leer ${tok.value}`)
  }

  done(): boolean {
    return this.i >= this.tokens.length
  }
}

function endsWithSigma(node: MathNode): boolean {
  if (node.kind === "text") return node.value === "Σ"
  if (node.kind === "row" && node.items.length > 0) return endsWithSigma(node.items[node.items.length - 1])
  return false
}

function nodeText(node: MathNode): string {
  if (node.kind === "text") return node.value
  if (node.kind === "row") return node.items.map(nodeText).join(" ")
  if (node.kind === "frac") return `(${nodeText(node.num)}) / (${nodeText(node.den)})`
  if (node.kind === "sqrt") return `√(${nodeText(node.inner)})`
  if (node.kind === "sup") return `${nodeText(node.base)}^${nodeText(node.exp)}`
  if (node.kind === "paren") return `(${nodeText(node.inner)})`
  return `|${nodeText(node.inner)}|`
}

export function parseEquation(raw: string): ParsedEquation | null {
  const text = normalize(raw).replace(/\.$/, "")
  const relAt = [...text].findIndex((ch) => ch === "=" || ch === "≤" || ch === "≥")
  if (relAt < 0) return null
  const rel = text[relAt]
  const left = text.slice(0, relAt).trim()
  const right = text.slice(relAt + 1).trim()
  if (!left || !right) return null
  try {
    const lhsParser = new Parser(tokenize(left))
    const lhs = lhsParser.parseSum()
    if (!lhsParser.done()) return null
    const rhsParser = new Parser(tokenize(right))
    const rhs = rhsParser.parseSum()
    if (!rhsParser.done()) return null
    return { lhs, lhsText: nodeText(lhs), rel, rhs, text: raw }
  } catch {
    return null
  }
}

export function equationNode(parsed: ParsedEquation): MathNode {
  return row(parsed.lhs, t(parsed.rel), parsed.rhs)
}
