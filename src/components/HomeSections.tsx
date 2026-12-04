import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from '@/lib/router'
import { chapters, parts, type Chapter } from '@/data/chapters'
import { concepts } from '@/data/atlas'
import { gauss, rng, toPath, lerp } from '@/lib/spectrum'
import { useTween } from '@/lib/hooks'
import MiniViz from './MiniViz'
import { Icon } from './ui'

/* ---------- Destinations: CHAPTERS / ATLAS / EXPLORER ---------- */

export function Destinations() {
  const rows = [
    { to: '/chapters', name: 'Chapters', meta: '15', metaLabel: 'chapters · 3 parts', desc: 'A guided path from signals to aperiodic neural dynamics.', kind: 'chapters' as const },
    { to: '/atlas', name: 'Atlas', meta: String(concepts.length), metaLabel: 'concepts', desc: 'Concepts, methods and definitions.', kind: 'atlas' as const },
    { to: '/explorer', name: 'Explorer', meta: '6', metaLabel: 'parameters', desc: 'Manipulate a spectrum yourself.', kind: 'explorer' as const },
  ]
  return (
    <section className="mx-auto max-w-[1440px] px-5 pt-24 md:px-10 md:pt-36" aria-label="Main destinations">
      <div className="grid grid-cols-12 gap-x-6">
        <p className="label col-span-12 mb-8 md:col-span-3 md:mb-0 md:pt-6">Enter</p>
        <div className="col-span-12 md:col-span-9">
          {rows.map((r) => (
            <DestRow key={r.to} {...r} />
          ))}
          <div className="rule" />
        </div>
      </div>
    </section>
  )
}

function DestRow({ to, name, meta, metaLabel, desc, kind }: { to: string; name: string; meta: string; metaLabel: string; desc: string; kind: 'chapters' | 'atlas' | 'explorer' }) {
  const [on, setOn] = useState(false)
  const [mx, setMx] = useState(0.5)
  return (
    <Link
      to={to}
      className="group relative grid grid-cols-[1fr_auto] items-center gap-6 border-t border-rule py-7 outline-offset-[-2px] md:grid-cols-[minmax(0,1fr)_280px_90px] md:py-9"
      onMouseEnter={() => setOn(true)}
      onMouseLeave={() => setOn(false)}
      onFocus={() => setOn(true)}
      onBlur={() => setOn(false)}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        setMx((e.clientX - r.left) / r.width)
      }}
    >
      <div>
        <div className="flex items-baseline gap-4">
          <h2 className="font-display text-[clamp(34px,4.6vw,64px)] font-light uppercase leading-none tracking-[0.05em] transition-transform duration-300 group-hover:translate-x-1.5">
            {name}
          </h2>
          <span className="text-ink-3 opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100 group-focus-visible:opacity-100">{Icon.arrow()}</span>
        </div>
        <p className="mt-3 max-w-[38ch] text-[15px] text-ink-2">{desc}</p>
      </div>
      <div className="hidden h-[92px] md:block" aria-hidden="true">
        {kind === 'chapters' && <SignalToSpectrum on={on} />}
        {kind === 'atlas' && <ConceptNodes on={on} />}
        {kind === 'explorer' && <LiveSpectrum on={on} mx={mx} />}
      </div>
      <div className="text-right">
        <div className="num text-[28px] leading-none text-ink">{meta}</div>
        <div className="label mt-2 !text-[9.5px]">{metaLabel}</div>
      </div>
    </Link>
  )
}

