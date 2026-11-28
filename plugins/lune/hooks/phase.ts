// Nouvelle lune de référence du 6 janvier 2000.
const SYNODIC = 29.530588853
const REFERENCE = Date.UTC(2000, 0, 6, 18, 14) / 864e5

export const phaseAt = (ms: number): number => (((ms / 864e5 - REFERENCE) / SYNODIC) % 1 + 1) % 1

export const litPercent = (f: number): number => Math.round((1 - Math.cos(f * 2 * Math.PI)) * 50)

export const phaseName = (f: number): string =>
  f < 0.034 || f > 0.966 ? 'nouvelle lune'
  : f < 0.216 ? 'premier croissant'
  : f < 0.284 ? 'premier quartier'
  : f < 0.466 ? 'gibbeuse croissante'
  : f < 0.534 ? 'pleine lune'
  : f < 0.716 ? 'gibbeuse décroissante'
  : f < 0.784 ? 'dernier quartier'
  : 'dernier croissant'

export const daysToFull = (f: number): number => Math.round((((0.5 - f) % 1) + 1) % 1 * SYNODIC)

/** Le contour de la partie éclairée, pour un disque de rayon r centré en 0,0. */
export const litPath = (f: number, r: number): string => {
  const isWaxing = f <= 0.5
  const g = isWaxing ? f : 1 - f
  const rx = Math.max(Math.abs(Math.cos(2 * Math.PI * g)) * r, 0.01).toFixed(2)
  const outer = isWaxing ? 1 : 0
  const inner = (g < 0.25) === isWaxing ? 0 : 1
  return `M0 ${-r}A${r} ${r} 0 0 ${outer} 0 ${r}A${rx} ${r} 0 0 ${inner} 0 ${-r}Z`
}
