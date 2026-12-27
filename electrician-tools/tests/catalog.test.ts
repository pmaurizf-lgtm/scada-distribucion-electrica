import { describe, expect, it } from "vitest"
import {
  awgSection,
  batteryLife,
  busbarCurrent,
  cableLosses,
  designCurrent,
  joule,
  motorSpeed,
  neutralCurrent,
  resonance,
  specificEnergy,
  starDelta,
  surgeRisk,
} from "../src/calc/gallina"
import { FORMULAS } from "../src/data/formulas"
import { CONVERSION, MOTOR, PINOUTS, PRINCIPAL, RESOURCES } from "../src/data/catalog"
import {
  analogScale,
  bladeFuse,
  capacitorCode,
  diazedFuse,
  emergencyLight,
  inductorColors,
  necConduit,
  necMotorFlc,
  resistorColors,
  resistorFromValue,
  smdCode,
} from "../src/calc/seen"
import { referenceFor } from "../src/data/references"

function primary(outcome: { lines: { primary?: boolean; value: number }[] }) {
  const line = outcome.lines.find((item) => item.primary) ?? outcome.lines[0]
  expect(line).toBeTruthy()
  return line.value
}

describe("catálogo Gallina", () => {
  it("lista las fichas vistas y las 67 fórmulas", () => {
    expect(PRINCIPAL.length).toBeGreaterThan(50)
    expect(MOTOR).toHaveLength(17)
    expect(CONVERSION.length).toBeGreaterThan(15)
    expect(RESOURCES.some((item) => item.id === "rpipe")).toBe(true)
    expect(PINOUTS).toHaveLength(30)
    expect(FORMULAS).toHaveLength(67)
  })

  it("calcula barras, pérdidas, neutro y K²S² con K escrito", () => {
    const bus = busbarCurrent({ s: "10", p: "14", th: "30", a: "0.00393", rho: "1.724", skin: "1" })
    expect(bus.status).toBe("ok")
    expect(primary(bus)).toBeGreaterThan(0)
    expect(primary(cableLosses({ sys: "3", i: "10", r: "0.2" }))).toBeCloseTo(60, 6)
    expect(primary(neutralCurrent({ ia: "10", ib: "10", ic: "10" }))).toBeCloseTo(0, 6)
    expect(primary(specificEnergy({ code: "iec", metal: "cu", ins: "pvc", s: "2.5", k: "" }))).toBeCloseTo(115 ** 2 * 2.5 ** 2, 4)
    expect(specificEnergy({ code: "cei", metal: "cu", ins: "pvc", s: "2.5", k: "" }).status).toBe("missing")
  })

  it("calcula motor, batería, Joule, resonancia y estrella", () => {
    expect(primary(motorSpeed({ f: "50", p: "2", s: "0" }))).toBeCloseTo(1500, 6)
    expect(primary(batteryLife({ c: "100", i: "5", k: "1" }))).toBeCloseTo(20, 6)
    expect(primary(joule({ r: "10", i: "2", t: "3" }))).toBeCloseTo(40, 6)
    expect(primary(resonance({ l: "0.1", c: "0.00001" }))).toBeGreaterThan(0)
    const star = starDelta({ dir: "dy", rab: "30", rbc: "30", rac: "30" })
    expect(primary(star)).toBeCloseTo(10, 6)
    expect(primary(designCurrent({ sys: "3", p: "3000", u: "400", cos: "1", eta: "1" }))).toBeCloseTo(3000 / (Math.sqrt(3) * 400), 4)
  })

  it("convierte AWG con la fórmula transcrita y evalúa el SPD", () => {
    const awg = awgSection({ n: "10", a: "" })
    expect(awg.status).toBe("ok")
    expect(primary(awg)).toBeGreaterThan(5)
    expect(primary(awg)).toBeLessThan(6)
    const spd = surgeRisk({ env: "rural", ng: "1", lpal: "0.02", lpcl: "0", lpah: "0", lpch: "0" })
    expect(spd.badges[0]).toBe("SPD no requerido")
  })

  it("reproduce los casos vistos de códigos, señales, alumbrado, NEC y fusibles", () => {
    expect(primary(resistorColors({ bands: "4", b1: "negro", b2: "negro", bm: "negro", bt: "oro" }))).toBe(0)
    expect(resistorColors({ bands: "4", b1: "negro", b2: "negro", bm: "negro", bt: "oro" }).lines[1].value).toBe(5)
    expect(resistorFromValue({ r: "4700", tol: "5" }).badges[0]).toContain("Amarillo")
    expect(primary(smdCode({ code: "103", bs: "0" }))).toBe(10000)
    expect(primary(capacitorCode({ code: "104" }))).toBe(100)
    expect(primary(inductorColors({ b1: "negro", b2: "negro", bm: "negro", bt: "negro" }))).toBe(0)
    expect(primary(analogScale({ imin: "0", imax: "10", val: "5", omin: "4", omax: "20" }))).toBe(12)
    const light = emergencyLight({ p: "8", n: "10", u: "230", cos: "0.9" })
    expect(primary(light)).toBeCloseTo(386.473, 2)
    expect(light.lines[1].value).toBeCloseTo(644.122, 2)
    expect(light.lines[2].value).toBe(6)
    const conduit = necConduit({ race: "emt", awg: "14", qty: "3", fill: "40" })
    expect(conduit.badges[0]).toBe("1/2 [16]")
    expect(conduit.lines[1].value).toBeCloseTo(0.0291, 4)
    expect(conduit.lines[2].value).toBeCloseTo(0.304, 3)
    expect(primary(necMotorFlc({ sys: "1", u: "115", hp: "1/6" }))).toBe(4.4)
    expect(necMotorFlc({ sys: "3", u: "115", hp: "1/6" }).status).toBe("missing")
    expect(primary(diazedFuse({ color: "rosa" }))).toBe(2)
    expect(primary(bladeFuse({ color: "azul oscuro" }))).toBe(500)
  })

  it("carga SWG 7/0 y el pin 1 de RJ-45 sin inventar el resto de un patillaje parcial", () => {
    const swg = referenceFor("swg")
    expect(swg?.tables?.[0].rows[0]).toEqual(["7/0", "126,6769", "12,7000", "0,5000"])
    expect(referenceFor("pin1")?.tables?.[0].rows[0][2]).toBe("TX+")
    expect(referenceFor("pin2")?.notice).toMatch(/no se inventa/)
    expect(PRINCIPAL.some((item) => item.id === "rvalue")).toBe(true)
  })
})
