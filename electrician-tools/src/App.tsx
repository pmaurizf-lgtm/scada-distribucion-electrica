import { useState } from "react"
import { ConverterScreen } from "./components/ConverterScreen"
import {
  ActiveScreen,
  ApparentScreen,
  CoordScreen,
  CurrentScreen,
  DropScreen,
  ImpedanceScreen,
  InsulatedScreen,
  MaxDropScreen,
  MaxIscScreen,
  MineralScreen,
  PfScreen,
  ReactiveScreen,
  ResistanceScreen,
  SizingScreen,
  VoltageScreen,
} from "./components/PrincipalScreens"
import { ToolIcon } from "./components/ToolIcon"
import { LangSwitch, useLang } from "./i18n/Lang"

type Section = "principal" | "motor" | "conversion" | "recursos" | "patillaje" | "formulario" | "favoritos"

type Item = { id: string; title: string; soon?: boolean }

const ITEMS: Item[] = [
  { id: "sizing", title: "Dimensionamiento de conductores" },
  { id: "coord", title: "Dimensionamiento de conductores y coordinación del dispositivo de protección" },
  { id: "drop", title: "Cálculo de caída de tensión" },
  { id: "current", title: "Cálculo de la corriente" },
  { id: "voltage", title: "Cálculo de la tensión" },
  { id: "active", title: "Cálculo de la potencia activa" },
  { id: "apparent", title: "Cálculo de la potencia aparente" },
  { id: "reactive", title: "Cálculo de la potencia reactiva" },
  { id: "pf", title: "Cálculo del factor de potencia" },
  { id: "resistance", title: "Cálculo de la resistencia" },
  { id: "impedance", title: "Cálculo de la impedancia" },
  { id: "lmax", title: "Longitud máxima del cable (ΔV)" },
  { id: "lisc", title: "Longitud máxima del cable (Isc)" },
  { id: "insulated", title: "Capacidad de corriente de conductores aislados" },
  { id: "mineral", title: "Conductores desnudos o de aislamiento mineral" },
  { id: "bus", title: "Barras colectoras", soon: true },
  { id: "tray", title: "Dimensionamiento de conductos y bandejas", soon: true },
  { id: "devices", title: "Dimensionamiento de dispositivos", soon: true },
  { id: "scable", title: "Protección de cables contra cortocircuitos", soon: true },
  { id: "k2s2", title: "Energía específica K²S²", soon: true },
  { id: "ib", title: "Corriente de empleo", soon: true },
  { id: "reactance", title: "Reactancia", soon: true },
  { id: "zrx", title: "Impedancia desde R y X", soon: true },
  { id: "pfc", title: "Corrección del factor de potencia", soon: true },
]

const NAV: { id: Section; label: string }[] = [
  { id: "principal", label: "Principal" },
  { id: "motor", label: "Motor" },
  { id: "conversion", label: "Conversión" },
  { id: "recursos", label: "Recursos" },
  { id: "patillaje", label: "Patillaje" },
  { id: "formulario", label: "Formulario" },
  { id: "favoritos", label: "Favoritos" },
]

function Screen({ id }: { id: string }) {
  if (id === "sizing") return <SizingScreen />
  if (id === "coord") return <CoordScreen />
  if (id === "drop") return <DropScreen />
  if (id === "current") return <CurrentScreen />
  if (id === "voltage") return <VoltageScreen />
  if (id === "active") return <ActiveScreen />
  if (id === "apparent") return <ApparentScreen />
  if (id === "reactive") return <ReactiveScreen />
  if (id === "pf") return <PfScreen />
  if (id === "resistance") return <ResistanceScreen />
  if (id === "impedance") return <ImpedanceScreen />
  if (id === "lmax") return <MaxDropScreen />
  if (id === "lisc") return <MaxIscScreen />
  if (id === "insulated") return <InsulatedScreen />
  if (id === "mineral") return <MineralScreen />
  return null
}

export function App() {
  const { t } = useLang()
  const [section, setSection] = useState<Section>("principal")
  const [screen, setScreen] = useState<string | null>(null)
  const current = ITEMS.find((item) => item.id === screen)

  function openSection(id: Section) {
    setSection(id)
    setScreen(null)
  }

  return (
    <div className="app has-tabs">
      {section === "principal" && screen == null ? (
        <>
          <header className="top">
            <div className="top-row">
              <p className="eyebrow">{t("Principal")}</p>
              <LangSwitch />
            </div>
            <h1>{t("Cálculos eléctricos")}</h1>
            <p>{t("Fichas de obra. Lo que no tiene tabla normativa se queda en aviso, sin inventar amperios.")}</p>
          </header>
          <ul className="tools">
            {ITEMS.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => setScreen(item.id)}>
                  <ToolIcon id={item.id} />
                  <span className="tool-title">{t(item.title)}</span>
                  {item.soon ? <span className="tool-kicker">{t("Próximamente")}</span> : null}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {section === "principal" && current?.soon ? (
        <>
          <header className="calc-bar">
            <button type="button" className="back" onClick={() => setScreen(null)}>
              {t("Volver")}
            </button>
            <h1>{t(current.title)}</h1>
            <LangSwitch />
          </header>
          <p className="banner miss" role="status">
            {t("Próximamente.")}
          </p>
          <p className="hint">{t("Esta ficha se ve en el menú y no se calcula: no hay tabla ni fórmula cargada en este lote.")}</p>
        </>
      ) : null}

      {section === "principal" && current && !current.soon ? (
        <>
          <header className="calc-bar">
            <button type="button" className="back" onClick={() => setScreen(null)}>
              {t("Volver")}
            </button>
            <h1>{t(current.title)}</h1>
            <LangSwitch />
          </header>
          <Screen id={current.id} />
        </>
      ) : null}

      {section === "conversion" ? (
        <>
          <header className="top">
            <div className="top-row">
              <p className="eyebrow">{t("Conversión")}</p>
              <LangSwitch />
            </div>
            <h1>{t("Unidades")}</h1>
          </header>
          <ConverterScreen />
        </>
      ) : null}

      {section !== "principal" && section !== "conversion" ? (
        <header className="top">
          <div className="top-row">
            <p className="eyebrow">{t(NAV.find((item) => item.id === section)?.label ?? "")}</p>
            <LangSwitch />
          </div>
          <h1>{t("Llegará con la siguiente captura")}</h1>
          <p>{t("Esta sección se deja preparada y vacía. No invento fichas que todavía no se han visto.")}</p>
        </header>
      ) : null}

      <nav className="tabbar" aria-label={t("Secciones")}>
        {NAV.map((item) => (
          <button key={item.id} type="button" aria-current={section === item.id ? "page" : undefined} onClick={() => openSection(item.id)}>
            {t(item.label)}
          </button>
        ))}
      </nav>
    </div>
  )
}
