import { useState } from "react"
import {
  coordinateCable,
  IEC_METHODS,
  insulatedCapacity,
  mineralCapacity,
  sizeCable,
  type MethodId,
  type SystemId,
} from "../calc/iec60364"
import { coordinateCei, insulatedCei, mineralCei } from "../calc/cei"
import {
  currentFromFormula,
  formulaReady,
  type CurrentInputs,
  maxLengthDrop,
  maxLengthIsc,
  voltageDrop,
  type FaultKind,
} from "../calc/linecalcs"
import {
  bareCec,
  bareNec,
  coordinateRaceway,
  insulatedNa,
  sizeIdFromMm2,
  sizeRaceway,
  type NaCode,
  type NaSystem,
} from "../calc/northAmerica"
import { invalid, missing, type Outcome } from "../calc/outcome"
import { parseFactor, parseNum } from "../calc/parse"
import { useLang } from "../i18n/Lang"
import { applyUnits } from "../calc/fieldUnits"
import { formulaOf, formulasOf } from "../data/currentFormulas"
import { formulasOfSheet } from "../data/sheetFormulas"
import { evalFormula, formulaReady as sheetFormulaReady } from "../calc/sheetEval"
import { withComplexVoltage } from "../calc/voltageWave"
import { withComplexPower } from "../calc/powerWave"
import { CodeTabs, GenericForm, type Bag, type Spec } from "./controls"
import { CurrentFormulaSheet } from "./CurrentFormulaSheet"
import { NumberField, SegmentField } from "./Fields"
import { OutcomeBody } from "./ResultPanel"

function TypesHint() {
  const { t } = useLang()
  return <p className="hint">{t("Tipos: TW, UF")}</p>
}

const SYSTEM: Spec = {
  kind: "seg",
  id: "system",
  label: "Tipo de corriente",
  options: [
    { value: "dc", label: "Continua" },
    { value: "1", label: "Alterna monofásica" },
    { value: "2", label: "Alterna bifásica" },
    { value: "3", label: "Alterna trifásica" },
  ],
}

const COS: Spec = { kind: "num", id: "cos", label: "Factor de potencia", pf: true, placeholder: "0,9", when: (v) => v.system !== "dc" }

function systemOf(value: string): SystemId {
  return value === "3" || value === "2" || value === "dc" ? value : "1"
}

function cosOf(v: Bag): number | null {
  if (v.system === "dc") return 1
  return parseFactor(v.cos)
}

function miss(formula: string): Outcome {
  return missing("Faltan datos.", formula)
}

function runSize(v: Bag): Outcome {
  const voltage = parseNum(v.u)
  const power = parseNum(v.p)
  const cos = cosOf(v)
  const length = parseNum(v.l)
  const drop = parseNum(v.drop)
  const ambient = parseNum(v.ambient)
  const circuits = parseNum(v.circuits)
  const max = parseNum(v.max)
  if (voltage == null || power == null || cos == null || length == null || drop == null || ambient == null || circuits == null || max == null) {
    return miss("Ib y ΔU")
  }
  return sizeCable({
    system: systemOf(v.system),
    voltage,
    powerW: power,
    cosPhi: cos,
    lengthM: length,
    dropLimitV: v.dunit === "V" ? drop : (voltage * drop) / 100,
    method: (v.method || "A1") as MethodId,
    ambientC: ambient,
    metal: v.metal === "al" ? "al" : "cu",
    insulation: v.insul === "xlpe" ? "xlpe" : "pvc",
    circuits,
    maxSection: max,
    parallelSameConduit: v.same !== "0",
    allowSmall: v.small === "1",
  })
}

function naSystem(value: string): NaSystem {
  return value === "3" || value === "2" || value === "dc" ? value : "1"
}

function naSizeId(v: Bag): string | null {
  const unit = v.section__u ?? "awg"
  if (unit === "awg" || unit === "AWG") return (v.section ?? "").trim()
  const mm2 = parseNum(v.section)
  if (mm2 == null) return null
  return sizeIdFromMm2(mm2)
}

function wattsOrZero(raw: string | undefined): number | null {
  if (raw == null || raw.trim() === "") return 0
  return parseNum(raw)
}

function runNaSize(code: NaCode, v: Bag, withLength: boolean): Outcome {
  const voltage = parseNum(v.u)
  const continuousW = wattsOrZero(v.cont)
  const noncontinuousW = wattsOrZero(v.non)
  const cos = v.system === "dc" ? 1 : parseFactor(v.cos)
  const length = withLength ? parseNum(v.l) : null
  const drop = withLength ? parseNum(v.drop) : null
  const max = parseNum(v.max)
  if (voltage == null || continuousW == null || noncontinuousW == null || cos == null || max == null) return miss("Iz")
  if (withLength && (length == null || drop == null)) return miss("Iz")
  return sizeRaceway({
    code,
    system: naSystem(v.system),
    voltage,
    continuousW,
    noncontinuousW,
    cosPhi: cos,
    lengthM: length,
    dropPct: drop,
    ambient: v.ambient,
    count: v.count,
    maxKcmil: max,
    sameConduit: v.same !== "0",
    rating: "80",
    pickDevice: false,
  })
}

function runNaCoord(code: NaCode, v: Bag): Outcome {
  const voltage = parseNum(v.u)
  const continuousW = wattsOrZero(v.cont)
  const noncontinuousW = wattsOrZero(v.non)
  const cos = v.system === "dc" ? 1 : parseFactor(v.cos)
  const max = parseNum(v.max)
  const length = parseNum(v.l)
  const drop = parseNum(v.drop)
  if (voltage == null || continuousW == null || noncontinuousW == null || cos == null || max == null || length == null || drop == null) {
    return miss("coordinación")
  }
  return coordinateRaceway({
    code,
    system: naSystem(v.system),
    voltage,
    continuousW,
    noncontinuousW,
    cosPhi: cos,
    lengthM: length,
    dropPct: drop,
    ambient: v.ambient,
    count: v.count,
    maxKcmil: max,
    sameConduit: v.same !== "0",
    rating: v.rating === "100" ? "100" : "80",
    pickDevice: true,
  })
}

function runNaInsulated(code: NaCode, v: Bag): Outcome {
  const parallel = parseNum(v.parallel)
  if (parallel == null) return miss("Iz")
  const sizeId = naSizeId(v)
  if (!sizeId) return invalid("Ese calibre no coincide con una fila citada de la tabla. No se inventa la ampacidad.", "Iz")
  return insulatedNa({
    code,
    sizeId,
    ambient: v.ambient,
    count: v.count,
    parallel,
    reduceParallels: v.reduce !== "0",
  })
}

function runCeiInsulated(v: Bag): Outcome {
  const section = parseNum(v.section)
  const ambient = parseNum(v.ambient)
  const parallel = parseNum(v.parallel)
  const circuits = parseNum(v.circuits)
  if (section == null || ambient == null || parallel == null || circuits == null) return miss("Iz")
  return insulatedCei({
    method: v.method,
    metal: v.metal,
    insulation: v.insul,
    section,
    ambientC: ambient,
    loaded: v.loaded === "3" ? 3 : 2,
    parallel,
    circuits,
    reduceParallels: v.reduce !== "0",
  })
}

