import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useSize, useTween } from '@/lib/hooks'
import { aperiodic, clamp, fmt, full, gauss, lerp, periodic, rng, toPath, type SpecParams } from '@/lib/spectrum'
import { ParamSlider, Segmented } from './ui'

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const seg = (t: number, a: number, b: number) => ease((t - a) / (b - a))

/** Responsive SVG frame with an accessible description. */
function Frame({ h, children, label, desc, className = '', onPointer }: { h: number; children: (w: number) => ReactNode; label: string; desc: string; className?: string; onPointer?: React.PointerEventHandler<SVGSVGElement> }) {
  const [ref, { w }] = useSize<HTMLDivElement>()
  const W = Math.max(w, 260)
  return (
    <figure ref={ref} className={`w-full ${className}`}>
      <svg width={W} height={h} viewBox={`0 0 ${W} ${h}`} className="block overflow-visible" role="img" aria-label={`${label}. ${desc}`} onPointerMove={onPointer} onPointerDown={onPointer}>
        {children(W)}
      </svg>
    </figure>
  )
}
const Txt = ({ x, y, children, a = 'start', c = 'var(--color-ink-2)', o = 1, s = 10.5 }: { x: number; y: number; children: ReactNode; a?: 'start' | 'middle' | 'end'; c?: string; o?: number; s?: number }) => (
  <text x={x} y={y} textAnchor={a} className="num" fontSize={s} fill={c} opacity={o}>
    {children}
  </text>
)

/* =========================================================
   Fourier morph — time domain → components → stems → spectrum → PSD
   ========================================================= */
const comps = [
  { f: 4, a: 1 },
  { f: 10, a: 0.65 },
  { f: 21, a: 0.38 },
]
export function FourierMorph({ step }: { step: number }) {
  const t = useTween(step, 0.08)
  const H = 440
  const noise = useMemo(() => {
    const r = rng(12)
    return Array.from({ length: 200 }, () => gauss(r) * 0.08)
  }, [])
  const floor = useMemo(() => {
    const r = rng(3)
    return Array.from({ length: 40 }, (_, i) => ({ f: i + 1, a: (0.35 / Math.pow(i + 1, 0.9)) * (0.6 + r() * 0.8) }))
  }, [])
  return (
    <Frame h={H} label="Fourier transformation" desc="A time signal is decomposed into sinusoids, each collapsing into a spectral line at its frequency; averaged, they form a power spectral density.">
      {(W) => {
        const L = 24
        const R = 16
        const iw = W - L - R
        const axisY = H - 46
        const fx = (f: number) => L + (f / 42) * iw
        const s1 = seg(t, 0, 1)
        const s2 = seg(t, 1, 2)
        const s3 = seg(t, 2, 3)
        const s4 = seg(t, 3, 4)
        const n = 200
        const sumY = 120
        const rows = [200, 270, 330]
        const sum = Array.from({ length: n }, (_, i) => {
          const u = i / (n - 1)
          const v = comps.reduce((s, c) => s + Math.sin(2 * Math.PI * c.f * u) * c.a, 0) + noise[i]
          return [L + u * iw, sumY - v * 38] as [number, number]
        })
        const compPaths = comps.map((c, k) => {
          const pts = Array.from({ length: n }, (_, i) => {
            const u = i / (n - 1)
            const sv = Math.sin(2 * Math.PI * c.f * u)
            const x0 = L + u * iw
            const y0 = lerp(sumY, rows[k], s1) - sv * c.a * 30
            // collapse into a stem standing on the frequency axis
            const xs = fx(c.f)
            const ys = axisY - ((sv + 1) / 2) * c.a * 210
            return [lerp(x0, xs, s2), lerp(y0, ys, s2)] as [number, number]
          })
          return toPath(pts)
        })
        const psd = toPath(
          Array.from({ length: 160 }, (_, i) => {
            const f = 0.6 + (i / 159) * 41
            const base = 0.4 / Math.pow(f, 0.9)
            const pk = comps.reduce((s, c) => s + c.a * Math.exp(-((f - c.f) ** 2) / (2 * 0.9 ** 2)), 0)
            return [fx(f), axisY - (base + pk) * 210] as [number, number]
          }),
        )
        return (
          <g>
            {/* time axis */}
            <g opacity={1 - s2}>
              <line x1={L} x2={L + iw} y1={sumY} y2={sumY} stroke="var(--color-rule)" />
              <Txt x={L} y={sumY - 62}>
                x(t) · µV
              </Txt>
              <Txt x={L + iw} y={sumY + 58} a="end">
                t → 1 s
              </Txt>
            </g>
            <path d={toPath(sum)} fill="none" stroke="var(--color-signal)" strokeWidth="1.4" opacity={lerp(1, 0.18, s1) * (1 - s2)} />
            {compPaths.map((d, k) => (
              <g key={k} opacity={s1}>
                <path d={d} fill="none" stroke="var(--color-ink)" strokeWidth={lerp(1.1, 2.2, s2)} opacity={lerp(1, 0.35, s4)} />
                <g opacity={1 - s2}>
                  <Txt x={L + iw + 4} y={rows[k] + 4}>
                    {comps[k].f} Hz
                  </Txt>
                </g>
              </g>
            ))}
            {/* frequency axis */}
            <g opacity={s2}>
              <line x1={L} x2={L + iw} y1={axisY} y2={axisY} stroke="var(--color-ink)" strokeWidth="0.8" />
              {[0, 10, 20, 30, 40].map((f) => (
                <g key={f}>
                  <line x1={fx(f)} x2={fx(f)} y1={axisY} y2={axisY + 4} stroke="var(--color-ink)" strokeWidth="0.8" />
                  <Txt x={fx(f)} y={axisY + 17} a="middle">
                    {f}
                  </Txt>
                </g>
              ))}
              <Txt x={L + iw} y={axisY + 34} a="end">
                f · frequency (Hz)
              </Txt>
              {comps.map((c) => (
                <Txt key={c.f} x={fx(c.f)} y={axisY - c.a * 210 - 10} a="middle" c="var(--color-ink)" o={1 - s4}>
                  {c.f} Hz
                </Txt>
              ))}
            </g>
            {/* broadband floor: many small components with decaying power */}
            {floor.map((q, i) => (
              <line
                key={i}
                x1={fx(q.f)}
                x2={fx(q.f)}
                y1={axisY}
                y2={axisY - q.a * 210 * seg(s3, i / 60, i / 60 + 0.4)}
                stroke="var(--color-aperiodic)"
                strokeWidth="1"
                opacity={lerp(0.8, 0.3, s4)}
              />
            ))}
            <path d={psd} fill="none" stroke="var(--color-full)" strokeWidth="1.8" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - s4} />
            <g opacity={s4}>
              <Txt x={L + 6} y={40}>
                PSD · µV²/Hz
              </Txt>
            </g>
          </g>
        )
      }}
    </Frame>
  )
}

