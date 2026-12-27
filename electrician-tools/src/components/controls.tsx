import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react"
import type { Outcome } from "../calc/outcome"
import { useLang } from "../i18n/Lang"
import { applyUnits } from "../calc/fieldUnits"
import { invalid } from "../calc/outcome"
import { NumberField, SegmentField } from "./Fields"
import { Formula, OutcomeBody } from "./ResultPanel"
import { FormulaSheet } from "./FormulaSheet"
import { sheetBook } from "../data/sheetFormulas"

export function CodeTabs<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { id: T; label: string }[]
  onChange: (id: T) => void
}) {
  const { t } = useLang()
  return (
    <div className="std-tabs" role="tablist">
      {options.map((option) => (
        <button key={option.id} type="button" role="tab" aria-selected={value === option.id} onClick={() => onChange(option.id)}>
          {t(option.label)}
        </button>
      ))}
    </div>
  )
}

export function SelectField({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const listId = useId()
  const selected = options.find((option) => option.value === value) ?? options[0]

  useEffect(() => {
    if (!open) return
    function close(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false)
    }
    document.addEventListener("pointerdown", close)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", close)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  return (
    <div className="field" ref={root}>
      <label id={`${id}-label`} htmlFor={id}>{t(label)}</label>
      <div className="pick">
        <button
          type="button"
          id={id}
          className="pick-btn"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-labelledby={`${id}-label`}
          onClick={() => setOpen((current) => !current)}
        >
          <span>{t(selected?.label ?? "")}</span>
        </button>
        {open ? (
          <ul className="pick-list" id={listId} role="listbox" aria-labelledby={`${id}-label`}>
            {options.map((option) => (
              <li key={option.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={option.value === selected?.value}
                  onClick={() => {
                    onChange(option.value)
                    setOpen(false)
                  }}
                >
                  {t(option.label)}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  )
}

export function SwitchField({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  const { t } = useLang()
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{t(label)}</span>
    </label>
  )
}

export type Bag = Record<string, string>

export type Spec = {
  kind: "seg" | "num" | "sel" | "switch"
  id: string
  label: string
  unit?: string
  passUnit?: string
  pf?: boolean
  power?: "any" | "active" | "apparent" | "reactive"
  choices?: string[]
  placeholder?: string
  hint?: string
  options?: { value: string; label: string }[]
  optionsFor?: (values: Bag) => { value: string; label: string }[]
  when?: (values: Bag) => boolean
}

export function FormulaToggle({
  sheetId,
  start,
  values,
  chosen,
  onChoose,
}: {
  sheetId: string
  start?: string
  values?: Record<string, string>
  chosen?: string | null
  onChoose?: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  if (!sheetBook(sheetId)) return null
  return (
    <div className="fx-block">
      <button type="button" className="fx" aria-expanded={open} onClick={() => setOpen(true)}>
        f(x)
      </button>
      {open ? <FormulaSheet sheetId={sheetId} start={start} values={values} chosen={chosen} onChoose={onChoose} onClose={() => setOpen(false)} /> : null}
    </div>
  )
}

export function GenericForm({
  initial,
  fields,
  run,
  notice,
  extra,
  sheetId,
  formulaStart,
  normalize,
  formulaOf,
}: {
  initial: Bag
  fields: Spec[]
  run?: (values: Bag, formulaId?: string | null) => Outcome
  notice?: string
  extra?: (values: Bag) => ReactNode
  sheetId?: string
  formulaStart?: string
  normalize?: (values: Bag) => Bag
  formulaOf?: (values: Bag) => string | null
}) {
  const { t } = useLang()
  const [values, setValues] = useState<Bag>(initial)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [chosen, setChosen] = useState<string | null>(null)
  const shownFormula = outcome?.formula || formulaOf?.(values) || null

  function set(id: string, value: string) {
    setValues((current) => {
      const next = { ...current, [id]: value }
      return normalize ? normalize(next) : next
    })
    if (id === "system" || id === "sys" || id === "method" || id === "dir") {
      setChosen(null)
      setOutcome(null)
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (notice || !run) {
      setOutcome(null)
      return
    }
    const ready = applyUnits(
      fields.filter((field) => !field.when || field.when(values)),
      values,
    )
    if (!ready.ok) {
      setOutcome(invalid(ready.message, ""))
      return
    }
    setOutcome(run(ready.values, chosen))
  }

  return (
    <form onSubmit={onSubmit}>
      {sheetId ? <FormulaToggle sheetId={sheetId} start={formulaStart} values={values} chosen={chosen} onChoose={setChosen} /> : null}
      {fields.map((field) => {
        if (field.when && !field.when(values)) return null
        if (field.kind === "seg") {
          return (
            <SegmentField
              key={field.id}
              id={field.id}
              label={field.label}
              value={values[field.id] ?? ""}
              options={field.optionsFor ? field.optionsFor(values) : field.options ?? []}
              onChange={(value) => set(field.id, value)}
            />
          )
        }
        if (field.kind === "sel") {
          const options = field.optionsFor ? field.optionsFor(values) : field.options ?? []
          const value = options.some((option) => option.value === values[field.id]) ? values[field.id] ?? "" : options[0]?.value ?? ""
          return (
            <SelectField
              key={field.id}
              id={field.id}
              label={field.label}
              value={value}
              options={options}
              onChange={(next) => set(field.id, next)}
            />
          )
        }
        if (field.kind === "switch") {
          return (
            <SwitchField
              key={field.id}
              label={field.label}
              checked={values[field.id] !== "0"}
              onChange={(checked) => set(field.id, checked ? "1" : "0")}
            />
          )
        }
        return (
          <NumberField
            key={field.id}
            id={field.id}
            label={field.label}
            unit={field.unit}
            unitValue={field.passUnit ? values[field.passUnit] : values[`${field.id}__u`] ?? field.unit ?? (field.pf ? "Cos φ" : undefined)}
            placeholder={field.placeholder}
            hint={field.hint}
            choices={field.choices}
            field={field}
            value={values[field.id] ?? ""}
            onChange={(value) => set(field.id, value)}
            onUnitChange={(unit) => {
              set(field.passUnit ?? `${field.id}__u`, unit)
            }}
          />
        )
      })}
      {extra ? extra(values) : null}
      {notice ? (
        <p className="banner miss" role="status">
          {t(notice)}
        </p>
      ) : null}
      <button className="calc-go" type="submit">
        {t("Calcular")}
      </button>
      {!notice && outcome ? <OutcomeBody outcome={outcome} /> : null}
      {!notice && !outcome && shownFormula ? <Formula text={shownFormula} /> : null}
    </form>
  )
}
