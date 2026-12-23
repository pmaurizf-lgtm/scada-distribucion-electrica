import { formatQty } from "../calc/format"
import type { Outcome } from "../calc/outcome"
import type { MathNode } from "../data/currentFormulas"
import { useLang } from "../i18n/Lang"
import { FormulaMath } from "./FormulaMath"
import { WaveChart } from "./WaveChart"

export function Formula({ text, math }: { text: string; math?: MathNode }) {
  const { t } = useLang()
  return (
    <p className="formula">
      <span>{t("Fórmula")}</span>
      {math ? <FormulaMath math={math} label={text} /> : t(text)}
    </p>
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
