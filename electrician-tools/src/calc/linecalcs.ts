import {
  complexCurrentText,
  currentAngleDeg,
  leadOf,
  phaseVoltage,
  polarCurrentText,
  waveSense,
  type LeadMode,
} from "./currentWave"
import { copperClass5Resistance20, resistanceAtTemp } from "./iec60228"
import { gammaAt, MATERIALS, type Metal } from "./materials"
import { done, invalid, missing, withWave, type Outcome } from "./outcome"
import { formulaOf, type CurrentFormula, type CurrentNeed } from "../data/currentFormulas"
import { formatQty } from "./format"
import { phiDeg, sinFromCos } from "./take"

export type SystemId = "1" | "2" | "3" | "dc"

function kPower(system: SystemId): number {
  return system === "3" ? Math.sqrt(3) : 1
}

function kDrop(system: SystemId): number {
  return system === "3" ? Math.sqrt(3) : 2
}

function cosOf(system: SystemId, cosPhi: number): number {
  return system === "dc" ? 1 : cosPhi
}

function checkU(voltage: number, formula: string): Outcome | null {
  if (!(voltage > 0)) return invalid("La tensión tiene que ser mayor que cero.", formula)
  return null
}

function checkCos(system: SystemId, cosPhi: number, formula: string): Outcome | null {
  if (system !== "dc" && !(cosPhi > 0 && cosPhi <= 1)) {
    return invalid("El factor de potencia tiene que estar entre 0 y 1.", formula)
  }
  return null
}

export function activePower(input: { system: SystemId; voltage: number; current: number; cosPhi: number }): Outcome {
  const formula = input.system === "3" ? "P = √3 · U · I · cos φ" : input.system === "dc" ? "P = U · I" : "P = U · I · cos φ"
  const bad = checkU(input.voltage, formula) ?? checkCos(input.system, input.cosPhi, formula)
  if (bad) return bad
  if (!(input.current > 0)) return invalid("La corriente tiene que ser mayor que cero.", formula)
  const p = kPower(input.system) * input.voltage * input.current * cosOf(input.system, input.cosPhi)
  return done(formula, [{ label: "Potencia activa", value: p, unit: "W", primary: true }])
}

export function apparentPower(input: { system: SystemId; voltage: number; current: number }): Outcome {
  const formula = input.system === "3" ? "S = √3 · U · I" : "S = U · I"
  if (!(input.voltage > 0) || !(input.current > 0)) return invalid("Tensión y corriente tienen que ser mayores que cero.", formula)
  const s = kPower(input.system) * input.voltage * input.current
  return done(formula, [{ label: "Potencia aparente", value: s, unit: "VA", primary: true }])
}

export function reactivePower(input: { system: SystemId; voltage: number; current: number; cosPhi: number }): Outcome {
  const formula = input.system === "3" ? "Q = √3 · U · I · sen φ" : "Q = U · I · sen φ"
  if (input.system === "dc") {
    return done("Q = 0 en continua", [{ label: "Potencia reactiva", value: 0, unit: "var", primary: true }], {
      notes: ["En continua no hay desfase."],
    })
  }
  const bad = checkU(input.voltage, formula) ?? checkCos(input.system, input.cosPhi, formula)
  if (bad) return bad
  if (!(input.current > 0)) return invalid("La corriente tiene que ser mayor que cero.", formula)
  const q = kPower(input.system) * input.voltage * input.current * sinFromCos(input.cosPhi)
  return done(formula, [{ label: "Potencia reactiva", value: q, unit: "var", primary: true }])
}

export function powerFactor(input: { system: SystemId; voltage: number; current: number; powerW: number }): Outcome {
  const formula = input.system === "3" ? "cos φ = P / (√3 · U · I)" : "cos φ = P / (U · I)"
  if (!(input.voltage > 0) || !(input.current > 0) || !(input.powerW > 0)) {
    return invalid("Tensión, corriente y potencia activa tienen que ser mayores que cero.", formula)
  }
  const s = kPower(input.system) * input.voltage * input.current
  const cos = input.powerW / s
  if (cos > 1 + 1e-9) return invalid("La potencia activa supera a la aparente. Revisa los datos.", formula)
  return done(formula, [
    { label: "Factor de potencia", value: Math.min(1, cos), unit: "", primary: true },
    { label: "Factor de potencia", value: Math.min(1, cos) * 100, unit: "%" },
  ])
}

