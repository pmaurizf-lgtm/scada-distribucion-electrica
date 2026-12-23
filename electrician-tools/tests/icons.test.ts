import { describe, expect, it } from "vitest"
import { hasIcon, iconKey } from "../src/components/ToolIcon"
import { CONVERSION, MOTOR, PINOUTS, PRINCIPAL, RESOURCES } from "../src/data/catalog"
import { FORMULAS } from "../src/data/formulas"

describe("iconos de ficha", () => {
  it("da un dibujo propio a cada ficha del catálogo y a cada fórmula", () => {
    const groups = [
      ["principal", PRINCIPAL],
      ["motor", MOTOR],
      ["conversion", CONVERSION],
      ["recursos", RESOURCES],
      ["patillaje", PINOUTS],
    ] as const
    for (const [section, items] of groups) {
      for (const item of items) expect(hasIcon(section, item.id), `${section}:${item.id}`).toBe(true)
    }
    for (const formula of FORMULAS) expect(hasIcon("formulario", formula.id), formula.id).toBe(true)
  })

  it("distingue las fichas que comparten id en dos secciones", () => {
    expect(iconKey("principal", "ctemp")).toBe("principal:ctemp")
    expect(iconKey("conversion", "ctemp")).toBe("conversion:ctemp")
    expect(iconKey("principal", "rdrop")).toBe("principal:rdrop")
    expect(iconKey("recursos", "rdrop")).toBe("recursos:rdrop")
    expect(iconKey("favoritos", "motor:mi")).toBe("motor:mi")
  })
})
