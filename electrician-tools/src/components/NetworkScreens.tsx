import { useState } from "react"
import { deltaToStar, seriesParallelCapacitors, seriesParallelResistors, starToDelta } from "../calc/extras"
import { parseNum } from "../calc/parse"
import { done, invalid, missing } from "../calc/outcome"
import { NumberField, SegmentField } from "./Fields"
import { OutcomeBody } from "./ResultPanel"

function useRows(initial: string[]) {
  const [rows, setRows] = useState(initial)
  function setAt(index: number, value: string) {
    setRows((current) => current.map((row, i) => (i === index ? value : row)))
  }
  function add() {
    setRows((current) => [...current, ""])
  }
  function remove(index: number) {
    setRows((current) => (current.length <= 2 ? current : current.filter((_, i) => i !== index)))
  }
  return { rows, setAt, add, remove }
}

export function SumScreen({
  singular,
  plural,
  unit,
  formula,
  kind,
}: {
  singular: string
  plural: string
  unit: string
  formula: string
  kind: "r" | "c"
}) {
  const { rows, setAt, add, remove } = useRows(["", ""])
  const parsed = rows.map((row) => parseNum(row))
  const filled = parsed.filter((value): value is number => value != null)
  let outcome
  if (filled.length < 2) {
    outcome = missing(`Faltan datos: al menos dos ${plural}.`, formula)
  } else if (filled.some((value) => !(value > 0))) {
    outcome = invalid(`Cada ${singular.toLowerCase()} tiene que ser mayor que cero.`, formula)
  } else if (parsed.some((value, index) => rows[index].trim() !== "" && value == null)) {
    outcome = invalid("Hay un valor que no es un número.", formula)
  } else {
    const sum = kind === "r" ? seriesParallelResistors(filled) : seriesParallelCapacitors(filled)
    outcome = done(formula, [
      { label: "Serie", value: sum.series, unit, primary: true },
      { label: "Paralelo", value: sum.parallel, unit, primary: true },
    ])
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
      }}
    >
      {rows.map((row, index) => (
        <div className="row-pair" key={index}>
          <NumberField
            id={`${kind}-${index}`}
            label={`${singular} ${index + 1}`}
            unit={unit}
            value={row}
            onChange={(value) => setAt(index, value)}
          />
          <button type="button" className="ghost" onClick={() => remove(index)} disabled={rows.length <= 2}>
            Quitar
          </button>
        </div>
      ))}
      <button type="button" className="add" onClick={add}>
        Añadir
      </button>
      <OutcomeBody outcome={outcome} />
    </form>
  )
}

export function StarDeltaScreen() {
  const [mode, setMode] = useState("balanced")
  const [values, setValues] = useState<Record<string, string>>({})
  function set(id: string, value: string) {
    setValues((current) => ({ ...current, [id]: value }))
  }
  const formula =
    mode === "d2y"
      ? "Ra = Rab · Rca / (Rab + Rbc + Rca)"
      : mode === "y2d"
        ? "Rab = (Ra·Rb + Rb·Rc + Rc·Ra) / Rc"
        : "Rλ = RΔ / 3 ;  RΔ = 3 · Rλ"
  const need = (ids: string[]) => ids.map((id) => parseNum(values[id]))
  let outcome
  if (mode === "balanced") {
    const r = parseNum(values.r)
    if (r == null) outcome = missing("Faltan datos: resistencia.", formula)
    else if (!(r > 0)) outcome = invalid("La resistencia tiene que ser mayor que cero.", formula)
    else {
      const from = values.from || "delta"
      const star = from === "delta" ? r / 3 : r
      const delta = from === "delta" ? r : r * 3
      outcome = done(
        formula,
        [
          { label: "Resistencia de estrella", value: star, unit: "Ω", primary: true },
          { label: "Resistencia de triángulo", value: delta, unit: "Ω", primary: true },
        ],
        { notes: ["Caso equilibrado: las tres ramas son iguales."] },
      )
    }
  } else if (mode === "d2y") {
    const [ab, bc, ca] = need(["ab", "bc", "ca"])
    if (ab == null || bc == null || ca == null) outcome = missing("Faltan datos: las tres ramas del triángulo.", formula)
    else if (!(ab > 0 && bc > 0 && ca > 0)) outcome = invalid("Las resistencias tienen que ser mayores que cero.", formula)
    else {
      const y = deltaToStar(ab, bc, ca)
      outcome = done(formula, [
        { label: "Ra", value: y.a, unit: "Ω", primary: true },
        { label: "Rb", value: y.b, unit: "Ω", primary: true },
        { label: "Rc", value: y.c, unit: "Ω", primary: true },
      ])
    }
  } else {
    const [a, b, c] = need(["a", "b", "c"])
    if (a == null || b == null || c == null) outcome = missing("Faltan datos: las tres ramas de la estrella.", formula)
    else if (!(a > 0 && b > 0 && c > 0)) outcome = invalid("Las resistencias tienen que ser mayores que cero.", formula)
    else {
      const d = starToDelta(a, b, c)
      outcome = done(formula, [
        { label: "Rab", value: d.ab, unit: "Ω", primary: true },
        { label: "Rbc", value: d.bc, unit: "Ω", primary: true },
        { label: "Rca", value: d.ca, unit: "Ω", primary: true },
      ])
    }
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
      }}
    >
      <SegmentField
        id="sd-mode"
        label="Caso"
        value={mode}
        onChange={setMode}
        options={[
          { value: "balanced", label: "Equilibrado" },
          { value: "d2y", label: "Δ → λ" },
          { value: "y2d", label: "λ → Δ" },
        ]}
      />
      {mode === "balanced" ? (
        <>
          <SegmentField
            id="from"
            label="La resistencia que tienes"
            value={values.from || "delta"}
            onChange={(value) => set("from", value)}
            options={[
              { value: "delta", label: "Triángulo" },
              { value: "star", label: "Estrella" },
            ]}
          />
          <NumberField id="r" label="Resistencia" unit="Ω" value={values.r ?? ""} onChange={(value) => set("r", value)} />
        </>
      ) : null}
      {mode === "d2y" ? (
        <>
          <NumberField id="ab" label="Rab" unit="Ω" value={values.ab ?? ""} onChange={(value) => set("ab", value)} />
          <NumberField id="bc" label="Rbc" unit="Ω" value={values.bc ?? ""} onChange={(value) => set("bc", value)} />
          <NumberField id="ca" label="Rca" unit="Ω" value={values.ca ?? ""} onChange={(value) => set("ca", value)} />
        </>
      ) : null}
      {mode === "y2d" ? (
        <>
          <NumberField id="a" label="Ra" unit="Ω" value={values.a ?? ""} onChange={(value) => set("a", value)} />
          <NumberField id="b" label="Rb" unit="Ω" value={values.b ?? ""} onChange={(value) => set("b", value)} />
          <NumberField id="c" label="Rc" unit="Ω" value={values.c ?? ""} onChange={(value) => set("c", value)} />
        </>
      ) : null}
      <OutcomeBody outcome={outcome} />
    </form>
  )
}