export function resistance(input: { system: SystemId; voltage: number; current: number; cosPhi: number }): Outcome {
  const formula =
    input.system === "dc" ? "R = U / I" : input.system === "3" ? "R = (U / (√3 · I)) · cos φ" : "R = (U / I) · cos φ"
  const bad = checkU(input.voltage, formula) ?? checkCos(input.system, input.cosPhi, formula)
  if (bad) return bad
  if (!(input.current > 0)) return invalid("La corriente tiene que ser mayor que cero.", formula)
  const r = ((input.voltage / (kPower(input.system) * input.current)) * cosOf(input.system, input.cosPhi))
  return done(formula, [{ label: "Resistencia", value: r, unit: "Ω", primary: true }], {
    notes: input.system === "3" ? ["R es la de una fase, con la tensión de línea indicada."] : [],
  })
}

export function impedance(input: { system: SystemId; voltage: number; current: number }): Outcome {
  const formula = input.system === "3" ? "Z = U / (√3 · I)" : "Z = U / I"
  if (!(input.voltage > 0) || !(input.current > 0)) return invalid("Tensión y corriente tienen que ser mayores que cero.", formula)
  const z = input.voltage / (kPower(input.system) * input.current)
  const notes = ["Sin factor de potencia: es el módulo U/I."]
  if (input.system === "3") notes.push("Z de una fase, con la tensión de línea.")
  return done(formula, [{ label: "Impedancia", value: z, unit: "Ω", primary: true }], { notes })
}

function shownCurrent(outcome: Outcome, wave: {
  system: SystemId
  voltage: number
  cosPhi: number
  angleKnown: boolean
  mode: LeadMode
  derivedVoltage: boolean
  graphVoltage?: number
  graphName?: string
}): Outcome {
  if (outcome.status !== "ok") return outcome
  const current = outcome.lines.find((line) => line.label === "Corriente")?.value
  if (current == null) return outcome
  const sense = waveSense(wave.system, wave.angleKnown, wave.mode)
  const cos = cosOf(wave.system, wave.cosPhi)
  const angle = wave.angleKnown ? currentAngleDeg(cos, sense) : null
  const notes = [...outcome.notes]
  const lines = [...outcome.lines]
  if (wave.angleKnown || sense === "fixed") {
    lines.push(
      { label: "Corriente compleja", value: current, unit: "A", text: complexCurrentText(current, cos, sense) },
      { label: "Corriente polar", value: current, unit: "A", text: polarCurrentText(current, cos, sense) },
    )
    if (angle != null) {
      const sign = angle < 0 ? "−" : ""
      lines.push({ label: "Ángulo φ", value: angle, unit: "°", text: `${sign}${formatQty(Math.abs(angle))}°` })
    }
    else lines.push({ label: "Ángulo φ", value: phiDeg(cos), unit: "°", text: `±${formatQty(phiDeg(cos))}°` })
  }
  if (wave.system === "dc") {
    notes.push("En continua la corriente es real: la parte imaginaria es cero.")
  } else   if (!wave.angleKnown) {
    notes.push("Sin factor de potencia, la forma compleja y el desfase no quedan determinados.")
  } else if (sense === "fixed") {
    notes.push("Valor fijo no indica adelanto o atraso. El signo del ángulo no queda determinado.")
  } else {
    notes.push("La tensión se toma como referencia, ángulo 0. En atraso la corriente va detrás; en adelanto, delante.")
  }
  if (wave.system === "3" && wave.graphVoltage == null) notes.push("La gráfica usa la tensión de fase, U / √3, y la corriente de línea.")
  if (wave.derivedVoltage) notes.push("La tensión de la gráfica sale de la misma corriente y de R o Z.")
  if (wave.angleKnown || sense === "fixed") {
    notes.push("La gráfica recorre un periodo. El pico es el valor eficaz por √2. No hace falta la frecuencia para ver el desfase.")
  }
  return withWave(
    { ...outcome, lines, notes },
    {
      kind: wave.system === "dc" ? "dc" : "ac",
      voltageRms: wave.graphVoltage ?? phaseVoltage(wave.system, wave.voltage),
      currentRms: current,
      voltageName: wave.graphName ?? (wave.system === "3" ? "Tensión de fase" : "Tensión"),
      angleDeg: angle,
      sense: wave.angleKnown || sense === "fixed" ? sense : "none",
    },
  )
}

