import { describe, expect, it } from "vitest"
import { groupingFactor, insulatedCapacity, mineralCapacity, sizeCable, tableCurrent, temperatureFactor, coordinateCable } from "../src/calc/iec60364"
import { coordinateCei, insulatedCei, mineralCei } from "../src/calc/cei"
import { activePower, apparentPower, currentFrom, currentFromFormula, impedance, maxLengthIsc, powerFactor, resistance, voltageDrop } from "../src/calc/linecalcs"
import { formulasOf } from "../src/data/currentFormulas"
import { bareCec, bareNec, coordinateRaceway, insulatedNa, sizeRaceway } from "../src/calc/northAmerica"
import { iecProtectiveSection } from "../src/calc/coordResults"
import { gammaAt } from "../src/calc/materials"

function line(outcome: { lines: { label: string; unit: string; value: number }[] }, label: string, unit: string) {
  const found = outcome.lines.find((item) => item.label === label && item.unit === unit)
  expect(found, `${label} ${unit}`).toBeTruthy()
  return found!.value
}

describe("fórmulas de corriente", () => {
  it("monofásica lista las fórmulas de la nota y calcula con S y U", () => {
    expect(formulasOf("1").map((item) => item.text)).toEqual([
      "I = P / (U × cos φ)",
      "I = √(P / (Z × cos φ))",
      "I = √(P / R)",
      "I = U / Z",
      "I = (U × cos φ) / R",
      "I = S / U",
      "I = √(S / Z)",
      "I = √((S × cos φ) / R)",
      "I = Q / (U × sin φ)",
      "I = √(Q / (Z × sin φ))",
      "I = √((Q × cos φ) / (R × sin φ))",
    ])
    const out = currentFromFormula({ system: "1", formulaId: "s-u", values: { s: 2300, u: 230 } })
    expect(out.status).toBe("ok")
    expect(line(out, "Corriente", "A")).toBeCloseTo(10, 6)
    expect(out.formula).toBe("I = S / U")
  })

  it("trifásica y bifásica usan las fórmulas de la nota", () => {
    expect(formulasOf("2")).toHaveLength(11)
    expect(formulasOf("3").map((item) => item.text)).toContain("I = P / (√3 × U × cos φ)")
    expect(formulasOf("3").map((item) => item.text)).toContain("I = U / Z")
    expect(formulasOf("3").map((item) => item.text)).toContain("I = (U × cos φ) / R")
    expect(formulasOf("3").find((item) => item.id === "u-z")?.math).toEqual({
      kind: "frac",
      num: { kind: "text", value: "U" },
      den: { kind: "text", value: "Z" },
    })
    expect(formulasOf("3").find((item) => item.id === "u-r")?.text).not.toContain("√3")
    const tri = currentFromFormula({
      system: "3",
      formulaId: "p-u",
      values: { p: 2000, u: 400, cos: 0.9 },
      lead: "lag",
    })
    expect(line(tri, "Corriente", "A")).toBeCloseTo(2000 / (Math.sqrt(3) * 400 * 0.9), 6)
    expect(tri.lines.find((item) => item.label === "Corriente compleja")?.text).toBe("2,887 − j 1,398 A")
    const bi = currentFromFormula({ system: "2", formulaId: "u-z", values: { u: 230, z: 23 } })
    expect(line(bi, "Corriente", "A")).toBeCloseTo(10, 6)
  })
})