/* =========================================================
   Sine composer — build a signal from components; drag to edit
   ========================================================= */
export function SineComposer() {
  const [c, setC] = useState([
    { f: 4, a: 1 },
    { f: 10, a: 0.6 },
    { f: 21, a: 0.3 },
  ])
  const [sel, setSel] = useState(1)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const H = 260
  const update = (k: number, patch: Partial<{ f: number; a: number }>) => setC((o) => o.map((x, i) => (i === k ? { ...x, ...patch } : x)))
  return (
    <div>
      <div className="grid gap-8 md:grid-cols-[1.5fr_1fr]">
        <div>
          <Stage2>time domain · drag ↔ frequency, ↕ amplitude</Stage2>
          <div
            className="mt-3 cursor-move touch-none"
            onPointerDown={(e) => {
              drag.current = { x: e.clientX, y: e.clientY }
              ;(e.target as Element).setPointerCapture?.(e.pointerId)
            }}
            onPointerMove={(e) => {
              if (!drag.current) return
              const dx = e.clientX - drag.current.x
              const dy = e.clientY - drag.current.y
              drag.current = { x: e.clientX, y: e.clientY }
              update(sel, { f: clamp(c[sel].f + dx * 0.08, 1, 40), a: clamp(c[sel].a - dy * 0.008, 0, 1.2) })
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
          >
            <Frame h={H} label="Composed signal" desc="Sum of three sinusoids; the selected component is drawn darker.">
              {(W) => {
                const n = 320
                const y0 = H / 2
                const pts = (fn: (u: number) => number, amp: number) => toPath(Array.from({ length: n }, (_, i) => [(i / (n - 1)) * W, y0 - fn(i / (n - 1)) * amp] as [number, number]))
                return (
                  <g>
                    <line x1={0} x2={W} y1={y0} y2={y0} stroke="var(--color-rule)" />
                    {c.map((q, k) => (
                      <path key={k} d={pts((u) => Math.sin(2 * Math.PI * q.f * u) * q.a, 34)} fill="none" stroke={k === sel ? 'var(--color-param)' : 'var(--color-ink-3)'} strokeWidth={k === sel ? 1.2 : 0.7} opacity={k === sel ? 0.9 : 0.45} />
                    ))}
                    <path d={pts((u) => c.reduce((s, q) => s + Math.sin(2 * Math.PI * q.f * u) * q.a, 0), 34)} fill="none" stroke="var(--color-signal)" strokeWidth="1.6" />
                    <Txt x={W} y={H - 6} a="end">
                      1 s
                    </Txt>
                  </g>
                )
              }}
            </Frame>
          </div>
        </div>
        <div>
          <Stage2>frequency domain</Stage2>
          <div className="mt-3">
            <Frame h={H} label="Amplitude spectrum" desc="Each component appears as a single line at its frequency, with height equal to its amplitude.">
              {(W) => {
                const ax = H - 30
                const fx = (f: number) => 8 + (f / 42) * (W - 16)
                return (
                  <g>
                    <line x1={8} x2={W - 8} y1={ax} y2={ax} stroke="var(--color-ink)" strokeWidth="0.8" />
                    {[0, 10, 20, 30, 40].map((f) => (
                      <Txt key={f} x={fx(f)} y={ax + 16} a="middle">
                        {f}
                      </Txt>
                    ))}
                    {c.map((q, k) => (
                      <g key={k} onClick={() => setSel(k)} className="cursor-pointer">
                        <line x1={fx(q.f)} x2={fx(q.f)} y1={ax} y2={ax - q.a * 170} stroke={k === sel ? 'var(--color-param)' : 'var(--color-ink)'} strokeWidth="2.2" style={{ transition: 'stroke 200ms' }} />
                        <circle cx={fx(q.f)} cy={ax - q.a * 170} r="3.5" fill="var(--color-paper)" stroke={k === sel ? 'var(--color-param)' : 'var(--color-ink)'} strokeWidth="1.3" />
                        <Txt x={fx(q.f)} y={ax - q.a * 170 - 10} a="middle" c={k === sel ? 'var(--color-param)' : 'var(--color-ink-2)'}>
                          {fmt(q.f, 1)}
                        </Txt>
                      </g>
                    ))}
                    <Txt x={W - 8} y={ax + 30} a="end">
                      f (Hz)
                    </Txt>
                  </g>
                )
              }}
            </Frame>
          </div>
        </div>
      </div>
      <div className="mt-6 grid gap-x-10 md:grid-cols-[auto_1fr_1fr]">
        <div className="mb-4 flex items-center gap-2 md:mb-0" role="radiogroup" aria-label="Component">
          {c.map((q, k) => (
            <button
              key={k}
              role="radio"
              aria-checked={sel === k}
              onClick={() => setSel(k)}
              className={`num h-9 min-w-11 rounded-full px-3 text-[11.5px] transition-colors ${sel === k ? 'bg-ink text-paper' : 'border border-rule text-ink-2 hover:text-ink'}`}
            >
              c{k + 1}
            </button>
          ))}
        </div>
        <ParamSlider label="Frequency" symbol="f" value={c[sel].f} min={1} max={40} step={0.1} unit="Hz" digits={1} onChange={(v) => update(sel, { f: v })} />
        <ParamSlider label="Amplitude" symbol="A" value={c[sel].a} min={0} max={1.2} unit="µV" onChange={(v) => update(sel, { a: v })} />
      </div>
    </div>
  )
}
const Stage2 = ({ children }: { children: ReactNode }) => <span className="label !text-[9.5px] !text-ink-3">{children}</span>

/* =========================================================
   Spectral resolution — window length T versus Δf = 1/T
   ========================================================= */
export function ResolutionFigure({ T, win }: { T: number; win: 'rect' | 'hann' }) {
  const H = 300
  const kernel = (x: number) => {
    // x = (f − f0)·T ; magnitude of the window transform
    if (Math.abs(x) < 1e-6) return 1
    const sinc = Math.sin(Math.PI * x) / (Math.PI * x)
    if (win === 'rect') return Math.abs(sinc)
    const d = 1 - x * x
    return Math.abs(d) < 1e-4 ? 0.5 : Math.abs(sinc / d)
  }
  return (
    <Frame h={H} label="Spectral resolution" desc={`Two sinusoids at 10 and 11 Hz observed through a ${T.toFixed(2)} second ${win} window.`}>
      {(W) => {
        const L = 40
        const ax = H - 36
        const f0 = 6
        const f1 = 15
        const X = (f: number) => L + ((f - f0) / (f1 - f0)) * (W - L - 10)
        const Y = (v: number) => ax - v * (H - 70)
        const pts = Array.from({ length: 360 }, (_, i) => {
          const f = f0 + (i / 359) * (f1 - f0)
          const v = Math.max(0, (kernel((f - 10) * T) + kernel((f - 11) * T)) / 1.6)
          return [X(f), Y(Math.min(1.2, v))] as [number, number]
        })
        return (
          <g>
            <line x1={L} x2={W - 10} y1={ax} y2={ax} stroke="var(--color-ink)" strokeWidth="0.8" />
            {[6, 8, 10, 11, 12, 14].map((f) => (
              <Txt key={f} x={X(f)} y={ax + 16} a="middle">
                {f}
              </Txt>
            ))}
            {[10, 11].map((f) => (
              <line key={f} x1={X(f)} x2={X(f)} y1={ax} y2={34} stroke="var(--color-param)" strokeDasharray="2 3" strokeWidth="0.8" />
            ))}
            <path d={toPath(pts)} fill="none" stroke="var(--color-full)" strokeWidth="1.6" />
            <Txt x={W - 10} y={ax + 30} a="end">
              f (Hz) · Δf = 1/T = {fmt(1 / T, 2)} Hz
            </Txt>
            <Txt x={L} y={22}>
              |X(f)|
            </Txt>
          </g>
        )
      }}
    </Frame>
  )
}

/* =========================================================
   Colored noise — the exponent seen in the time domain
   ========================================================= */
export function ColoredNoise() {
  const [chi, setChi] = useState(1)
  const phases = useMemo(() => {
    const r = rng(77)
    return Array.from({ length: 160 }, () => r() * Math.PI * 2)
  }, [])
  const H = 200
  const name = chi < 0.5 ? 'white' : chi < 1.5 ? 'pink' : 'brown'
  return (
    <div>
      <Frame h={H} label="Colored noise" desc={`A time series whose power spectrum follows 1/f to the ${chi.toFixed(2)}.`}>
        {(W) => {
          const n = 420
          const vals = Array.from({ length: n }, (_, i) => {
            const u = i / n
            let v = 0
            for (let k = 1; k <= 160; k++) v += Math.pow(k, -chi / 2) * Math.sin(2 * Math.PI * k * u * 2 + phases[k - 1])
            return v
          })
          const mean = vals.reduce((a, b) => a + b, 0) / n
          const sd = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / n) || 1
          const pts = vals.map((v, i) => [(i / (n - 1)) * W, H / 2 - ((v - mean) / sd) * 30] as [number, number])
          return (
            <g>
              <line x1={0} x2={W} y1={H / 2} y2={H / 2} stroke="var(--color-rule)" />
              <path d={toPath(pts)} fill="none" stroke="var(--color-signal)" strokeWidth="1.1" />
              <Txt x={W} y={14} a="end" c="var(--color-param)">
                {name} noise · 1/f^{fmt(chi)}
              </Txt>
            </g>
          )
        }}
      </Frame>
      <div className="mt-6 max-w-[440px]">
        <ParamSlider label="Exponent" symbol="χ" value={chi} min={0} max={2.5} onChange={setChi} emphasis />
        <div className="num -mt-3 flex justify-between pl-12 pr-12 text-[10px] text-ink-3" aria-hidden="true">
          <span>0 white</span>
          <span>1 pink</span>
          <span>2 brown</span>
        </div>
      </div>
    </div>
  )
}

/* =========================================================
   Log–log axes primitive used by the analysis figures
   ========================================================= */
function LogAxes({ W, H, m, f0, f1, xLabel = 'f · frequency (Hz)', yLabel = 'log P' }: { W: number; H: number; m: { l: number; r: number; t: number; b: number }; f0: number; f1: number; y0: number; y1: number; xLabel?: string; yLabel?: string }) {
  const X = (f: number) => m.l + ((Math.log10(f) - Math.log10(f0)) / (Math.log10(f1) - Math.log10(f0))) * (W - m.l - m.r)
  const ticks = [1, 2, 5, 10, 20, 50, 100].filter((f) => f >= f0 && f <= f1)
  return (
    <g>
      <line x1={m.l} x2={W - m.r} y1={H - m.b} y2={H - m.b} stroke="var(--color-ink)" strokeWidth="0.8" />
      <line x1={m.l} x2={m.l} y1={m.t} y2={H - m.b} stroke="var(--color-ink)" strokeWidth="0.8" />
      {ticks.map((f) => (
        <g key={f}>
          <line x1={X(f)} x2={X(f)} y1={m.t} y2={H - m.b} stroke="var(--color-rule-soft)" />
          <Txt x={X(f)} y={H - m.b + 16} a="middle">
            {f}
          </Txt>
        </g>
      ))}
      <Txt x={W - m.r} y={H - m.b + 32} a="end">
        {xLabel}
      </Txt>
      <Txt x={m.l + 6} y={m.t + 4}>
        {yLabel}
      </Txt>
    </g>
  )
}
const mk = (W: number, H: number, m: { l: number; r: number; t: number; b: number }, f0: number, f1: number, y0: number, y1: number) => ({
  X: (f: number) => m.l + ((Math.log10(f) - Math.log10(f0)) / (Math.log10(f1) - Math.log10(f0))) * (W - m.l - m.r),
  Y: (v: number) => m.t + (1 - (v - y0) / (y1 - y0)) * (H - m.t - m.b),
})

/* =========================================================
   specparam, step by step
   ========================================================= */
const truth: SpecParams = { exponent: 1.4, offset: 1.2, knee: 0, peaks: [{ cf: 10, pw: 0.8, bw: 1.4 }, { cf: 21, pw: 0.35, bw: 2.4 }] }
export const fitSteps = [
  { tag: 'data', title: 'A measured spectrum', text: 'We begin with the estimated PSD: points with variance, on a log–log scale.' },
  { tag: 'initial fit', title: 'Initial aperiodic fit', text: 'A robust straight line is fitted while ignoring larger deviations — an initial estimate of the background.' },
  { tag: 'flatten', title: 'Flattening the spectrum', text: 'Subtracting this background leaves the deviations: candidate peaks.' },
  { tag: 'peaks', title: 'Gaussian peak fits', text: 'Peaks above a threshold are fitted as Gaussians, one at a time.' },
  { tag: 'model', title: 'The complete model', text: 'After removing the peaks, the background is refitted. Final model = aperiodic + Gaussians.' },
]
export function FitStepper({ step }: { step: number }) {
  const t = useTween(step, 0.09)
  const H = 400
  const data = useMemo(() => {
    const r = rng(19)
    return Array.from({ length: 70 }, (_, i) => {
      const f = Math.pow(10, (i / 69) * Math.log10(45))
      return { f: Math.max(1, f), v: full(Math.max(1, f), truth) + gauss(r) * 0.07 }
    })
  }, [])
  const init = { ...truth, offset: truth.offset + 0.12, exponent: truth.exponent - 0.08 }
  return (
    <Frame h={H} label="specparam fitting procedure" desc={`Step ${step + 1} of 5: ${fitSteps[step].title}.`}>
      {(W) => {
        const m = { l: 34, r: 14, t: 16, b: 40 }
        const { X, Y } = mk(W, H, m, 1, 45, -1.4, 1.6)
        const s1 = seg(t, 0.2, 1)
        const s2 = seg(t, 1.1, 2)
        const s3 = seg(t, 2.1, 3)
        const s4 = seg(t, 3.1, 4)
        const flatBase = -1.0
        const fs = Array.from({ length: 120 }, (_, i) => Math.pow(10, (i / 119) * Math.log10(45)))
        const ap = toPath(fs.map((f) => [X(f), Y(lerp(aperiodic(f, init), aperiodic(f, truth), s4))]))
        const gauss1 = toPath(fs.map((f) => [X(f), Y(flatBase + periodic(f, truth.peaks) * s3)]))
        const model = toPath(fs.map((f) => [X(f), Y(full(f, truth))]))
        const ss = data.reduce((a, d) => a + (d.v - full(d.f, truth)) ** 2, 0)
        const mean = data.reduce((a, d) => a + d.v, 0) / data.length
        const st = data.reduce((a, d) => a + (d.v - mean) ** 2, 0)
        return (
          <g>
            <LogAxes W={W} H={H} m={m} f0={1} f1={45} y0={-1.4} y1={1.6} />
            <line x1={m.l} x2={W - m.r} y1={Y(flatBase)} y2={Y(flatBase)} stroke="var(--color-rule)" strokeDasharray="2 3" opacity={s2 * (1 - s4)} />
            <g opacity={s2 * (1 - s4)}>
              <Txt x={W - m.r} y={Y(flatBase) - 6} a="end">
                flattened
              </Txt>
            </g>
            {data.map((d, i) => {
              const flat = flatBase + (d.v - aperiodic(d.f, init))
              const y = lerp(d.v, flat, s2 * (1 - s4))
              return <circle key={i} cx={X(d.f)} cy={Y(y)} r="2" fill="var(--color-ink-2)" />
            })}
            <path d={ap} fill="none" stroke="var(--color-aperiodic)" strokeWidth="1.5" strokeDasharray="6 4" opacity={s1 * (1 - s2 * 0.75 * (1 - s4))} />
            <path d={gauss1} fill="none" stroke="var(--color-periodic)" strokeWidth="1.5" opacity={s3 * (1 - s4 * 0.6)} />
            <path d={model} fill="none" stroke="var(--color-full)" strokeWidth="1.8" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - s4} />
            <g opacity={s4}>
              <Txt x={W - m.r} y={m.t + 10} a="end" c="var(--color-ink)">
                R² = {fmt(1 - ss / st, 3)} · χ = {fmt(truth.exponent)} · peaks: 10.0, 21.0 Hz
              </Txt>
            </g>
          </g>
        )
      }}
    </Frame>
  )
}

