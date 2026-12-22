import { describe, expect, it } from "vitest"
import { applyUnits, awgToMm2, powerToInternal, toCosPhi, toInternal, unitChoices } from "../src/calc/fieldUnits"
import { currentFrom } from "../src/calc/linecalcs"
import { emergencyLight } from "../src/calc/seen"
import { solvePower3 } from "../src/calc/power"

describe("unidades de los campos", () => {
  it("ofrece las listas vistas y convierte a la unidad del cálculo", () => {
    expect(unitChoices("W")).toEqual(["W", "kW", "MW", "HP", "CV", "VA", "kVA", "MVA", "var", "kvar", "Mvar"])
    expect(unitChoices("W", { kind: "num", id: "p", unit: "W", power: "active" })).toEqual(["W", "kW", "MW", "HP", "CV"])
    expect(unitChoices("VA")).toEqual(["VA", "kVA", "MVA"])
    expect(unitChoices("var")).toEqual(["var", "kvar", "Mvar"])
    expect(unitChoices("V")).toEqual(["mV", "V", "kV"])
    expect(unitChoices("A")).toEqual(["mA", "A", "kA"])
    expect(unitChoices("m")).toEqual(["m", "ft", "yd"])
    expect(unitChoices("mm²")).toEqual(["mm²", "awg"])
    expect(unitChoices("°C")).toEqual(["°C", "°F"])
    expect(unitChoices(undefined, { kind: "num", id: "cos", pf: true })).toEqual(["Cos φ", "Sen φ", "Tan φ", "φ (rad)", "φ (grados)"])
    expect(toInternal("3", "kW", "W")).toBe("3000")
    expect(toInternal("230000", "mV", "V")).toBe("230")
    expect(toInternal("10", "ft", "m")).toBe("3.048")
    expect(toInternal("10", "yd", "m")).toBe("9.144")
    expect(Number(toInternal("28", "awg", "mm²"))).toBeCloseTo(awgToMm2("28")!, 8)
    expect(Number(toInternal("158", "°F", "°C"))).toBeCloseTo(70, 6)
    expect(toInternal("2", "kΩ", "Ω")).toBe("2000")
  })

  it("distingue HP y CV, y no trata VA como W sin cos φ", () => {
    const hp = powerToInternal("1", "HP", "W", 0.9)
    const cv = powerToInternal("1", "CV", "W", 0.9)
    expect(hp.ok && cv.ok).toBe(true)
    if (!hp.ok || !cv.ok) return
    expect(Number(hp.value)).toBeCloseTo(745.699871582, 6)
    expect(Number(cv.value)).toBeCloseTo(735.49875, 6)
    expect(Number(hp.value)).not.toBeCloseTo(Number(cv.value), 3)
    const va = powerToInternal("1", "kVA", "W", 0.9)
    expect(va.ok).toBe(true)
    if (va.ok) expect(Number(va.value)).toBeCloseTo(900, 6)
    expect(powerToInternal("1", "kVA", "W", null).ok).toBe(false)
  })

  it("pasa sen φ, tan φ y el ángulo a cos φ", () => {
    const deg = toCosPhi("25,84", "φ (grados)")
    const cos = toCosPhi("0,9", "Cos φ")
    expect(deg.ok && cos.ok).toBe(true)
    if (deg.ok && cos.ok) expect(deg.cos).toBeCloseTo(cos.cos, 4)
    expect(toCosPhi("1,2", "Cos φ").ok).toBe(false)
    expect(toCosPhi("2", "Sen φ").ok).toBe(false)
  })

  it("el alumbrado y la potencia dan el mismo resultado si la entrada viene en otra unidad", () => {
    const ready = applyUnits(
      [
        { kind: "num", id: "p", unit: "W" },
        { kind: "num", id: "u", unit: "V" },
        { kind: "num", id: "cos", pf: true },
      ],
      { p: "0,008", p__u: "kW", n: "10", u: "0,23", u__u: "kV", cos: "0,9" },
    )
    expect(ready.ok).toBe(true)
    if (!ready.ok) return
    const light = emergencyLight(ready.values)
    expect(light.lines[0].value).toBeCloseTo(386.473, 2)
    expect(light.lines[2].value).toBe(6)

    const angled = applyUnits(
      [
        { kind: "num", id: "u", unit: "V" },
        { kind: "num", id: "cos", pf: true },
      ],
      { system: "1", u: "0,4", u__u: "kV", i: "10", cos: "25,84", cos__u: "φ (grados)" },
    )
    expect(angled.ok).toBe(true)
    if (!angled.ok) return
    expect(Number(angled.values.u)).toBeCloseTo(400, 6)
    expect(Number(angled.values.cos)).toBeCloseTo(0.9, 4)

    const power = solvePower3({ mode: "pqs", u: toInternal("0,4", "kV", "V")!, i: "10", cos: "0,8" })
    expect(power.lines.find((line) => line.label === "Potencia activa")?.unit).toBe("W")
  })

  it("1 HP y 1 CV dan corrientes distintas", () => {
    const hp = applyUnits([{ kind: "num", id: "p", unit: "W" }, { kind: "num", id: "cos", pf: true }], { p: "1", p__u: "HP", cos: "1", system: "1" })
    const cv = applyUnits([{ kind: "num", id: "p", unit: "W" }, { kind: "num", id: "cos", pf: true }], { p: "1", p__u: "CV", cos: "1", system: "1" })
    expect(hp.ok && cv.ok).toBe(true)
    if (!hp.ok || !cv.ok) return
    const iHp = currentFrom({ system: "1", pair: "up", voltage: 230, powerW: Number(hp.values.p), resistance: 0, cosPhi: 1 })
    const iCv = currentFrom({ system: "1", pair: "up", voltage: 230, powerW: Number(cv.values.p), resistance: 0, cosPhi: 1 })
    const a = iHp.lines[0].value
    const b = iCv.lines[0].value
    expect(a).toBeGreaterThan(b)
    expect(a).toBeCloseTo(745.699871582 / 230, 6)
    expect(b).toBeCloseTo(735.49875 / 230, 6)
  })
})