export function currentFrom(input: {
  system: SystemId
  pair: "up" | "ur" | "pr" | "uz" | "pz"
  voltage: number
  powerW: number
  resistance: number
  impedance?: number
  cosPhi: number
  lead?: LeadMode
}): Outcome {
  const mode = leadOf(input.lead)
  if (input.pair === "ur") {
    const formula = input.system === "3" ? "I = (U · cos φ) / (√3 · R)" : input.system === "dc" ? "I = U / R" : "I = (U · cos φ) / R"
    if (!(input.voltage > 0) || !(input.resistance > 0)) return invalid("Tensión y resistencia tienen que ser mayores que cero.", formula)
    const bad = checkCos(input.system, input.cosPhi, formula)
    if (bad) return bad
    const i = (input.voltage * cosOf(input.system, input.cosPhi)) / (kPower(input.system) * input.resistance)
    return shownCurrent(done(formula, [{ label: "Corriente", value: i, unit: "A", primary: true }]), {
      system: input.system,
      voltage: input.voltage,
      cosPhi: input.cosPhi,
      angleKnown: true,
      mode,
      derivedVoltage: false,
    })
  }
  if (input.pair === "uz") {
    const formula = input.system === "3" ? "I = U / (√3 · Z)" : "I = U / Z"
    const z = input.impedance ?? 0
    if (!(input.voltage > 0) || !(z > 0)) return invalid("Tensión e impedancia tienen que ser mayores que cero.", formula)
    const i = input.voltage / (kPower(input.system) * z)
    return shownCurrent(done(formula, [{ label: "Corriente", value: i, unit: "A", primary: true }]), {
      system: input.system,
      voltage: input.voltage,
      cosPhi: 1,
      angleKnown: input.system === "dc",
      mode,
      derivedVoltage: false,
    })
  }
  if (input.pair === "pr") {
    const formula = "I = √(P / R)"
    if (!(input.powerW > 0) || !(input.resistance > 0)) return invalid("Potencia y resistencia tienen que ser mayores que cero.", formula)
    const i = Math.sqrt(input.powerW / input.resistance)
    const voltage = i * input.resistance * kPower(input.system)
    return shownCurrent(
      done(formula, [{ label: "Corriente", value: i, unit: "A", primary: true }], {
        notes: ["Carga resistiva: P = I² · R."],
      }),
      {
        system: input.system,
        voltage,
        cosPhi: 1,
        angleKnown: true,
        mode: "lag",
        derivedVoltage: true,
      },
    )
  }
  if (input.pair === "pz") {
    const formula = input.system === "3" ? "I = √(P / (√3 · Z · cos φ))" : "I = √(P / (Z · cos φ))"
    const z = input.impedance ?? 0
    const bad = checkCos(input.system, input.cosPhi, formula)
    if (bad) return bad
    if (!(input.powerW > 0) || !(z > 0)) return invalid("Potencia e impedancia tienen que ser mayores que cero.", formula)
    const i = Math.sqrt(input.powerW / (kPower(input.system) * z * cosOf(input.system, input.cosPhi)))
    const voltage = i * z * kPower(input.system)
    return shownCurrent(done(formula, [{ label: "Corriente", value: i, unit: "A", primary: true }]), {
      system: input.system,
      voltage,
      cosPhi: input.cosPhi,
      angleKnown: true,
      mode,
      derivedVoltage: true,
    })
  }
  const formula = input.system === "3" ? "I = P / (√3 · U · cos φ)" : "I = P / (U · cos φ)"
  const bad = checkU(input.voltage, formula) ?? checkCos(input.system, input.cosPhi, formula)
  if (bad) return bad
  if (!(input.powerW > 0)) return invalid("La potencia tiene que ser mayor que cero.", formula)
  const i = input.powerW / (kPower(input.system) * input.voltage * cosOf(input.system, input.cosPhi))
  return shownCurrent(
    done(formula, [{ label: "Corriente", value: i, unit: "A", primary: true }], {
      notes: ["Adelanto o atraso no cambian el módulo de I."],
    }),
    {
      system: input.system,
      voltage: input.voltage,
      cosPhi: input.cosPhi,
      angleKnown: true,
      mode,
      derivedVoltage: false,
    },
  )
}

export type CurrentInputs = {
  u?: number | null
  p?: number | null
  s?: number | null
  q?: number | null
  r?: number | null
  z?: number | null
  cos?: number | null
}

function positive(value: number | null | undefined): value is number {
  return value != null && value > 0
}

