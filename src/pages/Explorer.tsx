import { useEffect, useMemo, useState } from 'react'
import SpectrumChart, { type Highlight } from '@/components/SpectrumChart'
import { Icon, LayerToggle, ParamSlider, Segmented } from '@/components/ui'
import { aperiodic, bandPower, fmt, full, kneeFreq, tauMs, type SpecParams } from '@/lib/spectrum'
import { setFocusMode } from '@/lib/hooks'

type Key = 'exponent' | 'offset' | 'knee' | 'cf' | 'pw' | 'bw'
type Flat = Record<Key, number>

const defaults: Flat = { exponent: 1.6, offset: 1.3, knee: 0, cf: 10, pw: 0.8, bw: 1.6 }
const specs: Record<Key, { label: string; sym: string; min: number; max: number; step: number; unit: string; digits: number; group: 'aperiodic' | 'peak'; hl: Highlight }> = {
  exponent: { label: 'Exponent', sym: 'χ', min: 0.5, max: 3.5, step: 0.01, unit: '', digits: 2, group: 'aperiodic', hl: 'exponent' },
  offset: { label: 'Offset', sym: 'b', min: -0.5, max: 3, step: 0.01, unit: '', digits: 2, group: 'aperiodic', hl: 'offset' },
  knee: { label: 'Knee', sym: 'k', min: 0, max: 400, step: 1, unit: '', digits: 0, group: 'aperiodic', hl: 'knee' },
  cf: { label: 'Center frequency', sym: 'c', min: 3, max: 40, step: 0.1, unit: 'Hz', digits: 1, group: 'peak', hl: 'peak' },
  pw: { label: 'Peak power', sym: 'a', min: 0, max: 2, step: 0.01, unit: '', digits: 2, group: 'peak', hl: 'peak' },
  bw: { label: 'Bandwidth', sym: 'w', min: 0.5, max: 6, step: 0.05, unit: 'Hz', digits: 2, group: 'peak', hl: 'peak' },
}
const keys = Object.keys(specs) as Key[]
const toParams = (v: Flat, model: 'fixed' | 'knee'): SpecParams => ({
  exponent: v.exponent,
  offset: v.offset,
  knee: model === 'knee' ? v.knee : 0,
  peaks: [{ cf: v.cf, pw: v.pw, bw: v.bw }],
})

/* ---------- Guided experiments ---------- */
type Experiment = {
  title: string
  setup: Partial<Flat>
  model?: 'fixed' | 'knee'
  focus: Key[]
  instruction: string
  question: string
  options: string[]
  correct: number
  moved: (v: Flat, s: Flat) => boolean
  interpretation: string
}
const experiments: Experiment[] = [
  {
    title: 'Rotation versus translation',
    setup: { exponent: 1.6, offset: 1.3, pw: 0.8 },
    focus: ['offset'],
    instruction: 'Change only the offset.',
    question: 'Does the slope of the spectrum change?',
    options: ['Yes, it becomes steeper', 'No, the curve shifts in parallel'],
    correct: 1,
    moved: (v, s) => Math.abs(v.offset - s.offset) > 0.5,
    interpretation: 'Offset adds a constant in log-power: every frequency moves by the same amount. Slope is set by the exponent alone.',
  },
  {
    title: 'Alpha power without alpha',
    setup: { exponent: 1.2, offset: 1.2, knee: 0, cf: 10, pw: 0.8, bw: 1.5 },
    model: 'fixed',
    focus: ['exponent'],
    instruction: 'Keep the alpha peak constant. Change only the exponent.',
    question: 'What happens to total alpha power (8–12 Hz)?',
    options: ['It stays the same', 'It changes, even though the peak does not', 'It always increases'],
    correct: 1,
    moved: (v, s) => Math.abs(v.exponent - s.exponent) > 0.6,
    interpretation:
      'Total band power integrates periodic and aperiodic power. A steeper background lowers 8–12 Hz power with no change in the oscillation — band power alone cannot distinguish the two.',
  },
  {
    title: 'Finding the knee',
    setup: { exponent: 2.2, offset: 2.4, knee: 0, pw: 0.5 },
    model: 'knee',
    focus: ['knee'],
    instruction: 'Increase the knee parameter k.',
    question: 'Where does the spectrum change?',
    options: ['Only at low frequencies, which flatten', 'Only at high frequencies', 'Everywhere equally'],
    correct: 0,
    moved: (v, s) => v.knee - s.knee > 80,
    interpretation: 'The knee flattens the spectrum below f_k = k^(1/χ). Above it, the power law is unchanged. Its frequency implies a timescale τ = 1/(2πf_k).',
  },
]

