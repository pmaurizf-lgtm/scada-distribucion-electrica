import { useMemo, useState } from "react"
import {
  CUSTOM_SUPPLY,
  SUPPLY_PAIRS,
  calcLoad,
  designTotal,
  formatFormCurrent,
  formatListCurrent,
  formatPower,
  formatTotalCurrent,
  parseLoadFactors,
  powerInUnit,
  resolveSupply,
  supplyOf,
  wattsOf,
  type LoadSys,
  type SupplyId,
  type SupplyVolts,
} from "../calc/designLoads"
import { POWER_ACTIVE } from "../calc/fieldUnits"
import { parseNum } from "../calc/parse"
import { useLang } from "../i18n/Lang"
import { SelectField } from "./controls"
import { FormulaSheet } from "./FormulaSheet"
import { NumberField } from "./Fields"

type Draft = {
  name: string
  sys: LoadSys
  p: string
  pUnit: string
  i: string
  cos: string
  eta: string
  qty: string
  ku: string
  source: "p" | "i"
}

type SavedLoad = Draft & { id: string }

const SYS_OPTIONS = [
  { value: "dc", label: "Continua" },
  { value: "1", label: "Alterna monofásica" },
  { value: "2", label: "Alterna bifásica" },
  { value: "3", label: "Alterna trifásica" },
]

const SCREEN_GUIDE = [
  {
    title: "Corriente de empleo",
    text: "Corriente a tomar en consideración para determinar las características de los elementos de un circuito.",
  },
  { title: "Tensión de funcionamiento", text: "Tensión fase-fase / tensión fase-neutro." },
  { title: "Tensión de línea", text: "Voltaje de línea (fase-fase)." },
  { title: "Tensión monofásica", text: "Tensión entre fase y neutro." },
  {
    title: "Factor de simultaneidad",
    text: "Factor correctivo si las cargas no se utilizan al mismo tiempo. Valor entre 0 y 1.",
  },
]

const LOAD_GUIDE = [
  { title: "Nombre de la carga", text: "Puede asignar un nombre a la carga para ubicarla fácilmente en la lista de cargas." },
  {
    title: "Tipo de corriente",
    text: "En corriente continua (CC), la corriente fluye desde el polo positivo al polo negativo de manera constante a lo largo del tiempo. La corriente alterna (CA), por otro lado, invierte su dirección y amplitud a lo largo del tiempo con una frecuencia constante. El sistema monofásico consta de dos conductores, uno activo (la fase) y otro con potencial cero (el neutro). El sistema bifásico consta de dos conductores de fase y en el sistema de tres conductores se distribuye también el conductor neutro. El sistema trifásico está formado por tres conductores de fase y en el sistema de cuatro hilos también se distribuye el conductor neutro.",
  },
  { title: "Potencia", text: "Potencia máxima absorbida por un dispositivo durante su funcionamiento." },
  { title: "Corriente", text: "Corriente máxima absorbida por un dispositivo durante su funcionamiento." },
  {
    title: "Factor de potencia",
    text: "Relación entre la potencia activa y la potencia aparente. Cos φ (φ = ángulo de fase entre voltaje y corriente). Valor entre 0 y 1. Cuando no se dispone de los datos de placa, asumir un valor del factor de potencia de 0,9 es aceptable en la mayoría de los casos. Para cargas puramente resistivas (estufas eléctricas, hornos tradicionales, calentadores de agua), el cos φ es 1,0. En la electrónica moderna (PC, fuentes de alimentación conmutadas de calidad, controladores LED) a menudo se incluye un circuito PFC (Power Factor Correction) activo que eleva el factor de potencia entre 0,95 y 0,99. En electrodomésticos con motores pequeños (refrigeradores, ventiladores, lavadoras no inverter), el cos φ puede bajar entre 0,75 y 0,85.",
  },
  {
    title: "Eficiencia",
    text: "Relación entre la potencia de salida del eje y la potencia de entrada eléctrica. La eficiencia del motor varía entre el 70 y el 96%. Modifique este valor solo en presencia de motores, en todos los demás casos deje el valor al 100%.",
  },
  { title: "Cantidad", text: "Número de cargas conectadas a la misma línea." },
  {
    title: "Factor de utilización",
    text: "Relación entre la potencia media absorbida por el usuario y su potencia nominal. Valor entre 0 y 1.",
  },
  {
    title: "Potencia efectiva",
    text: "Potencia que se estima que será absorbida por las cargas teniendo en cuenta el factor de utilización.",
  },
  {
    title: "Corriente de empleo",
    text: "Corriente a tomar en consideración para determinar las características de los elementos de un circuito.",
  },
]

function blankDraft(n: number): Draft {
  return { name: `Carga #${n}`, sys: "1", p: "", pUnit: "W", i: "", cos: "0,9", eta: "100", qty: "1", ku: "1", source: "p" }
}