function runCeiMineral(v: Bag): Outcome {
  const section = parseNum(v.section)
  const ambient = parseNum(v.ambient)
  const parallel = parseNum(v.parallel)
  const circuits = parseNum(v.circuits)
  if (section == null || ambient == null || parallel == null || circuits == null) return miss("Iz mineral")
  return mineralCei({
    method: v.method,
    kind: v.kind,
    series: v.series,
    section,
    loaded: v.loaded,
    ambientC: ambient,
    parallel,
    circuits,
  })
}

function runCeiCoord(v: Bag): Outcome {
  const voltage = parseNum(v.u)
  const power = parseNum(v.p)
  const cos = cosOf(v)
  const length = parseNum(v.l)
  const drop = parseNum(v.drop)
  const ambient = parseNum(v.ambient)
  const circuits = parseNum(v.circuits)
  const max = parseNum(v.max)
  const increase = parseNum(v.increase)
  if (voltage == null || power == null || cos == null || length == null || drop == null || ambient == null || circuits == null || max == null || increase == null) {
    return miss("coordinación")
  }
  return coordinateCei({
    system: systemOf(v.system),
    voltage,
    powerW: power,
    cosPhi: cos,
    lengthM: length,
    dropPct: drop,
    method: v.method,
    ambientC: ambient,
    metal: v.metal,
    insulation: v.insul,
    circuits,
    maxSection: max,
    sameConduit: v.same !== "0",
    increasePct: increase,
    device: v.device === "fuse" ? "fuse" : "mcb",
  })
}

function runCoord(v: Bag): Outcome {
  const sized = runSize(v)
  if (sized.status !== "ok" && sized.lines.length === 0 && sized.message.startsWith("Faltan")) return sized
  const increase = parseNum(v.increase)
  if (increase == null) return miss("coordinación")
  const voltage = parseNum(v.u)
  const power = parseNum(v.p)
  const cos = cosOf(v)
  const length = parseNum(v.l)
  const drop = parseNum(v.drop)
  const ambient = parseNum(v.ambient)
  const circuits = parseNum(v.circuits)
  const max = parseNum(v.max)
  if (voltage == null || power == null || cos == null || length == null || drop == null || ambient == null || circuits == null || max == null) {
    return miss("coordinación")
  }
  return coordinateCable({
    system: systemOf(v.system),
    voltage,
    powerW: power,
    cosPhi: cos,
    lengthM: length,
    dropLimitV: v.dunit === "V" ? drop : (voltage * drop) / 100,
    method: (v.method || "A1") as MethodId,
    ambientC: ambient,
    metal: v.metal === "al" ? "al" : "cu",
    insulation: v.insul === "xlpe" ? "xlpe" : "pvc",
    circuits,
    maxSection: max,
    parallelSameConduit: v.same !== "0",
    allowSmall: false,
    loadIncreasePct: increase,
    device: v.device === "fuse" ? "fuse" : "mcb",
  })
}

const sizeFields = (methodLabel: string, methods: { value: string; label: string }[]): Spec[] => [
  SYSTEM,
  { kind: "num", id: "u", label: "Tensión", unit: "V", placeholder: "230" },
  { kind: "num", id: "p", label: "Carga", unit: "W", power: "any", placeholder: "3000" },
  COS,
  { kind: "num", id: "l", label: "Longitud de la línea", unit: "m", placeholder: "20" },
  { kind: "num", id: "drop", label: "Máxima caída de tensión", placeholder: "4" },
  {
    kind: "seg",
    id: "dunit",
    label: "Unidad de la caída",
    options: [
      { value: "%", label: "%" },
      { value: "V", label: "V" },
    ],
  },
  { kind: "sel", id: "method", label: methodLabel, options: methods },
  { kind: "num", id: "ambient", label: "Temperatura ambiente", unit: "°C", placeholder: "30" },
  {
    kind: "seg",
    id: "metal",
    label: "Conductor",
    options: [
      { value: "cu", label: "Cobre" },
      { value: "al", label: "Aluminio" },
    ],
  },
  {
    kind: "seg",
    id: "insul",
    label: "Aislamiento",
    options: [
      { value: "pvc", label: "PVC" },
      { value: "xlpe", label: "XLPE" },
    ],
  },
  { kind: "num", id: "circuits", label: "Circuitos en el mismo conducto", placeholder: "1" },
  { kind: "num", id: "max", label: "Tamaño máximo de cable permitido", unit: "mm²", placeholder: "1000" },
  { kind: "switch", id: "same", label: "Todos los cables paralelos en un solo conducto" },
  { kind: "switch", id: "small", label: "Permitir calibres inferiores a 1,5 mm²" },
]

const iecSizeInitial: Bag = {
  system: "1",
  u: "",
  p: "",
  punit: "W",
  cos: "0,9",
  l: "",
  drop: "4",
  dunit: "%",
  method: "A1",
  ambient: "30",
  metal: "cu",
  insul: "pvc",
  circuits: "1",
  max: "1000",
  same: "1",
  small: "0",
}

export function SizingScreen() {
  const [code, setCode] = useState<"iec" | "nec" | "cec">("iec")
  return (
    <>
      <CodeTabs
        value={code}
        onChange={setCode}
        options={[
          { id: "iec", label: "IEC" },
          { id: "nec", label: "NEC" },
          { id: "cec", label: "CEC" },
        ]}
      />
      {code === "iec" ? (
        <GenericForm sheetId="sizing" formulaStart={code} initial={iecSizeInitial} fields={sizeFields("Tipo de instalación", IEC_METHODS.map((item) => ({ value: item.id, label: item.label })))} run={runSize} />
      ) : null}
      {code === "nec" ? (
        <GenericForm sheetId="sizing" formulaStart={code}
          run={(v) => runNaSize("nec", v, true)}
          initial={{ system: "1", u: "", cont: "", non: "", cos: "0,9", l: "", drop: "4", install: "race", ambient: "26-30", metal: "cu", temp: "60", count: "lt4", max: "2000", same: "1" }}
          fields={[
            SYSTEM,
            { kind: "num", id: "u", label: "Tensión", unit: "V", placeholder: "230" },
            { kind: "num", id: "cont", label: "Carga continua", unit: "W", placeholder: "0" },
            { kind: "num", id: "non", label: "Carga no continua", unit: "W", placeholder: "0" },
            COS,
            { kind: "num", id: "l", label: "Longitud", unit: "m", placeholder: "20" },
            { kind: "num", id: "drop", label: "Máxima caída de tensión", unit: "%", placeholder: "4" },
            { kind: "sel", id: "install", label: "Tipo de instalación", options: [{ value: "race", label: "En canaleta, en conducto o enterrado" }] },
            { kind: "sel", id: "ambient", label: "Temperatura ambiente", options: [{ value: "26-30", label: "26–30 °C | 78–86 °F" }, { value: "36-40", label: "36–40 °C | 96–104 °F" }] },
            { kind: "sel", id: "metal", label: "Conductor", options: [{ value: "cu", label: "Cobre" }] },
            { kind: "sel", id: "temp", label: "Temperatura nominal del conductor", options: [{ value: "60", label: "60 °C | 140 °F" }] },
            { kind: "sel", id: "count", label: "Número total de conductores", options: [{ value: "lt4", label: "< 4" }, { value: "4-6", label: "4–6" }] },
            { kind: "num", id: "max", label: "Tamaño máximo", unit: "kcmil", placeholder: "2000" },
            { kind: "switch", id: "same", label: "Todos los cables paralelos en un solo conducto" },
          ]}
          extra={() => <TypesHint />}
        />
      ) : null}
      {code === "cec" ? (
        <GenericForm sheetId="sizing" formulaStart={code}
          run={(v) => runNaSize("cec", v, true)}
          initial={{ system: "1", u: "", cont: "", non: "", cos: "0,9", l: "", drop: "4", install: "race", ambient: "26-30", metal: "cu", temp: "60", count: "1-3", max: "2000", same: "1" }}
          fields={[
            SYSTEM,
            { kind: "num", id: "u", label: "Tensión", unit: "V", placeholder: "230" },
            { kind: "num", id: "cont", label: "Carga continua", unit: "W", placeholder: "0" },
            { kind: "num", id: "non", label: "Carga no continua", unit: "W", placeholder: "0" },
            COS,
            { kind: "num", id: "l", label: "Longitud", unit: "m", placeholder: "20" },
            { kind: "num", id: "drop", label: "Máxima caída de tensión", unit: "%", placeholder: "4" },
            { kind: "sel", id: "install", label: "Tipo de instalación", options: [{ value: "race", label: "En canaleta o en conducto" }] },
            { kind: "sel", id: "ambient", label: "Temperatura ambiente", options: [{ value: "26-30", label: "26–30 °C | 78–86 °F" }] },
            { kind: "sel", id: "metal", label: "Conductor", options: [{ value: "cu", label: "Cobre" }] },
            { kind: "sel", id: "temp", label: "Temperatura nominal del conductor", options: [{ value: "60", label: "60 °C | 140 °F" }] },
            { kind: "sel", id: "count", label: "Número de conductores", options: [{ value: "1-3", label: "1–3" }, { value: "4-6", label: "4–6" }] },
            { kind: "num", id: "max", label: "Tamaño máximo", unit: "kcmil", placeholder: "2000" },
            { kind: "switch", id: "same", label: "Todos los cables paralelos en un solo conducto" },
          ]}
          extra={() => <TypesHint />}
        />
      ) : null}
    </>
  )
}

