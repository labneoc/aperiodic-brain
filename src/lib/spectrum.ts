// Spectral model following the specparam (FOOOF) convention, in log10 power.
//   aperiodic  L(f) = b − log10(k + f^χ)
//   periodic   G(f) = Σ a · exp(−(f − c)² / 2w²)
//   full       P(f) = L(f) + G(f)

export type Peak = { cf: number; pw: number; bw: number }
export type SpecParams = {
  exponent: number
  offset: number
  knee: number
  peaks: Peak[]
}

export const defaultParams: SpecParams = {
  exponent: 1.6,
  offset: 1.2,
  knee: 0,
  peaks: [{ cf: 10, pw: 0.8, bw: 1.6 }],
}

export const aperiodic = (f: number, p: Pick<SpecParams, 'exponent' | 'offset' | 'knee'>) =>
  p.offset - Math.log10(p.knee + Math.pow(f, p.exponent))

export const periodic = (f: number, peaks: Peak[]) =>
  peaks.reduce((s, pk) => s + pk.pw * Math.exp(-((f - pk.cf) ** 2) / (2 * pk.bw ** 2)), 0)

export const full = (f: number, p: SpecParams) => aperiodic(f, p) + periodic(f, p.peaks)

/** Knee frequency in Hz (where the spectrum bends), and the implied timescale. */
export const kneeFreq = (p: Pick<SpecParams, 'exponent' | 'knee'>) =>
  p.knee > 0 ? Math.pow(p.knee, 1 / p.exponent) : 0
export const tauMs = (fk: number) => (fk > 0 ? 1000 / (2 * Math.PI * fk) : 0)

/** Absolute band power (linear units, integrated) of a log10 spectrum. */
export function bandPower(fn: (f: number) => number, lo: number, hi: number, step = 0.1) {
  let s = 0
  for (let f = lo; f < hi; f += step) s += Math.pow(10, fn(f)) * step
  return s
}

export const range = (a: number, b: number, n: number) =>
  Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1))
export const logRange = (a: number, b: number, n: number) =>
  range(Math.log10(a), Math.log10(b), n).map((v) => Math.pow(10, v))

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Deterministic pseudo-random generator so figures are stable between renders. */
export function rng(seed = 7) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function gauss(r: () => number) {
  const u = Math.max(1e-9, r())
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r())
}

/** Build an SVG path string from points. */
export const toPath = (pts: [number, number][]) =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join('')

export const fmt = (v: number, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : '—')
