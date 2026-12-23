export type Line = {
  label: string
  value: number
  unit: string
  primary?: boolean
  text?: string
}

export type CurrentWave = {
  kind: "dc" | "ac"
  voltageRms: number
  currentRms: number
  voltageName: string
  angleDeg: number | null
  sense: "lag" | "lead" | "fixed" | "none"
  reference?: "voltage" | "current"
  currentKnown?: boolean
}

export type Outcome = {
  status: "missing" | "invalid" | "ok"
  message: string
  formula: string
  warnings: string[]
  notes: string[]
  badges: string[]
  lines: Line[]
  wave?: CurrentWave
}

export function missing(message: string, formula: string): Outcome {
  return { status: "missing", message, formula, warnings: [], notes: [], badges: [], lines: [] }
}

export function withWave(outcome: Outcome, wave: CurrentWave): Outcome {
  return { ...outcome, wave }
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
