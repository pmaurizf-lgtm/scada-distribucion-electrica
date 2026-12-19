let locale = "es-ES"

export function setNumberLocale(next: string) {
  locale = next
}

export function formatQty(value: number): string {
  if (!Number.isFinite(value)) return "—"
  const abs = Math.abs(value)
  if (abs === 0) return "0"
  let maxFrac = 6
  if (abs >= 100) maxFrac = 2
  else if (abs >= 10) maxFrac = 3
  else if (abs >= 1) maxFrac = 3
  else if (abs >= 0.01) maxFrac = 4
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: maxFrac,
    useGrouping: true,
  }).format(value)
}