export function formulaReady(formula: CurrentFormula, input: CurrentInputs, system: SystemId): boolean {
  return formula.needs.every((need) => needReady(need, input, system))
}

function needReady(need: CurrentNeed, input: CurrentInputs, system: SystemId): boolean {
  if (need === "cos") return system === "dc" || (input.cos != null && input.cos > 0 && input.cos <= 1)
  if (need === "sin") return input.cos != null && input.cos > 0 && input.cos < 1
  return positive(input[need])
}

export function currentFromFormula(input: {
  system: SystemId
  formulaId: string
  values: CurrentInputs
  lead?: LeadMode
}): Outcome {
  const formula = formulaOf(input.system, input.formulaId)
  if (!formula) return invalid("Esa fórmula no es de este tipo de corriente.", "I")
  if (!formulaReady(formula, input.values, input.system)) {
    return missing("Faltan datos para esa fórmula.", formula.text)
  }
  const v = input.values
  const cos = input.system === "dc" ? 1 : (v.cos as number)
  const sin = sinFromCos(input.system === "dc" ? 1 : (v.cos ?? 1))
  const k = input.system === "3" ? Math.sqrt(3) : 1
  const plainU = formula.id === "u-z" || formula.id === "u-r"
  let current = 0
  let voltage = v.u ?? 0
  let derived = false
  const cosKnown = input.system === "dc" || (v.cos != null && v.cos > 0 && v.cos <= 1)
  let angleKnown = cosKnown
  let resistive = false

  if (formula.id === "p-u") current = (v.p as number) / (k * (v.u as number) * cos)
  else if (formula.id === "p-z") current = Math.sqrt((v.p as number) / (k * (v.z as number) * cos))
  else if (formula.id === "p-r") {
    current = Math.sqrt((v.p as number) / (k * (v.r as number)))
    resistive = true
    angleKnown = true
  } else if (formula.id === "u-z") {
    current = (v.u as number) / (v.z as number)
    angleKnown = cosKnown
  } else if (formula.id === "u-r") current = ((v.u as number) * (input.system === "dc" ? 1 : cos)) / (v.r as number)
  else if (formula.id === "s-u") current = (v.s as number) / (k * (v.u as number))
  else if (formula.id === "s-z") current = Math.sqrt((v.s as number) / (k * (v.z as number)))
  else if (formula.id === "s-r") current = Math.sqrt(((v.s as number) * cos) / (k * (v.r as number)))
  else if (formula.id === "q-u") current = (v.q as number) / (k * (v.u as number) * sin)
  else if (formula.id === "q-z") current = Math.sqrt((v.q as number) / (k * (v.z as number) * sin))
  else if (formula.id === "q-r") current = Math.sqrt(((v.q as number) * cos) / (k * (v.r as number) * sin))

  if (!(current > 0) || !Number.isFinite(current)) return invalid("Con esos datos la corriente no queda definida.", formula.text)

  if (!(voltage > 0)) {
    if (positive(v.z)) voltage = current * v.z * (plainU ? 1 : k)
    else if (positive(v.r)) voltage = (current * v.r * (plainU ? 1 : k)) / (resistive || input.system === "dc" ? 1 : cos)
    derived = voltage > 0
  }

  const mode = resistive || input.system === "dc" ? "lag" : (input.lead ?? "lag")
  const graphPlain = input.system === "3" && plainU
  return shownCurrent(done(formula.text, [{ label: "Corriente", value: current, unit: "A", primary: true }]), {
    system: input.system,
    voltage: voltage > 0 ? voltage : 1,
    cosPhi: resistive || input.system === "dc" ? 1 : (v.cos ?? 1),
    angleKnown: input.system === "dc" ? true : angleKnown,
    mode,
    derivedVoltage: derived,
    graphVoltage: graphPlain ? voltage : undefined,
    graphName: graphPlain ? "Tensión" : undefined,
  })
}

export function voltageFrom(input: {
  system: SystemId
  pair: "ip" | "ir"
  current: number
  powerW: number
  resistance: number
  cosPhi: number
}): Outcome {
  if (input.pair === "ir") {
    const formula = "U = I · R"
    if (!(input.current > 0) || !(input.resistance > 0)) return invalid("Corriente y resistencia tienen que ser mayores que cero.", formula)
    return done(formula, [{ label: "Tensión", value: input.current * input.resistance, unit: "V", primary: true }])
  }
  const formula = input.system === "3" ? "U = P / (√3 · I · cos φ)" : "U = P / (I · cos φ)"
  const bad = checkCos(input.system, input.cosPhi, formula)
  if (bad) return bad
  if (!(input.current > 0) || !(input.powerW > 0)) return invalid("Corriente y potencia tienen que ser mayores que cero.", formula)
  const u = input.powerW / (kPower(input.system) * input.current * cosOf(input.system, input.cosPhi))
  return done(formula, [{ label: "Tensión", value: u, unit: "V", primary: true }])
}

