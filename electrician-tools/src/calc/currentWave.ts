import { formatQty } from "./format"
import type { CurrentWave } from "./outcome"
import { phiDeg, sinFromCos } from "./take"

type SystemId = "1" | "2" | "3" | "dc"

export type LeadMode = "lag" | "lead" | "fixed"
export type { CurrentWave }

export function leadOf(value: string | undefined): LeadMode {
  return value === "lead" || value === "fixed" ? value : "lag"
}

export function phaseVoltage(system: SystemId, voltage: number): number {
  return system === "3" ? voltage / Math.sqrt(3) : voltage
}

export function currentAngleDeg(cosPhi: number, sense: LeadMode | "none"): number | null {
  if (sense === "none") return 0
  if (sense === "fixed") return null
  const phi = phiDeg(cosPhi)
  return sense === "lead" ? phi : -phi
}

export function complexCurrentText(current: number, cosPhi: number, sense: LeadMode | "none"): string {
  const real = current * (sense === "none" ? 1 : cosPhi)
  const imagMag = sense === "none" ? 0 : current * sinFromCos(cosPhi)
  if (sense === "fixed" && imagMag > 1e-12) {
    return `${formatQty(real)} ± j ${formatQty(imagMag)} A`
  }
  const imag = sense === "lead" ? imagMag : -imagMag
  if (Math.abs(imag) < 1e-12) return `${formatQty(real)} + j 0 A`
  const sign = imag < 0 ? "−" : "+"
  return `${formatQty(real)} ${sign} j ${formatQty(Math.abs(imag))} A`
}

export function polarCurrentText(current: number, cosPhi: number, sense: LeadMode | "none"): string {
  const angle = currentAngleDeg(cosPhi, sense)
  if (angle == null) {
    const phi = phiDeg(cosPhi)
    if (phi < 1e-9) return `${formatQty(current)} ∠ 0° A`
    return `${formatQty(current)} ∠ ±${formatQty(phi)}° A`
  }
  if (Math.abs(angle) < 1e-9) return `${formatQty(current)} ∠ 0° A`
  const sign = angle < 0 ? "−" : ""
  return `${formatQty(current)} ∠ ${sign}${formatQty(Math.abs(angle))}° A`
}

export function waveSense(system: SystemId, angleKnown: boolean, mode: LeadMode): LeadMode | "none" {
  if (system === "dc" || !angleKnown) return "none"
  return mode
}
