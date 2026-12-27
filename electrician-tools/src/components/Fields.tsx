import { unitChoices, type UnitField } from "../calc/fieldUnits"
import { useLang } from "../i18n/Lang"
import type { Field, Values } from "../tools/types"

export function NumberField({
  id,
  label,
  unit,
  unitValue,
  value,
  placeholder,
  hint,
  choices: choiceOverride,
  field,
  readOnly,
  onChange,
  onUnitChange,
}: {
  id: string
  label: string
  unit?: string
  unitValue?: string
  value: string
  placeholder?: string
  hint?: string
  choices?: string[]
  field?: UnitField
  readOnly?: boolean
  onChange: (value: string) => void
  onUnitChange?: (unit: string) => void
}) {
  const { t } = useLang()
  const inputId = `f-${id}`
  const found = onUnitChange ? choiceOverride ?? unitChoices(unit, field) : null
  const choices = found && found.length > 1 ? found : null
  const selected = unitValue ?? unit ?? (field?.pf ? "Cos φ" : undefined)
  const gauge = selected === "awg" || selected === "AWG"
  return (
    <div className="field">
      <label htmlFor={inputId}>{t(label)}</label>
      <div className="control">
        <input
          id={inputId}
          inputMode={gauge ? "text" : "decimal"}
          autoComplete="off"
          enterKeyHint="done"
          placeholder={placeholder}
          value={value}
          readOnly={readOnly}
          onChange={(event) => onChange(event.target.value)}
        />
        {choices && selected ? (
          <select
            className="unit-pick"
            aria-label={t(field?.pf ? "Forma del factor de potencia" : "Unidad")}
            value={selected}
            onChange={(event) => onUnitChange?.(event.target.value)}
          >
            {choices.map((choice) => (
              <option key={choice} value={choice}>
                {t(choice)}
              </option>
            ))}
          </select>
        ) : unit ? (
          <span className="unit">{unit}</span>
        ) : field?.pf ? (
          <span className="unit">Cos φ</span>
        ) : null}
      </div>
      {hint ? <p className="hint">{t(hint)}</p> : null}
    </div>
  )
}

export function SegmentField({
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
  const labelId = `seg-${id}`
  return (
    <div className="field">
      <div className="seg-label" id={labelId}>
        {t(label)}
      </div>
      <div className="seg" role="radiogroup" aria-labelledby={labelId}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {t(option.label)}
          </button>
        ))}
      </div>
    </div>
  )
}

export function FieldList({
  fields,
  values,
  onChange,
}: {
  fields: Field[]
  values: Values
  onChange: (id: string, value: string) => void
}) {
  return (
    <>
      {fields.map((field) => {
        if (field.when && !field.when(values)) return null
        if (field.kind === "segment") {
          return (
            <SegmentField
              key={field.id}
              id={field.id}
              label={field.label}
              value={values[field.id] ?? field.default}
              options={field.options}
              onChange={(value) => onChange(field.id, value)}
            />
          )
        }
        return (
          <NumberField
            key={field.id}
            id={field.id}
            label={field.label}
            unit={field.unit}
            placeholder={field.placeholder}
            hint={field.hint}
            value={values[field.id] ?? ""}
            onChange={(value) => onChange(field.id, value)}
          />
        )
      })}
    </>
  )
}
