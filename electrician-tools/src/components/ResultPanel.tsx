import { formatQty } from "../calc/format"
import { parseEquation, type ParsedEquation } from "../calc/formulaParse"
import type { Outcome } from "../calc/outcome"
import type { MathNode } from "../data/currentFormulas"
import { useLang } from "../i18n/Lang"
import { FormulaMath } from "./FormulaMath"
import { WaveChart } from "./WaveChart"

function parsedFormulas(text: string): ParsedEquation[] | null {
  const chunks = text.split(/\s*;\s*/).map((item) => item.trim()).filter(Boolean)
  if (chunks.length === 0) return null
  const parsed: ParsedEquation[] = []
  for (const chunk of chunks) {
    const direct = parseEquation(chunk)
    if (direct) {
      parsed.push(direct)
      continue
    }
    const cut = chunk.indexOf(":")
    const rest = cut > 0 ? chunk.slice(cut + 1).trim() : ""
    const labeled = rest ? parseEquation(rest) : null
    if (!labeled) return null
    parsed.push(labeled)
  }
  return parsed
}

export function Formula({ text, math }: { text: string; math?: MathNode }) {
  const { t } = useLang()
  const parsed = math ? null : parsedFormulas(text)
  return (
    <div className="formula">
      <span>{t("Fórmula")}</span>
      {math ? <FormulaMath math={math} label={text} /> : null}
      {!math && parsed
        ? parsed.map((item) => <FormulaMath key={item.text} math={item.rhs} lhs={item.lhs} rel={item.rel} label={item.text} />)
        : null}
      {!math && !parsed ? t(text) : null}
    </div>
  )
}

export function Banner({ tone, children }: { tone: "miss" | "bad"; children: string }) {
  const { t } = useLang()
  return (
    <div className={`banner ${tone}`} role="status">
      {t(children)}
    </div>
  )
}

export function ResultPanel({ outcome }: { outcome: Outcome }) {
  const { t } = useLang()
  if (outcome.lines.length === 0 && outcome.badges.length === 0) return null
  return (
    <section className="result" aria-live="polite">
      <p className="result-kicker">{t("Resultados")}</p>
      {outcome.badges.map((badge) => (
        <p className="badge" key={badge}>
          {t(badge)}
        </p>
      ))}
      {outcome.lines.map((line, index) => (
        <p key={`${line.label}-${line.unit}-${index}`} className={line.primary ? "primary-line" : "secondary-line"}>
          <span>{t(line.label)}</span>
          <strong>
            {line.text ? t(line.text) : `${formatQty(line.value)}${line.unit ? ` ${line.unit}` : ""}`}
          </strong>
        </p>
      ))}
    </section>
  )
}

export function OutcomeBody({ outcome, math }: { outcome: Outcome; math?: MathNode }) {
  const { t } = useLang()
  return (
    <>
      <Formula text={outcome.formula} math={math} />
      {outcome.status !== "ok" ? (
        <Banner tone={outcome.status === "missing" ? "miss" : "bad"}>{outcome.message}</Banner>
      ) : null}
      {outcome.status !== "invalid" ? <ResultPanel outcome={outcome} /> : null}
      {outcome.warnings.length > 0 ? (
        <ul className="warns">
          {outcome.warnings.map((warning) => (
            <li key={warning}>{t(warning)}</li>
          ))}
        </ul>
      ) : null}
      {outcome.notes.length > 0 && outcome.status !== "invalid" ? (
        <ul className="notes">
          {outcome.notes.map((note) => (
            <li key={note}>{t(note)}</li>
          ))}
        </ul>
      ) : null}
      {outcome.status === "ok" && outcome.wave ? <WaveChart wave={outcome.wave} /> : null}
    </>
  )
}
