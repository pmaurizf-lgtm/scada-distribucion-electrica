import { formatQty } from "../calc/format"
import type { Outcome } from "../calc/outcome"

export function Formula({ text }: { text: string }) {
  return (
    <p className="formula">
      <span>Fórmula</span>
      {text}
    </p>
  )
}

export function Banner({ tone, children }: { tone: "miss" | "bad"; children: string }) {
  return (
    <div className={`banner ${tone}`} role="status">
      {children}
    </div>
  )
}

export function ResultPanel({ outcome }: { outcome: Outcome }) {
  if (outcome.lines.length === 0 && outcome.badges.length === 0) return null
  return (
    <section className="result" aria-live="polite">
      <p className="result-kicker">Resultados</p>
      {outcome.badges.map((badge) => (
        <p className="badge" key={badge}>
          {badge}
        </p>
      ))}
      {outcome.lines.map((line, index) => (
        <p key={`${line.label}-${line.unit}-${index}`} className={line.primary ? "primary-line" : "secondary-line"}>
          <span>{line.label}</span>
          <strong>
            {formatQty(line.value)}
            {line.unit ? ` ${line.unit}` : ""}
          </strong>
        </p>
      ))}
    </section>
  )
}

export function OutcomeBody({ outcome }: { outcome: Outcome }) {
  return (
    <>
      <Formula text={outcome.formula} />
      {outcome.status !== "ok" ? (
        <Banner tone={outcome.status === "missing" ? "miss" : "bad"}>{outcome.message}</Banner>
      ) : null}
      {outcome.status !== "invalid" ? <ResultPanel outcome={outcome} /> : null}
      {outcome.warnings.length > 0 ? (
        <ul className="warns">
          {outcome.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      ) : null}
      {outcome.notes.length > 0 && outcome.status !== "invalid" ? (
        <ul className="notes">
          {outcome.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
    </>
  )
}
