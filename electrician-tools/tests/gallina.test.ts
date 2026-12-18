import { describe, expect, it } from "vitest"
import { groupingFactor, insulatedCapacity, mineralCapacity, sizeCable, tableCurrent, temperatureFactor, coordinateCable } from "../src/calc/iec60364"
import { activePower, apparentPower, impedance, maxLengthIsc, powerFactor, resistance, TABLE_PENDING } from "../src/calc/linecalcs"
import { gammaAt } from "../src/calc/materials"

function line(outcome: { lines: { label: string; unit: string; value: number }[] }, label: string, unit: string) {
  const found = outcome.lines.find((item) => item.label === label && item.unit === unit)
  expect(found, `${label} ${unit}`).toBeTruthy()
  return found!.value
}

describe("UNE-HD 60364", () => {
  it("toma kt y kg de las tablas publicadas", () => {
    expect(temperatureFactor("pvc", 40)?.factor).toBe(0.87)
    expect(temperatureFactor("pvc", 30)?.interpolated).toBe(false)
    expect(groupingFactor(3)).toBe(0.7)
    expect(groupingFactor(10)).toBe(0.45)
    expect(groupingFactor(20)).toBeNull()
  })

  it("lee Iz A1 de cobre PVC sin inventar celdas", () => {
    expect(tableCurrent({ metal: "cu", insulation: "pvc", loaded: 2, method: "A1", section: 1.5 })).toBe(14.5)
    expect(tableCurrent({ metal: "cu", insulation: "pvc", loaded: 2, method: "A1", section: 0.5 })).toBeNull()
    expect(tableCurrent({ metal: "cu", insulation: "pvc", loaded: 2, method: "F", section: 1.5 })).toBeNull()
  })

  it("dimensiona por caída cuando 2,5 mm² se pasa del 4 %", () => {
    const out = sizeCable({
      system: "1",
      voltage: 230,
      powerW: 2000,
      cosPhi: 0.9,
      lengthM: 80,
      dropLimitV: 230 * 0.04,
      method: "A1",
      ambientC: 30,
      metal: "cu",
      insulation: "pvc",
      circuits: 1,
      maxSection: 1000,
      parallelSameConduit: true,
      allowSmall: false,
    })
    expect(out.status).toBe("ok")
    expect(line(out, "Sección comercial", "mm²")).toBe(4)
    expect(line(out, "Corriente de diseño Ib", "A")).toBeCloseTo(2000 / (230 * 0.9), 4)
  })

  it("coordina Ib ≤ In ≤ Iz en una línea corta", () => {
    const out = coordinateCable({
      system: "1",
      voltage: 230,
      powerW: 2000,
      cosPhi: 0.9,
      lengthM: 20,
      dropLimitV: 230 * 0.04,
      method: "A1",
      ambientC: 30,
      metal: "cu",
      insulation: "pvc",
      circuits: 1,
      maxSection: 1000,
      parallelSameConduit: true,
      allowSmall: false,
      loadIncreasePct: 0,
      device: "mcb",
    })
    expect(out.status).toBe("ok")
    expect(line(out, "Sección comercial", "mm²")).toBe(1.5)
    expect(line(out, "In comercial", "A")).toBe(10)
  })

  it("corrige Iz de un cable aislado y rechaza 0,5 mm²", () => {
    const ok = insulatedCapacity({
      method: "A1",
      metal: "cu",
      insulation: "pvc",
      section: 2.5,
      ambientC: 30,
      loaded: 2,
      parallel: 1,
      circuits: 3,
      reduceParallels: true,
    })
    expect(line(ok, "Iz corregida", "A")).toBeCloseTo(19.5 * 0.7, 4)
    const missing = insulatedCapacity({
      method: "A1",
      metal: "cu",
      insulation: "pvc",
      section: 0.5,
      ambientC: 30,
      loaded: 2,
      parallel: 1,
      circuits: 1,
      reduceParallels: true,
    })
    expect(missing.status).toBe("invalid")
  })

  it("usa la tabla mineral B.52.6, serie 750 V", () => {
    const covered = mineralCapacity({
      method: "C",
      kind: "pvc",
      series: 750,
      formation: "2",
      section: 1.5,
      ambientC: 30,
      parallel: 1,
      circuits: 1,
    })
    expect(line(covered, "Iz corregida", "A")).toBe(25)
    const touch = mineralCapacity({
      method: "C",
      kind: "bare-touch",
      series: 750,
      formation: "2",
      section: 1.5,
      ambientC: 30,
      parallel: 1,
      circuits: 1,
    })
    expect(line(touch, "Iz corregida", "A")).toBeCloseTo(22.5, 4)
  })
})

describe("fichas de línea", () => {
  it("calcula P, S, cos φ, R y Z", () => {
    expect(line(activePower({ system: "1", voltage: 230, current: 10, cosPhi: 0.9 }), "Potencia activa", "W")).toBeCloseTo(2070, 4)
    expect(line(apparentPower({ system: "3", voltage: 400, current: 10 }), "Potencia aparente", "VA")).toBeCloseTo(400 * Math.sqrt(3) * 10, 4)
    expect(line(powerFactor({ system: "1", voltage: 230, current: 10, powerW: 2070 }), "Factor de potencia", "")).toBeCloseTo(0.9, 4)
    expect(line(resistance({ system: "1", voltage: 230, current: 10, cosPhi: 0.9 }), "Resistencia", "Ω")).toBeCloseTo(20.7, 4)
    expect(line(impedance({ system: "1", voltage: 230, current: 10 }), "Impedancia", "Ω")).toBeCloseTo(23, 4)
  })

  it("limita la longitud al múltiplo de la curva B si Ia va vacía", () => {
    const out = maxLengthIsc({
      kind: "tn",
      voltage: 400,
      ratedA: 16,
      curve: "B",
      immediateA: null,
      metal: "cu",
      phaseSection: 1.5,
      phaseParallel: 1,
      neutralSection: 1.5,
      neutralParallel: 1,
    })
    const gamma = gammaAt("cu", 70) as number
    const rho = 1 / gamma
    const expected = 400 / Math.sqrt(3) / (80 * rho * (1 / 1.5 + 1 / 1.5))
    expect(line(out, "Longitud máxima", "m")).toBeCloseTo(expected, 4)
    expect(line(out, "Corriente de disparo inmediato", "A")).toBe(80)
  })

  it("deja NEC, CEC y CEI en aviso, sin amperios", () => {
    expect(TABLE_PENDING.toLowerCase()).toContain("tabla pendiente")
    expect(TABLE_PENDING.toLowerCase()).not.toContain("15 a")
  })
})