/* =========================================================
   IRASA — resampling shifts peaks but not the power law
   ========================================================= */
export function IrasaFigure() {
  const [h, setH] = useState(1.5)
  const p: SpecParams = { exponent: 1.6, offset: 1.2, knee: 0, peaks: [{ cf: 10, pw: 0.9, bw: 1.2 }] }
  const H = 340
  return (
    <div>
      <Frame h={H} label="IRASA resampling" desc={`The spectrum resampled by a factor ${h.toFixed(2)}: the aperiodic part overlaps after rescaling, while the peak moves to ${(10 / h).toFixed(1)} Hz.`}>
        {(W) => {
          const m = { l: 34, r: 14, t: 16, b: 40 }
          const { X, Y } = mk(W, H, m, 1, 50, -2, 1.8)
          const fs = Array.from({ length: 140 }, (_, i) => Math.pow(10, (i / 139) * Math.log10(50)))
          const orig = toPath(fs.map((f) => [X(f), Y(full(f, p))]))
          // P_h(f) = P(h·f) · h^χ  — scale-free part is invariant, oscillation shifts to cf/h
          const res = toPath(fs.map((f) => [X(f), Y(full(f * h, p) + p.exponent * Math.log10(h))]))
          return (
            <g>
              <LogAxes W={W} H={H} m={m} f0={1} f1={50} y0={-2} y1={1.8} />
              <path d={orig} fill="none" stroke="var(--color-full)" strokeWidth="1.6" />
              <path d={res} fill="none" stroke="var(--color-ghost)" strokeWidth="1.4" strokeDasharray="1.5 3" strokeLinecap="round" />
              <line x1={X(10)} x2={X(10 / h)} y1={Y(full(10, p)) - 14} y2={Y(full(10, p)) - 14} stroke="var(--color-param)" strokeWidth="1" markerEnd="" />
              <Txt x={X(10 / h)} y={Y(full(10, p)) - 22} a="middle" c="var(--color-param)">
                peak → {fmt(10 / h, 1)} Hz
              </Txt>
              <Txt x={X(32)} y={Y(aperiodic(32, p)) + 22} a="middle" c="var(--color-aperiodic)">
                1/f overlaps
              </Txt>
            </g>
          )
        }}
      </Frame>
      <div className="mt-4 max-w-[420px]">
        <ParamSlider label="Resampling factor" symbol="h" value={h} min={1.05} max={1.9} onChange={setH} emphasis />
      </div>
    </div>
  )
}

