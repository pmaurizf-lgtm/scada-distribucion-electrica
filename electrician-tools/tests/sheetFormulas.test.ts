import { describe, expect, it } from "vitest"
import { evalFormula, formulaReady } from "../src/calc/sheetEval"
import { voltageDrop } from "../src/calc/linecalcs"
import { withComplexVoltage } from "../src/calc/voltageWave"
import { withComplexPower } from "../src/calc/powerWave"
import { formulaOfSheet, formulasOfSheet, sheetBook } from "../src/data/sheetFormulas"
import { methodsOfCurrent, methodsOfSheet } from "../src/calc/inputMethods"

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

  it("la potencia aparente monofásica queda como P + j Q con la tensión de referencia", () => {
    const formula = formulasOfSheet("apparent", "1").find((item) => item.text === "S = U0 × I")
    expect(formula).toBeTruthy()
    const values = { system: "1", u: "230", i: "10", cos: "0,9", mode: "lag" }
    const out = withComplexPower("apparent", evalFormula(formula!.text, values, "Potencia aparente", "VA"), values)
    const s = 2300
    const q = s * Math.sin(Math.acos(0.9))
    expect(out.lines.find((item) => item.label === "Potencia aparente")?.value).toBeCloseTo(s, 6)
    expect(out.lines.find((item) => item.label === "Potencia compleja")?.text).toBe("2.070 + j 1.002,55 VA")
    expect(out.lines.find((item) => item.label === "Potencia polar")?.text).toBe("2.300 ∠ 25,842° VA")
    expect(out.wave?.reference).toBe("voltage")
    expect(out.wave?.angleDeg).toBeLessThan(0)
    expect(out.wave?.voltageRms).toBe(230)
    expect(out.wave?.currentRms).toBe(10)
  })

  it("la potencia reactiva trifásica usa la tensión de fase y Q positiva en atraso", () => {
    const formula = formulasOfSheet("reactive", "3").find((item) => item.text === "Q = √3 × U × I × sin φ")
    expect(formula).toBeTruthy()
    const values = { system: "3", u: "400", i: "10", cos: "0,9", mode: "lag" }
    const out = withComplexPower("reactive", evalFormula(formula!.text, values, "Potencia reactiva", "var"), values)
    const s = Math.sqrt(3) * 400 * 10
    expect(out.lines.find((item) => item.label === "Potencia compleja")?.text).toBe("6.235,38 + j 3.019,93 VA")
    expect(out.lines.find((item) => item.label === "Ángulo φ")?.text).toBe("25,842°")
    expect(out.wave?.voltageRms).toBeCloseTo(400 / Math.sqrt(3), 6)
    expect(out.wave?.currentRms).toBe(10)
    expect(s * 0.9).toBeCloseTo(6235.382907, 3)
  })

  it("el factor de potencia monofásico con U, I y P sigue en P / (U0 × I)", () => {
    const values = { system: "1", u: "230", i: "10", p: "2070" }
    const out = evalFormula("cos φ = P / (U0 × I)", values, "Factor de potencia", "")
    expect(out.status).toBe("ok")
    expect(out.lines[0]?.value).toBeCloseTo(0.9, 6)
  })

  it("las fórmulas del factor de potencia cubren los ocho métodos", () => {
    const mono = formulasOfSheet("pf", "1").map((item) => item.text)
    const bi = formulasOfSheet("pf", "2").map((item) => item.text)
    const tri = formulasOfSheet("pf", "3").map((item) => item.text)
    expect(mono).toEqual(expect.arrayContaining([
      "cos φ = P / (U0 × I)",
      "sin φ = Q / (U0 × I)",
      "cos φ = (P × Z) / U0²",
      "cos φ = P / (I² × Z)",
      "cos φ = P / S",
      "tan φ = Q / P",
      "sin φ = Q / S",
      "cos φ = R / Z",
    ]))
    expect(bi).toEqual(expect.arrayContaining([
      "cos φ = P / (U × I)",
      "sin φ = Q / (U × I)",
      "cos φ = (P × Z) / U²",
      "cos φ = P / (I² × Z)",
    ]))
    expect(tri).toEqual(expect.arrayContaining([
      "cos φ = P / (√3 × U × I)",
      "sin φ = Q / (√3 × U × I)",
      "cos φ = (P × Z) / (√3 × U²)",
      "cos φ = P / (√3 × I² × Z)",
    ]))
    expect(formulasOfSheet("pf", "dc")).toEqual([])
  })

  it("cada método del factor de potencia usa solo sus magnitudes", () => {
    const cases: { text: string; values: Record<string, string>; expect: number }[] = [
      { text: "cos φ = P / (U0 × I)", values: { system: "1", u: "230", i: "10", p: "2070" }, expect: 0.9 },
      { text: "sin φ = Q / (U0 × I)", values: { system: "1", u: "230", i: "10", q: String(2300 * Math.sin(Math.acos(0.9))) }, expect: Math.sin(Math.acos(0.9)) },
      { text: "cos φ = (P × Z) / U0²", values: { system: "1", u: "230", p: "2070", z: "23" }, expect: 0.9 },
      { text: "cos φ = P / (I² × Z)", values: { system: "1", i: "10", p: "2070", z: "23" }, expect: 0.9 },
      { text: "cos φ = P / S", values: { system: "1", p: "2070", s: "2300" }, expect: 0.9 },
      { text: "tan φ = Q / P", values: { system: "1", p: "2070", q: String(2070 * Math.tan(Math.acos(0.9))) }, expect: Math.tan(Math.acos(0.9)) },
      { text: "sin φ = Q / S", values: { system: "1", s: "2300", q: String(2300 * Math.sin(Math.acos(0.9))) }, expect: Math.sin(Math.acos(0.9)) },
      { text: "cos φ = R / Z", values: { system: "1", r: "20.7", z: "23" }, expect: 0.9 },
      { text: "cos φ = P / (√3 × U × I)", values: { system: "3", u: "400", i: "10", p: String(Math.sqrt(3) * 400 * 10 * 0.9) }, expect: 0.9 },
    ]
    for (const item of cases) {
      expect(formulaReady(item.text, item.values)).toBe(true)
      const out = evalFormula(item.text, item.values, "Factor de potencia", "")
      expect(out.status).toBe("ok")
      expect(out.lines[0]?.value).toBeCloseTo(item.expect, 5)
    }
  })

  it("cada fórmula de resistencia e impedancia tiene un método con sus magnitudes", () => {
    const resistance = methodsOfSheet("resistance", "1")
    expect(resistance.some((method) => method.label === "Tensión / Corriente" && method.cos && method.fields.join() === "u,i")).toBe(true)
    expect(resistance.find((method) => method.label === "Impedancia")?.formula).toBe("R = Z × cos φ")
    const impedance = methodsOfSheet("impedance", "1")
    expect(impedance.some((method) => method.label === "Tensión / Corriente" && !method.cos)).toBe(true)
    expect(methodsOfCurrent("1").length).toBeGreaterThan(3)
    expect(methodsOfSheet("pf", "1")).toHaveLength(8)
    expect(methodsOfSheet("voltage", "dc").every((method) => !method.cos)).toBe(true)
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
