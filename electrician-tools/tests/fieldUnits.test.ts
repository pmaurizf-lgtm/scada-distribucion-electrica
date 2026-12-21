import { describe, expect, it } from "vitest"
import { applyUnits, toInternal, unitChoices } from "../src/calc/fieldUnits"
import { emergencyLight } from "../src/calc/seen"
import { solvePower3 } from "../src/calc/power"

describe("unidades de los campos", () => {
  it("ofrece las unidades pedidas y convierte a la unidad del cálculo", () => {
    expect(unitChoices("W")).toEqual(["W", "kW", "MW", "CV", "HP"])
    expect(unitChoices("V")).toEqual(["mV", "V", "kV"])
    expect(unitChoices("A")).toEqual(["mA", "A", "kA"])
    expect(toInternal("3", "kW", "W")).toBe("3000")
    expect(toInternal("230000", "mV", "V")).toBe("230")
    expect(toInternal("0,02", "km", "m")).toBe("20")
    expect(toInternal("14", "AWG", "mm²")).toBe("2.0809")
    expect(Number(toInternal("68", "°F", "°C"))).toBeCloseTo(20, 6)
    expect(toInternal("2", "kΩ", "Ω")).toBe("2000")
  })

  it("el alumbrado y la potencia dan el mismo resultado si la entrada viene en otra unidad", () => {
    const ready = applyUnits(
      [
        { kind: "num", id: "p", unit: "W" },
        { kind: "num", id: "u", unit: "V" },
      ],
      { p: "0,008", p__u: "kW", n: "10", u: "0,23", u__u: "kV", cos: "0,9" },
    )
    expect(ready.ok).toBe(true)
    if (!ready.ok) return
    const light = emergencyLight(ready.values)
    expect(light.lines[0].value).toBeCloseTo(386.473, 2)
    expect(light.lines[2].value).toBe(6)

    const power = solvePower3({ mode: "pqs", u: toInternal("0,4", "kV", "V")!, i: "10", cos: "0,8" })
    expect(power.lines.find((line) => line.label === "Potencia activa")?.unit).toBe("W")
  })
})