function lineCurrent(system: SystemId, voltage: number, powerW: number, cosPhi: number): number {
  return powerW / (kPower(system) * voltage * cosOf(system, cosPhi))
}

function dropText(dropV: number): { value: number; unit: string; text: string } {
  if (Math.abs(dropV) < 1) {
    const milli = dropV * 1000
    return {
      value: milli,
      unit: "mV",
      text: `${milli.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} mV`,
    }
  }
  return {
    value: dropV,
    unit: "V",
    text: `${dropV.toLocaleString("es-ES", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} V`,
  }
}

export function voltageDrop(input: {
  system: SystemId
  voltage: number
  powerW: number
  cosPhi: number
  section: number
  parallel: number
  lengthM: number
  metal: Metal
  tempC: number
}): Outcome {
  const formula = "ΔU = k · I · L · (R · cos φ + X · sen φ) ;  I = P / (U · cos φ)"
  const bad = checkU(input.voltage, formula) ?? checkCos(input.system, input.cosPhi, formula)
  if (bad) return bad
  if (!(input.powerW > 0) || !(input.section > 0) || !(input.lengthM > 0) || !Number.isInteger(input.parallel) || input.parallel < 1) {
    return invalid("Carga, calibre, paralelos y longitud tienen que ser válidos.", formula)
  }
  if (input.tempC < -50 || input.tempC > 250) {
    return invalid("La temperatura de funcionamiento queda fuera del modelo del conductor.", formula)
  }
  const i = lineCurrent(input.system, input.voltage, input.powerW, input.cosPhi)
  const cos = cosOf(input.system, input.cosPhi)
  const r20 = input.metal === "cu" ? copperClass5Resistance20(input.section) : null
  let rOhm: number
  let resistanceNote: string
  if (r20 != null) {
    const rKm = resistanceAtTemp(r20, input.tempC, MATERIALS.cu.alpha)
    if (rKm == null) return invalid("La temperatura de funcionamiento queda fuera del modelo del conductor.", formula)
    rOhm = (rKm * input.lengthM) / 1000
    resistanceNote = `R de cobre IEC 60228 clase 5: ${r20.toLocaleString("es-ES")} Ω/km a 20 °C, corregida a ${input.tempC} °C con α = 0,00393.`
  } else {
    const gamma = gammaAt(input.metal, input.tempC)
    if (gamma == null) return invalid("La temperatura de funcionamiento queda fuera del modelo del conductor.", formula)
    rOhm = input.lengthM / (gamma * input.section)
    resistanceNote =
      input.metal === "cu"
        ? `El calibre no es una sección IEC 60228. R = L / (γ · S), con γ a ${input.tempC} °C.`
        : `Aluminio: no hay resistencia de clase 5 citada para este cálculo. R = L / (γ · S), con γ a ${input.tempC} °C.`
  }
  const drop = (kDrop(input.system) * i * rOhm * cos) / input.parallel
  const pct = (drop / input.voltage) * 100
  const loaded = input.voltage - drop
  const shown = dropText(drop)
  return done(
    formula,
    [
      { label: "Caída de tensión", value: shown.value, unit: shown.unit, text: shown.text, primary: true },
      {
        label: "Caída de tensión",
        value: pct,
        unit: "%",
        text: `${pct.toLocaleString("es-ES", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} %`,
      },
      {
        label: "Tensión con carga",
        value: loaded,
        unit: "V",
        text: `${loaded.toLocaleString("es-ES", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} V`,
      },
      { label: "Corriente", value: i, unit: "A" },
    ],
    {
      notes: [
        resistanceNote,
        "X = 0: no hay una reactancia citada para este calibre y tipo de cable. Unipolar y multipolar no cambian el resultado mientras X sea cero.",
        "Tensión con carga = tensión de alimentación − caída.",
      ],
    },
  )
}

