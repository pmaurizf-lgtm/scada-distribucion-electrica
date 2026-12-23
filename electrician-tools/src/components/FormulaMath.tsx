import type { MathNode } from "../data/currentFormulas"

function Node({ node }: { node: MathNode }) {
  if (node.kind === "text") return <span className="math-text">{node.value}</span>
  if (node.kind === "row") {
    return (
      <span className="math-row">
        {node.items.map((item, index) => (
          <Node key={index} node={item} />
        ))}
      </span>
    )
  }
  if (node.kind === "frac") {
    return (
      <span className="math-frac">
        <span className="math-num">
          <Node node={node.num} />
        </span>
        <span className="math-den">
          <Node node={node.den} />
        </span>
      </span>
    )
  }
  return (
    <span className="math-sqrt">
      <span className="math-radical" aria-hidden="true">
        √
      </span>
      <span className="math-radicand">
        <Node node={node.inner} />
      </span>
    </span>
  )
}

export function FormulaMath({ math, label }: { math: MathNode; label?: string }) {
  return (
    <span className="math-eq" aria-label={label}>
      <span className="math-text">I</span>
      <span className="math-text">=</span>
      <Node node={math} />
    </span>
  )
}
