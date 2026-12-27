import { useMemo, useState } from "react"
import { GROUPS, TOOLS } from "../tools/registry"

function fold(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
}

export function Home({ onOpen }: { onOpen: (id: string) => void }) {
  const [query, setQuery] = useState("")
  const [group, setGroup] = useState("all")
  const visible = useMemo(() => {
    const q = fold(query.trim())
    return TOOLS.filter((tool) => {
      if (group !== "all" && tool.group !== group) return false
      if (!q) return true
      const groupTitle = GROUPS.find((item) => item.id === tool.group)?.title ?? ""
      return fold(`${tool.title} ${tool.blurb} ${tool.keywords} ${groupTitle}`).includes(q)
    })
  }, [query, group])

  return (
    <>
      <header className="top">
        <p className="eyebrow">En el móvil, sin cuenta</p>
        <h1>Utilidades del electricista</h1>
        <p>Cálculos de obra y cambio de unidades. Todo se hace en el teléfono.</p>
      </header>
      <div className="field">
        <label htmlFor="search">Buscar</label>
        <div className="control">
          <input
            id="search"
            type="search"
            enterKeyHint="search"
            placeholder="Caída, motor, AWG…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>
      <div className="chips" role="tablist" aria-label="Grupos">
        <button type="button" role="tab" aria-selected={group === "all"} onClick={() => setGroup("all")}>
          Todas
        </button>
        {GROUPS.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={group === item.id} onClick={() => setGroup(item.id)}>
            {item.title}
          </button>
        ))}
      </div>
      {visible.length === 0 ? <div className="banner miss">Ningún cálculo coincide con la búsqueda.</div> : null}
      <ul className="tools">
        {visible.map((tool) => {
          const groupTitle = GROUPS.find((item) => item.id === tool.group)?.title
          return (
            <li key={tool.id}>
              <button type="button" onClick={() => onOpen(tool.id)}>
                <span className="tool-kicker">{groupTitle}</span>
                <span className="tool-title">{tool.title}</span>
                <span className="tool-blurb">{tool.blurb}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="foot">Fórmulas de taller. No sustituyen a la norma ni al proyecto.</p>
    </>
  )
}