function calcDraft(draft: Draft, supply: SupplyVolts | null) {
  if (!supply) return { ok: false as const, message: "Faltan datos: tensión de línea y tensión fase-neutro." }
  const factors = parseLoadFactors(draft.cos, draft.eta, draft.qty, draft.ku)
  const powerW = draft.p.trim() ? wattsOf(draft.p, draft.pUnit) : null
  const currentA = draft.i.trim() ? parseNum(draft.i) : null
  const source = draft.source === "i" && currentA != null ? "i" : powerW != null ? "p" : currentA != null ? "i" : "p"
  return calcLoad({ sys: draft.sys, powerW, currentA, source, ...factors }, supply)
}

function shownDraft(draft: Draft, supply: SupplyVolts | null, lang: "es" | "en"): Draft {
  const out = calcDraft(draft, supply)
  if (!out.ok) return draft
  if (draft.source === "i") {
    const shown = powerInUnit(out.powerW, draft.pUnit)
    return { ...draft, p: shown == null ? draft.p : formatPower(shown, lang) }
  }
  return { ...draft, i: formatFormCurrent(out.currentA, lang) }
}

function Guide({ title, items, onClose }: { title: string; items: { title: string; text: string }[]; onClose: () => void }) {
  const { t } = useLang()
  return (
    <div className="fx-screen ib-guide" role="dialog" aria-modal="true" aria-label={t(title)}>
      <header className="fx-head">
        <h2>{t(title)}</h2>
      </header>
      <div className="fx-body">
        {items.map((item) => (
          <section key={item.title} className="ib-guide-card">
            <h3>{t(item.title)}</h3>
            <p>{t(item.text)}</p>
          </section>
        ))}
      </div>
      <button type="button" className="fx-ok" onClick={onClose}>
        {t("Aceptar")}
      </button>
    </div>
  )
}

