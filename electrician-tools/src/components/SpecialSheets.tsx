import { useState } from "react"
import { awgToMm2 } from "../calc/fieldUnits"
import { parseNum } from "../calc/parse"
import { invalid } from "../calc/outcome"
import { bladeFuse, diazedFuse, necConduit } from "../calc/seen"
import { useLang } from "../i18n/Lang"
import { formulasFor } from "../data/screenFormulas"
import { CodeTabs, FormulaToggle, GenericForm, SelectField } from "./controls"
import { NumberField } from "./Fields"
import { OutcomeBody } from "./ResultPanel"
import { ReferenceView } from "./ReferenceView"

const CITED = ["14", "12", "10", "8", "6", "4", "3", "2", "1", "1/0", "2/0", "3/0", "4/0"]

function citedFromMm2(raw: string): string | null {
  const mm2 = parseNum(raw)
  if (mm2 == null) return null
  const hit = CITED.find((label) => {
    const area = awgToMm2(label)
    return area != null && Math.abs(area - mm2) / area < 0.02
  })
  return hit ?? null
}

export function ConduitSheet() {
  const { t } = useLang()
  const [tab, setTab] = useState<"iec" | "cei" | "nec" | "cec">("nec")
  const [race, setRace] = useState("emt")
  const [awg, setAwg] = useState("14")
  const [gaugeUnit, setGaugeUnit] = useState("awg")
  const [qty, setQty] = useState("3")
  const [fill, setFill] = useState("40")
  const [outcome, setOutcome] = useState<ReturnType<typeof necConduit> | null>(null)

  return (
    <div>
      <CodeTabs
        value={tab}
        options={[
          { id: "iec", label: "IEC" },
          { id: "cei", label: "CEI" },
          { id: "nec", label: "NEC" },
          { id: "cec", label: "CEC" },
        ]}
        onChange={(next) => {
          setTab(next)
          setOutcome(null)
        }}
      />
      <FormulaToggle lines={formulasFor("tray") ?? []} />
      {tab !== "nec" ? (
        <p className="banner miss" role="status">
          {t(
            tab === "cec"
              ? "CEC no se calculó en el caso visto y no hay una tabla CEC de llenado citada. No se usan las áreas NEC."
              : "El caso IEC de 3 × 1,5 mm² dio 14,15 mm. Esa cifra no sale de una regla citada, así que IEC y CEI siguen en aviso.",
          )}
        </p>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const size = gaugeUnit === "mm²" ? citedFromMm2(awg) : awg.trim()
            setOutcome(
              size
                ? necConduit({ race, awg: size, qty, fill })
                : invalid("Ese calibre en mm² no coincide con una fila citada de Table 5. No se inventa el área.", "NEC Chapter 9"),
            )
          }}
        >
          <SelectField
            id="race"
            label="Tipo"
            value={race}
            options={[
              { value: "emt", label: "EMT" },
              { value: "rmc", label: "Conducto metálico rígido" },
            ]}
            onChange={setRace}
          />
          <NumberField id="fill" label="Llenado máximo" unit="%" value={fill} onChange={setFill} />
          <NumberField
            id="awg"
            label="THHN / THWN / THWN-2"
            unit="awg"
            unitValue={gaugeUnit}
            field={{ kind: "num", id: "awg", unit: "awg" }}
            value={awg}
            onChange={setAwg}
            onUnitChange={setGaugeUnit}
          />
          <NumberField id="qty" label="Cantidad" value={qty} onChange={setQty} />
          <button className="calc-go" type="submit">
            {t("Calcular")}
          </button>
          {outcome ? <OutcomeBody outcome={outcome} /> : null}
        </form>
      )}
    </div>
  )
}

export function FuseSheet() {
  const { t } = useLang()
  const [tab, setTab] = useState<"mark" | "d" | "nh" | "auto" | "bands" | "dot">("mark")
  return (
    <div>
      <CodeTabs
        value={tab}
        options={[
          { id: "mark", label: "Marcado" },
          { id: "d", label: "D" },
          { id: "nh", label: "NH" },
          { id: "auto", label: "Automoción" },
          { id: "bands", label: "4 bandas" },
          { id: "dot", label: "Punto" },
        ]}
        onChange={setTab}
      />
      <FormulaToggle lines={formulasFor("fuses") ?? []} />
      {tab === "d" ? (
        <GenericForm
          initial={{ color: "rosa" }}
          fields={[{
            kind: "sel",
            id: "color",
            label: "Color",
            options: [
              { value: "rosa", label: "Rosa" },
              { value: "marron", label: "Marrón" },
              { value: "verde", label: "Verde" },
              { value: "rojo", label: "Rojo" },
              { value: "gris", label: "Gris" },
              { value: "azul", label: "Azul" },
              { value: "amarillo", label: "Amarillo" },
            ],
          }]}
          run={diazedFuse}
        />
      ) : null}
      {tab === "auto" ? (
        <GenericForm
          initial={{ color: "azul oscuro" }}
          fields={[{
            kind: "sel",
            id: "color",
            label: "Color",
            options: [
              { value: "azul oscuro", label: "Azul oscuro" },
              { value: "negro", label: "Negro" },
              { value: "gris", label: "Gris" },
              { value: "violeta", label: "Violeta" },
              { value: "rosa", label: "Rosa" },
              { value: "beige", label: "Beige" },
              { value: "marron", label: "Marrón" },
              { value: "rojo", label: "Rojo" },
              { value: "azul", label: "Azul" },
              { value: "amarillo", label: "Amarillo" },
              { value: "transparente", label: "Transparente" },
              { value: "verde", label: "Verde" },
              { value: "cian", label: "Cian" },
              { value: "naranja", label: "Naranja" },
            ],
          }]}
          run={bladeFuse}
        />
      ) : null}
      {tab === "bands" ? (
        <p className="banner miss" role="status">
          {t("El caso de cuatro bandas negras dio 0 A, súper rápido. No hay una regla citada para otras bandas.")}
        </p>
      ) : null}
      {tab === "mark" || tab === "nh" || tab === "dot" ? <ReferenceView id="fuses" /> : null}
    </div>
  )
}