const coordBase: Spec[] = [
  SYSTEM,
  { kind: "num", id: "u", label: "Tensión", unit: "V", placeholder: "230" },
  { kind: "num", id: "p", label: "Carga", unit: "W", placeholder: "3000" },
  COS,
  { kind: "num", id: "l", label: "Longitud", unit: "m", placeholder: "20" },
  { kind: "sel", id: "method", label: "Tipo de instalación", options: IEC_METHODS.map((item) => ({ value: item.id, label: item.label })) },
  { kind: "num", id: "ambient", label: "Temperatura ambiente", unit: "°C", placeholder: "30" },
  { kind: "seg", id: "metal", label: "Conductor", options: [{ value: "cu", label: "Cobre" }, { value: "al", label: "Aluminio" }] },
  { kind: "seg", id: "insul", label: "Aislamiento", options: [{ value: "pvc", label: "PVC" }, { value: "xlpe", label: "XLPE" }] },
  { kind: "num", id: "circuits", label: "Circuitos en el mismo conducto", placeholder: "1" },
  { kind: "num", id: "drop", label: "Máxima caída de tensión", unit: "%", placeholder: "4" },
  { kind: "num", id: "increase", label: "Aumento de carga", unit: "%", placeholder: "0" },
  { kind: "seg", id: "device", label: "Dispositivo de protección", options: [{ value: "mcb", label: "Interruptor termomagnético" }, { value: "fuse", label: "Fusible" }] },
  { kind: "num", id: "max", label: "Tamaño máximo", unit: "mm²", placeholder: "1000" },
  { kind: "switch", id: "same", label: "Todos los cables paralelos en un solo conducto" },
]

const coordInitial: Bag = {
  system: "1",
  u: "",
  p: "",
  punit: "W",
  cos: "0,9",
  l: "",
  method: "A1",
  ambient: "30",
  metal: "cu",
  insul: "pvc",
  circuits: "1",
  drop: "4",
  dunit: "%",
  increase: "0",
  device: "mcb",
  max: "1000",
  same: "1",
}

export function CoordScreen() {
  const [code, setCode] = useState<"iec" | "cei" | "nec" | "cec">("iec")
  return (
    <>
      <CodeTabs
        value={code}
        onChange={setCode}
        options={[
          { id: "iec", label: "IEC" },
          { id: "cei", label: "CEI" },
          { id: "nec", label: "NEC" },
          { id: "cec", label: "CEC" },
        ]}
      />
      {code === "iec" ? <GenericForm sheetId="coord" formulaStart={code} initial={coordInitial} fields={coordBase} run={runCoord} /> : null}
      {code === "cei" ? (
        <GenericForm sheetId="coord" formulaStart={code}
          run={runCeiCoord}
          initial={{ ...coordInitial, method: "1", max: "240" }}
          fields={coordBase.map((field) =>
            field.id === "method"
              ? { ...field, options: [{ value: "1", label: "1 Unipolar" }] }
              : field.id === "max"
                ? { ...field, placeholder: "240" }
                : field,
          )}
        />
      ) : null}
      {code === "nec" ? (
        <GenericForm sheetId="coord" formulaStart={code}
          run={(v) => runNaCoord("nec", v)}
          initial={{ system: "1", u: "", cont: "", non: "", cos: "0,9", l: "", install: "race", ambient: "26-30", metal: "cu", temp: "60", count: "lt4", drop: "4", device: "mcb", rating: "80", max: "2000", same: "1" }}
          fields={[
            SYSTEM,
            { kind: "num", id: "u", label: "Tensión", unit: "V", placeholder: "230" },
            { kind: "num", id: "cont", label: "Carga continua", unit: "W", placeholder: "0" },
            { kind: "num", id: "non", label: "Carga no continua", unit: "W", placeholder: "0" },
            COS,
            { kind: "num", id: "l", label: "Longitud", unit: "m", placeholder: "20" },
            { kind: "sel", id: "install", label: "Tipo de instalación", options: [{ value: "race", label: "En canaleta, en conducto o enterrado" }] },
            { kind: "sel", id: "ambient", label: "Temperatura ambiente", options: [{ value: "26-30", label: "26–30 °C | 78–86 °F" }, { value: "36-40", label: "36–40 °C | 96–104 °F" }] },
            { kind: "sel", id: "metal", label: "Conductor", options: [{ value: "cu", label: "Cobre" }] },
            { kind: "sel", id: "temp", label: "Temperatura nominal del conductor", options: [{ value: "60", label: "60 °C | 140 °F" }] },
            { kind: "sel", id: "count", label: "Número total de conductores", options: [{ value: "lt4", label: "< 4" }, { value: "4-6", label: "4–6" }] },
            { kind: "num", id: "drop", label: "Máxima caída de tensión", unit: "%", placeholder: "4" },
            { kind: "sel", id: "device", label: "Dispositivo de protección", options: [{ value: "mcb", label: "Interruptor termomagnético" }] },
            { kind: "seg", id: "rating", label: "Corriente nominal", options: [{ value: "80", label: "Al 80% de la corriente nominal" }, { value: "100", label: "Al 100% de la corriente nominal" }] },
            { kind: "num", id: "max", label: "Tamaño máximo", unit: "kcmil", placeholder: "2000" },
            { kind: "switch", id: "same", label: "Todos los cables paralelos en un solo conducto" },
          ]}
          extra={() => <TypesHint />}
        />
      ) : null}
      {code === "cec" ? (
        <GenericForm sheetId="coord" formulaStart={code}
          run={(v) => runNaCoord("cec", v)}
          initial={{ system: "1", u: "", cont: "", non: "", cos: "0,9", l: "", install: "race", ambient: "26-30", metal: "cu", temp: "60", count: "1-3", drop: "4", device: "mcb", rating: "80", max: "2000", same: "1" }}
          fields={[
            SYSTEM,
            { kind: "num", id: "u", label: "Tensión", unit: "V", placeholder: "230" },
            { kind: "num", id: "cont", label: "Carga continua", unit: "W", placeholder: "0" },
            { kind: "num", id: "non", label: "Carga no continua", unit: "W", placeholder: "0" },
            COS,
            { kind: "num", id: "l", label: "Longitud", unit: "m", placeholder: "20" },
            { kind: "sel", id: "install", label: "Tipo de instalación", options: [{ value: "race", label: "En canaleta o en conducto" }] },
            { kind: "sel", id: "ambient", label: "Temperatura ambiente", options: [{ value: "26-30", label: "26–30 °C | 78–86 °F" }] },
            { kind: "sel", id: "metal", label: "Conductor", options: [{ value: "cu", label: "Cobre" }] },
            { kind: "sel", id: "temp", label: "Temperatura nominal del conductor", options: [{ value: "60", label: "60 °C | 140 °F" }] },
            { kind: "sel", id: "count", label: "Número de conductores", options: [{ value: "1-3", label: "1–3" }, { value: "4-6", label: "4–6" }] },
            { kind: "num", id: "drop", label: "Máxima caída de tensión", unit: "%", placeholder: "4" },
            { kind: "sel", id: "device", label: "Dispositivo de protección", options: [{ value: "mcb", label: "Interruptor termomagnético" }] },
            { kind: "seg", id: "rating", label: "Corriente nominal", options: [{ value: "80", label: "Al 80% de la corriente nominal" }, { value: "100", label: "Al 100% de la corriente nominal" }] },
            { kind: "num", id: "max", label: "Tamaño máximo", unit: "kcmil", placeholder: "2000" },
            { kind: "switch", id: "same", label: "Todos los cables paralelos en un solo conducto" },
          ]}
          extra={() => <TypesHint />}
        />
      ) : null}
    </>
  )
}

