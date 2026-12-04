import { useId, useMemo, useRef, useState, type PointerEvent } from 'react'
import { aperiodic, full, kneeFreq, periodic, fmt, toPath, type SpecParams } from '@/lib/spectrum'
import { useSize, useTween, useTweenParams } from '@/lib/hooks'

export type Highlight = null | 'exponent' | 'offset' | 'knee' | 'f' | 'P' | 'peak' | 'band'

type Props = {
  params: SpecParams
  reference?: SpecParams | null
  referenceLabel?: string
  show?: { full?: boolean; aperiodic?: boolean; periodic?: boolean }
  scale?: 'log' | 'linear'
  fRange?: [number, number]
  yDomain?: [number, number]
  height?: number
  highlight?: Highlight
  band?: [number, number] | null
  bandLabel?: string
  inspect?: boolean
  axes?: boolean
  compact?: boolean
  target?: SpecParams | null
  onDrag?: (d: { dx: number; dy: number }) => void
  onDragState?: (dragging: boolean) => void
  title: string
  description: string
}

const sup: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶' }
const pow10 = (n: number) => (n === 0 ? '1' : n === 1 ? '10' : '10' + String(n).split('').map((c) => sup[c] ?? c).join(''))

const fmtPower = (log: number) => {
  const v = Math.pow(10, log)
  if (v >= 100) return v.toFixed(0)
  if (v >= 1) return v.toFixed(2)
  return v.toExponential(1).replace('e', '×10^')
}