const VW = 280
const VH = 92
function SignalToSpectrum({ on }: { on: boolean }) {
  const t = useTween(on ? 1 : 0, 0.07)
  const n = 90
  const { sig, spec } = useMemo(() => {
    const r = rng(4)
    let b = 0
    const sig: [number, number][] = []
    const spec: [number, number][] = []
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1)
      b = b * 0.9 + gauss(r) * 0.5
      sig.push([u * VW, VH / 2 - (b * 0.6 + Math.sin(u * Math.PI * 18) * 0.7) * 14])
      const f = Math.pow(10, u * 1.7)
      const v = 1 - 1.5 * Math.log10(f) + 0.7 * Math.exp(-((f - 10) ** 2) / 4)
      spec.push([u * VW, 14 + (1 - (v + 1.7) / 2.9) * (VH - 24)])
    }
    return { sig, spec }
  }, [])
  const pts = sig.map(([x, y], i) => [x, lerp(y, spec[i][1], t)] as [number, number])
  return (
    <svg viewBox={`0 0 ${VW} ${VH}`} className="h-full w-full overflow-visible">
      <path d={toPath(pts)} fill="none" stroke="var(--color-ink)" strokeWidth={1.1 + t * 0.4} opacity={0.35 + t * 0.65} />
      <text x={VW} y={VH + 2} textAnchor="end" className="num" fontSize="9.5" fill="var(--color-ink-2)" opacity={t}>
        x(t) → P(f)
      </text>
    </svg>
  )
}

function ConceptNodes({ on }: { on: boolean }) {
  const nodes = [
    { x: 140, y: 46, l: 'aperiodic', main: true },
    { x: 60, y: 20, l: 'exponent' },
    { x: 54, y: 74, l: 'offset' },
    { x: 226, y: 18, l: 'knee' },
    { x: 232, y: 76, l: 'specparam' },
  ]
  return (
    <svg viewBox={`0 0 ${VW} ${VH}`} className="h-full w-full overflow-visible">
      {nodes.slice(1).map((n, i) => (
        <line
          key={n.l}
          x1={140}
          y1={46}
          x2={on ? n.x : 140}
          y2={on ? n.y : 46}
          stroke="var(--color-ink-3)"
          strokeWidth="0.8"
          style={{ transition: `all 420ms var(--ease-signal) ${i * 50}ms` }}
        />
      ))}
      {nodes.map((n, i) => (
        <g key={n.l} style={{ transition: `all 420ms var(--ease-signal) ${i * 50}ms`, transform: on || n.main ? `translate(${n.x}px,${n.y}px)` : 'translate(140px,46px)', opacity: on || n.main ? 1 : 0 }}>
          <circle r={n.main ? 4 : 2.6} fill={n.main ? 'var(--color-ink)' : 'var(--color-paper)'} stroke="var(--color-ink)" strokeWidth="1" />
          <text y={n.main ? 18 : -7} textAnchor="middle" className="num" fontSize="9.5" fill="var(--color-ink-2)">
            {n.l}
          </text>
        </g>
      ))}
    </svg>
  )
}

function LiveSpectrum({ on, mx }: { on: boolean; mx: number }) {
  const chi = useTween(on ? 0.8 + mx * 2.4 : 1.5, 0.12)
  const pts = Array.from({ length: 60 }, (_, i) => {
    const u = i / 59
    const lf = u * 1.7
    const v = -chi * (lf - 0.85)
    return [u * VW, VH / 2 - v * 18] as [number, number]
  })
  return (
    <svg viewBox={`0 0 ${VW} ${VH}`} className="h-full w-full overflow-visible">
      <line x1="0" x2={VW} y1={VH} y2={VH} stroke="var(--color-rule)" />
      <path d={toPath(pts)} fill="none" stroke="var(--color-ink)" strokeWidth="1.4" strokeDasharray={on ? '0' : '5 4'} />
      <text x={VW} y={10} textAnchor="end" className="num" fontSize="10" fill={on ? 'var(--color-param)' : 'var(--color-ink-3)'}>
        χ = {chi.toFixed(2)}
      </text>
    </svg>
  )
}

/* ---------- Chapter pathway ---------- */