function runInsulated(v: Bag): Outcome {
  const section = parseNum(v.section)
  const ambient = parseNum(v.ambient)
  const parallel = parseNum(v.parallel)
  const circuits = parseNum(v.circuits)
  if (section == null || ambient == null || parallel == null || circuits == null) return miss("Iz")
  return insulatedCapacity({
    method: (v.method || "A1") as MethodId,
    metal: v.metal === "al" ? "al" : "cu",
    insulation: v.insul === "xlpe" ? "xlpe" : "pvc",
    section,
    ambientC: ambient,
    loaded: v.loaded === "3" ? 3 : 2,
    parallel,
    circuits,
    reduceParallels: v.reduce !== "0",
  })
}

export function InsulatedScreen() {
  const [code, setCode] = useState<"iec" | "cei" | "nec" | "cec">("iec")
  return (
    <>
      <CodeTabs value={code} onChange={setCode} options={[{ id: "iec", label: "IEC" }, { id: "cei", label: "CEI" }, { id: "nec", label: "NEC" }, { id: "cec", label: "CEC" }]} />
      {code === "iec" ? (
        <GenericForm sheetId="insulated" formulaStart={code}
          initial={{ method: "A1", metal: "cu", insul: "pvc", section: "0.5", ambient: "30", loaded: "2", parallel: "1", circuits: "1", reduce: "1" }}
          run={runInsulated}
          fields={[
            { kind: "sel", id: "method", label: "Tipo de instalación", options: IEC_METHODS.map((item) => ({ value: item.id, label: item.label })) },
            { kind: "seg", id: "metal", label: "Conductor", options: [{ value: "cu", label: "Cobre" }, { value: "al", label: "Aluminio" }] },
            { kind: "seg", id: "insul", label: "Aislamiento", options: [{ value: "pvc", label: "PVC" }, { value: "xlpe", label: "XLPE" }] },
            { kind: "num", id: "section", label: "Calibre", unit: "mm²", placeholder: "1,5" },
            { kind: "num", id: "ambient", label: "Temperatura ambiente", unit: "°C", placeholder: "30" },
            { kind: "seg", id: "loaded", label: "Conductores cargados", options: [{ value: "2", label: "2" }, { value: "3", label: "3" }] },
            { kind: "num", id: "parallel", label: "Fase en paralelo", placeholder: "1" },
            { kind: "num", id: "circuits", label: "Circuitos en el mismo conducto", placeholder: "1" },
            { kind: "switch", id: "reduce", label: "Factor de reducción para cables paralelos" },
          ]}
        />
      ) : null}
      {code === "cei" ? (
        <GenericForm sheetId="insulated" formulaStart={code}
          run={runCeiInsulated}
          initial={{ method: "1", metal: "cu", insul: "pvc", section: "1.5", ambient: "30", loaded: "2", parallel: "1", circuits: "1", reduce: "1" }}
          fields={[
            { kind: "sel", id: "method", label: "Tipo de instalación", options: [{ value: "1", label: "1 Unipolar" }] },
            { kind: "sel", id: "metal", label: "Conductor", options: [{ value: "cu", label: "Cobre" }] },
            { kind: "sel", id: "insul", label: "Aislamiento", options: [{ value: "pvc", label: "PVC" }] },
            { kind: "num", id: "section", label: "Calibre", unit: "mm²", placeholder: "1,5" },
            { kind: "num", id: "ambient", label: "Temperatura ambiente", unit: "°C", placeholder: "30" },
            { kind: "sel", id: "loaded", label: "Conductores cargados", options: [{ value: "2", label: "2" }, { value: "3", label: "3" }] },
            { kind: "num", id: "parallel", label: "Fase en paralelo", placeholder: "1" },
            { kind: "num", id: "circuits", label: "Circuitos en el mismo conducto", placeholder: "1" },
            { kind: "switch", id: "reduce", label: "Factor de reducción para cables paralelos" },
          ]}
        />
      ) : null}
      {code === "nec" ? (
        <GenericForm sheetId="insulated" formulaStart={code}
          run={(v) => runNaInsulated("nec", v)}
          initial={{ install: "race", section: "14", temp: "60", metal: "cu", ambient: "26-30", count: "lt4", parallel: "1", reduce: "1" }}
          fields={[
            { kind: "sel", id: "install", label: "Tipo de instalación", options: [{ value: "race", label: "En canaleta, en conducto o enterrado" }] },
            { kind: "num", id: "section", label: "Calibre", unit: "awg", placeholder: "14" },
            { kind: "sel", id: "temp", label: "Temperatura nominal", options: [{ value: "60", label: "60 °C | 140 °F" }] },
            { kind: "sel", id: "metal", label: "Conductor", options: [{ value: "cu", label: "Cobre" }] },
            { kind: "sel", id: "ambient", label: "Temperatura ambiente", options: [{ value: "26-30", label: "26–30 °C | 78–86 °F" }] },
            { kind: "sel", id: "count", label: "Conductores totales", options: [{ value: "lt4", label: "< 4" }] },
            { kind: "num", id: "parallel", label: "Paralelos", placeholder: "1" },
            { kind: "switch", id: "reduce", label: "Factor de reducción para cables paralelos" },
          ]}
          extra={() => <TypesHint />}
        />
      ) : null}
      {code === "cec" ? (
        <GenericForm sheetId="insulated" formulaStart={code}
          run={(v) => runNaInsulated("cec", v)}
          initial={{ install: "race", section: "14", temp: "60", metal: "cu", ambient: "26-30", count: "1-3", parallel: "1", reduce: "1" }}
          fields={[
            { kind: "sel", id: "install", label: "Tipo de instalación", options: [{ value: "race", label: "En canaleta o en conducto" }] },
            { kind: "num", id: "section", label: "Calibre", unit: "awg", placeholder: "14" },
            { kind: "sel", id: "temp", label: "Temperatura nominal", options: [{ value: "60", label: "60 °C | 140 °F" }] },
            { kind: "sel", id: "metal", label: "Conductor", options: [{ value: "cu", label: "Cobre" }] },
            { kind: "sel", id: "ambient", label: "Temperatura ambiente", options: [{ value: "26-30", label: "26–30 °C | 78–86 °F" }] },
            { kind: "sel", id: "count", label: "Número de conductores", options: [{ value: "1-3", label: "1–3" }] },
            { kind: "num", id: "parallel", label: "Paralelos", placeholder: "1" },
            { kind: "switch", id: "reduce", label: "Factor de reducción para cables paralelos" },
          ]}
          extra={() => <TypesHint />}
        />
      ) : null}
    </>
  )
}