describe("corriente compleja", () => {
  it("monofásica 230 V, 2000 W, 0,9 en atraso", () => {
    const current = 2000 / (230 * 0.9)
    const out = currentFrom({
      system: "1",
      pair: "up",
      voltage: 230,
      powerW: 2000,
      resistance: 0,
      cosPhi: 0.9,
      lead: "lag",
    })
    const phi = (Math.acos(0.9) * 180) / Math.PI
    expect(out.status).toBe("ok")
    expect(line(out, "Corriente", "A")).toBeCloseTo(current, 6)
    expect(out.lines.find((item) => item.label === "Corriente compleja")?.text).toBe("8,696 − j 4,211 A")
    expect(out.lines.find((item) => item.label === "Corriente polar")?.text).toBe("9,662 ∠ −25,842° A")
    expect(out.wave?.angleDeg).toBeCloseTo(-phi, 6)
    expect(out.wave?.voltageRms).toBe(230)
  })

  it("trifásica 400 V, 2000 W, 0,9 en atraso usa la tensión de fase", () => {
    const current = 2000 / (Math.sqrt(3) * 400 * 0.9)
    const out = currentFrom({
      system: "3",
      pair: "up",
      voltage: 400,
      powerW: 2000,
      resistance: 0,
      cosPhi: 0.9,
      lead: "lag",
    })
    expect(out.status).toBe("ok")
    expect(line(out, "Corriente", "A")).toBeCloseTo(current, 6)
    expect(out.lines.find((item) => item.label === "Corriente compleja")?.text).toBe("2,887 − j 1,398 A")
    expect(out.wave?.voltageRms).toBeCloseTo(400 / Math.sqrt(3), 6)
    expect(out.wave?.angleDeg).toBeLessThan(0)
  })

  it("en adelanto cambia el signo y no el módulo", () => {
    const lag = currentFrom({ system: "1", pair: "up", voltage: 230, powerW: 2000, resistance: 0, cosPhi: 0.9, lead: "lag" })
    const lead = currentFrom({ system: "1", pair: "up", voltage: 230, powerW: 2000, resistance: 0, cosPhi: 0.9, lead: "lead" })
    expect(line(lead, "Corriente", "A")).toBeCloseTo(line(lag, "Corriente", "A"), 8)
    expect(lead.lines.find((item) => item.label === "Corriente compleja")?.text).toBe("8,696 + j 4,211 A")
    expect(lead.wave?.angleDeg).toBeGreaterThan(0)
  })
})

