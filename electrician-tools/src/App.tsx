import { useState } from "react"
import { CalcScreen } from "./components/CalcScreen"
import { ConverterScreen } from "./components/ConverterScreen"
import { Home } from "./components/Home"
import { StarDeltaScreen, SumScreen } from "./components/NetworkScreens"
import { getTool, initialDraft, TOOLS } from "./tools/registry"
import type { Values } from "./tools/types"

export function App() {
  const [toolId, setToolId] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, Values>>({})
  const tool = toolId ? getTool(toolId) : undefined

  function open(id: string) {
    const found = TOOLS.find((item) => item.id === id)
    if (!found) return
    setDrafts((current) => (current[id] ? current : { ...current, [id]: initialDraft(found) }))
    setToolId(id)
  }

  function update(id: string, value: string) {
    if (!toolId) return
    setDrafts((current) => ({
      ...current,
      [toolId]: { ...current[toolId], [id]: value },
    }))
  }

  return (
    <div className="app">
      {tool == null ? (
        <Home onOpen={open} />
      ) : (
        <>
          <header className="calc-bar">
            <button type="button" className="back" onClick={() => setToolId(null)}>
              Volver
            </button>
            <h1>{tool.title}</h1>
          </header>
          {tool.kind === "form" ? (
            <CalcScreen tool={tool} values={drafts[tool.id] ?? {}} onChange={update} />
          ) : null}
          {tool.kind === "resistors" ? (
            <SumScreen
              singular="Resistencia"
              plural="resistencias"
              unit="Ω"
              kind="r"
              formula="Serie: R = Σ R ;  paralelo: 1/R = Σ 1/R"
            />
          ) : null}
          {tool.kind === "capacitors" ? (
            <SumScreen
              singular="Condensador"
              plural="condensadores"
              unit="µF"
              kind="c"
              formula="Paralelo: C = Σ C ;  serie: 1/C = Σ 1/C"
            />
          ) : null}
          {tool.kind === "stardelta" ? <StarDeltaScreen /> : null}
          {tool.kind === "converter" ? <ConverterScreen /> : null}
        </>
      )}
    </div>
  )
}
