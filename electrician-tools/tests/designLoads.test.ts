import { describe, expect, it } from "vitest"
import {
  calcLoad,
  designTotal,
  formatFormCurrent,
  formatListCurrent,
  formatTotalCurrent,
} from "../src/calc/designLoads"
import { sheetBook } from "../src/data/sheetFormulas"

const base = { sys: "1" as const, cos: 0.9, eta: 1, qty: 1, ku: 1, source: "p" as const, currentA: null }

describe("corriente de empleo", () => {
  it("100 W monofásicos a 400 V dan 0,278 A y 277,778 mA", () => {
    const out = calcLoad({ ...base, powerW: 100 }, "690/400")
    expect(out.ok).toBe(true)
    if (!out.ok) return
    expect(out.currentA).toBeCloseTo(100 / (400 * 0.9), 8)
    expect(formatFormCurrent(out.currentA)).toBe("0,278")
    expect(formatListCurrent(out.currentA)).toBe("277,778 mA")
    expect(out.effectiveW).toBe(100)
  })

  it("500 W monofásicos a 400 V dan 1,39 A y 1,389 A", () => {
    const out = calcLoad({ ...base, powerW: 500 }, "690/400")
    expect(out.ok).toBe(true)
    if (!out.ok) return
    expect(formatFormCurrent(out.currentA)).toBe("1,39")
    expect(formatListCurrent(out.currentA)).toBe("1,389 A")
  })

  it("el total de 100 W y 500 W es 1,667 A y con Fc 0 es 0 A", () => {
    const a = calcLoad({ ...base, powerW: 100 }, "690/400")
    const b = calcLoad({ ...base, powerW: 500 }, "690/400")
    expect(a.ok && b.ok).toBe(true)
    if (!a.ok || !b.ok) return
    const loads = [
      { currentA: a.currentA, ku: 1, qty: 1 },
      { currentA: b.currentA, ku: 1, qty: 1 },
    ]
    const one = designTotal(loads, "1")
    const zero = designTotal(loads, "0")
    expect(one.ok && zero.ok).toBe(true)
    if (!one.ok || !zero.ok) return
    expect(formatTotalCurrent(one.ib)).toBe("1,667 A")
    expect(formatTotalCurrent(zero.ib)).toBe("0 A")
    expect(formatListCurrent(a.currentA)).toBe("277,778 mA")
  })

  it("trifásica usa la tensión de línea y bifásica no lleva √3", () => {
    const three = calcLoad({ ...base, sys: "3", powerW: 690 }, "690/400")
    const two = calcLoad({ ...base, sys: "2", powerW: 690 }, "690/400")
    expect(three.ok && two.ok).toBe(true)
    if (!three.ok || !two.ok) return
    expect(three.currentA).toBeCloseTo(690 / (Math.sqrt(3) * 690 * 0.9), 8)
    expect(two.currentA).toBeCloseTo(690 / (690 * 0.9), 8)
  })

  it("desde la corriente recupera la potencia", () => {
    const out = calcLoad({ ...base, source: "i", powerW: null, currentA: 100 / (400 * 0.9) }, "690/400")
    expect(out.ok).toBe(true)
    if (!out.ok) return
    expect(out.powerW).toBeCloseTo(100, 6)
  })

  it("la ficha de fórmulas cita las formas y la leyenda", () => {
    const book = sheetBook("ib")
    expect(book?.groups.map((group) => group.formulas.map((item) => item.text))).toEqual([
      ["I = P / (U0 × cos φ × η)", "I = S / U0"],
      ["I = P / (U × cos φ × η)", "I = S / U"],
      ["I = P / (√3 × U × cos φ × η)", "I = S / (√3 × U)"],
      ["Ib = Fc × Σ (Ku × n × I)", "S = √(P² + Q²)"],
    ])
    expect(book?.groups[3]?.legend?.map((item) => item.symbol)).toEqual([
      "Ib",
      "Fc",
      "Ku",
      "n",
      "I",
      "S",
      "P",
      "Q",
      "U0",
      "U",
      "cos φ",
      "η",
    ])
  })
})
