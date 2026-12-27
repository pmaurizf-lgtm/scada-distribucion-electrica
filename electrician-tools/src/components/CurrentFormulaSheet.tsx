import { useEffect, useState } from "react"
import { formulaReady, type CurrentInputs } from "../calc/linecalcs"
import { CURRENT_GROUPS, formulasOf } from "../data/currentFormulas"
import type { SystemId } from "../calc/linecalcs"
import { useLang } from "../i18n/Lang"
import { FormulaMath } from "./FormulaMath"

export function CurrentFormulaSheet({
  system,
  values,
  chosen,
  onChoose,
  onClose,
}: {
  system: SystemId
  values: CurrentInputs
  chosen: string | null
  onChoose: (id: string) => void
  onClose: () => void
}) {
  const { t } = useLang()
  const [tab, setTab] = useState<SystemId>(system)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  const formulas = formulasOf(tab)
  return (
    <div className="fx-screen" role="dialog" aria-modal="true" aria-label={t("Fórmulas")}>
      <header className="fx-head">
        <h2>{t("Fórmulas")}</h2>
      </header>
      <div className="std-tabs fx-type-tabs" role="tablist" aria-label={t("Tipo de corriente")}>
        {CURRENT_GROUPS.map((group) => (
          <button key={group.id} type="button" role="tab" aria-selected={tab === group.id} onClick={() => setTab(group.id)}>
            {t(group.short)}
          </button>
        ))}
      </div>
      <div className="fx-body fx-current-body">
        <h3 className="fx-group">{t(CURRENT_GROUPS.find((group) => group.id === tab)?.label ?? "")}</h3>
        <p className="fx-note">{t("Las fórmulas destacadas se pueden usar con los datos introducidos.")}</p>
        {formulas.map((formula) => {
          const ready = tab === system && formulaReady(formula, values, system)
          const active = ready && chosen === formula.id
          return (
            <button
              key={formula.id}
              type="button"
              className={`fx-formula${ready ? " is-ready" : ""}${active ? " is-chosen" : ""}`}
              disabled={!ready}
              aria-label={formula.text}
              onClick={() => {
                onChoose(formula.id)
                onClose()
              }}
            >
              <FormulaMath math={formula.math} />
            </button>
          )
        })}
      </div>
      <button type="button" className="fx-ok" onClick={onClose}>
        {t("Aceptar")}
      </button>
    </div>
  )
}
