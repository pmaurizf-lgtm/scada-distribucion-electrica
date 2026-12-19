import { useState } from "react"
import { formatQty } from "../calc/format"
import type { Line } from "../calc/outcome"
import { parseNum } from "../calc/parse"
import {
  AWG,
  ahToKwh,
  angleFrom,
  convertLinear,
  CURRENT,
  ENERGY,
  FREQUENCY,
  KCMIL_TO_MM2,
  kwhToAh,
  LENGTH,
  nearestAwg,
  POWER,
  RESISTANCE,
  rmsPeak,
  temperatureToC,
  type Unit,
  ufToVar,
  varToUf,
  VOLTAGE,
  cToF,
  cToK,
} from "../calc/units"
import { useLang } from "../i18n/Lang"
import { NumberField, SegmentField } from "./Fields"
import { Banner, Formula, ResultPanel } from "./ResultPanel"

const CATS = [
  { id: "v", label: "Tensión" },
  { id: "i", label: "Corriente" },
  { id: "p", label: "Potencia" },
  { id: "e", label: "Energía" },
  { id: "r", label: "Resistencia" },
  { id: "s", label: "Sección" },
  { id: "l", label: "Longitud" },
  { id: "t", label: "Temperatura" },
  { id: "f", label: "Frecuencia" },
  { id: "rms", label: "Eficaz / pico" },
  { id: "ah", label: "Ah / kWh" },
  { id: "var", label: "var / µF" },
  { id: "phi", label: "Ángulo φ" },
] as const

type Cat = (typeof CATS)[number]["id"]

function toInput(value: number): string {
  return value.toLocaleString("es-ES", { maximumFractionDigits: 4, useGrouping: false })
}

function LinearResults({ units, amount, unitId }: { units: Unit[]; amount: string; unitId: string }) {
  const n = parseNum(amount)
  const from = units.find((unit) => unit.id === unitId) ?? units[0]
  if (amount.trim() === "") return <Banner tone="miss">Faltan datos: escribe el valor.</Banner>
  if (n == null) return <Banner tone="bad">Ese valor no es un número.</Banner>
  const lines: Line[] = units.map((unit) => ({
    label: unit.label,
    value: convertLinear(n, from, unit),
    unit: unit.label,
    primary: unit.id === from.id,
  }))
  return <ResultPanel outcome={{ status: "ok", message: "", formula: "", warnings: [], notes: [], badges: [], lines }} />
}

