import { useEffect, useState } from "react"
import { formulaReady } from "../calc/sheetEval"
import type { FlowNode } from "../data/screenFormulas"
import { sheetBook, type SheetBook, type SheetFormula, type SheetGroup } from "../data/sheetFormulas"
import { useLang } from "../i18n/Lang"
import { FormulaMath } from "./FormulaMath"

const FLOW_W = 340
const MAIN_X = 214
const BOX_W = 148
const DIA_W = 78
const SIDE_W = 96
const SIDE_X = 54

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

function Lines({ x, y, lines, fill, size = 10 }: { x: number; y: number; lines: string[]; fill: string; size?: number }) {
  const step = size + 1
  const start = y - ((lines.length - 1) * step) / 2
  return (
    <text x={x} y={start} textAnchor="middle" fill={fill} fontSize={size} fontWeight="600">
      {lines.map((line, index) => (
        <tspan key={line + index} x={x} dy={index === 0 ? 0 : step}>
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
    const lines = wrap(t(node.text), node.kind === "ask" ? 16 : 20)
    const h = node.kind === "ask" ? Math.max(64, 28 + lines.length * 11) : node.kind === "start" || node.kind === "end" ? 28 : Math.max(30, 12 + lines.length * 11)
    parts.push({ node, top: y, h, mid: y + h / 2 })
    y += h + (node.kind === "ask" ? 40 : 26)
  }
  const height = y + 20

  return (
    <svg className="fx-flow" viewBox={`0 0 ${FLOW_W} ${height}`} role="img" aria-label={t("Diagrama de flujo")}>
      <defs>
        <marker id="fx-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4.5" markerHeight="4.5" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#9aabbc" />
        </marker>
        <marker id="fx-arrow-back" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4.5" markerHeight="4.5" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#f0b429" />
        </marker>
      </defs>
      {parts.map((part, index) => {
        const next = parts[index + 1]
        const node = part.node
        const lines = wrap(t(node.text), node.kind === "ask" ? 16 : 20)
        return (
          <g key={`${node.kind}-${index}`}>
            {node.kind === "start" || node.kind === "end" ? (
              <>
                <ellipse cx={MAIN_X} cy={part.mid} rx="46" ry="13" fill={node.kind === "end" ? "#163528" : "#1b2531"} stroke={node.kind === "end" ? "#2fbf71" : "#9aabbc"} strokeWidth="1.6" />
                <Lines x={MAIN_X} y={part.mid + 4} lines={lines} fill="#e8eef4" />
              </>
            ) : null}
            {node.kind === "step" ? (
              <>
                <rect x={MAIN_X - BOX_W / 2} y={part.top} width={BOX_W} height={part.h} rx="3" fill="#141b24" stroke="#9aabbc" strokeWidth="1.6" />
                <Lines x={MAIN_X} y={part.mid + 4} lines={lines} fill="#e8eef4" />
              </>
            ) : null}
            {node.kind === "ask" ? (
              <>
                <polygon
                  points={`${MAIN_X},${part.top} ${MAIN_X + DIA_W},${part.mid} ${MAIN_X},${part.top + part.h} ${MAIN_X - DIA_W},${part.mid}`}
                  fill="#102033"
                  stroke="#4ea3ff"
                  strokeWidth="1.6"
                />
                <Lines x={MAIN_X} y={part.mid + 3} lines={lines} fill="#e8eef4" />
                <path
                  d={`M ${MAIN_X - DIA_W} ${part.mid} L ${SIDE_X + SIDE_W / 2} ${part.mid}`}
                  fill="none"
                  stroke="#f0b429"
                  strokeWidth="1.6"
                  markerEnd="url(#fx-arrow)"
                />
                <text x={(MAIN_X - DIA_W + SIDE_X + SIDE_W / 2) / 2} y={part.mid - 5} textAnchor="middle" fill="#f0b429" fontSize="10" fontWeight="600">
                  NO
                </text>
                <rect x={SIDE_X - SIDE_W / 2} y={part.mid - 18} width={SIDE_W} height="36" rx="3" fill="#141b24" stroke="#f0b429" strokeWidth="1.6" />
                <Lines x={SIDE_X} y={part.mid + 3} lines={wrap(t(node.no), 12)} fill="#e8eef4" size={9} />
                <path
                  d={`M ${SIDE_X} ${part.mid - 18} L ${SIDE_X} ${part.top - 16} L ${MAIN_X} ${part.top - 16}`}
                  fill="none"
                  stroke="#f0b429"
                  strokeWidth="1.6"
                  markerEnd="url(#fx-arrow-back)"
                />
                <text x={SIDE_X + 8} y={part.top - 20} fill="#f0b429" fontSize="9" fontWeight="600">
                  vuelve
                </text>
              </>
            ) : null}
            {next ? (
              <>
                <Arrow x1={MAIN_X} y1={part.top + part.h} x2={MAIN_X} y2={next.top - 1} />
                {node.kind === "ask" ? (
                  <text x={MAIN_X + 8} y={part.top + part.h + 13} fill="#2fbf71" fontSize="10" fontWeight="600">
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

function readyOf(formula: SheetFormula, values: Record<string, string>): boolean {
  const system = values.system || values.sys
  if (formula.system && system && formula.system !== system) return false
  if (formula.needs) {
    return formula.needs.every((id) => {
      const raw = values[id]
      return raw != null && raw.trim() !== ""
    })
  }
  if (formula.rel !== "=") {
    return Object.values(values).some((value) => value.trim() !== "")
  }
  return formulaReady(formula.text, values)
}

function GroupBody({
  group,
  values,
  chosen,
  onChoose,
}: {
  group: SheetGroup
  values: Record<string, string>
  chosen: string | null
  onChoose?: (id: string) => void
}) {
  const { t } = useLang()
  return (
    <>
      {group.flow ? <Flow nodes={group.flow} /> : null}
      <h3 className="fx-group">{t(group.label)}</h3>
      <p className="fx-note">{t("Las fórmulas destacadas se pueden usar con los datos introducidos.")}</p>
      {group.formulas.map((formula) => {
        const ready = readyOf(formula, values)
        const active = ready && chosen === formula.id
        return (
          <button
            key={formula.id}
            type="button"
            className={`fx-formula${ready ? " is-ready" : ""}${active ? " is-chosen" : ""}`}
            disabled={!ready || !onChoose}
            aria-label={formula.text}
            onClick={() => onChoose?.(formula.id)}
          >
            <FormulaMath math={formula.math} lhs={formula.lhs} rel={formula.rel} label={formula.text} />
          </button>
        )
      })}
      {group.legend && group.legend.length > 0 ? (
        <ul className="fx-legend">
          {group.legend.map((item) => (
            <li key={item.symbol}>
              <strong>{item.symbol}</strong> {t(item.text)}
            </li>
          ))}
        </ul>
      ) : null}
      {group.notes?.map((note) => (
        <p key={note} className="fx-note">
          {t(note)}
        </p>
      ))}
    </>
  )
}

export function FormulaSheet({
  sheetId,
  book,
  start,
  values,
  chosen,
  onChoose,
  onClose,
}: {
  sheetId?: string
  book?: SheetBook
  start?: string
  values?: Record<string, string>
  chosen?: string | null
  onChoose?: (id: string) => void
  onClose: () => void
}) {
  const { t } = useLang()
  const view = book ?? (sheetId ? sheetBook(sheetId) : null)
  const system = values?.system || values?.sys
  const first = start && view?.groups.some((group) => group.id === start) ? start : system && view?.groups.some((group) => group.id === system) ? system : (view?.tabs?.[0]?.id ?? view?.groups[0]?.id ?? "main")
  const [tab, setTab] = useState(first)
  const group = view?.groups.find((item) => item.id === tab) ?? view?.groups[0]

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  if (!view || !group) return null

  return (
    <div className="fx-screen" role="dialog" aria-modal="true" aria-label={t("Fórmulas")}>
      <header className="fx-head">
        <h2>{t("Fórmulas")}</h2>
      </header>
      {view.tabs ? (
        <div className="std-tabs fx-type-tabs" role="tablist" aria-label={t("Fórmulas")}>
          {view.tabs.map((item) => (
            <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)}>
              {t(item.short)}
            </button>
          ))}
        </div>
      ) : null}
      <div className="fx-body fx-current-body">
        <GroupBody
          group={group}
          values={values ?? {}}
          chosen={chosen ?? null}
          onChoose={
            onChoose
              ? (id) => {
                  onChoose(id)
                  onClose()
                }
              : undefined
          }
        />
      </div>
      <button type="button" className="fx-ok" onClick={onClose}>
        {t("Aceptar")}
      </button>
    </div>
  )
}