export function maxLengthDrop(input: {
  system: SystemId
  voltage: number
  powerW: number
  cosPhi: number
  section: number
  parallel: number
  dropPct: number
  metal: Metal
  tempC: number
}): Outcome {
  const formula = "L = ΔU · γ · n · S / (k · I · cos φ)"
  const bad = checkU(input.voltage, formula) ?? checkCos(input.system, input.cosPhi, formula)
  if (bad) return bad
  if (!(input.powerW > 0) || !(input.section > 0) || !(input.dropPct > 0) || !Number.isInteger(input.parallel) || input.parallel < 1) {
    return invalid("Carga, calibre, paralelos y caída máxima tienen que ser válidos.", formula)
  }
  const gamma = gammaAt(input.metal, input.tempC)
  if (gamma == null) return invalid("La temperatura de funcionamiento queda fuera del modelo del conductor.", formula)
  const i = lineCurrent(input.system, input.voltage, input.powerW, input.cosPhi)
  const cos = cosOf(input.system, input.cosPhi)
  const dropV = (input.voltage * input.dropPct) / 100
  const perM = (kDrop(input.system) * i * cos) / (gamma * input.parallel * input.section)
  if (!(perM > 0)) return invalid("Con estos datos la caída por metro no es positiva.", formula)
  return done(formula, [
    { label: "Longitud máxima", value: dropV / perM, unit: "m", primary: true },
    { label: "Corriente", value: i, unit: "A" },
  ], {
    notes: [`Hasta el ${input.dropPct} % de caída. γ a ${input.tempC} °C. Unipolar y multipolar no cambian esta fórmula resistiva.`],
  })
}

export type FaultKind = "tn" | "tt" | "mono"

export function maxLengthIsc(input: {
  kind: FaultKind
  voltage: number
  ratedA: number
  curve: "B" | "C" | "D"
  immediateA: number | null
  metal: Metal
  phaseSection: number
  phaseParallel: number
  neutralSection: number
  neutralParallel: number
}): Outcome {
  const formula = "L = U_bucle / (Ia · ρ · (1/(n_f·S_f) + 1/(n_n·S_n)))"
  if (!(input.voltage > 0) || !(input.ratedA > 0) || !(input.phaseSection > 0) || !Number.isInteger(input.phaseParallel) || input.phaseParallel < 1) {
    return invalid("Tensión, corriente nominal, sección de fase y paralelos tienen que ser válidos.", formula)
  }
  const usesNeutral = input.kind !== "tt"
  if (usesNeutral && (!(input.neutralSection > 0) || !Number.isInteger(input.neutralParallel) || input.neutralParallel < 1)) {
    return invalid("Sección y paralelos de neutro tienen que ser válidos.", formula)
  }
  const multiple = input.curve === "B" ? 5 : input.curve === "C" ? 10 : 20
  const ia = input.immediateA != null && input.immediateA > 0 ? input.immediateA : input.ratedA * multiple
  const gamma = gammaAt(input.metal, 70)
  if (gamma == null) return missing("No se puede calcular la resistividad.", formula)
  const rho = 1 / gamma
  const uLoop = input.kind === "tn" ? input.voltage / Math.sqrt(3) : input.voltage
  const rPerM =
    input.kind === "tt"
      ? rho * (2 / (input.phaseParallel * input.phaseSection))
      : rho * (1 / (input.phaseParallel * input.phaseSection) + 1 / (input.neutralParallel * input.neutralSection))
  const length = uLoop / (ia * rPerM)
  const loop = input.kind === "tt" ? "Bucle fase-fase." : input.kind === "tn" ? "Bucle fase-neutro, con U/√3." : "Bucle fase-neutro, con la tensión indicada."
  const iaNote =
    input.immediateA != null && input.immediateA > 0
      ? `Se usa la corriente de intervención inmediata indicada (${ia} A).`
      : `Corriente inmediata vacía: curva ${input.curve} × ${multiple} sobre In, Ia = ${ia} A.`
  return done(formula, [
    { label: "Longitud máxima", value: length, unit: "m", primary: true },
    { label: "Corriente de disparo inmediato", value: ia, unit: "A" },
    { label: "Tensión del bucle", value: uLoop, unit: "V" },
  ], {
    notes: [
      loop,
      iaNote,
      "Hipótesis: defecto franco, impedancia de la red y reactancia despreciadas, resistividad del conductor a 70 °C. Un conductor más frío permitiría más longitud.",
      input.kind === "tt" ? "El neutro no entra en el bucle fase-fase." : "Entran la fase y el neutro, cada uno con sus paralelos.",
    ],
  })
}