export default function Explorer() {
  const [v, setV] = useState<Flat>(defaults)
  const [model, setModel] = useState<'fixed' | 'knee'>('fixed')
  const [scale, setScale] = useState<'log' | 'linear'>('log')
  const [show, setShow] = useState({ full: true, aperiodic: true, periodic: true })
  const [refA, setRefA] = useState<Flat | null>(null)
  const [locks, setLocks] = useState<Set<Key>>(new Set())
  const [activeKey, setActiveKey] = useState<Key | null>(null)
  const [mobileKey, setMobileKey] = useState<Key>('exponent')
  const [guided, setGuided] = useState(false)
  const [exp, setExp] = useState<{ i: number; stage: 'intro' | 'run' | 'done'; pick: number | null; start: Flat } | null>(null)

  useEffect(() => () => setFocusMode(false), [])

  const p = toParams(v, model)
  const pA = refA ? toParams(refA, model) : null
  const experiment = exp ? experiments[exp.i] : null
  const running = exp?.stage === 'run'
  const focusKeys = running ? experiment!.focus : null

  useEffect(() => {
    if (exp && running && experiment!.moved(v, exp.start)) setExp({ ...exp, stage: 'done' })
  }, [v, exp, running, experiment])

  const set = (k: Key, val: number) => {
    if (locks.has(k)) return
    setV((o) => ({ ...o, [k]: val }))
  }
  const reset = () => {
    setV(defaults)
    setModel('fixed')
    setRefA(null)
    setLocks(new Set())
  }
  const toggleAB = () => {
    if (refA) {
      setRefA(null)
      setLocks(new Set())
    } else setRefA({ ...v })
  }
  const toggleLock = (k: Key) => {
    const n = new Set(locks)
    if (n.has(k)) n.delete(k)
    else {
      n.add(k)
      if (refA) setV((o) => ({ ...o, [k]: refA[k] }))
    }
    setLocks(n)
  }
  const startExp = (i: number) => {
    const e = experiments[i]
    setRefA(null)
    setLocks(new Set())
    if (e.model) setModel(e.model)
    const nv = { ...defaults, ...e.setup }
    setV(nv)
    setExp({ i, stage: 'intro', pick: null, start: nv })
  }

  const m = useMemo(() => {
    const fk = kneeFreq(p)
    const ap = (f: number) => aperiodic(f, p)
    return {
      exponent: p.exponent,
      offset: p.offset,
      fk,
      tau: tauMs(fk),
      peakAbove: full(p.peaks[0].cf, p) - ap(p.peaks[0].cf),
      alpha: bandPower((f) => full(f, p), 8, 12),
      alphaAp: bandPower(ap, 8, 12),
      broadband: bandPower((f) => full(f, p), 1, 50, 0.25),
    }
  }, [p])
  const mA = useMemo(() => (pA ? { alpha: bandPower((f) => full(f, pA), 8, 12), broadband: bandPower((f) => full(f, pA), 1, 50, 0.25), fk: kneeFreq(pA) } : null), [pA])

  const hl: Highlight = activeKey ? specs[activeKey].hl : running && experiment!.focus[0] === 'exponent' ? 'band' : null
  const visibleKeys = keys.filter((k) => model === 'knee' || k !== 'knee')
  const related: Record<Key, string[]> = {
    exponent: ['exponent', 'alpha', 'broadband'],
    offset: ['offset', 'alpha', 'broadband'],
    knee: ['fk', 'tau'],
    cf: ['peakAbove', 'alpha'],
    pw: ['peakAbove', 'alpha'],
    bw: ['alpha'],
  }
  const metricDim = (id: string) => (activeKey ? !related[activeKey].includes(id) : false)

  const slider = (k: Key) => {
    const s = specs[k]
    const dim = (focusKeys && !focusKeys.includes(k)) || (!!activeKey && activeKey !== k)
    return (
      <ParamSlider
        key={k}
        label={s.label}
        symbol={s.sym}
        value={v[k]}
        min={s.min}
        max={s.max}
        step={s.step}
        unit={s.unit}
        digits={s.digits}
        dim={dim}
        emphasis={activeKey === k || (!!focusKeys && focusKeys.includes(k))}
        onActive={(a) => setActiveKey(a ? k : null)}
        onChange={(val) => set(k, val)}
        locked={locks.has(k) || (!!focusKeys && !focusKeys.includes(k))}
        onLock={refA ? () => toggleLock(k) : undefined}
      />
    )
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-20 md:px-10 md:pt-24">
      {/* toolbar */}
      <div className="recede flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pt-6 md:pt-10">
        <div>
          <p className="label">Explorer</p>
          <h1 className="mt-2 font-display text-[clamp(20px,2.2vw,28px)] font-light uppercase tracking-[0.1em]">Aperiodic Spectrum Explorer</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Segmented label="Axis scale" value={scale} onChange={setScale} options={[{ value: 'log', label: 'log–log' }, { value: 'linear', label: 'linear' }]} />
          <Segmented label="Aperiodic model" value={model} onChange={setModel} options={[{ value: 'fixed', label: 'fixed' }, { value: 'knee', label: 'knee' }]} />
          <button
            onClick={toggleAB}
            aria-pressed={!!refA}
            className={`num h-[30px] rounded-full border px-3 text-[11px] transition-colors ${refA ? 'border-ink bg-ink text-paper' : 'border-rule text-ink-2 hover:bg-hover hover:text-ink'}`}
          >
            {refA ? 'A/B on · clear' : 'A/B compare'}
          </button>
          <button onClick={reset} className="flex h-[30px] items-center gap-1.5 rounded-full px-2.5 text-[11px] text-ink-2 hover:bg-hover hover:text-ink" aria-label="Reset all parameters">
            {Icon.reset()} <span className="num">reset</span>
          </button>
          <button
            onClick={() => {
              setGuided((g) => !g)
              if (guided) setExp(null)
            }}
            aria-expanded={guided}
            className={`label flex h-[30px] items-center gap-2 border-b px-1 !text-[10.5px] transition-colors ${guided ? 'border-ink !text-ink' : 'border-transparent hover:!text-ink'}`}
          >
            Guided experiments
          </button>
        </div>
      </div>

      {/* layers */}
      <div className="recede mt-6 flex flex-wrap items-center gap-x-6 gap-y-1">
        <LayerToggle kind="full" label="complete PSD" on={show.full} onToggle={() => setShow((s) => ({ ...s, full: !s.full }))} />
        <LayerToggle kind="aperiodic" label="aperiodic" on={show.aperiodic} onToggle={() => setShow((s) => ({ ...s, aperiodic: !s.aperiodic }))} />
        <LayerToggle kind="periodic" label="periodic" on={show.periodic} onToggle={() => setShow((s) => ({ ...s, periodic: !s.periodic }))} />
        {refA && <LayerToggle kind="ghost" label="A (reference)" on onToggle={toggleAB} />}
      </div>

      <div className={`mt-4 grid gap-x-8 ${guided ? 'lg:grid-cols-[1fr_300px]' : ''}`}>
        <div className="min-w-0">
          <SpectrumChart
            params={p}
            reference={pA}
            referenceLabel="A"
            show={show}
            scale={scale}
            highlight={hl}
            band={(running && experiment?.focus[0] === 'exponent') || !!refA || (activeKey && ['exponent', 'cf', 'pw', 'bw'].includes(activeKey)) ? [8, 12] : null}
            fRange={model === 'knee' ? [1, 100] : [1, 50]}
            yDomain={model === 'knee' ? [-3.5, 3] : [-3.5, 2.5]}
            height={typeof window !== 'undefined' && window.innerWidth < 768 ? 300 : Math.min(520, Math.max(380, window.innerHeight * 0.52))}
            title="Aperiodic spectrum explorer"
            description="Power spectral density composed of an aperiodic component and one gaussian periodic peak."
          />

          {/* desktop: parameters | measurements */}
          <div className="mt-8 hidden gap-8 md:grid md:grid-cols-[minmax(0,1fr)_260px]">
            <div className="glass rounded-xl px-6 pb-2 pt-5">
              <div className="grid grid-cols-2 gap-x-10">
                <div>
                  <p className="label mb-4 flex items-center gap-2 !text-aperiodic">
                    <svg width="18" height="6" aria-hidden="true">
                      <line x1="0" y1="3" x2="18" y2="3" stroke="currentColor" strokeDasharray="4 3" />
                    </svg>
                    Aperiodic
                  </p>
                  {visibleKeys.filter((k) => specs[k].group === 'aperiodic').map(slider)}
                </div>
                <div>
                  <p className="label mb-4 flex items-center gap-2 !text-periodic">
                    <svg width="18" height="6" aria-hidden="true">
                      {[0, 5, 10, 15].map((x) => (
                        <line key={x} x1={x} y1="6" x2={x + 4} y2="0" stroke="currentColor" />
                      ))}
                    </svg>
                    Peak
                  </p>
                  {visibleKeys.filter((k) => specs[k].group === 'peak').map(slider)}
                </div>
              </div>
            </div>
            <Measurements m={m} mA={mA} dim={metricDim} model={model} />
          </div>

          {/* mobile: chart → active control → metrics */}
          <div className="md:hidden">
            <div className="-mx-4 mt-4 flex gap-1 overflow-x-auto px-4 pb-2" role="tablist" aria-label="Parameter">
              {visibleKeys.map((k) => (
                <button
                  key={k}
                  role="tab"
                  aria-selected={mobileKey === k}
                  onClick={() => setMobileKey(k)}
                  className={`num min-h-10 shrink-0 rounded-full px-3.5 text-[12px] ${mobileKey === k ? 'bg-ink text-paper' : 'border border-rule text-ink-2'}`}
                >
                  {specs[k].label.split(' ')[0].toLowerCase()} <span className="opacity-60">{specs[k].sym}</span>
                </button>
              ))}
            </div>
            <div className="glass mt-3 rounded-xl px-5 pt-4">{slider(visibleKeys.includes(mobileKey) ? mobileKey : 'exponent')}</div>
            <div className="mt-8">
              <Measurements m={m} mA={mA} dim={metricDim} model={model} />
            </div>
          </div>
        </div>

        {guided && (
          <aside className="glass anim-in mt-8 self-start rounded-xl p-5 lg:sticky lg:top-24 lg:mt-0" aria-label="Guided experiments">
            <GuidedPanel exp={exp} onStart={startExp} setExp={setExp} v={v} m={m} />
          </aside>
        )}
      </div>
    </div>
  )
}

