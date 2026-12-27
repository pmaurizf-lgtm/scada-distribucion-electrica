import { ahToKwh, AWG, cToF, cToK, ENERGY, fToC, kToC, kwhToAh, LENGTH, POWER, rmsPeak, ufToVar, varToUf } from "../calc/units"
import {
  angleConvert,
  angular,
  antenna,
  awgSection,
  batteryLife,
  busbarCurrent,
  byteConvert,
  cableLosses,
  cableRxz,
  cableTemp,
  capacitorOtherU,
  currentDivider,
  designCurrent,
  deviceCheck,
  distributedDrop,
  dropResistor,
  earthing,
  gaussTesla,
  impedanceRx,
  joule,
  linearUnits,
  motorCurrent,
  motorEfficiency,
  motorPf,
  motorPower,
  motorSlip,
  motorSpeed,
  motorToSingle,
  motorTorque,
  motorVoltage,
  neutralCurrent,
  powerFactorFix,
  pressureConvert,
  reactance,
  resonance,
  rpmConvert,
  runCapacitor,
  sensor,
  shortAtPoint,
  shortCircuitProtect,
  shortMinimum,
  shortWithTransformer,
  specificEnergy,
  starDelta,
  sumCapacitors,
  sumResistors,
  surgeRisk,
  torqueUnits,
  transformerQc,
  transformerTurns,
  trigConvert,
  voltageDivider,
  zener,
  type Bag,
} from "../calc/gallina"
import {
  analogScale,
  capacitorCode,
  emergencyLight,
  inductorColors,
  necMotorFlc,
  resistorColors,
  resistorFromValue,
  smdCode,
  COLOR_OPTIONS,
} from "../calc/seen"
import { done, invalid, missing, type Outcome } from "../calc/outcome"
import { parseNum } from "../calc/parse"
import { useLang } from "../i18n/Lang"
import { formulaOfSheet, sheetBook } from "../data/sheetFormulas"
import { chosenEval } from "../calc/sheetEval"
import { GenericForm, type Spec } from "./controls"

const SYS: Spec = {
  kind: "sel",
  id: "sys",
  label: "Tipo de corriente",
  options: [
    { value: "dc", label: "Continua" },
    { value: "1", label: "Alterna monofásica" },
    { value: "2", label: "Alterna bifásica" },
    { value: "3", label: "Alterna trifásica" },
  ],
}

function num(id: string, label: string, unit?: string, hint?: string): Spec {
  return { kind: "num", id, label, unit, hint }
}

function pf(id: string, label: string): Spec {
  return { kind: "num", id, label, pf: true }
}

function withFormula(outcome: Outcome, formula: string): Outcome {
  return { ...outcome, formula }
}