export function ConverterScreen() {
  const { t } = useLang()
  const [cat, setCat] = useState<Cat>("v")
  const [amount, setAmount] = useState("")
  const [unitId, setUnitId] = useState("V")
  const [extra, setExtra] = useState<Record<string, string>>({ f: "50", dod: "" })

  function selectCat(next: Cat) {
    setCat(next)
    setAmount("")
    const defaults: Record<Cat, string> = {
      v: "V",
      i: "A",
      p: "kW",
      e: "kWh",
      r: "Ohm",
      s: "mm2",
      l: "m",
      t: "C",
      f: "Hz",
      rms: "rms",
      ah: "ah",
      var: "var",
      phi: "deg",
    }
    setUnitId(defaults[next])
  }

  const units =
    cat === "v" ? VOLTAGE : cat === "i" ? CURRENT : cat === "p" ? POWER : cat === "e" ? ENERGY : cat === "r" ? RESISTANCE : cat === "l" ? LENGTH : cat === "f" ? FREQUENCY : null

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
      }}
    >
      <div className="chips" role="tablist" aria-label={t("Magnitud")}>
        {CATS.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={cat === item.id} onClick={() => selectCat(item.id)}>
            {t(item.label)}
          </button>
        ))}
      </div>

      {units ? (
        <>
          <NumberField id="amount" label="Valor" value={amount} onChange={setAmount} placeholder="0" />
          <SegmentField
            id="unit"
            label="Unidad de ese valor"
            value={unitId}
            onChange={setUnitId}
            options={units.map((unit) => ({ value: unit.id, label: unit.label }))}
          />
          <Formula
            text={
              cat === "f"
                ? "ω = 2 π f"
                : cat === "p"
                  ? "1 CV = 735,5 W ;  1 HP = 745,7 W"
                  : cat === "e"
                    ? "1 kWh = 3,6 MJ ;  1 kcal = 4184 J"
                    : "Cambio de escala de la misma magnitud"
            }
          />
          <LinearResults units={units} amount={amount} unitId={unitId} />
        </>
      ) : null}

      {cat === "t" ? <TemperatureBlock amount={amount} unitId={unitId} onAmount={setAmount} onUnit={setUnitId} /> : null}
      {cat === "s" ? <SectionBlock amount={amount} onAmount={setAmount} /> : null}
      {cat === "rms" ? <RmsBlock amount={amount} unitId={unitId} onAmount={setAmount} onUnit={setUnitId} /> : null}
      {cat === "ah" ? (
        <PairBlock
          mode={unitId}
          onMode={setUnitId}
          amount={amount}
          onAmount={setAmount}
          extra={extra.u ?? ""}
          onExtra={(value) => setExtra((current) => ({ ...current, u: value }))}
          modes={[
            { value: "ah", label: "Ah → kWh" },
            { value: "kwh", label: "kWh → Ah" },
          ]}
          amountLabel={unitId === "kwh" ? "Energía" : "Capacidad"}
          amountUnit={unitId === "kwh" ? "kWh" : "Ah"}
          extraLabel="Tensión"
          formula="kWh = Ah · U / 1000"
          compute={(qty, volts) => (unitId === "kwh" ? kwhToAh(qty, volts) : ahToKwh(qty, volts))}
          resultLabel={unitId === "kwh" ? "Capacidad" : "Energía"}
          resultUnit={unitId === "kwh" ? "Ah" : "kWh"}
        />
      ) : null}
      {cat === "var" ? (
        <VarBlock
          mode={unitId}
          amount={amount}
          volts={extra.u ?? ""}
          hz={extra.f ?? "50"}
          onMode={setUnitId}
          onAmount={setAmount}
          onVolts={(value) => setExtra((current) => ({ ...current, u: value }))}
          onHz={(value) => setExtra((current) => ({ ...current, f: value }))}
        />
      ) : null}
      {cat === "phi" ? <AngleBlock amount={amount} unitId={unitId} onAmount={setAmount} onUnit={setUnitId} /> : null}
    </form>
  )
}

function TemperatureBlock({
  amount,
  unitId,
  onAmount,
  onUnit,
}: {
  amount: string
  unitId: string
  onAmount: (value: string) => void
  onUnit: (value: string) => void
}) {
  const n = parseNum(amount)
  const unit = (unitId === "F" || unitId === "K" ? unitId : "C") as "C" | "F" | "K"
  let body = <Banner tone="miss">Faltan datos: escribe la temperatura.</Banner>
  if (amount.trim() !== "" && n == null) body = <Banner tone="bad">Ese valor no es un número.</Banner>
  if (n != null) {
    const c = temperatureToC(n, unit)
    if (c == null || c < -273.15) body = <Banner tone="bad">Por debajo del cero absoluto no hay temperatura.</Banner>
    else {
      body = (
        <ResultPanel
          outcome={{
            status: "ok",
            message: "",
            formula: "",
            warnings: [],
            notes: [],
            badges: [],
            lines: [
              { label: "Celsius", value: c, unit: "°C", primary: unit === "C" },
              { label: "Fahrenheit", value: cToF(c), unit: "°F", primary: unit === "F" },
              { label: "Kelvin", value: cToK(c), unit: "K", primary: unit === "K" },
            ],
          }}
        />
      )
    }
  }
  return (
    <>
      <NumberField id="temp" label="Temperatura" value={amount} onChange={onAmount} placeholder="20" />
      <SegmentField
        id="tunit"
        label="Unidad"
        value={unit}
        onChange={onUnit}
        options={[
          { value: "C", label: "°C" },
          { value: "F", label: "°F" },
          { value: "K", label: "K" },
        ]}
      />
      <Formula text="°F = °C · 9/5 + 32 ;  K = °C + 273,15" />
      {body}
    </>
  )
}