function runMineral(v: Bag): Outcome {
  const section = parseNum(v.section)
  const ambient = parseNum(v.ambient)
  const parallel = parseNum(v.parallel)
  const circuits = parseNum(v.circuits)
  if (section == null || ambient == null || parallel == null || circuits == null) return miss("Iz mineral")
  const kind = v.kind === "bare-touch" || v.kind === "bare-free" ? v.kind : "pvc"
  const formation = v.formation === "trefoil" || v.formation === "flat" ? v.formation : "2"
  return mineralCapacity({
    method: v.method === "EF" ? "EF" : "C",
    kind,
    series: v.series === "500" ? 500 : 750,
    formation,
    section,
    ambientC: ambient,
    parallel,
    circuits,
  })
}

export function MineralScreen() {
  const [code, setCode] = useState<"iec" | "cei" | "nec" | "cec">("iec")
  return (
    <>
      <CodeTabs value={code} onChange={setCode} options={[{ id: "iec", label: "IEC" }, { id: "cei", label: "CEI" }, { id: "nec", label: "NEC" }, { id: "cec", label: "CEC" }]} />
      {code === "iec" ? (
        <GenericForm sheetId="mineral" formulaStart={code}
          initial={{ method: "C", metal: "cu", kind: "pvc", series: "750", section: "1.5", formation: "2", parallel: "1", ambient: "30", circuits: "1" }}
          run={runMineral}
          fields={[
            { kind: "sel", id: "method", label: "Tipo de instalación", options: [{ value: "C", label: "1 - C" }, { value: "EF", label: "E/F al aire" }] },
            { kind: "sel", id: "metal", label: "Conductor", options: [{ value: "cu", label: "Cobre" }] },
            { kind: "sel", id: "kind", label: "Tipo", options: [{ value: "pvc", label: "Revestido de PVC" }, { value: "bare-touch", label: "Desnudo expuesto al tacto" }, { value: "bare-free", label: "Desnudo no expuesto al tacto" }] },
            { kind: "sel", id: "series", label: "Serie", options: [{ value: "750", label: "Trabajo pesado (hasta 750 V)" }, { value: "500", label: "500 V" }] },
            { kind: "num", id: "section", label: "Calibre", unit: "mm²", placeholder: "1,5" },
            { kind: "sel", id: "formation", label: "Conductores cargados", options: [{ value: "2", label: "2" }, { value: "trefoil", label: "3 en trébol" }, { value: "flat", label: "3 en plano" }] },
            { kind: "num", id: "parallel", label: "Paralelos", placeholder: "1" },
            { kind: "num", id: "ambient", label: "Temperatura ambiente", unit: "°C", placeholder: "30" },
            { kind: "num", id: "circuits", label: "Circuitos", placeholder: "1" },
          ]}
        />
      ) : null}
      {code === "cei" ? (
        <GenericForm sheetId="mineral" formulaStart={code}
          run={runCeiMineral}
          initial={{ method: "11", kind: "pvc", series: "750", section: "1.5", loaded: "2", parallel: "1", ambient: "30", circuits: "1" }}
          fields={[
            { kind: "sel", id: "method", label: "Tipo de instalación", options: [{ value: "11", label: "11 Unipolar" }] },
            { kind: "sel", id: "kind", label: "Tipo", options: [{ value: "pvc", label: "Revestido de PVC" }] },
            { kind: "sel", id: "series", label: "Serie", options: [{ value: "750", label: "Trabajo pesado (hasta 750 V)" }] },
            { kind: "num", id: "section", label: "Calibre", unit: "mm²", placeholder: "1,5" },
            { kind: "sel", id: "loaded", label: "Conductores cargados", options: [{ value: "2", label: "2" }] },
            { kind: "num", id: "parallel", label: "Paralelos", placeholder: "1" },
            { kind: "num", id: "ambient", label: "Temperatura ambiente", unit: "°C", placeholder: "30" },
            { kind: "num", id: "circuits", label: "Circuitos", placeholder: "1" },
          ]}
        />
      ) : null}
      {code === "nec" ? (
        <GenericForm sheetId="mineral" formulaStart={code}
          run={(v) => {
            const parallel = parseNum(v.parallel)
            if (parallel == null) return miss("Iz")
            const sizeId = naSizeId(v)
            if (!sizeId) return invalid("Ese calibre no coincide con una fila citada de la tabla. No se inventa la ampacidad.", "Iz")
            return bareNec({ sizeId, ambient: v.ambient, parallel })
          }}
          initial={{ install: "air", metal: "cu", kind: "bare", section: "8", parallel: "1", ambient: "36-40", count: "lt4" }}
          fields={[
            { kind: "sel", id: "install", label: "Tipo de instalación", options: [{ value: "air", label: "Al aire libre" }] },
            { kind: "sel", id: "metal", label: "Conductor", options: [{ value: "cu", label: "Cobre" }] },
            { kind: "sel", id: "kind", label: "Tipo", options: [{ value: "bare", label: "Desnudo" }] },
            { kind: "num", id: "section", label: "Calibre", unit: "awg", placeholder: "14" },
            { kind: "num", id: "parallel", label: "Paralelos", placeholder: "1" },
            { kind: "sel", id: "ambient", label: "Temperatura ambiente", options: [{ value: "36-40", label: "36–40 °C" }, { value: "26-30", label: "26–30 °C" }] },
            { kind: "sel", id: "count", label: "Conductores totales", options: [{ value: "lt4", label: "< 4" }] },
          ]}
        />
      ) : null}
      {code === "cec" ? (
        <GenericForm sheetId="mineral" formulaStart={code}
          run={() => bareCec()}
          initial={{ install: "air", kind: "bare", metal: "cu", section: "8", parallel: "1", ambient: "40" }}
          fields={[
            { kind: "sel", id: "install", label: "Tipo de instalación", options: [{ value: "air", label: "Al aire libre" }] },
            { kind: "sel", id: "kind", label: "Tipo", options: [{ value: "bare", label: "Desnudo" }] },
            { kind: "sel", id: "metal", label: "Conductor", options: [{ value: "cu", label: "Cobre" }] },
            { kind: "num", id: "section", label: "Calibre", unit: "awg", placeholder: "14" },
            { kind: "num", id: "parallel", label: "Paralelos", placeholder: "1" },
            { kind: "num", id: "ambient", label: "Temperatura ambiente", unit: "°C", placeholder: "40" },
          ]}
        />
      ) : null}
    </>
  )
}