/* =========================================================
   Fit range — the exponent you get depends on where you look
   ========================================================= */
export function FitRangeFigure() {
  const [lo, setLo] = useState(2)
  const [hi, setHi] = useState(40)
  const [mode, setMode] = useState<'fixed' | 'knee'>('fixed')
  const truthK: SpecParams = { exponent: 2.2, offset: 2.2, knee: 30, peaks: [] }
  const fit = useMemo(() => {
    const pts = Array.from({ length: 80 }, (_, i) => {
      const f = Math.pow(10, Math.log10(lo) + (i / 79) * (Math.log10(hi) - Math.log10(lo)))
      return [Math.log10(f), aperiodic(f, truthK)] as [number, number]
    })
    if (mode === 'knee') return { slope: -truthK.exponent, icpt: truthK.offset, r2: 1 }
    const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length
    const my = pts.reduce((a, p) => a + p[1], 0) / pts.length
    const sxy = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0)
    const sxx = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0)
    const slope = sxy / sxx
    const icpt = my - slope * mx
    const ssr = pts.reduce((a, p) => a + (p[1] - (icpt + slope * p[0])) ** 2, 0)
    const sst = pts.reduce((a, p) => a + (p[1] - my) ** 2, 0)
    return { slope, icpt, r2: 1 - ssr / sst }
  }, [lo, hi, mode])
  const H = 340
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <Segmented label="Aperiodic mode" value={mode} onChange={setMode} options={[{ value: 'fixed', label: 'fixed' }, { value: 'knee', label: 'knee' }]} />
        <p className="num text-[12.5px]">
          estimated χ = <span className="text-param">{fmt(-fit.slope)}</span> <span className="text-ink-3">· true 2.20 · R² {fmt(fit.r2, 3)}</span>
        </p>
      </div>
      <Frame h={H} label="Fit range sensitivity" desc={`A knee spectrum fitted between ${lo} and ${hi} Hz with the ${mode} model; estimated exponent ${(-fit.slope).toFixed(2)}.`}>
        {(W) => {
          const m = { l: 34, r: 14, t: 16, b: 40 }
          const { X, Y } = mk(W, H, m, 1, 100, -2.6, 2.4)
          const fs = Array.from({ length: 140 }, (_, i) => Math.pow(10, (i / 139) * 2))
          const tp = toPath(fs.map((f) => [X(f), Y(aperiodic(f, truthK))]))
          const line = toPath(
            [lo, hi].map((f) => [X(f), Y(mode === 'knee' ? aperiodic(f, truthK) : fit.icpt + fit.slope * Math.log10(f))]),
          )
          const kneePath = toPath(fs.filter((f) => f >= lo && f <= hi).map((f) => [X(f), Y(aperiodic(f, truthK))]))
          return (
            <g>
              <LogAxes W={W} H={H} m={m} f0={1} f1={100} y0={-2.6} y1={2.4} />
              <rect x={X(lo)} y={m.t} width={X(hi) - X(lo)} height={H - m.t - m.b} fill="rgba(138,106,31,0.07)" />
              <path d={tp} fill="none" stroke="var(--color-full)" strokeWidth="1.6" />
              <path d={mode === 'knee' ? kneePath : line} fill="none" stroke="var(--color-param)" strokeWidth="2" strokeDasharray="6 4" />
              <Txt x={X(lo) + 4} y={m.t + 12} c="var(--color-param)">
                fit range {lo}–{hi} Hz
              </Txt>
            </g>
          )
        }}
      </Frame>
      <div className="mt-4 grid gap-x-10 md:grid-cols-2">
        <ParamSlider label="Lower bound" value={lo} min={1} max={20} step={1} digits={0} unit="Hz" onChange={(v) => setLo(Math.min(v, hi - 5))} />
        <ParamSlider label="Upper bound" value={hi} min={20} max={100} step={1} digits={0} unit="Hz" onChange={(v) => setHi(Math.max(v, lo + 5))} />
      </div>
    </div>
  )
}