function SectionBlock({ amount, onAmount }: { amount: string; onAmount: (value: string) => void }) {
  const mm2 = parseNum(amount)
  const nearest = mm2 != null && mm2 > 0 ? nearestAwg(mm2) : null
  return (
    <>
      <NumberField id="mm2" label="Sección" unit="mm²" value={amount} onChange={onAmount} placeholder="2,5" />
      <div className="field">
        <div className="seg-label" id="awg-label">
          Calibre AWG
        </div>
        <div className="seg awg" role="radiogroup" aria-labelledby="awg-label">
          {AWG.map((row) => (
            <button
              key={row.label}
              type="button"
              role="radio"
              aria-checked={nearest?.label === row.label && mm2 != null}
              onClick={() => onAmount(toInput(row.mm2))}
            >
              {row.label}
            </button>
          ))}
        </div>
      </div>
      <Formula text="1 kcmil = 0,5067 mm². El AWG es el calibre más cercano." />
      {amount.trim() === "" ? <Banner tone="miss">Faltan datos: escribe la sección o elige un AWG.</Banner> : null}
      {amount.trim() !== "" && (mm2 == null || !(mm2 > 0)) ? <Banner tone="bad">La sección tiene que ser mayor que cero.</Banner> : null}
      {mm2 != null && mm2 > 0 && nearest ? (
        <ResultPanel
          outcome={{
            status: "ok",
            message: "",
            formula: "",
            warnings: [],
            notes: [],
            badges: [],
            lines: [
              { label: "mm²", value: mm2, unit: "mm²", primary: true },
              { label: "kcmil", value: mm2 / KCMIL_TO_MM2, unit: "kcmil" },
              { label: `AWG ${nearest.label}`, value: nearest.mm2, unit: "mm²" },
            ],
          }}
        />
      ) : null}
      {nearest ? <p className="hint">Calibre más cercano: AWG {nearest.label} ({formatQty(nearest.mm2)} mm²).</p> : null}
    </>
  )
}

function RmsBlock({
  amount,
  unitId,
  onAmount,
  onUnit,
}: {
  amount: string
  unitId: string
  onAmount: (value: string) => void
  onUnit: (value: string) => void
}) {
  const kind = (unitId === "peak" || unitId === "pp" ? unitId : "rms") as "rms" | "peak" | "pp"
  const n = parseNum(amount)
  return (
    <>
      <NumberField id="wave" label="Tensión" unit="V" value={amount} onChange={onAmount} placeholder="230" />
      <SegmentField
        id="wave-kind"
        label="Ese valor es"
        value={kind}
        onChange={onUnit}
        options={[
          { value: "rms", label: "Eficaz" },
          { value: "peak", label: "Pico" },
          { value: "pp", label: "Pico a pico" },
        ]}
      />
      <Formula text="Upico = Ueficaz · √2 ;  onda senoidal" />
      {amount.trim() === "" ? <Banner tone="miss">Faltan datos: escribe la tensión.</Banner> : null}
      {n != null && n < 0 ? <Banner tone="bad">La tensión no puede ser negativa.</Banner> : null}
      {n != null && n >= 0 ? (
        <ResultPanel
          outcome={{
            status: "ok",
            message: "",
            formula: "",
            warnings: [],
            notes: [],
            badges: [],
            lines: [
              { label: "Eficaz", value: rmsPeak(n, kind).rms, unit: "V", primary: kind === "rms" },
              { label: "Pico", value: rmsPeak(n, kind).peak, unit: "V", primary: kind === "peak" },
              { label: "Pico a pico", value: rmsPeak(n, kind).pp, unit: "V", primary: kind === "pp" },
            ],
          }}
        />
      ) : null}
    </>
  )
}

function PairBlock(props: {
  mode: string
  onMode: (value: string) => void
  amount: string
  onAmount: (value: string) => void
  extra: string
  onExtra: (value: string) => void
  modes: { value: string; label: string }[]
  amountLabel: string
  amountUnit: string
  extraLabel: string
  formula: string
  compute: (qty: number, extra: number) => number
  resultLabel: string
  resultUnit: string
}) {
  const qty = parseNum(props.amount)
  const extra = parseNum(props.extra)
  return (
    <>
      <SegmentField id="pair-mode" label="Sentido" value={props.mode} onChange={props.onMode} options={props.modes} />
      <NumberField id="pair-a" label={props.amountLabel} unit={props.amountUnit} value={props.amount} onChange={props.onAmount} />
      <NumberField id="pair-b" label={props.extraLabel} unit="V" value={props.extra} onChange={props.onExtra} placeholder="230" />
      <Formula text={props.formula} />
      {props.amount.trim() === "" || props.extra.trim() === "" ? <Banner tone="miss">Faltan datos: valor y tensión.</Banner> : null}
      {qty != null && extra != null && (!(qty > 0) || !(extra > 0)) ? (
        <Banner tone="bad">Los dos valores tienen que ser mayores que cero.</Banner>
      ) : null}
      {qty != null && extra != null && qty > 0 && extra > 0 ? (
        <ResultPanel
          outcome={{
            status: "ok",
            message: "",
            formula: "",
            warnings: [],
            notes: [],
            badges: [],
            lines: [{ label: props.resultLabel, value: props.compute(qty, extra), unit: props.resultUnit, primary: true }],
          }}
        />
      ) : null}
    </>
  )
}