function runDrop(v: Bag): Outcome {
  const voltage = parseNum(v.u)
  const power = parseNum(v.p)
  const cos = cosOf(v)
  const section = parseNum(v.section)
  const parallel = parseNum(v.parallel)
  const length = parseNum(v.l)
  const temp = parseNum(v.temp)
  if (voltage == null || power == null || cos == null || section == null || parallel == null || length == null || temp == null) return miss("caída")
  return voltageDrop({
    system: systemOf(v.system),
    voltage,
    powerW: power,
    cosPhi: cos,
    section,
    parallel,
    lengthM: length,
    metal: v.metal === "al" ? "al" : "cu",
    tempC: temp,
  })
}

export function DropScreen() {
  return (
    <>
    <GenericForm sheetId="drop"
      initial={{ system: "1", u: "", p: "", cos: "0,9", section: "0.5", parallel: "1", l: "", metal: "cu", cable: "uni", temp: "70" }}
      run={runDrop}
      fields={[
        SYSTEM,
        { kind: "num", id: "u", label: "Tensión", unit: "V", placeholder: "230" },
        { kind: "num", id: "p", label: "Carga", unit: "W", placeholder: "3000" },
        COS,
        { kind: "num", id: "section", label: "Calibre", unit: "mm²", placeholder: "1,5" },
        { kind: "num", id: "parallel", label: "Conductores de fase en paralelo", placeholder: "1" },
        { kind: "num", id: "l", label: "Longitud", unit: "m", placeholder: "30" },
        { kind: "seg", id: "metal", label: "Conductor", options: [{ value: "cu", label: "Cobre" }, { value: "al", label: "Aluminio" }] },
        { kind: "sel", id: "cable", label: "Tipo de cable", options: [{ value: "uni", label: "Unipolar" }, { value: "multi", label: "Multipolar" }] },
        { kind: "num", id: "temp", label: "Temperatura de funcionamiento", unit: "°C", placeholder: "70" },
      ]}
    />
    </>
  )
}

const CURRENT_FIELDS: Spec[] = [
  SYSTEM,
  { kind: "num", id: "u", label: "Tensión", unit: "V", placeholder: "230" },
  { kind: "num", id: "p", label: "Potencia", unit: "W", placeholder: "2000", power: "active" },
  { kind: "num", id: "s", label: "Potencia aparente", unit: "VA", placeholder: "2300", power: "apparent", when: (v) => v.system !== "dc" },
  { kind: "num", id: "q", label: "Potencia reactiva", unit: "var", placeholder: "1000", power: "reactive", when: (v) => v.system !== "dc" },
  { kind: "num", id: "r", label: "Resistencia", unit: "Ω", placeholder: "10" },
  { kind: "num", id: "z", label: "Impedancia", unit: "Ω", placeholder: "10", when: (v) => v.system !== "dc" },
  {
    kind: "seg",
    id: "mode",
    label: "Cos φ",
    when: (v) => v.system !== "dc",
    options: [
      { value: "lag", label: "Atraso" },
      { value: "lead", label: "Adelanto" },
      { value: "fixed", label: "Valor fijo" },
    ],
  },
  { ...COS, label: "Valor de cos φ", when: (v) => v.system !== "dc" },
]

function currentInputs(v: Bag): CurrentInputs {
  return {
    u: parseNum(v.u),
    p: parseNum(v.p),
    s: parseNum(v.s),
    q: parseNum(v.q),
    r: parseNum(v.r),
    z: parseNum(v.z),
    cos: v.system === "dc" ? 1 : parseFactor(v.cos),
  }
}

export function CurrentScreen() {
  const { t } = useLang()
  const [values, setValues] = useState<Bag>({ system: "1", u: "", p: "", s: "", q: "", r: "", z: "", cos: "0,9", mode: "lag" })
  const [chosen, setChosen] = useState<string | null>(null)
  const [usedFormula, setUsedFormula] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const system = systemOf(values.system)

  function set(id: string, value: string) {
    setValues((current) => ({ ...current, [id]: value }))
    if (id === "system") {
      setChosen(null)
      setUsedFormula(null)
    }
  }

  function converted(): { ok: true; values: Bag } | { ok: false; message: string } {
    return applyUnits(CURRENT_FIELDS, values)
  }

  function readyValues(): CurrentInputs {
    const ready = converted()
    return currentInputs(ready.ok ? ready.values : values)
  }

  function calculate() {
    const ready = converted()
    if (!ready.ok) {
      setUsedFormula(null)
      setOutcome(invalid(ready.message, ""))
      return
    }
    const inputs = currentInputs(ready.values)
    const usable = formulasOf(system).filter((formula) => formulaReady(formula, inputs, system))
    const formulaId = chosen && usable.some((formula) => formula.id === chosen) ? chosen : usable[0]?.id
    if (!formulaId) {
      setUsedFormula(null)
      setOutcome(missing("Faltan datos para una fórmula de este tipo de corriente.", "I"))
      return
    }
    setChosen(formulaId)
    setUsedFormula(formulaId)
    const lead = ready.values.mode === "lead" || ready.values.mode === "fixed" ? ready.values.mode : "lag"
    setOutcome(currentFromFormula({ system, formulaId, values: inputs, lead }))
  }

  return (
    <>
      <div className="fx-block">
        <button type="button" className="fx" aria-expanded={open} onClick={() => setOpen(true)}>
          f(x)
        </button>
      </div>
      {open ? (
        <CurrentFormulaSheet
          system={system}
          values={readyValues()}
          chosen={chosen}
          onChoose={setChosen}
          onClose={() => setOpen(false)}
        />
      ) : null}
      <form
        onSubmit={(event) => {
          event.preventDefault()
          calculate()
        }}
      >
        {CURRENT_FIELDS.map((field) => {
          if (field.when && !field.when(values)) return null
          if (field.kind === "seg") {
            return (
              <SegmentField
                key={field.id}
                id={field.id}
                label={field.label}
                value={values[field.id] ?? ""}
                options={field.options ?? []}
                onChange={(value) => set(field.id, value)}
              />
            )
          }
          return (
            <NumberField
              key={field.id}
              id={field.id}
              label={field.label}
              unit={field.unit}
              unitValue={field.pf ? values[`${field.id}__u`] ?? "Cos φ" : values[`${field.id}__u`] ?? field.unit}
              placeholder={field.placeholder}
              field={field}
              value={values[field.id] ?? ""}
              onChange={(value) => set(field.id, value)}
              onUnitChange={(unit) => set(field.pf ? `${field.id}__u` : `${field.id}__u`, unit)}
            />
          )
        })}
        <button className="calc-go" type="submit">
          {t("Calcular")}
        </button>
        {outcome ? <OutcomeBody outcome={outcome} math={usedFormula ? formulaOf(system, usedFormula)?.math : undefined} /> : null}
      </form>
    </>
  )
}