function sheet(id: string): { initial: Bag; fields: Spec[]; run: (v: Bag) => Outcome; formulaOf?: (v: Bag) => string | null } | null {
  if (id === "bus") {
    return {
      initial: { s: "", p: "", th: "", a: "0,00393", rho: "1,724", skin: "1" },
      fields: [num("s", "Sección", "cm²"), num("p", "Perímetro", "cm"), num("th", "Sobrecalentamiento", "°C"), num("a", "α", "1/°C"), num("rho", "Resistividad", "μΩ·cm"), num("skin", "Rac/Rdc")],
      run: busbarCurrent,
    }
  }
  if (id === "devices") {
    return {
      initial: { code: "iec", dev: "mcb", rating: "80", place: "race", ib: "", in: "", iz: "", i2: "", ic: "", inc: "" },
      fields: [
        { kind: "seg", id: "code", label: "Norma", options: [{ value: "iec", label: "IEC/CEI" }, { value: "nec", label: "NEC" }, { value: "cec", label: "CEC" }] },
        { kind: "seg", id: "dev", label: "Dispositivo", options: [{ value: "mcb", label: "Interruptor" }, { value: "fuse", label: "Fusible" }], when: (v) => v.code === "iec" },
        { kind: "seg", id: "rating", label: "Corriente nominal", options: [{ value: "80", label: "Al 80%" }, { value: "100", label: "Al 100%" }], when: (v) => v.code !== "iec" },
        { kind: "seg", id: "place", label: "Instalación", options: [{ value: "race", label: "Canaleta o conducto" }, { value: "air", label: "Al aire libre" }], when: (v) => v.code === "cec" },
        { ...num("ib", "Ib", "A"), when: (v) => v.code === "iec" },
        { ...num("ic", "Carga continua", "A"), when: (v) => v.code !== "iec" },
        { ...num("inc", "Carga no continua", "A"), when: (v) => v.code !== "iec" },
        num("in", "In", "A"),
        num("iz", "Iz", "A"),
        { ...num("i2", "I2", "A"), when: (v) => v.code === "iec" && v.dev === "fuse" },
      ],
      run: deviceCheck,
    }
  }
  if (id === "scable") return { initial: { i: "", t: "", k: "", s: "", i2t: "" }, fields: [num("i", "I", "A"), num("t", "t", "s"), num("k", "K"), num("s", "S", "mm²"), num("i2t", "I²t", "A²s", "Vacío = I² × t")], run: shortCircuitProtect }
  if (id === "k2s2") {
    return {
      initial: { code: "iec", metal: "cu", ins: "pvc", s: "", k: "" },
      fields: [
        { kind: "seg", id: "code", label: "Norma", options: [{ value: "iec", label: "IEC" }, { value: "cei", label: "CEI" }] },
        { kind: "seg", id: "metal", label: "Conductor", options: [{ value: "cu", label: "Cobre" }, { value: "al", label: "Aluminio" }] },
        { kind: "seg", id: "ins", label: "Aislamiento", options: [{ value: "pvc", label: "PVC" }, { value: "xlpe", label: "XLPE" }] },
        num("s", "S", "mm²"),
        num("k", "K", undefined, "En CEI hay que escribir K. En IEC, vacío usa el K ya citado."),
      ],
      run: specificEnergy,
    }
  }
  if (id === "ib" || id === "mi") {
    const methods = id === "mi"
      ? [
          { value: "p", label: "Potencia activa" },
          { value: "s", label: "Potencia aparente" },
        ]
      : [
          { value: "p", label: "Potencia activa" },
          { value: "s", label: "Potencia aparente" },
          { value: "ib", label: "Suma de corrientes" },
        ]
    const method = (v: Bag) => (methods.some((item) => item.value === v.method) ? v.method : "p")
    const formulaOf = (v: Bag) => {
      const sys = v.sys === "dc" || v.sys === "1" || v.sys === "2" ? v.sys : "3"
      if (method(v) === "ib") return "Ib = Fc × Σ (Ku × n × I)"
      if (method(v) === "s") return sys === "3" ? "I = S / (√3 × U)" : sys === "1" ? "I = S / U0" : "I = S / U"
      if (sys === "3") return "I = P / (√3 × U × cos φ × η)"
      if (sys === "1") return "I = P / (U0 × cos φ × η)"
      return "I = P / (U × cos φ × η)"
    }
    return {
      initial: { sys: "3", method: "p", p: "", s: "", u: "", cos: "0,85", eta: "0,9", fc: "1", ku: "1", qty: "1", iload: "" },
      fields: [
        { kind: "sel", id: "method", label: "Método", options: methods },
        { ...SYS, when: (v) => method(v) !== "ib" },
        { ...num("p", "P", "W"), power: "active", when: (v) => method(v) === "p" },
        { ...num("s", "S", "VA"), power: "apparent", when: (v) => method(v) === "s" },
        { ...num("u", "Tensión", "V"), when: (v) => method(v) !== "ib" },
        { ...pf("cos", "cos φ"), when: (v) => method(v) === "p" },
        { ...num("eta", "η"), when: (v) => method(v) === "p" },
        { ...num("fc", "Fc"), when: (v) => method(v) === "ib" },
        { ...num("ku", "Ku"), when: (v) => method(v) === "ib" },
        { ...num("qty", "n"), when: (v) => method(v) === "ib" },
        { ...num("iload", "I de carga", "A"), when: (v) => method(v) === "ib" },
      ],
      run: (v) => {
        const chosen = method(v)
        const bag = { ...v, p: chosen === "p" ? v.p : "", s: chosen === "s" ? v.s : "", fc: chosen === "ib" ? v.fc : "", ku: chosen === "ib" ? v.ku : "", qty: chosen === "ib" ? v.qty : "", iload: chosen === "ib" ? v.iload : "" }
        const out = id === "mi" ? motorCurrent(bag) : designCurrent(bag)
        return withFormula(out, formulaOf(v))
      },
      formulaOf,
    }
  }
  if (id === "reactance") {
    const methods = [
      { value: "fl", label: "Frecuencia / Inductancia", fields: ["f", "l"] },
      { value: "fc", label: "Frecuencia / Capacidad", fields: ["f", "c"] },
      { value: "xll", label: "Reactancia inductiva / Inductancia", fields: ["xl", "l"] },
      { value: "xcc", label: "Reactancia capacitiva / Capacidad", fields: ["xc", "c"] },
      { value: "fxl", label: "Frecuencia / Reactancia inductiva", fields: ["f", "xl"] },
      { value: "fxc", label: "Frecuencia / Reactancia capacitiva", fields: ["f", "xc"] },
    ]
    const method = (v: Bag) => methods.find((item) => item.value === v.method) ?? methods[0]
    const formulaOf = (v: Bag) => {
      const id = method(v).value
      if (id === "fc") return "XC = 1 / (ω × C) ; ω = 2 × π × f"
      if (id === "xll") return "f = XL / (2 × π × L)"
      if (id === "xcc") return "f = 1 / (2 × π × C × XC)"
      if (id === "fxl") return "L = XL / ω ; ω = 2 × π × f"
      if (id === "fxc") return "C = 1 / (ω × XC) ; ω = 2 × π × f"
      return "XL = ω × L ; ω = 2 × π × f"
    }
    return {
      initial: { method: "fl", f: "50", l: "", c: "", xl: "", xc: "" },
      fields: [
        { kind: "sel", id: "method", label: "Método", options: methods.map((item) => ({ value: item.value, label: item.label })) },
        { ...num("f", "f", "Hz"), when: (v) => method(v).fields.includes("f") },
        { ...num("l", "L", "H"), when: (v) => method(v).fields.includes("l") },
        { ...num("c", "C", "F"), when: (v) => method(v).fields.includes("c") },
        { ...num("xl", "XL", "Ω"), when: (v) => method(v).fields.includes("xl") },
        { ...num("xc", "XC", "Ω"), when: (v) => method(v).fields.includes("xc") },
      ],
      run: (v) => {
        const keep = new Set(method(v).fields)
        return withFormula(reactance({ f: keep.has("f") ? v.f : "", l: keep.has("l") ? v.l : "", c: keep.has("c") ? v.c : "", xl: keep.has("xl") ? v.xl : "", xc: keep.has("xc") ? v.xc : "" }), formulaOf(v))
      },
      formulaOf,
    }
  }
  if (id === "zrx") {
    const method = (v: Bag) => (v.method === "xlxc" ? "xlxc" : "x")
    const formulaOf = (v: Bag) => (method(v) === "xlxc" ? "Z = √(R² + |XL − XC|²) ; Z = (R × X) / √(R² + X²)" : "Z = √(R² + X²) ; Z = (R × X) / √(R² + X²)")
    return {
      initial: { method: "x", r: "", x: "", xl: "", xc: "" },
      fields: [
        { kind: "sel", id: "method", label: "Método", options: [{ value: "x", label: "Resistencia / Reactancia" }, { value: "xlxc", label: "Resistencia / Reactancia inductiva / Reactancia capacitiva" }] },
        num("r", "R", "Ω"),
        { ...num("x", "X", "Ω"), when: (v) => method(v) === "x" },
        { ...num("xl", "XL", "Ω"), when: (v) => method(v) === "xlxc" },
        { ...num("xc", "XC", "Ω"), when: (v) => method(v) === "xlxc" },
      ],
      run: (v) => withFormula(impedanceRx(method(v) === "x" ? { ...v, xl: "", xc: "" } : { ...v, x: "" }), formulaOf(v)),
      formulaOf,
    }
  }
  if (id === "pfc") {
    return {
      initial: { p: "", u: "400", f: "50", cos1: "0,8", cos2: "0,95", conn: "y" },
      fields: [{ ...num("p", "P", "W"), power: "active" }, num("u", "U", "V"), num("f", "f", "Hz"), pf("cos1", "cos φ actual"), pf("cos2", "cos φ deseado"), { kind: "seg", id: "conn", label: "Conexión", options: [{ value: "y", label: "Mono / Y" }, { value: "d", label: "Triángulo" }] }],
      run: powerFactorFix,
    }
  }
  if (id === "trqc") return { initial: { s: "", i0: "" }, fields: [{ ...num("s", "S", "kVA"), power: "apparent" }, num("i0", "I0", "%")], run: transformerQc }
  if (id === "capu") return { initial: { qc: "", uin: "", uc: "", fin: "50", fc: "50" }, fields: [{ ...num("qc", "Qc", "kvar"), power: "reactive" }, num("uin", "Uin", "V"), num("uc", "Uc", "V"), num("fin", "fin", "Hz"), num("fc", "fc", "Hz")], run: capacitorOtherU }
  if (id === "earth") {
    return {
      initial: { kind: "rod", rho: "100", l: "", p: "", d: "", a: "", b: "", ul: "50", idn: "0,03" },
      fields: [
        { kind: "sel", id: "kind", label: "Electrodo", options: [{ value: "rod", label: "Varilla" }, { value: "horiz", label: "Horizontal" }, { value: "plate", label: "Placa" }, { value: "pile", label: "Pilar" }, { value: "ring", label: "Anillo" }, { value: "mesh", label: "Malla" }] },
        num("rho", "ρ", "Ω·m"),
        num("l", "L", "m"),
        num("p", "Perímetro", "m"),
        num("d", "d", "m"),
        num("a", "a", "m"),
        num("b", "b", "m"),
        num("ul", "UL", "V"),
        num("idn", "Idn", "A"),
      ],
      run: earthing,
    }
  }
  if (id === "scp") {
    return {
      initial: { kind: "3", u: "400", iscq: "", cos: "0,2", rl: "", xl: "", rn: "", xn: "" },
      fields: [
        { kind: "seg", id: "kind", label: "Falta", options: [{ value: "3", label: "L1–L2–L3" }, { value: "2", label: "L–L" }, { value: "n", label: "L–N" }] },
        num("u", "U", "V"),
        num("iscq", "IscQ", "A"),
        pf("cos", "cos φsc"),
        num("rl", "RL", "Ω"),
        num("xl", "XL", "Ω"),
        num("rn", "RN", "Ω"),
        num("xn", "XN", "Ω"),
      ],
      run: shortAtPoint,
    }
  }
  if (id === "sct") {
    return {
      initial: { u1: "20000", u2: "400", rk: "0", xk: "0", rcm: "0", xcm: "0", rtr: "", xtr: "", rcl: "0", xcl: "0" },
      fields: [num("u1", "U1n", "V"), num("u2", "U2n", "V"), num("rk", "Rknet", "Ω"), num("xk", "Xknet", "Ω"), num("rcm", "R cable MT", "Ω"), num("xcm", "X cable MT", "Ω"), num("rtr", "RTr", "Ω"), num("xtr", "XTr", "Ω"), num("rcl", "R cable BT", "Ω"), num("xcl", "X cable BT", "Ω")],
      run: shortWithTransformer,
    }
  }
  if (id === "scmin") {
    return {
      initial: { kind: "n", u: "230", sl: "", sn: "", rho: "0,0225", l: "" },
      fields: [{ kind: "seg", id: "kind", label: "Falta", options: [{ value: "2", label: "L–L" }, { value: "n", label: "L–N" }] }, num("u", "U", "V"), num("sl", "SL", "mm²"), num("sn", "SN", "mm²"), num("rho", "ρ", "Ω·mm²/m"), num("l", "L", "m")],
      run: shortMinimum,
    }
  }
  if (id === "rxz") {
    return {
      initial: { metal: "cu", rho: "0,01786", len: "", s: "", t: "20", f: "50", l: "0" },
      fields: [{ kind: "seg", id: "metal", label: "Conductor", options: [{ value: "cu", label: "Cobre" }, { value: "al", label: "Aluminio" }] }, num("rho", "ρ", "Ω·mm²/m"), num("len", "Longitud", "m"), num("s", "S", "mm²"), num("t", "t", "°C"), num("f", "f", "Hz"), num("l", "L", "H")],
      run: cableRxz,
    }
  }
  if (id === "loss") return { initial: { sys: "3", i: "", r: "" }, fields: [SYS, num("i", "I", "A"), num("r", "R", "Ω")], run: cableLosses }
  if (id === "neut") return { initial: { ia: "", ib: "", ic: "" }, fields: [num("ia", "IA", "A"), num("ib", "IB", "A"), num("ic", "IC", "A")], run: neutralCurrent }
  if (id === "dist") return { initial: { sys: "3", i: "", r: "", x: "0", cos: "0,9", l: "", qty: "2" }, fields: [SYS, num("i", "I", "A"), num("r", "R", "Ω/km"), num("x", "X", "Ω/km"), pf("cos", "cos φ"), num("l", "L", "km"), num("qty", "n")], run: distributedDrop }
  if (id === "sumr") return { initial: { list: "" }, fields: [{ kind: "num", id: "list", label: "Resistencias", unit: "Ω", hint: "Separadas por punto y coma. La coma es el decimal." }], run: sumResistors }
  if (id === "sumc") return { initial: { list: "" }, fields: [{ kind: "num", id: "list", label: "Condensadores", unit: "µF", hint: "Separadas por punto y coma. La coma es el decimal." }], run: sumCapacitors }
  if (id === "reson") return { initial: { l: "", c: "" }, fields: [num("l", "L", "H"), num("c", "C", "F")], run: resonance }
  if (id === "vdiv") return { initial: { vin: "", r1: "", r2: "" }, fields: [num("vin", "Vin", "V"), num("r1", "R1", "Ω"), num("r2", "R2", "Ω")], run: voltageDivider }
  if (id === "idiv") return { initial: { i: "", r1: "", r2: "" }, fields: [num("i", "I", "A"), num("r1", "R1", "Ω"), num("r2", "R2", "Ω")], run: currentDivider }
  if (id === "zener") return { initial: { uin: "", uz: "", a: "" }, fields: [num("uin", "Uin", "V"), num("uz", "Uz", "V"), num("a", "A", "A")], run: zener }
  if (id === "rdrop" || id === "led") return { initial: { uin: "", uout: "", a: "" }, fields: [num("uin", "Uin", "V"), num("uout", id === "led" ? "Tensión del LED" : "Uout", "V"), num("a", "A", "A")], run: dropResistor }
  if (id === "batt") return { initial: { c: "", i: "", k: "1,2" }, fields: [num("c", "C", "Ah"), num("i", "I", "A"), num("k", "k")], run: batteryLife }
  if (id === "xfmr") {
    const methods = [
      { value: "us", label: "Tensión primaria / Espiras", fields: ["up", "np", "ns"] },
      { value: "up", label: "Tensión secundaria / Espiras", fields: ["us", "np", "ns"] },
      { value: "ns", label: "Tensiones / Espiras primarias", fields: ["up", "us", "np"] },
      { value: "np", label: "Tensiones / Espiras secundarias", fields: ["up", "us", "ns"] },
    ]
    const method = (v: Bag) => methods.find((item) => item.value === v.method) ?? methods[0]
    const formulaOf = (v: Bag) => {
      const id = method(v).value
      if (id === "up") return "Up = (Us × Np) / Ns"
      if (id === "ns") return "Ns = (Np × Us) / Up"
      if (id === "np") return "Np = (Up × Ns) / Us"
      return "Us = (Up × Ns) / Np"
    }
    return {
      initial: { method: "us", up: "", us: "", np: "", ns: "" },
      fields: [
        { kind: "sel", id: "method", label: "Método", options: methods.map((item) => ({ value: item.value, label: item.label })) },
        { ...num("up", "Up", "V"), when: (v) => method(v).fields.includes("up") },
        { ...num("us", "Us", "V"), when: (v) => method(v).fields.includes("us") },
        { ...num("np", "Np"), when: (v) => method(v).fields.includes("np") },
        { ...num("ns", "Ns"), when: (v) => method(v).fields.includes("ns") },
      ],
      run: (v) => {
        const keep = new Set(method(v).fields)
        return withFormula(transformerTurns({ up: keep.has("up") ? v.up : "", us: keep.has("us") ? v.us : "", np: keep.has("np") ? v.np : "", ns: keep.has("ns") ? v.ns : "" }), formulaOf(v))
      },
      formulaOf,
    }
  }
  if (id === "ant") return { initial: { k: "0,95", f: "" }, fields: [num("k", "k"), num("f", "f", "kHz")], run: antenna }
  if (id === "sensor") {
    return {
      initial: { kind: "pt", r0: "100", t: "", beta: "3950", tref: "298,15" },
      fields: [
        { kind: "sel", id: "kind", label: "Sensor", options: [{ value: "pt", label: "PT" }, { value: "ni", label: "NI" }, { value: "cu", label: "CU" }, { value: "ntc", label: "NTC" }, { value: "tc", label: "Termopar" }] },
        num("r0", "R0", "Ω"),
        num("t", "t", "°C"),
        num("beta", "β", "K"),
        num("tref", "Tref", "K"),
      ],
      run: sensor,
    }
  }
  if (id === "joule") return { initial: { r: "", i: "", t: "1" }, fields: [num("r", "R", "Ω"), num("i", "I", "A"), num("t", "t", "s")], run: joule }
  if (id === "spd") {
    return {
      initial: { env: "rural", ng: "", lpal: "0", lpcl: "0", lpah: "0", lpch: "0" },
      fields: [{ kind: "seg", id: "env", label: "Entorno", options: [{ value: "rural", label: "Rural" }, { value: "urban", label: "Urbano" }] }, num("ng", "Ng"), num("lpal", "LPAL", "km"), num("lpcl", "LPCL", "km"), num("lpah", "LPAH", "km"), num("lpch", "LPCH", "km")],
      run: surgeRisk,
    }
  }
  if (id === "mp") {
    const formulaOf = (v: Bag) => (v.sys === "dc" ? "P = η × U × I" : v.sys === "3" ? "P = η × √3 × U × I × cos φ" : "P = η × U × I × cos φ")
    return { initial: { sys: "3", u: "", i: "", cos: "0,85", eta: "0,9" }, fields: [SYS, num("u", "U", "V"), num("i", "I", "A"), { ...pf("cos", "cos φ"), when: (v) => v.sys !== "dc" }, num("eta", "η")], run: (v) => withFormula(motorPower(v), formulaOf(v)), formulaOf }
  }
  if (id === "mu") {
    const formulaOf = (v: Bag) => (v.sys === "3" ? "U = P / (√3 × I × cos φ × η)" : v.sys === "dc" ? null : "U = P / (I × cos φ × η)")
    return { initial: { sys: "3", p: "", i: "", cos: "0,85", eta: "0,9" }, fields: [SYS, { ...num("p", "P", "W"), power: "active" }, num("i", "I", "A"), { ...pf("cos", "cos φ"), when: (v) => v.sys !== "dc" }, num("eta", "η")], run: (v) => { const text = formulaOf(v); const out = motorVoltage(v); return text ? withFormula(out, text) : out }, formulaOf }
  }
  if (id === "mpf") {
    const formulaOf = (v: Bag) => (v.sys === "3" ? "cos φ = P / (√3 × U × I × η)" : v.sys === "dc" ? null : "cos φ = P / (U × I × η)")
    return { initial: { sys: "3", p: "", u: "", i: "", eta: "0,9" }, fields: [SYS, { ...num("p", "P", "W"), power: "active" }, num("u", "U", "V"), num("i", "I", "A"), num("eta", "η")], run: (v) => { const text = formulaOf(v); const out = motorPf(v); return text ? withFormula(out, text) : out }, formulaOf }
  }
  if (id === "meta") {
    const formulaOf = (v: Bag) => (v.sys === "dc" ? "η = P / (U × I)" : v.sys === "3" ? "η = P / (√3 × U × I × cos φ)" : v.sys === "1" ? "η = P / (U0 × I × cos φ)" : "η = P / (U × I × cos φ)")
    return { initial: { sys: "3", p: "", u: "", i: "", cos: "0,85" }, fields: [SYS, { ...num("p", "P", "W"), power: "active" }, num("u", "U", "V"), num("i", "I", "A"), { ...pf("cos", "cos φ"), when: (v) => v.sys !== "dc" }], run: (v) => withFormula(motorEfficiency(v), formulaOf(v)), formulaOf }
  }
  if (id === "m31") return { initial: { p: "", f: "50", u: "230" }, fields: [{ ...num("p", "P", "W"), power: "active" }, num("f", "f", "Hz"), num("u", "U0", "V")], run: motorToSingle }
  if (id === "mrun") return { initial: { p: "", eta: "80", f: "50", u: "230" }, fields: [{ ...num("p", "P", "W"), power: "active" }, num("eta", "η", "%"), num("f", "f", "Hz"), num("u", "U0", "V")], run: runCapacitor }
  if (id === "mspd") return { initial: { f: "50", p: "2", s: "0,04" }, fields: [num("f", "f", "Hz"), num("p", "Pares de polos"), num("s", "s")], run: motorSpeed }
  if (id === "mslip") return { initial: { ns: "", nr: "" }, fields: [num("ns", "Ns", "rpm"), num("nr", "Nr", "rpm")], run: motorSlip }
  if (id === "mtq") {
    const method = (v: Bag) => (v.method === "nm" ? "nm" : "p")
    const formulaOf = (v: Bag) => (method(v) === "nm" ? "P = (NM × 2 × π × RPM) / 60" : "NM = (60 × P) / (2 × π × RPM)")
    return {
      initial: { method: "p", rpm: "", p: "", nm: "" },
      fields: [
        { kind: "sel", id: "method", label: "Método", options: [{ value: "p", label: "Potencia" }, { value: "nm", label: "Par" }] },
        num("rpm", "RPM"),
        { ...num("p", "P", "W"), power: "active", when: (v) => method(v) === "p" },
        { ...num("nm", "Par", "N·m"), when: (v) => method(v) === "nm" },
      ],
      run: (v) => withFormula(motorTorque(method(v) === "p" ? { ...v, nm: "" } : { ...v, p: "" }), formulaOf(v)),
      formulaOf,
    }
  }
  if (id === "yd") {
    const formulaOf = (v: Bag) => (v.dir === "yd"
      ? "Rab = (Ra × Rb + Rb × Rc + Ra × Rc) / Rc ; Rbc = (Ra × Rb + Rb × Rc + Ra × Rc) / Ra ; Rac = (Ra × Rb + Rb × Rc + Ra × Rc) / Rb"
      : "Ra = (Rab × Rac) / (Rab + Rbc + Rac) ; Rb = (Rab × Rbc) / (Rab + Rbc + Rac) ; Rc = (Rbc × Rac) / (Rab + Rbc + Rac)")
    return {
      initial: { dir: "dy", rab: "", rbc: "", rac: "", ra: "", rb: "", rc: "" },
      fields: [
        { kind: "sel", id: "dir", label: "Método", options: [{ value: "dy", label: "Δ → Y" }, { value: "yd", label: "Y → Δ" }] },
        { ...num("rab", "Rab", "Ω"), when: (v) => v.dir !== "yd" },
        { ...num("rbc", "Rbc", "Ω"), when: (v) => v.dir !== "yd" },
        { ...num("rac", "Rac", "Ω"), when: (v) => v.dir !== "yd" },
        { ...num("ra", "Ra", "Ω"), when: (v) => v.dir === "yd" },
        { ...num("rb", "Rb", "Ω"), when: (v) => v.dir === "yd" },
        { ...num("rc", "Rc", "Ω"), when: (v) => v.dir === "yd" },
      ],
      run: (v) => withFormula(starDelta(v), formulaOf(v)),
      formulaOf,
    }
  }
  if (id === "csec") return { initial: { n: "", a: "" }, fields: [num("n", "AWG"), num("a", "Sección", "mm²")], run: awgSection }
  if (id === "cpow") return { initial: { x: "", u: "kW" }, fields: [{ ...num("x", "Valor", "kW"), passUnit: "u", choices: ["W", "kW", "MW", "HP", "CV"] }], run: (v) => linearUnits(v, POWER, "potencia") }
  if (id === "clen") return { initial: { x: "", u: "m" }, fields: [{ ...num("x", "Valor", "m"), passUnit: "u", choices: ["mm", "cm", "m", "km", "ft", "yd"] }], run: (v) => linearUnits(v, LENGTH, "longitud") }
  if (id === "cene") return { initial: { x: "", u: "kWh" }, fields: [{ ...num("x", "Valor", "kWh"), passUnit: "u" }], run: (v) => linearUnits(v, ENERGY, "energía") }
  if (id === "cpre") return { initial: { p: "", u: "bar" }, fields: [num("p", "Presión"), { kind: "sel", id: "u", label: "Unidad", options: ["Pa", "kPa", "bar", "mbar", "atm", "psi", "mmHg"].map((unit) => ({ value: unit, label: unit })) }], run: pressureConvert }
  if (id === "cgau") return { initial: { b: "", u: "T" }, fields: [num("b", "Campo"), { kind: "seg", id: "u", label: "Unidad", options: [{ value: "T", label: "T" }, { value: "G", label: "G" }] }], run: gaussTesla }
  if (id === "crpm") return { initial: { rpm: "", r: "" }, fields: [num("rpm", "RPM"), num("r", "Radio", "m", "Opcional, para m/s")], run: rpmConvert }
  if (id === "cang") return { initial: { f: "", w: "" }, fields: [num("f", "f", "Hz"), num("w", "ω", "rad/s")], run: angular }
  if (id === "ctor") return { initial: { m: "", u: "Nm" }, fields: [num("m", "Par"), { kind: "sel", id: "u", label: "Unidad", options: [{ value: "Nm", label: "N·m" }, { value: "kgfm", label: "kgf·m" }, { value: "lbft", label: "lbf·ft" }] }], run: torqueUnits }
  if (id === "cbyt") return { initial: { b: "", u: "B" }, fields: [num("b", "Valor"), { kind: "sel", id: "u", label: "Unidad", options: ["B", "kB", "KiB", "MB", "MiB"].map((unit) => ({ value: unit, label: unit })) }], run: byteConvert }
  if (id === "cdeg") return { initial: { deg: "" }, fields: [num("deg", "Grados", "°")], run: angleConvert }
  if (id === "ctrig") return { initial: { deg: "" }, fields: [num("deg", "Ángulo", "°")], run: trigConvert }
  if (id === "crms") {
    return {
      initial: { x: "", from: "rms" },
      fields: [num("x", "Tensión", "V"), { kind: "seg", id: "from", label: "Valor", options: [{ value: "rms", label: "Eficaz" }, { value: "peak", label: "Pico" }, { value: "pp", label: "Pico a pico" }] }],
      run: (v) => {
        const x = parseNum(v.x)
        if (x == null) return missing("Faltan datos.", "URMS = Up / √2")
        const out = rmsPeak(x, v.from === "peak" || v.from === "pp" ? v.from : "rms")
        return done("Upp = 2 Up ; URMS = Up / √2", [
          { label: "Eficaz", value: out.rms, unit: "V", primary: true },
          { label: "Pico", value: out.peak, unit: "V" },
          { label: "Pico a pico", value: out.pp, unit: "V" },
        ])
      },
    }
  }
  if (id === "ctemp") {
    return {
      initial: { x: "", u: "°C" },
      fields: [{ ...num("x", "Temperatura", "°C"), passUnit: "u", choices: ["°C", "°F", "K"] }],
      run: (v) => {
        const x = parseNum(v.x)
        if (x == null) return missing("Faltan datos.", "C = (F − 32) / 1.8")
        const c = v.u === "°F" || v.u === "F" ? fToC(x) : v.u === "K" ? kToC(x) : x
        if (c < -273.15) return invalid("Por debajo del cero absoluto no hay temperatura.", "C = K − 273.15")
        return done("C = (F − 32) / 1.8 ; K = C + 273.15", [
          { label: "Celsius", value: c, unit: "°C", primary: true },
          { label: "Fahrenheit", value: cToF(c), unit: "°F" },
          { label: "Kelvin", value: cToK(c), unit: "K" },
        ])
      },
    }
  }
  if (id === "cah") {
    const formulaOf = (v: Bag) => (v.method === "e" ? "C = (E × 1000) / U" : "E = (C × U) / 1000")
    return {
      initial: { method: "c", c: "", e: "", u: "" },
      fields: [
        { kind: "sel", id: "method", label: "Método", options: [{ value: "c", label: "Capacidad" }, { value: "e", label: "Energía" }] },
        { ...num("c", "C", "Ah"), when: (v) => v.method !== "e" },
        { ...num("e", "E", "kWh"), when: (v) => v.method === "e" },
        num("u", "U", "V"),
      ],
      run: (v) => {
        const u = parseNum(v.u)
        const c = parseNum(v.c)
        const e = parseNum(v.e)
        if (u == null || !(u > 0)) return missing("Faltan datos: tensión.", "E = (C × U) / 1000")
        if (v.method === "e") {
          if (e == null) return missing("Faltan datos: kWh.", "C = (E × 1000) / U")
          return done("C = (E × 1000) / U", [{ label: "Capacidad", value: kwhToAh(e, u), unit: "Ah", primary: true }])
        }
        if (c == null) return missing("Faltan datos: Ah.", "E = (C × U) / 1000")
        return done("E = (C × U) / 1000", [{ label: "Energía", value: ahToKwh(c, u), unit: "kWh", primary: true }])
      },
      formulaOf,
    }
  }
  if (id === "cvar") {
    const formulaOf = (v: Bag) => (v.method === "c" ? "Qr = Qc × 2 × π × f × U²" : "Qc = Qr / (2 × π × f × U²)")
    return {
      initial: { method: "q", q: "", c: "", u: "", f: "50" },
      fields: [
        { kind: "sel", id: "method", label: "Método", options: [{ value: "q", label: "Potencia reactiva" }, { value: "c", label: "Capacidad" }] },
        { ...num("q", "Q", "var"), power: "reactive", when: (v) => v.method !== "c" },
        { ...num("c", "C", "µF"), when: (v) => v.method === "c" },
        num("u", "U", "V"),
        num("f", "f", "Hz"),
      ],
      run: (v) => {
        const u = parseNum(v.u)
        const f = parseNum(v.f)
        const q = parseNum(v.q)
        const c = parseNum(v.c)
        if (u == null || f == null || !(u > 0) || !(f > 0)) return missing("Faltan datos: tensión y frecuencia.", "Qc = Qr / (2 π f U²)")
        if (v.method === "c") {
          if (c == null) return missing("Faltan datos: µF.", "Qr = Qc × 2 × π × f × U²")
          return done("Qr = Qc × 2 × π × f × U²", [{ label: "Potencia reactiva", value: ufToVar(c, u, f), unit: "var", primary: true }])
        }
        if (q == null) return missing("Faltan datos: var.", "Qc = Qr / (2 π f U²)")
        return done("Qc = Qr / (2 × π × f × U²)", [{ label: "Capacidad", value: varToUf(q, u, f), unit: "µF", primary: true }])
      },
      formulaOf,
    }
  }
  if (id === "rcode") {
    const band = (bandId: string, label: string): Spec => ({ kind: "sel", id: bandId, label, options: COLOR_OPTIONS })
    return {
      initial: { bands: "4", b1: "negro", b2: "negro", b3: "negro", bm: "negro", bt: "oro" },
      fields: [
        { kind: "seg", id: "bands", label: "Número de bandas", options: [{ value: "4", label: "4" }, { value: "5", label: "5" }, { value: "6", label: "6" }] },
        band("b1", "Banda 1"),
        band("b2", "Banda 2"),
        { ...band("b3", "Banda 3"), when: (v) => v.bands !== "4" },
        band("bm", "Multiplicador"),
        { kind: "sel", id: "bt", label: "Tolerancia", options: [...COLOR_OPTIONS, { value: "ninguno", label: "Sin color" }] },
      ],
      run: resistorColors,
    }
  }
  if (id === "rvalue") {
    return {
      initial: { r: "4700", tol: "5" },
      fields: [num("r", "Valor", "Ω"), { kind: "seg", id: "tol", label: "Tolerancia", options: [{ value: "5", label: "5 %" }, { value: "1", label: "1 %" }, { value: "10", label: "10 %" }] }],
      run: resistorFromValue,
    }
  }
  if (id === "lcode") {
    const band = (bandId: string, label: string): Spec => ({ kind: "sel", id: bandId, label, options: COLOR_OPTIONS })
    return {
      initial: { b1: "negro", b2: "negro", bm: "negro", bt: "negro" },
      fields: [band("b1", "Banda 1"), band("b2", "Banda 2"), band("bm", "Multiplicador"), band("bt", "Tolerancia")],
      run: inductorColors,
    }
  }
  if (id === "smd") {
    return {
      initial: { code: "103", bs: "0" },
      fields: [num("code", "Código"), { kind: "switch", id: "bs", label: "Utilice el código BS 1852" }],
      run: smdCode,
    }
  }
  if (id === "ccode") return { initial: { code: "104" }, fields: [num("code", "Código")], run: capacitorCode }
  if (id === "analog") {
    return {
      initial: { imin: "0", imax: "10", val: "5", omin: "4", omax: "20" },
      fields: [num("imin", "Entrada mínima"), num("imax", "Entrada máxima"), num("val", "Valor"), num("omin", "Salida mínima"), num("omax", "Salida máxima")],
      run: analogScale,
    }
  }
  if (id === "emerg") {
    return {
      initial: { p: "8", n: "10", u: "230", cos: "0,9" },
      fields: [num("p", "Potencia del aparato", "W"), num("n", "Cantidad"), num("u", "Tensión monofásica", "V"), pf("cos", "Factor de potencia")],
      run: emergencyLight,
    }
  }
  if (id === "mnec") {
    return {
      initial: { sys: "1", u: "115", hp: "1/6" },
      fields: [
        { kind: "sel", id: "sys", label: "Tipo de corriente", options: [{ value: "1", label: "Alterna monofásica" }, { value: "3", label: "Alterna trifásica" }] },
        num("u", "Tensión", "V"),
        { kind: "sel", id: "hp", label: "Potencia", options: ["1/6", "1/4", "1/3", "1/2", "3/4", "1", "1.5", "2", "3", "5", "7.5", "10", "15", "20", "25", "30", "40", "50", "60", "75", "100", "125", "150", "200", "250", "300", "350", "400", "450", "500"].map((hp) => ({ value: hp, label: `${hp} HP` })) },
      ],
      run: necMotorFlc,
    }
  }
  if (id === "cvolt" || id === "camp" || id === "cres") {
    const units = id === "cvolt" ? [{ id: "mV", factor: 0.001 }, { id: "V", factor: 1 }, { id: "kV", factor: 1000 }] : id === "camp" ? [{ id: "mA", factor: 0.001 }, { id: "A", factor: 1 }, { id: "kA", factor: 1000 }] : [{ id: "mΩ", factor: 0.001 }, { id: "Ω", factor: 1 }, { id: "kΩ", factor: 1000 }]
    return {
      initial: { x: "", u: units[1].id },
      fields: [{ ...num("x", "Valor", units[1].id), passUnit: "u" }],
      run: (v) => linearUnits(v, units, "unidad"),
    }
  }
  return null
}

export function SheetView({ id }: { id: string }) {
  const spec = sheet(id === "cabletemp" ? "loss" : id)
  if (id === "cabletemp") {
    return <GenericForm sheetId="cabletemp" initial={{ ic: "", iz: "", tmax: "70", tamb: "30" }} fields={[num("ic", "Ic", "A"), num("iz", "Iz", "A"), num("tmax", "θmax", "°C"), num("tamb", "θamb", "°C")]} run={cableTemp} />
  }
  if (!spec) return null
  return (
    <GenericForm
      sheetId={sheetBook(id) ? id : undefined}
      initial={spec.initial}
      fields={spec.fields}
      formulaOf={spec.formulaOf}
      run={(values, chosen) => chosenEval(id, values, chosen, formulaOfSheet) ?? spec.run(values)}
    />
  )
}

export function AwgTable() {
  const { t } = useLang()
  return (
    <ul className="notes">
      {AWG.map((row) => (
        <li key={row.label}>
          AWG {row.label}: {row.mm2.toLocaleString("es-ES")} mm²
        </li>
      ))}
      <li>{t("Secciones AWG ya cargadas en esta app.")}</li>
    </ul>
  )
}