export function DesignCurrentScreen() {
  const { t, lang } = useLang()
  const [supply, setSupply] = useState<SupplyId>("690/400")
  const [customLine, setCustomLine] = useState("690")
  const [customPhase, setCustomPhase] = useState("400")
  const [fc, setFc] = useState("1")
  const resolved = resolveSupply(supply, customLine, customPhase)
  const volts = resolved.ok ? resolved.supply : null
  const [loads, setLoads] = useState<SavedLoad[]>([])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [formulas, setFormulas] = useState(false)
  const [guide, setGuide] = useState<"screen" | "load" | null>(null)
  const [nextN, setNextN] = useState(1)

  const rows = useMemo(
    () =>
      loads.map((load) => {
        const out = calcDraft(load, volts)
        return { load, out }
      }),
    [loads, volts, lang],
  )

  const total = useMemo(() => {
    const ready = rows.flatMap((row) => {
      if (!row.out.ok) return []
      const factors = parseLoadFactors(row.load.cos, row.load.eta, row.load.qty, row.load.ku)
      if (factors.ku == null || factors.qty == null) return []
      return [{ currentA: row.out.currentA, ku: factors.ku, qty: factors.qty }]
    })
    if (ready.length !== loads.length) return null
    return designTotal(ready, fc)
  }, [rows, loads.length, fc])

  const live = draft ? calcDraft(draft, volts) : null
  const shown = draft ? shownDraft(draft, volts, lang) : null

  function openNew() {
    setEditing(null)
    setDraft(blankDraft(nextN))
  }

  function openLoad(load: SavedLoad) {
    setEditing(load.id)
    setDraft({ ...load })
  }

  function patch(partial: Partial<Draft>) {
    setDraft((current) => (current ? { ...current, ...partial } : current))
  }

  function save() {
    if (!draft) return
    const ready = shownDraft(draft, volts, lang)
    const out = calcDraft(ready, volts)
    if (!out.ok) return
    if (editing) {
      setLoads((current) => current.map((item) => (item.id === editing ? { ...ready, id: editing } : item)))
    } else {
      setLoads((current) => [...current, { ...ready, id: `load-${nextN}` }])
      setNextN((n) => n + 1)
    }
    setDraft(null)
    setEditing(null)
  }

  function remove() {
    if (!editing) return
    setLoads((current) => current.filter((item) => item.id !== editing))
    setDraft(null)
    setEditing(null)
  }

  return (
    <div className="ib-screen">
      <div className="ib-toolbar">
        <button type="button" className="fx" onClick={() => setFormulas(true)}>
          f(x)
        </button>
        <button type="button" className="ib-tool" onClick={() => setGuide("screen")}>
          {t("Info")}
        </button>
        <button type="button" className="ib-add" id="add-load" onClick={openNew} aria-label={t("Añadir carga")}>
          +
        </button>
      </div>

      <SelectField
        id="supply"
        label="Tensión de funcionamiento"
        value={supply}
        options={[...SUPPLY_PAIRS.map((item) => ({ value: item.id, label: item.label })), { value: CUSTOM_SUPPLY, label: "Personalizado" }]}
        onChange={(value) => {
          const next = value as SupplyId
          if (next === CUSTOM_SUPPLY && supply !== CUSTOM_SUPPLY) {
            const preset = supplyOf(supply)
            setCustomLine(String(preset.line))
            setCustomPhase(String(preset.phase))
          }
          setSupply(next)
        }}
      />
      {supply === CUSTOM_SUPPLY ? (
        <>
          <NumberField id="custom-line" label="Tensión de línea" unit="V" value={customLine} onChange={setCustomLine} />
          <NumberField id="custom-phase" label="Tensión fase-neutro" unit="V" value={customPhase} onChange={setCustomPhase} />
        </>
      ) : null}
      {!resolved.ok ? (
        <p className="banner miss" role="status">
          {t(resolved.message)}
        </p>
      ) : null}
      <NumberField id="fc" label="Factor de simultaneidad" value={fc} onChange={setFc} />

      {loads.length === 0 ? (
        <div className="ib-empty" role="status">
          <strong>{t("La lista está vacía")}</strong>
          <p>{t('Presione el botón "+" y agregue la primera carga')}</p>
        </div>
      ) : (
        <ul className="ib-list">
          {rows.map(({ load, out }) => (
            <li key={load.id}>
              <button type="button" className="ib-row" onClick={() => openLoad(load)}>
                <span>{load.name}</span>
                <span className="ib-row-i">{out.ok ? formatListCurrent(out.currentA, lang) : t("Sin calcular")}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {loads.length > 0 && total?.ok ? (
        <p className="ib-total">
          {t("Corriente de empleo")}: {formatTotalCurrent(total.ib, lang)}
        </p>
      ) : null}
      {loads.length > 0 && total && !total.ok ? (
        <p className="banner miss" role="status">
          {t(total.message)}
        </p>
      ) : null}

      {formulas ? <FormulaSheet sheetId="ib" onClose={() => setFormulas(false)} /> : null}
      {guide === "screen" ? <Guide title="Corriente de empleo" items={SCREEN_GUIDE} onClose={() => setGuide(null)} /> : null}

      {draft && shown ? (
        <div className="fx-screen ib-load" role="dialog" aria-modal="true" aria-label={t("Datos de la carga")}>
          <header className="ib-load-head">
            <button type="button" className="back" onClick={() => { setDraft(null); setEditing(null) }}>
              {t("Volver")}
            </button>
            <h2>{t("Datos de la carga")}</h2>
            <button type="button" className="ib-tool" onClick={() => setGuide("load")}>
              {t("Info")}
            </button>
            {editing ? (
              <button type="button" className="ib-tool ib-del" id="load-delete" onClick={remove}>
                {t("Borrar")}
              </button>
            ) : null}
          </header>
          <div className="fx-body">
            <div className="field">
              <label htmlFor="load-name">{t("Nombre de la carga")}</label>
              <div className="control">
                <input id="load-name" value={draft.name} onChange={(event) => patch({ name: event.target.value })} />
              </div>
            </div>
            <SelectField
              id="load-sys"
              label="Tipo de corriente"
              value={draft.sys}
              options={SYS_OPTIONS}
              onChange={(value) => patch({ sys: value as LoadSys })}
            />
            <NumberField
              id="load-p"
              label="Potencia"
              unit={draft.pUnit}
              unitValue={draft.pUnit}
              choices={POWER_ACTIVE}
              value={draft.source === "i" ? shown.p : draft.p}
              onChange={(value) => patch({ p: value, source: "p" })}
              onUnitChange={(unit) => {
                const watts = draft.p.trim() ? wattsOf(draft.p, draft.pUnit) : null
                const shownWatts = watts == null ? null : powerInUnit(watts, unit)
                patch({ pUnit: unit, p: shownWatts == null ? draft.p : formatPower(shownWatts, lang) })
              }}
            />
            <NumberField
              id="load-i"
              label="Corriente"
              unit="A"
              value={draft.source === "p" && draft.p.trim() ? shown.i : draft.i}
              onChange={(value) => patch({ i: value, source: "i" })}
            />
            <NumberField id="load-cos" label="Factor de potencia" value={draft.cos} onChange={(value) => patch({ cos: value })} />
            <NumberField id="load-eta" label="Eficiencia" unit="%" value={draft.eta} onChange={(value) => patch({ eta: value })} />
            <NumberField id="load-n" label="Cantidad" value={draft.qty} onChange={(value) => patch({ qty: value })} />
            <NumberField id="load-ku" label="Factor de utilización" value={draft.ku} onChange={(value) => patch({ ku: value })} />
            <NumberField
              id="load-peff"
              label="Potencia efectiva"
              unit="W"
              value={live?.ok ? formatPower(live.effectiveW, lang) : ""}
              readOnly
              onChange={() => undefined}
            />
            <NumberField
              id="load-ib"
              label="Corriente de empleo"
              unit="A"
              value={live?.ok ? formatFormCurrent(live.currentA, lang) : ""}
              readOnly
              onChange={() => undefined}
            />
            {live && !live.ok && (draft.p.trim() || draft.i.trim()) ? (
              <p className="banner miss" role="status">
                {t(live.message)}
              </p>
            ) : null}
            <button type="button" className="calc-go" id="load-save" onClick={save} disabled={!live?.ok}>
              {t(editing ? "Modificar" : "Añadir")}
            </button>
          </div>
          {guide === "load" ? <Guide title="Guía" items={LOAD_GUIDE} onClose={() => setGuide(null)} /> : null}
        </div>
      ) : null}
    </div>
  )
}