function Measurements({
  m,
  mA,
  dim,
  model,
}: {
  m: { exponent: number; offset: number; fk: number; tau: number; peakAbove: number; alpha: number; alphaAp: number; broadband: number }
  mA: { alpha: number; broadband: number; fk: number } | null
  dim: (id: string) => boolean
  model: string
}) {
  const rows: { id: string; l: string; v: string; a?: string }[] = [
    { id: 'exponent', l: 'exponent χ', v: fmt(m.exponent) },
    { id: 'offset', l: 'offset b', v: fmt(m.offset) },
    ...(model === 'knee'
      ? [
          { id: 'fk', l: 'knee freq. f_k', v: m.fk ? `${fmt(m.fk, 1)} Hz` : '—', a: mA?.fk ? `${fmt(mA.fk, 1)}` : undefined },
          { id: 'tau', l: 'timescale τ', v: m.tau ? `${fmt(m.tau, 1)} ms` : '—' },
        ]
      : []),
    { id: 'peakAbove', l: 'peak above fit', v: fmt(m.peakAbove) },
    { id: 'alpha', l: 'α power 8–12 Hz', v: fmt(m.alpha, 2), a: mA ? fmt(mA.alpha, 2) : undefined },
    { id: 'broadband', l: 'broadband 1–50 Hz', v: fmt(m.broadband, 1), a: mA ? fmt(mA.broadband, 1) : undefined },
  ]
  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between">
        <p className="label">Measurements</p>
        {mA && (
          <span className="num text-[10px] text-ink-3">
            B <span className="mx-1">·</span> A
          </span>
        )}
      </div>
      <dl className="num text-[12.5px]">
        {rows.map((r) => (
          <div key={r.id} className={`flex items-baseline justify-between border-t border-rule-soft py-2 transition-opacity duration-300 ${dim(r.id) ? 'opacity-30' : ''}`}>
            <dt className="text-ink-2">{r.l}</dt>
            <dd className="flex gap-3">
              <span className="text-ink">{r.v}</span>
              {r.a !== undefined && <span className="w-12 text-right text-ink-3">{r.a}</span>}
            </dd>
          </div>
        ))}
      </dl>
      {mA && (
        <p className="mt-3 text-[12px] leading-relaxed text-ink-2">
          Δα = <span className="num text-ink">{fmt(((m.alpha - mA.alpha) / mA.alpha) * 100, 0)}%</span> relative to A. Lock parameters to hold them at A.
        </p>
      )}
      <p className="mt-4 text-[11px] leading-relaxed text-ink-3">Power in µV² (integrated). Hover the plot to inspect any frequency.</p>
    </div>
  )
}

