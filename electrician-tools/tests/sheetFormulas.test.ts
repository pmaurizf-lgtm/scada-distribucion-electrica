import { describe, expect, it } from "vitest"
import { evalFormula, formulaReady } from "../src/calc/sheetEval"
import { voltageDrop } from "../src/calc/linecalcs"
import { sheetBook } from "../src/data/sheetFormulas"

describe("formulario de las demás fichas", () => {
  it("tensión monofásica lista las once formas de la nota", () => {
    expect(sheetBook("voltage")?.groups.find((group) => group.id === "1")?.formulas).toHaveLength(11)
  })

  it("calcula la tensión con S e I", () => {
    const text = "U0 = S / I"
    expect(formulaReady(text, { system: "1", s: "2300", i: "10" })).toBe(true)
    const out = evalFormula(text, { system: "1", s: "2300", i: "10" }, "Tensión", "V")
    expect(out.status).toBe("ok")
    expect(out.lines[0]?.value).toBeCloseTo(230, 6)
  })

  it("dimensionamiento y coordinación conservan el diagrama", () => {
    expect(sheetBook("sizing")?.groups.find((group) => group.id === "iec")?.flow?.length).toBeGreaterThan(0)
    expect(sheetBook("coord")?.groups.find((group) => group.id === "iec")?.flow?.length).toBeGreaterThan(0)
  })

  it("la caída de 230 V, 100 W y 10 m sigue en 405,77 mV", () => {
    const out = voltageDrop({
      system: "1",
      voltage: 230,
      powerW: 100,
      cosPhi: 0.9,
      section: 0.5,
      parallel: 1,
      lengthM: 10,
      metal: "cu",
      tempC: 70,
    })
    expect(out.lines.find((item) => item.label === "Caída de tensión" && item.unit === "mV")?.text).toBe("405,77 mV")
  })
})
