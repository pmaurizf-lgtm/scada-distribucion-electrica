export type Line = {
  label: string
  value: number
  unit: string
  primary?: boolean
  text?: string
}

export type Outcome = {
  status: "missing" | "invalid" | "ok"
  message: string
  formula: string
  warnings: string[]
  notes: string[]
  badges: string[]
  lines: Line[]
}

export function missing(message: string, formula: string): Outcome {
  return { status: "missing", message, formula, warnings: [], notes: [], badges: [], lines: [] }
}

export function invalid(message: string, formula: string): Outcome {
  return { status: "invalid", message, formula, warnings: [], notes: [], badges: [], lines: [] }
}

export function done(
  formula: string,
  lines: Line[],
  extra?: { warnings?: string[]; notes?: string[]; badges?: string[] },
): Outcome {
  return {
    status: "ok",
    message: "",
    formula,
    warnings: extra?.warnings ?? [],
    notes: extra?.notes ?? [],
    badges: extra?.badges ?? [],
    lines,
  }
}