function GuidedPanel({
  exp,
  onStart,
  setExp,
  v,
  m,
}: {
  exp: { i: number; stage: 'intro' | 'run' | 'done'; pick: number | null; start: Flat } | null
  onStart: (i: number) => void
  setExp: (e: { i: number; stage: 'intro' | 'run' | 'done'; pick: number | null; start: Flat } | null) => void
  v: Flat
  m: { alpha: number }
}) {
  if (!exp) {
    return (
      <div>
        <p className="label">Guided experiments</p>
        <ol className="mt-4">
          {experiments.map((e, i) => (
            <li key={e.title}>
              <button onClick={() => onStart(i)} className="group flex w-full items-baseline gap-3 border-t border-rule-soft py-3 text-left">
                <span className="num text-[11px] text-ink-3">0{i + 1}</span>
                <span className="flex-1 text-[14px] group-hover:text-ink">{e.title}</span>
                <span className="text-ink-3 opacity-0 transition-opacity group-hover:opacity-100">{Icon.arrow()}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    )
  }
  const e = experiments[exp.i]
  const startAlpha = bandPower((f) => full(f, toParams(exp.start, e.model ?? 'fixed')), 8, 12)
  return (
    <div className="anim-in" key={exp.i + exp.stage}>
      <div className="flex items-baseline justify-between">
        <span className="num text-[11px] text-ink-2">
          Experiment 0{exp.i + 1} <span className="text-ink-3">/ 0{experiments.length}</span>
        </span>
        <button onClick={() => setExp(null)} className="-m-2 p-2 text-ink-3 hover:text-ink" aria-label="Close experiment">
          {Icon.close()}
        </button>
      </div>
      <h3 className="mt-3 font-serif text-[20px] leading-snug">{e.title}</h3>
      <p className="mt-4 text-[14px] leading-relaxed">{e.instruction}</p>
      <p className="mt-3 text-[14px] font-medium leading-relaxed">{e.question}</p>

      <div className="mt-4" role="radiogroup" aria-label="Hypothesis">
        {e.options.map((o, i) => (
          <button
            key={o}
            role="radio"
            aria-checked={exp.pick === i}
            disabled={exp.stage !== 'intro'}
            onClick={() => setExp({ ...exp, pick: i })}
            className={`flex w-full items-baseline gap-3 border-t border-rule-soft py-2.5 text-left text-[13px] ${
              exp.pick === i ? 'text-ink' : 'text-ink-2 hover:text-ink'
            } ${exp.stage === 'done' && i === e.correct ? 'font-medium !text-ink' : ''}`}
          >
            <span className={`num grid h-4 w-4 shrink-0 place-items-center rounded-full border text-[9px] ${exp.pick === i ? 'border-ink bg-ink text-paper' : 'border-rule'}`}>
              {String.fromCharCode(65 + i)}
            </span>
            {o}
          </button>
        ))}
      </div>

      {exp.stage === 'intro' && (
        <button
          disabled={exp.pick === null}
          onClick={() => setExp({ ...exp, stage: 'run', start: { ...v } })}
          className="mt-5 h-10 w-full rounded-full border border-ink text-[13px] transition-colors enabled:hover:bg-ink enabled:hover:text-paper disabled:border-rule disabled:text-ink-3"
        >
          Start experiment
        </button>
      )}
      {exp.stage === 'run' && (
        <div className="mt-5 border-t border-rule pt-4">
          <p className="label !text-param">Running · only {e.focus.join(', ')} is active</p>
          {e.focus[0] === 'exponent' && (
            <p className="num mt-3 text-[12.5px]">
              α power <span className="text-ink">{fmt(m.alpha, 2)}</span> <span className="text-ink-3">(start {fmt(startAlpha, 2)})</span>
            </p>
          )}
          <p className="mt-2 text-[12px] text-ink-2">Move the highlighted control to observe.</p>
        </div>
      )}
      {exp.stage === 'done' && (
        <div className="mt-5 border-t border-rule pt-4" aria-live="polite">
          <p className="label !text-ink">{exp.pick === e.correct ? 'Your prediction holds' : 'Compare your prediction'}</p>
          <p className="mt-3 text-[13.5px] leading-relaxed">{e.interpretation}</p>
          <div className="mt-5 flex items-center justify-between">
            <button onClick={() => onStart(exp.i)} className="num text-[11px] text-ink-2 hover:text-ink">
              repeat
            </button>
            {exp.i < experiments.length - 1 && (
              <button onClick={() => onStart(exp.i + 1)} className="flex items-center gap-2 text-[13px]">
                Next experiment {Icon.arrow()}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