export function ChapterPathway({ heading = true }: { heading?: boolean }) {
  const [active, setActive] = useState<Chapter | null>(null)
  const last = useRef<Chapter>(chapters[8])
  if (active) last.current = active
  const shown = active ?? last.current
  return (
    <section className="mx-auto max-w-[1440px] px-5 pt-28 md:px-10 md:pt-40" aria-label="Chapter pathway">
      {heading && (
        <div className="mb-14 grid grid-cols-12 gap-x-6 md:mb-20">
          <p className="label col-span-12 md:col-span-3">Chapter pathway</p>
          <h2 className="col-span-12 mt-4 max-w-[20ch] font-serif text-[clamp(28px,3vw,42px)] font-light leading-[1.12] md:col-span-6 md:mt-0">
            Fifteen chapters, from the first signal to the biomarker.
          </h2>
        </div>
      )}
      <div className="grid grid-cols-12 gap-x-6">
        <div className="col-span-12 lg:col-span-8">
          {parts.map((p) => (
            <div key={p.n} className="grid grid-cols-8 gap-x-6 pb-16">
              <div className="col-span-8 mb-6 md:col-span-3 md:mb-0">
                <div className="md:sticky md:top-24">
                  <div className="num text-[11px] text-ink-3">Part {p.roman}</div>
                  <div className="mt-2 font-display text-[13px] font-medium uppercase tracking-[0.18em]">{p.name}</div>
                  <div className="mt-1 font-montserrat text-[13px] text-ink-2">{p.sub}</div>
                </div>
              </div>
              <ol className="col-span-8 md:col-span-5">
                {chapters
                  .filter((c) => c.part === p.n)
                  .map((c) => (
                    <li key={c.id}>
                      <PathwayRow
                        chapter={c}
                        onMouseEnter={() => setActive(c)}
                        onMouseLeave={() => setActive(null)}
                        onFocus={() => setActive(c)}
                        onBlur={() => setActive(null)}
                        className="group grid grid-cols-[44px_1fr_20px] items-baseline gap-x-3 border-t border-rule py-5 transition-colors duration-200"
                      >
                        <span className={`num text-[13px] transition-colors ${active?.id === c.id ? 'text-ink' : 'text-ink-3'}`}>{c.id}</span>
                        <span>
                          <span className="block text-[17px] leading-snug text-ink transition-transform duration-300 group-hover:translate-x-1">
                            {c.title}
                            {!c.published && <span className="label ml-3 !text-[9px] !text-ink-3">coming soon</span>}
                          </span>
                          <span
                            className={`block overflow-hidden text-[13.5px] text-ink-2 transition-all duration-300 md:max-h-0 md:opacity-0 md:group-hover:mt-1 md:group-hover:max-h-12 md:group-hover:opacity-100 md:group-focus-visible:max-h-12 md:group-focus-visible:opacity-100`}
                          >
                            {c.micro}
                          </span>
                        </span>
                        {c.published && (
                          <span className="self-center text-ink-3 opacity-0 transition-all duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">{Icon.arrow()}</span>
                        )}
                      </PathwayRow>
                    </li>
                  ))}
              </ol>
            </div>
          ))}
        </div>
        {/* figure area: part of the page canvas, not a card */}
        <div className="hidden lg:col-span-4 lg:block" aria-hidden="true">
          <div className="sticky top-[30vh]">
            <div className={`transition-opacity duration-500 ${active ? 'opacity-100' : 'opacity-25'}`}>
              <MiniViz k={shown.viz} key={shown.id + (active ? 'a' : 'i')} />
              <div className="mt-4 flex items-baseline gap-3">
                <span className="num text-[11px] text-ink-3">fig. {shown.id}</span>
                <span className="font-serif text-[14px] text-ink-2">{shown.title}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/** A pathway row: a link for published chapters, plain (not clickable) for "coming soon" ones. */
function PathwayRow({
  chapter,
  children,
  ...rest
}: {
  chapter: Chapter
  children: ReactNode
  className: string
  onMouseEnter: () => void
  onMouseLeave: () => void
  onFocus: () => void
  onBlur: () => void
}) {
  if (chapter.published)
    return (
      <Link to={`/chapters/${chapter.id}`} {...rest}>
        {children}
      </Link>
    )
  return (
    <div {...rest}>
      {children}
    </div>
  )
}