function VarBlock({
  mode,
  amount,
  volts,
  hz,
  onMode,
  onAmount,
  onVolts,
  onHz,
}: {
  mode: string
  amount: string
  volts: string
  hz: string
  onMode: (value: string) => void
  onAmount: (value: string) => void
  onVolts: (value: string) => void
  onHz: (value: string) => void
}) {
  const kind = mode === "uf" ? "uf" : "var"
  const qty = parseNum(amount)
  const u = parseNum(volts)
  const f = parseNum(hz)
  const ready = qty != null && u != null && f != null && qty > 0 && u > 0 && f > 0
  return (
    <>
      <SegmentField
        id="var-mode"
        label="Sentido"
        value={kind}
        onChange={onMode}
        options={[
          { value: "var", label: "var → µF" },
          { value: "uf", label: "µF → var" },
        ]}
      />
      <NumberField id="var-q" label={kind === "uf" ? "Capacidad" : "Potencia reactiva"} unit={kind === "uf" ? "µF" : "var"} value={amount} onChange={onAmount} />
      <NumberField id="var-u" label="Tensión" unit="V" value={volts} onChange={onVolts} placeholder="230" />
      <NumberField id="var-f" label="Frecuencia" unit="Hz" value={hz} onChange={onHz} placeholder="50" />
      <Formula text="Q = 2 π f C U²  (un condensador)" />
      {amount.trim() === "" || volts.trim() === "" || hz.trim() === "" ? (
        <Banner tone="miss">Faltan datos: valor, tensión y frecuencia.</Banner>
      ) : null}
      {!ready && amount.trim() !== "" && volts.trim() !== "" && hz.trim() !== "" ? (
        <Banner tone="bad">Los tres valores tienen que ser mayores que cero.</Banner>
      ) : null}
      {ready ? (
        <ResultPanel
          outcome={{
            status: "ok",
            message: "",
            formula: "",
            warnings: [],
            notes: [],
            badges: [],
            lines: [
              {
                label: kind === "uf" ? "Potencia reactiva" : "Capacidad",
                value: kind === "uf" ? ufToVar(qty, u, f) : varToUf(qty, u, f),
                unit: kind === "uf" ? "var" : "µF",
                primary: true,
              },
            ],
          }}
        />
      ) : null}
    </>
  )
}

function AngleBlock({
  amount,
  unitId,
  onAmount,
  onUnit,
}: {
  amount: string
  unitId: string
  onAmount: (value: string) => void
  onUnit: (value: string) => void
}) {
  const kind = (["cos", "sin", "tan"].includes(unitId) ? unitId : "deg") as "deg" | "cos" | "sin" | "tan"
  const n = parseNum(amount)
  const angle = n == null ? null : angleFrom(n, kind)
  return (
    <>
      <NumberField id="phi" label="Valor" value={amount} onChange={onAmount} placeholder="0,85" />
      <SegmentField
        id="phi-kind"
        label="Ese valor es"
        value={kind}
        onChange={onUnit}
        options={[
          { value: "deg", label: "grados" },
          { value: "cos", label: "cos" },
          { value: "sin", label: "sen" },
          { value: "tan", label: "tg" },
        ]}
      />
      <Formula text="φ en grados, con su seno, coseno y tangente" />
      {amount.trim() === "" ? <Banner tone="miss">Faltan datos: escribe el ángulo o la función.</Banner> : null}
      {n != null && angle == null ? <Banner tone="bad">Seno y coseno tienen que estar entre −1 y 1.</Banner> : null}
      {angle ? (
        <ResultPanel
          outcome={{
            status: "ok",
            message: "",
            formula: "",
            warnings: [],
            notes: [],
            badges: [],
            lines: [
              { label: "φ", value: angle.deg, unit: "°", primary: kind === "deg" },
              { label: "cos φ", value: angle.cos, unit: "", primary: kind === "cos" },
              { label: "sen φ", value: angle.sin, unit: "", primary: kind === "sin" },
              { label: "tg φ", value: angle.tan, unit: "", primary: kind === "tan" },
            ],
          }}
        />
      ) : null}
    </>
  )
}
