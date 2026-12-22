import { useEffect, useState } from "react"
import type { FlowNode, FormulaBook, FormulaPage } from "../data/screenFormulas"
import { useLang } from "../i18n/Lang"

function Flow({ nodes }: { nodes: FlowNode[] }) {
  const { t } = useLang()
  return (
    <ol className="fx-flow">
      {nodes.map((node, index) => (
        <li key={`${node.kind}-${index}`} className={`fx-node fx-${node.kind}`}>
          {node.kind === "ask" ? (
            <>
              <div className="fx-ask">
                <span>{t(node.text)}</span>
              </div>
              <div className="fx-branch">
                <div className="fx-no">
                  <b>NO</b>
                  <span>{t(node.no)}</span>
                  {node.loop ? <i>vuelve a la elección</i> : null}
                </div>
                <div className="fx-yes">
                  <b>SÍ</b>
                </div>
              </div>
            </>
          ) : (
            <div className={node.kind === "end" ? "fx-end" : "fx-step"}>{t(node.text)}</div>
          )}
        </li>
      ))}
    </ol>
  )
}

function Page({ page }: { page: FormulaPage }) {
  const { t } = useLang()
  return (
    <>
      {page.flow ? <Flow nodes={page.flow} /> : null}
      <div className="fx-cards">
        {page.cards.map((card) => (
          <p key={card} className="fx-card">
            {t(card)}
          </p>
        ))}
      </div>
      {page.legend.length > 0 ? (
        <ul className="fx-legend">
          {page.legend.map((item) => (
            <li key={item.symbol}>
              <strong>{item.symbol}</strong> {t(item.text)}
            </li>
          ))}
        </ul>
      ) : null}
      {page.note ? <p className="fx-note">{t(page.note)}</p> : null}
    </>
  )
}

export function FormulaSheet({ book, start, onClose }: { book: FormulaBook; start?: string; onClose: () => void }) {
  const { t } = useLang()
  const first = start && book.pages[start] ? start : (book.tabs?.[0]?.id ?? "main")
  const [tab, setTab] = useState(first)
  const page = book.pages[tab] ?? book.pages.main

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  if (!page) return null

  return (
    <div className="fx-screen" role="dialog" aria-modal="true" aria-label={t("Fórmulas")}>
      <header className="fx-head">
        <h2>{t("Fórmulas")}</h2>
      </header>
      {book.tabs ? (
        <div className="std-tabs" role="tablist" aria-label={t("Norma")}>
          {book.tabs.map((item) => (
            <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
      <div className="fx-body">
        <Page page={page} />
      </div>
      <button type="button" className="fx-ok" onClick={onClose}>
        {t("Aceptar")}
      </button>
    </div>
  )
}
