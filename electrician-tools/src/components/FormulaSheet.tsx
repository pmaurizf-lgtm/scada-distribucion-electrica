import { useEffect, useState } from "react"
import type { FlowNode, FormulaBook, FormulaPage } from "../data/screenFormulas"
import { useLang } from "../i18n/Lang"

const FLOW_W = 340
const MAIN_X = 222
const RAIL_X = 10
const BOX_W = 176
const DIA_W = 100
const SIDE_X = 62

function wrap(text: string, max: number): string[] {
  const words = text.split(" ")
  const lines: string[] = []
  let line = ""
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (next.length > max && line) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

function Lines({ x, y, lines, fill }: { x: number; y: number; lines: string[]; fill: string }) {
  const start = y - ((lines.length - 1) * 13) / 2
  return (
    <text x={x} y={start} textAnchor="middle" fill={fill} fontSize="12" fontWeight="700">
      {lines.map((line, index) => (
        <tspan key={line + index} x={x} dy={index === 0 ? 0 : 13}>
          {line}
        </tspan>
      ))}
    </text>
  )
}

function Arrow({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#9aabbc" strokeWidth="2" markerEnd="url(#fx-arrow)" />
}

function Flow({ nodes }: { nodes: FlowNode[] }) {
  const { t } = useLang()
  let y = 8
  const parts: { node: FlowNode; top: number; h: number; mid: number }[] = []
  for (const node of nodes) {
    const lines = wrap(t(node.text), node.kind === "ask" ? 18 : 22)
    const h = node.kind === "ask" ? Math.max(96, 40 + lines.length * 14) : node.kind === "start" || node.kind === "end" ? 40 : Math.max(44, 18 + lines.length * 14)
    parts.push({ node, top: y, h, mid: y + h / 2 })
    y += h + (node.kind === "ask" ? 118 : 28)
  }
  const height = y + 36

  return (
    <svg className="fx-flow" viewBox={`0 0 ${FLOW_W} ${height}`} role="img" aria-label={t("Diagrama de flujo")}>
      <defs>
        <marker id="fx-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#9aabbc" />
        </marker>
        <marker id="fx-arrow-back" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#f0b429" />
        </marker>
      </defs>
      {parts.map((part, index) => {
        const next = parts[index + 1]
        const node = part.node
        const lines = wrap(t(node.text), node.kind === "ask" ? 18 : 22)
        return (
          <g key={`${node.kind}-${index}`}>
            {node.kind === "start" || node.kind === "end" ? (
              <>
                <ellipse cx={MAIN_X} cy={part.mid} rx="62" ry="18" fill={node.kind === "end" ? "#163528" : "#1b2531"} stroke={node.kind === "end" ? "#2fbf71" : "#9aabbc"} strokeWidth="2" />
                <Lines x={MAIN_X} y={part.mid + 4} lines={lines} fill="#e8eef4" />
              </>
            ) : null}
            {node.kind === "step" ? (
              <>
                <rect x={MAIN_X - BOX_W / 2} y={part.top} width={BOX_W} height={part.h} rx="4" fill="#141b24" stroke="#9aabbc" strokeWidth="2" />
                <Lines x={MAIN_X} y={part.mid + 4} lines={lines} fill="#e8eef4" />
              </>
            ) : null}
            {node.kind === "ask" ? (
              <>
                <polygon
                  points={`${MAIN_X},${part.top} ${MAIN_X + DIA_W},${part.mid} ${MAIN_X},${part.top + part.h} ${MAIN_X - DIA_W},${part.mid}`}
                  fill="#102033"
                  stroke="#4ea3ff"
                  strokeWidth="2"
                />
                <Lines x={MAIN_X} y={part.mid + 4} lines={lines} fill="#e8eef4" />
                <path
                  d={`M ${MAIN_X - DIA_W} ${part.mid} L ${SIDE_X} ${part.mid} L ${SIDE_X} ${part.top + part.h + 10}`}
                  fill="none"
                  stroke="#f0b429"
                  strokeWidth="2"
                  markerEnd="url(#fx-arrow)"
                />
                <text x={(MAIN_X - DIA_W + SIDE_X) / 2} y={part.mid - 6} textAnchor="middle" fill="#f0b429" fontSize="12" fontWeight="800">
                  NO
                </text>
                <rect x="14" y={part.top + part.h + 10} width="108" height="44" rx="4" fill="#141b24" stroke="#f0b429" strokeWidth="2" />
                <Lines x={SIDE_X + 6} y={part.top + part.h + 36} lines={wrap(t(node.no), 13)} fill="#e8eef4" />
                <path
                  d={`M ${SIDE_X} ${part.top + part.h + 54} L ${SIDE_X} ${part.top + part.h + 72} L ${RAIL_X} ${part.top + part.h + 72} L ${RAIL_X} ${part.mid + 22} L ${MAIN_X - DIA_W + (22 / (part.h / 2)) * DIA_W} ${part.mid + 22}`}
                  fill="none"
                  stroke="#f0b429"
                  strokeWidth="2"
                  markerEnd="url(#fx-arrow-back)"
                />
                <text x={RAIL_X + 14} y={part.mid + 8} fill="#f0b429" fontSize="10" fontWeight="700">
                  vuelve
                </text>
              </>
            ) : null}
            {next ? (
              <>
                <Arrow x1={MAIN_X} y1={part.top + part.h} x2={MAIN_X} y2={next.top - 1} />
                {node.kind === "ask" ? (
                  <text x={MAIN_X + 10} y={part.top + part.h + 16} fill="#2fbf71" fontSize="12" fontWeight="800">
                    SÍ
                  </text>
                ) : null}
              </>
            ) : null}
          </g>
        )
      })}
    </svg>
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
