import { describe, expect, it } from "vitest"
import { ampacity } from "../src/calc/ampacity"
import { solveConductorR, solveScc, solveSection, solveVdrop } from "../src/calc/cables"
import { deltaToStar, seriesParallelCapacitors, seriesParallelResistors, starToDelta } from "../src/calc/extras"
import { solveEnergy } from "../src/calc/extras"
import { solveMotorElectric, solveMotorMech, solveTransformer } from "../src/calc/machines"
import { gammaAt } from "../src/calc/materials"
import { solveOhm, solvePfc, solvePower3 } from "../src/calc/power"
import { ahToKwh, cToF, convertLinear, nearestAwg, POWER, varToUf, VOLTAGE } from "../src/calc/units"

function line(outcome: { lines: { label: string; unit: string; value: number }[] }, label: string, unit: string) {
  const found = outcome.lines.find((item) => item.label === label && item.unit === unit)
  expect(found, `${label} ${unit}`).toBeTruthy()
  return found!.value
}

describe("ley y potencia", () => {
  it("calcula la resistencia de Ohm", () => {
    const out = solveOhm({ u: "230", i: "10" })
    expect(out.status).toBe("ok")
    expect(line(out, "Resistencia", "Ω")).toBeCloseTo(23, 6)
  })

  it("avisa si falta un dato", () => {
    expect(solveOhm({ u: "230" }).status).toBe("missing")
  })

  it("potencia trifásica 400 V, 10 A, cos 0,8", () => {
    const out = solvePower3({ mode: "pqs", u: "400", i: "10", cos: "0,8" })
    expect(line(out, "Potencia aparente", "VA")).toBeCloseTo(400 * Math.sqrt(3) * 10, 4)
    expect(line(out, "Potencia activa", "W")).toBeCloseTo(400 * Math.sqrt(3) * 10 * 0.8, 3)
  })
})

describe("cables", () => {
  it("caída monofásica sin reactancia", () => {
    const out = solveVdrop({
      system: "1",
      metal: "cu",
      temp: "20",
      l: "20",
      i: "16",
      s: "2,5",
      cos: "1",
      u: "230",
      xmode: "no",
    })
    expect(line(out, "Caída de tensión", "V")).toBeCloseTo((2 * 20 * 16) / (56 * 2.5), 4)
  })

  it("sección normalizada por caída", () => {
    const out = solveSection({
      system: "1",
      metal: "cu",
      insul: "pvc",
      method: "B1",
      temp: "20",
      l: "20",
      i: "16",
      cos: "1",
      u: "230",
      pct: "3",
      xmode: "no",
    })
    const sMin = (2 * 20 * 16) / (56 * (230 * 0.03))
    expect(line(out, "Sección mínima por caída", "mm²")).toBeCloseTo(sMin, 4)
    expect(line(out, "Sección recomendada", "mm²")).toBeGreaterThanOrEqual(sMin)
  })

  it("resistencia de cobre a 20 °C", () => {
    const out = solveConductorR({ metal: "cu", temp: "20", l: "56", s: "1", loop: "one" })
    expect(line(out, "Resistencia a la temperatura", "Ω")).toBeCloseTo(1, 6)
  })

  it("Icc de transformador trifásico", () => {
    const out = solveScc({ mode: "trafo", system: "3", skva: "400", u: "400", uk: "4" })
    const inn = (400 * 1000) / (Math.sqrt(3) * 400)
    expect(line(out, "Icc en bornes", "A")).toBeCloseTo(inn * 25, 3)
  })

  it("tabla IEC de referencia", () => {
    expect(ampacity("cu", "pvc", 2, "B1", 2.5)).toBe(24)
    expect(ampacity("cu", "pvc", 3, "B1", 1.5)).toBe(15.5)
    expect(ampacity("al", "xlpe", 3, "C", 300)).toBe(440)
    expect(gammaAt("cu", 20)).toBe(56)
  })
})

describe("máquinas y energía", () => {
  it("corriente de motor trifásico", () => {
    const out = solveMotorElectric({
      system: "3",
      mode: "i",
      p: "5500",
      u: "400",
      eta: "0,9",
      cos: "85",
    })
    const i = 5500 / (Math.sqrt(3) * 400 * 0.9 * 0.85)
    expect(line(out, "Intensidad", "A")).toBeCloseTo(i, 4)
  })

  it("velocidad síncrona de 4 polos a 50 Hz", () => {
    const out = solveMotorMech({ f: "50", poles: "4", know: "rpm", n: "1450" })
    expect(line(out, "Velocidad síncrona", "rpm")).toBeCloseTo(1500, 6)
    expect(line(out, "Deslizamiento", "%")).toBeCloseTo((50 / 1500) * 100, 4)
  })

  it("relación del transformador", () => {
    const out = solveTransformer({ mode: "ratio", u1: "400", u2: "230", i1: "10" })
    expect(line(out, "Relación U1/U2", "")).toBeCloseTo(400 / 230, 6)
    expect(line(out, "Intensidad secundaria", "A")).toBeCloseTo(10 * (400 / 230), 4)
  })

  it("energía y coste", () => {
    const out = solveEnergy({ p: "2000", hours: "3", price: "0,2" })
    expect(line(out, "Energía", "kWh")).toBeCloseTo(6, 6)
    expect(line(out, "Coste", "€")).toBeCloseTo(1.2, 6)
  })

  it("batería de condensadores", () => {
    const out = solvePfc({ system: "3", p: "10000", c1: "0,7", c2: "0,95", u: "400", f: "50" })
    const t1 = Math.tan(Math.acos(0.7))
    const t2 = Math.tan(Math.acos(0.95))
    expect(line(out, "Potencia reactiva a compensar", "kvar")).toBeCloseTo((10000 * (t1 - t2)) / 1000, 4)
  })
})

describe("redes y unidades", () => {
  it("serie, paralelo y estrella-triángulo", () => {
    expect(seriesParallelResistors([10, 10]).series).toBe(20)
    expect(seriesParallelResistors([10, 10]).parallel).toBe(5)
    expect(seriesParallelCapacitors([10, 10]).parallel).toBe(20)
    expect(seriesParallelCapacitors([10, 10]).series).toBe(5)
    const y = deltaToStar(10, 20, 30)
    expect(y.a).toBeCloseTo(5, 6)
    expect(y.b).toBeCloseTo(10 / 3, 6)
    expect(y.c).toBeCloseTo(10, 6)
    const back = starToDelta(y.a, y.b, y.c)
    expect(back.ab).toBeCloseTo(10, 4)
    expect(back.bc).toBeCloseTo(20, 4)
    expect(back.ca).toBeCloseTo(30, 4)
  })

  it("convierte unidades", () => {
    const kw = POWER.find((unit) => unit.id === "kW")!
    const w = POWER.find((unit) => unit.id === "W")!
    expect(convertLinear(1, kw, w)).toBe(1000)
    const v = VOLTAGE.find((unit) => unit.id === "V")!
    const kv = VOLTAGE.find((unit) => unit.id === "kV")!
    expect(convertLinear(400, v, kv)).toBeCloseTo(0.4, 6)
    expect(cToF(25)).toBe(77)
    expect(nearestAwg(2.5).label).toBe("13")
    expect(ahToKwh(100, 12)).toBeCloseTo(1.2, 6)
    expect(varToUf(100, 230, 50)).toBeGreaterThan(0)
  })
})