describe("caída de tensión", () => {
  it("cobre 0,5 mm², 100 W, 10 m, 70 °C usa la resistencia de clase 5", () => {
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
    const current = 100 / (230 * 0.9)
    const r70 = 39 * (1 + 0.00393 * 50)
    const drop = (2 * current * r70 * 10 * 0.9) / 1000
    expect(out.status).toBe("ok")
    expect(out.lines.find((item) => item.label === "Caída de tensión" && item.unit === "mV")?.text).toBe("405,77 mV")
    expect(out.lines.find((item) => item.label === "Caída de tensión" && item.unit === "%")?.text).toBe("0,176 %")
    expect(out.lines.find((item) => item.label === "Tensión con carga")?.text).toBe("229,594 V")
    expect(line(out, "Corriente", "A")).toBeCloseTo(current, 6)
    expect(drop * 1000).toBeCloseTo(405.769565, 5)
  })
})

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
    expect(line(out, "Sección de fase", "mm²")).toBe(4)
    expect(line(out, "Corriente de empleo", "A")).toBeCloseTo(2000 / (230 * 0.9), 4)
  })

  it("dimensiona 100 W y 10 m con las filas de Cálculos eléctricos", () => {
    const out = sizeCable({
      system: "1",
      voltage: 230,
      powerW: 100,
      cosPhi: 0.9,
      lengthM: 10,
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
    expect(line(out, "Sección de fase", "mm²")).toBe(1.5)
    expect(line(out, "Sección de neutro", "mm²")).toBe(1.5)
    expect(line(out, "Sección del conductor de protección", "mm²")).toBe(1.5)
    expect(out.lines.find((item) => item.label === "Corriente de empleo")?.text).toBe("483,092 mA")
    expect(out.lines.find((item) => item.label === "Corriente nominal del dispositivo de protección")?.text).toBe("6 - 10 - 13 A")
    expect(line(out, "Ampacidad", "A")).toBeCloseTo(14.5, 6)
    expect(out.lines.find((item) => item.label === "Caída de tensión" && item.unit === "%")?.text).toBe("0,06 %")
    expect(out.lines.find((item) => item.label === "Tensión con carga")?.text).toBe("229,861 V")
    expect(out.lines.find((item) => item.label === "Pérdida de potencia" && item.unit === "W")?.text).toBe("0,074 W")
    expect(out.lines.find((item) => item.label === "Pérdida de potencia" && item.unit === "%")?.text).toBe("0,074 %")
    expect(out.lines.find((item) => item.label === "Energía específica tolerable")?.text).toBe("29756,25 A²s")
    expect(out.notes.some((note) => note.includes("0,0239"))).toBe(true)
    expect(out.notes.some((note) => note.includes("46,8"))).toBe(false)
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
    expect(line(out, "Sección de fase", "mm²")).toBe(1.5)
    expect(line(out, "Sección de neutro", "mm²")).toBe(1.5)
    expect(line(out, "Sección del conductor de protección", "mm²")).toBe(1.5)
    expect(out.lines.find((item) => item.label === "Corriente nominal del dispositivo de protección")?.text).toContain("10")
    expect(line(out, "Energía específica tolerable", "A²s")).toBeCloseTo(115 * 115 * 1.5 * 1.5, 6)
  })

  it("muestra la corriente pequeña en mA y el rango de calibres", () => {
    const out = coordinateCable({
      system: "1",
      voltage: 230,
      powerW: 100,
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
    const ib = 100 / (230 * 0.9)
    const gamma = 1 / 0.0239
    const drop = (2 * 20 * ib * 0.9) / (gamma * 1.5)
    const loss = 2 * ib * ib * (20 / (gamma * 1.5))
    expect(out.status).toBe("ok")
    expect(out.lines.find((item) => item.label === "Corriente de empleo")?.text).toBe("483,092 mA")
    expect(out.lines.find((item) => item.label === "Corriente nominal del dispositivo de protección")?.text).toBe("6 - 10 - 13 A")
    expect(line(out, "Sección de fase", "mm²")).toBe(1.5)
    expect(line(out, "Sección de neutro", "mm²")).toBe(1.5)
    expect(line(out, "Sección del conductor de protección", "mm²")).toBe(1.5)
    expect(line(out, "Ampacidad", "A")).toBeCloseTo(14.5, 6)
    expect(line(out, "Caída de tensión", "V")).toBeCloseTo(drop, 6)
    expect(line(out, "Tensión con carga", "V")).toBeCloseTo(230 - drop, 6)
    expect(line(out, "Pérdida de potencia", "W")).toBeCloseTo(loss, 6)
    expect(line(out, "Pérdida de potencia", "%")).toBeCloseTo((loss / 100) * 100, 6)
    expect(line(out, "Energía específica tolerable", "A²s")).toBeCloseTo(29756.25, 6)
  })

  it("iguala la caída y la pérdida de Gallina a 100 W y 10 m", () => {
    const out = coordinateCable({
      system: "1",
      voltage: 230,
      powerW: 100,
      cosPhi: 0.9,
      lengthM: 10,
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
    expect(line(out, "Sección de fase", "mm²")).toBe(1.5)
    expect(out.lines.find((item) => item.label === "Corriente de empleo")?.text).toBe("483,092 mA")
    expect(out.lines.find((item) => item.label === "Corriente nominal del dispositivo de protección")?.text).toBe("6 - 10 - 13 A")
    expect(line(out, "Ampacidad", "A")).toBeCloseTo(14.5, 6)
    expect(out.lines.find((item) => item.label === "Caída de tensión" && item.unit === "%")?.text).toBe("0,06 %")
    expect(out.lines.find((item) => item.label === "Tensión con carga")?.text).toBe("229,861 V")
    expect(out.lines.find((item) => item.label === "Pérdida de potencia" && item.unit === "W")?.text).toBe("0,074 W")
    expect(line(out, "Energía específica tolerable", "A²s")).toBeCloseTo(29756.25, 6)
  })

  it("aplica la tabla 54.2 al conductor de protección IEC", () => {
    expect(iecProtectiveSection(1.5)).toBe(1.5)
    expect(iecProtectiveSection(16)).toBe(16)
    expect(iecProtectiveSection(25)).toBe(16)
    expect(iecProtectiveSection(35)).toBe(16)
    expect(iecProtectiveSection(50)).toBe(25)
    expect(iecProtectiveSection(70)).toBe(35)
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
})

describe("NEC, CEC y CEI con celdas citadas", () => {
  it("NEC: 14 AWG a 60 °C da 15 A y el desnudo 8 AWG da 98 A", () => {
    const insulated = insulatedNa({ code: "nec", sizeId: "14", ambient: "26-30", count: "lt4", parallel: 1, reduceParallels: false })
    expect(insulated.status).toBe("ok")
    expect(line(insulated, "Iz de tabla", "A")).toBe(15)
    const bare = bareNec({ sizeId: "8", ambient: "36-40", parallel: 1 })
    expect(line(bare, "Iz", "A")).toBe(98)
    const missing = bareNec({ sizeId: "14", ambient: "36-40", parallel: 1 })
    expect(missing.status).toBe("invalid")
    expect(missing.lines).toHaveLength(0)
  })

  it("CEC: Table 2 da 15 A en 14 AWG y la coordinación aplica el 80 %", () => {
    const insulated = insulatedNa({ code: "cec", sizeId: "14", ambient: "26-30", count: "1-3", parallel: 1, reduceParallels: false })
    expect(line(insulated, "Iz corregida", "A")).toBe(15)
    const coord = coordinateRaceway({
      code: "cec",
      system: "1",
      voltage: 120,
      continuousW: 1200,
      noncontinuousW: 0,
      cosPhi: 1,
      lengthM: null,
      dropPct: null,
      ambient: "26-30",
      count: "1-3",
      maxKcmil: 2000,
      sameConduit: true,
      rating: "80",
      pickDevice: true,
    })
    expect(coord.status).toBe("ok")
    expect(line(coord, "Corriente de empleo", "A")).toBeCloseTo(10, 5)
    expect(coord.lines.find((item) => item.label === "Corriente nominal del dispositivo de protección")?.text).toContain("15")
    expect(coord.lines.find((item) => item.label === "Energía específica tolerable")?.text).toContain("No se calcula")
    expect(coord.lines.find((item) => item.label === "Sección del conductor de protección")?.text).toContain("No se calcula")
    expect(coord.lines.find((item) => item.label === "Caída de tensión")?.text).toContain("No se calcula")
    const withDrop = coordinateRaceway({
      code: "cec",
      system: "2",
      voltage: 120,
      continuousW: 1200,
      noncontinuousW: 0,
      cosPhi: 1,
      lengthM: 20,
      dropPct: 4,
      ambient: "26-30",
      count: "1-3",
      maxKcmil: 2000,
      sameConduit: true,
      rating: "80",
      pickDevice: true,
    })
    expect(withDrop.status).toBe("ok")
    expect(line(withDrop, "Corriente de empleo", "A")).toBeCloseTo(10, 5)
    expect(withDrop.lines.some((item) => item.label === "Caída de tensión" && item.unit === "V")).toBe(true)
    expect(line(withDrop, "Tensión con carga", "V")).toBeGreaterThan(0)
    expect(bareCec().status).toBe("invalid")
    expect(bareCec().lines).toHaveLength(0)
  })

  it("CEI: 1,5 mm² pose 1 da 14,5 A y el mineral pose 11 da 25 A", () => {
    const insulated = insulatedCei({
      method: "1",
      metal: "cu",
      insulation: "pvc",
      section: 1.5,
      ambientC: 30,
      loaded: 2,
      parallel: 1,
      circuits: 1,
      reduceParallels: true,
    })
    expect(line(insulated, "Iz de tabla", "A")).toBe(14.5)
    const mineral = mineralCei({
      method: "11",
      kind: "pvc",
      series: "750",
      section: 1.5,
      loaded: "2",
      ambientC: 30,
      parallel: 1,
      circuits: 1,
    })
    expect(line(mineral, "Iz de tabla", "A")).toBe(25)
    const missing = insulatedCei({
      method: "1",
      metal: "cu",
      insulation: "pvc",
      section: 1,
      ambientC: 30,
      loaded: 2,
      parallel: 1,
      circuits: 1,
      reduceParallels: true,
    })
    expect(missing.status).toBe("invalid")
    expect(missing.lines).toHaveLength(0)
    const xlpe = coordinateCei({
      system: "1",
      voltage: 230,
      powerW: 2000,
      cosPhi: 0.9,
      lengthM: 10,
      dropPct: 4,
      method: "1",
      ambientC: 30,
      metal: "cu",
      insulation: "xlpe",
      circuits: 1,
      maxSection: 240,
      sameConduit: true,
      increasePct: 0,
      device: "mcb",
    })
    expect(xlpe.status).toBe("invalid")
  })

  it("NEC dimensiona con el 125 % de la carga continua", () => {
    const sized = sizeRaceway({
      code: "nec",
      system: "1",
      voltage: 120,
      continuousW: 1440,
      noncontinuousW: 0,
      cosPhi: 1,
      lengthM: 5,
      dropPct: 5,
      ambient: "26-30",
      count: "lt4",
      maxKcmil: 2000,
      sameConduit: true,
      rating: "80",
      pickDevice: false,
    })
    expect(sized.status).toBe("ok")
    expect(sized.badges[0]).toBe("14 AWG")
    expect(line(sized, "Sección de fase", "mm²")).toBeCloseTo(2.083, 3)
    expect(line(sized, "Corriente de empleo", "A")).toBeCloseTo(12, 5)
    expect(line(sized, "Ampacidad", "A")).toBe(15)
    expect(sized.lines.find((item) => item.label === "Sección del conductor de protección")?.text).toContain("No se calcula")
    expect(sized.lines.find((item) => item.label === "Energía específica tolerable")?.text).toContain("No se calcula")
  })

  it("NEC y CEC de dimensionamiento muestran las filas de Cálculos eléctricos", () => {
    for (const code of ["nec", "cec"] as const) {
      const sized = sizeRaceway({
        code,
        system: "1",
        voltage: 230,
        continuousW: 0,
        noncontinuousW: 100,
        cosPhi: 0.9,
        lengthM: 10,
        dropPct: 4,
        ambient: "26-30",
        count: code === "nec" ? "lt4" : "1-3",
        maxKcmil: 2000,
        sameConduit: true,
        rating: "80",
        pickDevice: false,
      })
      expect(sized.status).toBe("ok")
      expect(sized.badges[0]).toBe("14 AWG")
      expect(line(sized, "Sección de fase", "mm²")).toBeCloseTo(2.083, 3)
      expect(line(sized, "Sección de neutro", "mm²")).toBeCloseTo(2.083, 3)
      expect(sized.lines.find((item) => item.label === "Corriente de empleo")?.text).toBe("483,092 mA")
      expect(sized.lines.find((item) => item.label === "Corriente nominal del dispositivo de protección")?.text).toBe("15 A")
      expect(line(sized, "Ampacidad", "A")).toBe(15)
      expect(sized.lines.some((item) => item.label === "Caída de tensión" && item.unit === "%")).toBe(true)
      expect(sized.lines.some((item) => item.label === "Tensión con carga")).toBe(true)
      expect(sized.lines.some((item) => item.label === "Pérdida de potencia" && item.unit === "W")).toBe(true)
      expect(sized.lines.find((item) => item.label === "Sección del conductor de protección")?.text).toContain("No se calcula")
      expect(sized.lines.find((item) => item.label === "Energía específica tolerable")?.text).toContain("No se calcula")
      expect(sized.lines.some((item) => item.label === "Calibre" || item.label === "Caída real")).toBe(false)
    }
  })
})
