import { describe, expect, it } from "vitest"
import { evalFormula, formulaReady } from "../src/calc/sheetEval"
import { voltageDrop } from "../src/calc/linecalcs"
import { withComplexVoltage } from "../src/calc/voltageWave"
import { formulaOfSheet, formulasOfSheet, sheetBook } from "../src/data/sheetFormulas"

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

  it("la tensión monofásica desde S e I queda en forma compleja con la corriente de referencia", () => {
    const formula = formulasOfSheet("voltage", "1").find((item) => item.text === "U0 = S / I")
    expect(formula).toBeTruthy()
    const values = { system: "1", i: "10", s: "2300", cos: "0,9", mode: "lag" }
    const base = evalFormula(formula!.text, values, "Tensión", "V")
    const out = withComplexVoltage(base, values, formula!.id)
    const phi = (Math.acos(0.9) * 180) / Math.PI
    expect(out.lines.find((item) => item.label === "Tensión")?.value).toBeCloseTo(230, 6)
    expect(out.lines.find((item) => item.label === "Tensión compleja")?.text).toBe("207 + j 100,25 V")
    expect(out.lines.find((item) => item.label === "Tensión polar")?.text).toBe("230 ∠ 25,842° V")
    expect(out.wave?.reference).toBe("current")
    expect(out.wave?.angleDeg).toBeCloseTo(-phi, 6)
    expect(out.wave?.currentRms).toBe(10)
    expect(out.wave?.voltageRms).toBe(230)
  })

  it("la tensión trifásica desde S e I usa la tensión de fase en la gráfica", () => {
    const formula = formulasOfSheet("voltage", "3").find((item) => item.text === "U = S / (√3 × I)")
    expect(formula).toBeTruthy()
    const values = { system: "3", i: "10", s: "6928,203", cos: "0,9", mode: "lag" }
    const base = evalFormula(formula!.text, values, "Tensión", "V")
    const out = withComplexVoltage(base, values, formula!.id)
    const voltage = 6928.203 / (Math.sqrt(3) * 10)
    expect(out.lines.find((item) => item.label === "Tensión")?.value).toBeCloseTo(voltage, 4)
    expect(out.wave?.voltageRms).toBeCloseTo(voltage / Math.sqrt(3), 4)
    expect(out.wave?.reference).toBe("current")
    expect(out.notes.some((note) => note.includes("corriente se toma como referencia"))).toBe(true)
  })

  it("en adelanto la tensión queda detrás de la corriente", () => {
    const formula = formulaOfSheet("voltage", formulasOfSheet("voltage", "1").find((item) => item.text === "U0 = S / I")!.id)
    const values = { system: "1", i: "10", s: "2300", cos: "0,9", mode: "lead" }
    const out = withComplexVoltage(evalFormula(formula!.text, values, "Tensión", "V"), values, formula!.id)
    expect(out.lines.find((item) => item.label === "Tensión compleja")?.text).toBe("207 − j 100,25 V")
    expect(out.lines.find((item) => item.label === "Ángulo φ")?.text).toBe("−25,842°")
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
