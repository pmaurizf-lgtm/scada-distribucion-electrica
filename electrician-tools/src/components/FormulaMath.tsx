import { useLayoutEffect, useRef } from "react"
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
  if (node.kind === "sup") {
    return (
      <span className="math-sup">
        <Node node={node.base} />
        <sup>
          <Node node={node.exp} />
        </sup>
      </span>
    )
  }
  if (node.kind === "paren") {
    return (
      <span className="math-paren">
        <span className="math-text">(</span>
        <Node node={node.inner} />
        <span className="math-text">)</span>
      </span>
    )
  }
  if (node.kind === "abs") {
    return (
      <span className="math-abs">
        <span className="math-text">|</span>
        <Node node={node.inner} />
        <span className="math-text">|</span>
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

export function FormulaMath({
  math,
  lhs = "I",
  rel = "=",
  label,
}: {
  math: MathNode
  lhs?: MathNode | string
  rel?: string
  label?: string
}) {
  const fit = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const el = fit.current
    if (!el) return
    const apply = () => {
      el.style.transform = "none"
      el.style.width = ""
      el.style.height = ""
      const parent = el.parentElement
      if (!parent) return
      const width = el.scrollWidth
      const height = el.offsetHeight
      const avail = parent.clientWidth
      if (!(width > avail) || !(avail > 0)) return
      const scale = avail / width
      el.style.transform = `scale(${scale})`
      el.style.width = `${width * scale}px`
      el.style.height = `${height * scale}px`
    }
    apply()
    const observer = new ResizeObserver(apply)
    if (el.parentElement) observer.observe(el.parentElement)
    return () => observer.disconnect()
  }, [math, lhs, rel])

  return (
    <span className="math-fit" ref={fit}>
      <span className="math-eq" aria-label={label}>
        {typeof lhs === "string" ? <span className="math-text">{lhs}</span> : <Node node={lhs} />}
        <span className="math-text">{rel}</span>
        <Node node={math} />
      </span>
    </span>
  )
}