const Q_U: Spec = { kind: "num", id: "u", label: "Tensión", unit: "V", placeholder: "230" }
const Q_I: Spec = { kind: "num", id: "i", label: "Corriente", unit: "A", placeholder: "10" }
const Q_P: Spec = { kind: "num", id: "p", label: "Potencia", unit: "W", placeholder: "2000", power: "active" }
const Q_S: Spec = { kind: "num", id: "s", label: "Potencia aparente", unit: "VA", placeholder: "2300", power: "apparent", when: (v) => v.system !== "dc" }
const Q_Q: Spec = { kind: "num", id: "q", label: "Potencia reactiva", unit: "var", placeholder: "1000", power: "reactive", when: (v) => v.system !== "dc" }
const Q_R: Spec = { kind: "num", id: "r", label: "Resistencia", unit: "Ω", placeholder: "10" }
const Q_Z: Spec = { kind: "num", id: "z", label: "Impedancia", unit: "Ω", placeholder: "10", when: (v) => v.system !== "dc" }

function runQuantity(sheetId: string, v: Bag, chosen?: string | null): Outcome {
  const system = systemOf(v.system)
  const formulas = formulasOfSheet(sheetId, system).filter((formula) => formula.rel === "=")
  const usable = formulas.filter((formula) => sheetFormulaReady(formula.text, v))
  const formulaId = chosen && usable.some((formula) => formula.id === chosen) ? chosen : usable[0]?.id
  const formula = formulas.find((item) => item.id === formulaId)
  if (!formula) return missing("Faltan datos para una fórmula de este tipo de corriente.", sheetId)
  const out = evalFormula(formula.text, v, formula.resultLabel ?? "Resultado", formula.resultUnit ?? "")
  return out
}


function QuantityScreen({ sheetId, fields, initial }: { sheetId: string; fields: Spec[]; initial: Bag }) {
  return <GenericForm sheetId={sheetId} initial={initial} fields={fields} run={(v, chosen) => runQuantity(sheetId, v, chosen)} />
}

export function VoltageScreen() {
  return (
    <GenericForm
      sheetId="voltage"
      initial={{ system: "1", i: "", p: "", s: "", q: "", r: "", z: "", cos: "0,9", mode: "lag" }}
      fields={[
        SYSTEM,
        Q_I,
        Q_P,
        Q_S,
        Q_Q,
        Q_R,
        Q_Z,
        {
          kind: "seg",
          id: "mode",
          label: "Cos φ",
          when: (v) => v.system !== "dc",
          options: [
            { value: "lag", label: "Atraso" },
            { value: "lead", label: "Adelanto" },
            { value: "fixed", label: "Valor fijo" },
          ],
        },
        { ...COS, label: "Valor de cos φ" },
      ]}
      run={(v, chosen) => withComplexVoltage(runQuantity("voltage", v, chosen), v, chosen)}
    />
  )
}

export function ActiveScreen() {
  return <QuantityScreen sheetId="active" initial={{ system: "1", u: "", i: "", s: "", q: "", r: "", z: "", cos: "0,9" }} fields={[SYSTEM, Q_U, Q_I, Q_S, Q_Q, Q_R, Q_Z, { ...COS, label: "Cos φ" }]} />
}

const POWER_MODE: Spec = {
  kind: "seg",
  id: "mode",
  label: "Cos φ",
  when: (v) => v.system !== "dc",
  options: [
    { value: "lag", label: "Atraso" },
    { value: "lead", label: "Adelanto" },
    { value: "fixed", label: "Valor fijo" },
  ],
}

export function ApparentScreen() {
  return (
    <GenericForm
      sheetId="apparent"
      initial={{ system: "1", u: "", i: "", p: "", q: "", r: "", z: "", cos: "0,9", mode: "lag" }}
      fields={[SYSTEM, Q_U, Q_I, Q_P, Q_Q, Q_R, Q_Z, POWER_MODE, { ...COS, label: "Valor de cos φ" }]}
      run={(v, chosen) => withComplexPower("apparent", runQuantity("apparent", v, chosen), v)}
    />
  )
}

export function ReactiveScreen() {
  return (
    <GenericForm
      sheetId="reactive"
      initial={{ system: "1", u: "", i: "", p: "", s: "", r: "", z: "", cos: "0,9", mode: "lag" }}
      fields={[SYSTEM, Q_U, Q_I, Q_P, Q_S, Q_R, Q_Z, POWER_MODE, { ...COS, label: "Valor de cos φ" }]}
      run={(v, chosen) => withComplexPower("reactive", runQuantity("reactive", v, chosen), v)}
    />
  )
}

const PF_METHOD: Spec = {
  kind: "sel",
  id: "method",
  label: "Método",
  options: [
    { value: "uip", label: "Tensión / Corriente / Potencia activa" },
    { value: "uiq", label: "Tensión / Corriente / Potencia reactiva" },
    { value: "upz", label: "Tensión / Potencia activa / Impedancia" },
    { value: "ipz", label: "Corriente / Potencia activa / Impedancia" },
    { value: "ps", label: "Potencia activa / Potencia aparente" },
    { value: "pq", label: "Potencia activa / Potencia reactiva" },
    { value: "sq", label: "Potencia aparente / Potencia reactiva" },
    { value: "rz", label: "Resistencia / Impedancia" },
  ],
}

const PF_FIELDS: Record<string, string[]> = {
  uip: ["u", "i", "p"],
  uiq: ["u", "i", "q"],
  upz: ["u", "p", "z"],
  ipz: ["i", "p", "z"],
  ps: ["p", "s"],
  pq: ["p", "q"],
  sq: ["s", "q"],
  rz: ["r", "z"],
}

const PF_FORMULA: Record<string, Record<string, string>> = {
  uip: { "1": "cos φ = P / (U0 × I)", "2": "cos φ = P / (U × I)", "3": "cos φ = P / (√3 × U × I)" },
  uiq: { "1": "sin φ = Q / (U0 × I)", "2": "sin φ = Q / (U × I)", "3": "sin φ = Q / (√3 × U × I)" },
  upz: { "1": "cos φ = (P × Z) / U0²", "2": "cos φ = (P × Z) / U²", "3": "cos φ = (P × Z) / (√3 × U²)" },
  ipz: { "1": "cos φ = P / (I² × Z)", "2": "cos φ = P / (I² × Z)", "3": "cos φ = P / (√3 × I² × Z)" },
  ps: { "1": "cos φ = P / S", "2": "cos φ = P / S", "3": "cos φ = P / S" },
  pq: { "1": "tan φ = Q / P", "2": "tan φ = Q / P", "3": "tan φ = Q / P" },
  sq: { "1": "sin φ = Q / S", "2": "sin φ = Q / S", "3": "sin φ = Q / S" },
  rz: { "1": "cos φ = R / Z", "2": "cos φ = R / Z", "3": "cos φ = R / Z" },
}

function pfMethod(values: Bag): string {
  return values.method && PF_FIELDS[values.method] ? values.method : "uip"
}

function pfUses(id: string) {
  return (values: Bag) => PF_FIELDS[pfMethod(values)].includes(id)
}

