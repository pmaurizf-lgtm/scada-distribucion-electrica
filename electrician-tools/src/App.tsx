import { useMemo, useState } from "react"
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
import { AwgTable, SheetView } from "./components/SheetView"
import { ReferenceView } from "./components/ReferenceView"
import { referenceFor } from "./data/references"
import { ConduitSheet, FuseSheet } from "./components/SpecialSheets"
import { DesignCurrentScreen } from "./components/DesignCurrentScreen"
import { ToolIcon } from "./components/ToolIcon"
import { FORMULAS } from "./data/formulas"
import { findItem, itemsFor, PRINCIPAL, MOTOR, CONVERSION, RESOURCES, PINOUTS, type CatalogItem, type SectionId } from "./data/catalog"
import { LangSwitch, useLang } from "./i18n/Lang"

const NAV: { id: SectionId; label: string }[] = [
  { id: "principal", label: "Principal" },
  { id: "motor", label: "Motor" },
  { id: "conversion", label: "Conversión" },
  { id: "recursos", label: "Recursos" },
  { id: "patillaje", label: "Patillaje" },
  { id: "formulario", label: "Formulario" },
  { id: "favoritos", label: "Favoritos" },
]

const FAV_KEY = "electrician-favs"

function readFavs(): string[] {
  try {
    const raw = localStorage.getItem(FAV_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : []
  } catch {
    return []
  }
}

function Existing({ id }: { id: string }) {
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

function Menu({ items, section, onOpen }: { items: CatalogItem[]; section: SectionId; onOpen: (id: string) => void }) {
  const { t } = useLang()
  return (
    <ul className="tools">
      {items.map((item) => (
        <li key={item.id}>
          <button type="button" onClick={() => onOpen(item.id)}>
            <ToolIcon section={section} id={item.id} />
            <span className="tool-title">{t(item.title)}</span>
            {item.kind === "ref" ? <span className="tool-kicker">{t(item.notice ? "Aviso" : "Referencia")}</span> : null}
          </button>
        </li>
      ))}
    </ul>
  )
}

export function App() {
  const { t } = useLang()
  const [section, setSection] = useState<SectionId>("principal")
  const [screen, setScreen] = useState<string | null>(null)
  const [favs, setFavs] = useState<string[]>(() => readFavs())

  const formulaItems: CatalogItem[] = useMemo(
    () => FORMULAS.map((entry) => ({ id: entry.id, title: entry.title, kind: "formula" as const })),
    [],
  )

  const favItems = useMemo(() => {
    const all = [...PRINCIPAL, ...MOTOR, ...CONVERSION, ...RESOURCES, ...PINOUTS, ...formulaItems]
    return favs
      .map((key) => {
        const [sec, id] = key.split(":")
        const item = all.find((entry) => entry.id === id)
        return item ? { ...item, id: key, title: item.title, section: sec } : null
      })
      .filter((item): item is CatalogItem & { section: string } => item != null)
  }, [favs, formulaItems])

  function openSection(id: SectionId) {
    setSection(id)
    setScreen(null)
  }

  function toggleFav(key: string) {
    setFavs((current) => {
      const next = current.includes(key) ? current.filter((item) => item !== key) : [...current, key]
      try {
        localStorage.setItem(FAV_KEY, JSON.stringify(next))
      } catch {
        /* private mode */
      }
      return next
    })
  }

  const favKey = screen ? `${section}:${screen}` : ""
  const current =
    section === "formulario"
      ? formulaItems.find((item) => item.id === screen)
      : section === "favoritos" && screen
        ? favItems.find((item) => item.id === screen)
        : screen
          ? findItem(section, screen)
          : undefined

  const openSectionId = (section === "favoritos" && screen?.includes(":") ? (screen.split(":")[0] as SectionId) : section) 
  const openId = section === "favoritos" && screen?.includes(":") ? screen.split(":")[1] : screen
  const opened = openId ? (openSectionId === "formulario" ? formulaItems.find((item) => item.id === openId) : findItem(openSectionId, openId)) : undefined
  const formula = openId ? FORMULAS.find((entry) => entry.id === openId) : undefined

  return (
    <div className="app has-tabs">
      {screen == null ? (
        <>
          <header className="top">
            <div className="top-row">
              <p className="eyebrow">{t(NAV.find((item) => item.id === section)?.label ?? "")}</p>
              <LangSwitch />
            </div>
            <h1>{t("Cálculos eléctricos")}</h1>
            <p>{t("Fichas de obra. Lo que no tiene tabla normativa se queda en aviso, sin inventar amperios.")}</p>
          </header>
          {section === "favoritos" ? (
            favItems.length === 0 ? (
              <p className="hint">{t("La lista de favoritos está vacía.")}</p>
            ) : (
              <Menu items={favItems} section="favoritos" onOpen={setScreen} />
            )
          ) : section === "formulario" ? (
            <Menu items={formulaItems} section="formulario" onOpen={setScreen} />
          ) : (
            <Menu items={itemsFor(section)} section={section} onOpen={setScreen} />
          )}
        </>
      ) : (
        <>
          <header className="calc-bar">
            <div className="calc-bar-row">
              <button type="button" className="back" onClick={() => setScreen(null)}>
                {t("Volver")}
              </button>
              <button type="button" className="fav" aria-pressed={favs.includes(section === "favoritos" ? screen : favKey)} onClick={() => toggleFav(section === "favoritos" ? screen : favKey)}>
                {favs.includes(section === "favoritos" ? screen : favKey) ? "★" : "☆"}
              </button>
              <LangSwitch />
            </div>
            <h1>{t(opened?.title ?? current?.title ?? "")}</h1>
          </header>
          {opened?.kind === "existing" && openId ? <Existing id={openId} /> : null}
          {opened?.kind === "calc" && openId === "tray" ? <ConduitSheet /> : null}
          {opened?.kind === "calc" && openId === "fuses" ? <FuseSheet /> : null}
          {opened?.kind === "calc" && openId === "ib" ? <DesignCurrentScreen /> : null}
          {opened?.kind === "calc" && openId && openId !== "tray" && openId !== "fuses" && openId !== "ib" ? <SheetView id={openId === "ctemp" && openSectionId === "principal" ? "cabletemp" : openId} /> : null}
          {opened?.kind === "ref" ? (
            <>
              {opened.notice && !(openId && referenceFor(openId)?.notice) ? (
                <p className="banner miss" role="status">
                  {t(opened.notice)}
                </p>
              ) : null}
              {opened.lines ? (
                <ul className="notes">
                  {opened.lines.map((line) => (
                    <li key={line}>{t(line)}</li>
                  ))}
                </ul>
              ) : null}
              {openId === "awgt" || openId === "imp" ? <AwgTable /> : null}
              {openId && openId !== "awgt" && openId !== "imp" ? <ReferenceView id={openId} /> : null}
            </>
          ) : null}
          {formula ? (
            <ul className="notes">
              {formula.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          ) : null}
        </>
      )}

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