export default function SpectrumChart({
  params,
  reference,
  referenceLabel = 'A',
  show = { full: true, aperiodic: true, periodic: true },
  scale = 'log',
  fRange = [1, 50],
  yDomain = [-3.5, 2.5],
  height = 360,
  highlight = null,
  band = null,
  bandLabel = 'α',
  inspect = true,
  axes = true,
  compact = false,
  target,
  onDrag,
  onDragState,
  title,
  description,
}: Props) {
  const [ref, { w }] = useSize<HTMLDivElement>()
  const uid = useId().replace(/:/g, '')
  const p = useTweenParams(params)
  const refP = reference ? reference : null
  const s = useTween(scale === 'linear' ? 1 : 0, 0.14) // 0 = log–log, 1 = linear
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null)
  const drag = useRef<{ x: number; y: number } | null>(null)

  const W = Math.max(w, 280)
  const H = height
  const m = compact ? { l: 30, r: 10, t: 10, b: 24 } : { l: 52, r: 18, t: 18, b: 40 }
  const iw = W - m.l - m.r
  const ih = H - m.t - m.b
  const [f0, f1] = fRange
  const lf0 = Math.log10(f0)
  const lf1 = Math.log10(f1)

  // linear power domain follows the larger of the visible spectra, eased for smooth rescaling
  const linMaxRaw = useMemo(() => {
    let mx = 0
    for (let f = Math.max(f0, 1.5); f <= f1; f += 0.5) {
      mx = Math.max(mx, Math.pow(10, full(f, params)))
      if (reference) mx = Math.max(mx, Math.pow(10, full(f, reference)))
    }
    return mx * 1.12
  }, [params, reference, f0, f1])
  const linMax = useTween(linMaxRaw, 0.16)

  const xLog = (f: number) => m.l + ((Math.log10(f) - lf0) / (lf1 - lf0)) * iw
  const xLin = (f: number) => m.l + ((f - f0) / (f1 - f0)) * iw
  const X = (f: number) => lerp(xLog(f), xLin(f), s)
  const yLog = (v: number) => m.t + (1 - (v - yDomain[0]) / (yDomain[1] - yDomain[0])) * ih
  const yLin = (v: number) => m.t + (1 - Math.pow(10, v) / linMax) * ih
  const Y = (v: number) => clampY(lerp(yLog(v), yLin(v), s))
  function clampY(y: number) {
    return Math.min(m.t + ih + 40, Math.max(m.t - 40, y))
  }
  const invX = (px: number) => {
    const t = (px - m.l) / iw
    return scale === 'linear' ? f0 + t * (f1 - f0) : Math.pow(10, lf0 + t * (lf1 - lf0))
  }

  const freqs = useMemo(() => {
    const n = 180
    return Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1)
      // blend sampling density between log and linear spacing
      const fl = Math.pow(10, lf0 + t * (lf1 - lf0))
      const fn = f0 + t * (f1 - f0)
      return scale === 'linear' ? fn : fl
    })
  }, [f0, f1, lf0, lf1, scale])

  const pts = (fn: (f: number) => number) => freqs.map((f) => [X(f), Y(fn(f))] as [number, number])
  const fullPath = toPath(pts((f) => full(f, p)))
  const apPath = toPath(pts((f) => aperiodic(f, p)))
  const refPath = refP ? toPath(pts((f) => full(f, refP))) : ''
  const refAp = refP ? toPath(pts((f) => aperiodic(f, refP))) : ''
  const targetPath = target ? toPath(pts((f) => full(f, target))) : ''
  const periodicArea = useMemo(() => {
    const top = freqs.map((f) => [X(f), Y(full(f, p))] as [number, number])
    const bot = [...freqs].reverse().map((f) => [X(f), Y(aperiodic(f, p))] as [number, number])
    return toPath([...top, ...bot]) + 'Z'
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p, s, W, H, linMax, freqs])

  const xTicks = scale === 'linear' ? [10, 20, 30, 40, 50].filter((f) => f <= f1) : [1, 2, 5, 10, 20, 50, 100].filter((f) => f >= f0 && f <= f1)
  const yTicks = (() => {
    if (s < 0.5) {
      const t: number[] = []
      for (let v = Math.ceil(yDomain[0]); v <= Math.floor(yDomain[1]); v++) t.push(v)
      return t.map((v) => ({ y: yLog(v), label: pow10(v) }))
    }
    const step = niceStep(linMax / 4)
    const t = []
    for (let v = 0; v <= linMax; v += step) t.push({ y: yLin(Math.log10(Math.max(v, 1e-9))), label: v === 0 ? '0' : fmtNum(v) })
    return t
  })()

  const fk = kneeFreq(p)
  const hl = (k: Highlight) => highlight === k

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    if (drag.current && onDrag) {
      const dx = x - drag.current.x
      const dy = y - drag.current.y
      drag.current = { x, y }
      onDrag({ dx: dx / iw, dy: (-dy / ih) * (yDomain[1] - yDomain[0]) })
    }
    if (inspect && x >= m.l && x <= m.l + iw) setHover({ x, y })
    else setHover(null)
  }

  const hf = hover ? invX(hover.x) : 0
  const tipLeft = hover ? (hover.x > W - 200 ? hover.x - 182 : hover.x + 14) : 0

  // slope triangle for exponent highlight (log–log only)
  const triA = 4
  const triB = 28
  const slopeTri =
    s < 0.5 && hl('exponent')
      ? `M${X(triA)},${Y(aperiodic(triA, p))} L${X(triB)},${Y(aperiodic(triA, p))} L${X(triB)},${Y(aperiodic(triB, p))}`
      : ''

  return (
    <figure ref={ref} className="relative w-full select-none" aria-labelledby={`${uid}-t`} aria-describedby={`${uid}-d`}>
      <figcaption className="sr-only">
        <span id={`${uid}-t`}>{title}</span>
        <span id={`${uid}-d`}>
          {description} Exponent {fmt(params.exponent)}, offset {fmt(params.offset)}, knee {fmt(params.knee, 1)}.
        </span>
      </figcaption>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        className={`block overflow-visible ${onDrag ? 'cursor-ns-resize touch-none' : inspect ? 'cursor-crosshair' : ''}`}
        role="img"
        aria-hidden="true"
        onPointerMove={onMove}
        onPointerLeave={() => {
          setHover(null)
          if (drag.current) {
            drag.current = null
            onDragState?.(false)
          }
        }}
        onPointerDown={(e) => {
          if (!onDrag) return
          const r = e.currentTarget.getBoundingClientRect()
          drag.current = { x: e.clientX - r.left, y: e.clientY - r.top }
          e.currentTarget.setPointerCapture(e.pointerId)
          onDragState?.(true)
        }}
        onPointerUp={() => {
          if (drag.current) onDragState?.(false)
          drag.current = null
        }}
      >
        <defs>
          <pattern id={`${uid}-hatch`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="5" stroke="var(--color-periodic)" strokeWidth="1" opacity="0.5" />
          </pattern>
          <clipPath id={`${uid}-clip`}>
            <rect x={m.l} y={m.t - 2} width={iw} height={ih + 4} />
          </clipPath>
        </defs>

        {/* grid */}
        {axes &&
          yTicks.map((t, i) => (
            <line key={'gy' + i} x1={m.l} x2={m.l + iw} y1={t.y} y2={t.y} stroke="var(--color-rule-soft)" strokeWidth="1" />
          ))}
        {axes &&
          xTicks.map((f) => <line key={'gx' + f} x1={X(f)} x2={X(f)} y1={m.t} y2={m.t + ih} stroke="var(--color-rule-soft)" strokeWidth="1" />)}

        {/* band */}
        {band && (
          <g>
            <rect
              x={X(band[0])}
              y={m.t}
              width={X(band[1]) - X(band[0])}
              height={ih}
              fill={hl('band') ? 'rgba(138,106,31,0.10)' : 'rgba(30,30,30,0.035)'}
              style={{ transition: 'fill 250ms' }}
            />
            <text x={X(band[0]) + 4} y={m.t + 12} className="num" fontSize="10" fill="var(--color-ink-2)">
              {bandLabel} {band[0]}–{band[1]} Hz
            </text>
          </g>
        )}

        {/* axes */}
        {axes && (
          <g className="num" fontSize={compact ? 9 : 10.5}>
            <line
              x1={m.l}
              x2={m.l + iw}
              y1={m.t + ih}
              y2={m.t + ih}
              stroke={hl('f') ? 'var(--color-param)' : 'var(--color-ink)'}
              strokeWidth={hl('f') ? 2 : 0.8}
              style={{ transition: 'all 220ms' }}
            />
            <line
              x1={m.l}
              x2={m.l}
              y1={m.t}
              y2={m.t + ih}
              stroke={hl('P') ? 'var(--color-param)' : 'var(--color-ink)'}
              strokeWidth={hl('P') ? 2 : 0.8}
              style={{ transition: 'all 220ms' }}
            />
            {xTicks.map((f) => (
              <g key={'xt' + f}>
                <line x1={X(f)} x2={X(f)} y1={m.t + ih} y2={m.t + ih + 4} stroke="var(--color-ink)" strokeWidth="0.8" />
                <text x={X(f)} y={m.t + ih + 16} textAnchor="middle" fill={hl('f') ? 'var(--color-param)' : 'var(--color-ink-2)'}>
                  {f}
                </text>
              </g>
            ))}
            {yTicks.map((t, i) => (
              <text key={'yt' + i} x={m.l - 8} y={t.y + 3.5} textAnchor="end" fill={hl('P') ? 'var(--color-param)' : 'var(--color-ink-2)'}>
                {t.label}
              </text>
            ))}
            {!compact && (
              <>
                <text x={m.l + iw} y={m.t + ih + 32} textAnchor="end" fill={hl('f') ? 'var(--color-param)' : 'var(--color-ink-2)'} letterSpacing="0.04em">
                  f · frequency (Hz){s < 0.5 ? ' — log' : ''}
                </text>
                <text
                  transform={`translate(${m.l - 40},${m.t}) rotate(-90)`}
                  textAnchor="end"
                  fill={hl('P') ? 'var(--color-param)' : 'var(--color-ink-2)'}
                  letterSpacing="0.04em"
                >
                  P · power (µV²/Hz){s < 0.5 ? ' — log' : ''}
                </text>
              </>
            )}
          </g>
        )}

        <g clipPath={`url(#${uid}-clip)`}>
          {/* reference (A) — ghost, dotted */}
          {refP && (
            <g>
              <path d={refPath} fill="none" stroke="var(--color-ghost)" strokeWidth="1.4" strokeDasharray="1.5 3" strokeLinecap="round" />
              {show.aperiodic && <path d={refAp} fill="none" stroke="var(--color-ghost)" strokeWidth="0.8" strokeDasharray="5 4" opacity="0.7" />}
            </g>
          )}
          {target && <path d={targetPath} fill="none" stroke="var(--color-param)" strokeWidth="1.4" strokeDasharray="6 4" opacity="0.8" />}

          {show.periodic && (
            <path d={periodicArea} fill={`url(#${uid}-hatch)`} opacity={hl('peak') ? 1 : 0.75} style={{ transition: 'opacity 250ms' }} />
          )}
          {show.aperiodic && (
            <path
              d={apPath}
              fill="none"
              stroke={hl('exponent') || hl('offset') || hl('knee') ? 'var(--color-param)' : 'var(--color-aperiodic)'}
              strokeWidth={hl('exponent') || hl('offset') || hl('knee') ? 2.2 : 1.4}
              strokeDasharray="6 4"
              style={{ transition: 'stroke 220ms, stroke-width 220ms' }}
            />
          )}
          {show.full && <path d={fullPath} fill="none" stroke="var(--color-full)" strokeWidth={compact ? 1.4 : 1.7} strokeLinejoin="round" />}

          {/* parameter annotations */}
          {slopeTri && (
            <g className="anim-in">
              <path d={slopeTri} fill="none" stroke="var(--color-param)" strokeWidth="1" />
              <text x={X(triB) + 6} y={(Y(aperiodic(triA, p)) + Y(aperiodic(triB, p))) / 2} className="num" fontSize="11" fill="var(--color-param)">
                slope = −χ = −{fmt(p.exponent)}
              </text>
            </g>
          )}
          {hl('offset') && (
            <g className="anim-in">
              <line x1={m.l} x2={m.l + iw} y1={Y(p.offset)} y2={Y(p.offset)} stroke="var(--color-param)" strokeWidth="0.8" strokeDasharray="2 3" />
              <circle cx={X(f0)} cy={Y(aperiodic(f0, p))} r="4" fill="var(--color-param)" />
              <text x={X(f0) + 10} y={Y(p.offset) - 8} className="num" fontSize="11" fill="var(--color-param)">
                b = {fmt(p.offset)}
              </text>
            </g>
          )}
          {p.knee > 0.5 && fk > f0 && fk < f1 && (
            <g opacity={hl('knee') ? 1 : 0.55} style={{ transition: 'opacity 250ms' }}>
              <line x1={X(fk)} x2={X(fk)} y1={m.t} y2={m.t + ih} stroke="var(--color-param)" strokeWidth="0.8" strokeDasharray="2 3" />
              <circle cx={X(fk)} cy={Y(aperiodic(fk, p))} r="3.5" fill="var(--color-paper)" stroke="var(--color-param)" strokeWidth="1.4" />
              <text x={X(fk) + 6} y={m.t + 26} className="num" fontSize="10.5" fill="var(--color-param)">
                f_k = {fmt(fk, 1)} Hz
              </text>
            </g>
          )}
          {refP && !compact && (
            <text x={m.l + iw - 4} y={Y(full(f1 * 0.9, refP)) - 8} textAnchor="end" className="num" fontSize="10.5" fill="var(--color-ink-2)">
              {referenceLabel}
            </text>
          )}
        </g>

        {/* crosshair inspector */}
        {hover && inspect && (
          <g pointerEvents="none">
            <line x1={hover.x} x2={hover.x} y1={m.t} y2={m.t + ih} stroke="var(--color-ink)" strokeWidth="0.6" opacity="0.4" />
            <circle cx={X(hf)} cy={Y(full(hf, p))} r="3.2" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="1.3" />
            {show.aperiodic && <circle cx={X(hf)} cy={Y(aperiodic(hf, p))} r="2.4" fill="var(--color-aperiodic)" />}
          </g>
        )}
      </svg>

      {hover && inspect && (
        <div
          className="glass pointer-events-none absolute rounded-md px-3 py-2 text-[11px] leading-[1.55] num text-ink anim-in"
          style={{ left: tipLeft, top: Math.max(4, Math.min(H - 96, hover.y - 40)), width: 170, animationDuration: '160ms' }}
          aria-hidden="true"
        >
          <div className="flex justify-between">
            <span className="text-ink-2">f</span>
            <span>{fmt(hf, 1)} Hz</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-2">Power</span>
            <span>{fmtPower(full(hf, p))}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-aperiodic">Aperiodic fit</span>
            <span>{fmt(aperiodic(hf, p))}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-periodic">Periodic</span>
            <span>{fmt(periodic(hf, p.peaks))}</span>
          </div>
          {refP && (
            <div className="mt-1 flex justify-between border-t border-rule pt-1">
              <span className="text-ink-2">Δ vs {referenceLabel}</span>
              <span>{fmt(full(hf, p) - full(hf, refP))}</span>
            </div>
          )}
        </div>
      )}
    </figure>
  )
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}
function niceStep(raw: number) {
  const e = Math.pow(10, Math.floor(Math.log10(raw)))
  const n = raw / e
  return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * e
}
function fmtNum(v: number) {
  if (v >= 1000) return (v / 1000).toFixed(v >= 10000 ? 0 : 1) + 'k'
  if (v >= 1) return v.toFixed(v >= 10 ? 0 : 1)
  return v.toPrecision(1)
}