function runPf(values: Bag, chosen?: string | null): Outcome {
  const method = pfMethod(values)
  const kept = new Set(["system", "sys", "method", ...PF_FIELDS[method], ...PF_FIELDS[method].map((id) => `${id}__u`)])
  const bag: Bag = {}
  for (const [key, value] of Object.entries(values)) {
    if (kept.has(key)) bag[key] = value
  }
  const system = systemOf(bag.system)
  if (system === "dc") return missing("Faltan datos para una fórmula de este tipo de corriente.", "pf")
  const text = PF_FORMULA[method][system]
  const formula = formulasOfSheet("pf", system).find((item) => item.text === text)
  if (!formula) return missing("Faltan datos para una fórmula de este tipo de corriente.", "pf")
  if (chosen) {
    const picked = formulasOfSheet("pf", system).find((item) => item.id === chosen)
    if (picked && sheetFormulaReady(picked.text, bag)) {
      return evalFormula(picked.text, bag, picked.resultLabel ?? "Factor de potencia", picked.resultUnit ?? "")
    }
  }
  return evalFormula(formula.text, bag, formula.resultLabel ?? "Factor de potencia", formula.resultUnit ?? "")
}

export function PfScreen() {
  return (
    <GenericForm
      sheetId="pf"
      initial={{ system: "1", method: "uip", u: "", i: "", p: "", s: "", q: "", r: "", z: "" }}
      fields={[
        PF_METHOD,
        SYSTEM,
        { ...Q_U, when: pfUses("u") },
        { ...Q_I, when: pfUses("i") },
        { ...Q_P, label: "Potencia activa", when: pfUses("p") },
        { ...Q_S, when: pfUses("s") },
        { ...Q_Q, when: pfUses("q") },
        { ...Q_R, when: pfUses("r") },
        { ...Q_Z, when: pfUses("z") },
      ]}
      run={runPf}
    />
  )
}

export function ResistanceScreen() {
  return <QuantityScreen sheetId="resistance" initial={{ system: "1", u: "", i: "", p: "", s: "", q: "", z: "", cos: "0,9" }} fields={[SYSTEM, Q_U, Q_I, Q_P, Q_S, Q_Q, Q_Z, { ...COS, label: "Cos φ" }]} />
}

export function ImpedanceScreen() {
  return <QuantityScreen sheetId="impedance" initial={{ system: "1", u: "", i: "", p: "", s: "", q: "", r: "", cos: "0,9" }} fields={[SYSTEM, Q_U, Q_I, Q_P, Q_S, Q_Q, Q_R, { ...COS, label: "Cos φ" }]} />
}

export function MaxDropScreen() {
  return (
    <>
    <GenericForm sheetId="lmax"
      initial={{ system: "1", u: "", p: "", cos: "0,9", section: "0.5", parallel: "1", drop: "4", metal: "cu", cable: "uni", temp: "70" }}
      run={(v) => {
        const voltage = parseNum(v.u)
        const power = parseNum(v.p)
        const cos = cosOf(v)
        const section = parseNum(v.section)
        const parallel = parseNum(v.parallel)
        const drop = parseNum(v.drop)
        const temp = parseNum(v.temp)
        if (voltage == null || power == null || cos == null || section == null || parallel == null || drop == null || temp == null) return miss("L")
        return maxLengthDrop({
          system: systemOf(v.system),
          voltage,
          powerW: power,
          cosPhi: cos,
          section,
          parallel,
          dropPct: drop,
          metal: v.metal === "al" ? "al" : "cu",
          tempC: temp,
        })
      }}
      fields={[
        SYSTEM,
        { kind: "num", id: "u", label: "Tensión", unit: "V", placeholder: "230" },
        { kind: "num", id: "p", label: "Carga", unit: "W", placeholder: "2000" },
        COS,
        { kind: "num", id: "section", label: "Calibre", unit: "mm²", placeholder: "1,5" },
        { kind: "num", id: "parallel", label: "Conductores de fase en paralelo", placeholder: "1" },
        { kind: "num", id: "drop", label: "Máxima caída de tensión", unit: "%", placeholder: "4" },
        { kind: "seg", id: "metal", label: "Conductor", options: [{ value: "cu", label: "Cobre" }, { value: "al", label: "Aluminio" }] },
        { kind: "sel", id: "cable", label: "Tipo de cable", options: [{ value: "uni", label: "Unipolar" }, { value: "multi", label: "Multipolar" }] },
        { kind: "num", id: "temp", label: "Temperatura de funcionamiento", unit: "°C", placeholder: "70" },
      ]}
    />
    </>
  )
}

export function MaxIscScreen() {
  return (
    <>
    <GenericForm sheetId="lisc"
      initial={{ kind: "tn", u: "", inn: "", curve: "B", ia: "", metal: "cu", sp: "1.5", np: "1", sn: "1.5", nn: "1" }}
      run={(v) => {
        const voltage = parseNum(v.u)
        const rated = parseNum(v.inn)
        const sp = parseNum(v.sp)
        const np = parseNum(v.np)
        const sn = parseNum(v.sn)
        const nn = parseNum(v.nn)
        if (voltage == null || rated == null || sp == null || np == null) return miss("Lisc")
        let immediate: number | null = null
        if (v.ia.trim() !== "") {
          immediate = parseNum(v.ia)
          if (immediate == null) return invalid("La corriente de intervención inmediata no es un número.", "L")
        }
        const kind: FaultKind = v.kind === "tt" || v.kind === "mono" ? v.kind : "tn"
        return maxLengthIsc({
          kind,
          voltage,
          ratedA: rated,
          curve: v.curve === "C" || v.curve === "D" ? v.curve : "B",
          immediateA: immediate,
          metal: v.metal === "al" ? "al" : "cu",
          phaseSection: sp,
          phaseParallel: np,
          neutralSection: sn ?? sp,
          neutralParallel: nn ?? np,
        })
      }}
      fields={[
        {
          kind: "sel",
          id: "kind",
          label: "Tipo",
          options: [
            { value: "tn", label: "Trifásico + Neutro" },
            { value: "tt", label: "Trifásico (fase-fase)" },
            { value: "mono", label: "Monofásico" },
          ],
        },
        { kind: "num", id: "u", label: "Tensión", unit: "V", placeholder: "400" },
        { kind: "num", id: "inn", label: "Corriente nominal del dispositivo", unit: "A", placeholder: "16" },
        {
          kind: "seg",
          id: "curve",
          label: "Curva de disparo",
          options: [
            { value: "B", label: "B" },
            { value: "C", label: "C" },
            { value: "D", label: "D" },
          ],
        },
        { kind: "num", id: "ia", label: "Corriente de intervención inmediata", unit: "A", placeholder: "vacío = múltiplo de la curva" },
        { kind: "seg", id: "metal", label: "Conductor", options: [{ value: "cu", label: "Cobre" }, { value: "al", label: "Aluminio" }] },
        { kind: "num", id: "sp", label: "Sección de fase", unit: "mm²", placeholder: "1,5" },
        { kind: "num", id: "np", label: "Paralelos de fase", placeholder: "1" },
        { kind: "num", id: "sn", label: "Sección de neutro", unit: "mm²", placeholder: "1,5", when: (v) => v.kind !== "tt" },
        { kind: "num", id: "nn", label: "Paralelos de neutro", placeholder: "1", when: (v) => v.kind !== "tt" },
      ]}
    />
    </>
  )
}
