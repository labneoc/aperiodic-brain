import { useEffect, useRef, useState } from 'react'
import SpectrumChart, { type Highlight } from '@/components/SpectrumChart'
import MiniViz, { type MiniKey } from '@/components/MiniViz'
import { Cite, Expandable, Motif, ParamSlider, Segmented, LayerToggle, type Ref } from '@/components/ui'
import { ChapterOpening, PrevNext, SectionRail } from '@/components/ChapterKit'
import { Annotation, Choice, Prose, SectionHead, Stage } from '@/components/ChapterAtoms'
import { chapterById } from '@/data/chapters'
import { Link } from '@/lib/router'
import { aperiodic, bandPower, clamp, fmt, full, kneeFreq, tauMs, type SpecParams } from '@/lib/spectrum'
import { setFocusMode } from '@/lib/hooks'

const refs: Ref[] = [
  { n: 1, authors: 'Donoghue, T. et al.', journal: 'Nature Neuroscience', year: 2020, title: 'Parameterizing neural power spectra into periodic and aperiodic components' },
  { n: 2, authors: 'He, B. J.', journal: 'Trends in Cognitive Sciences', year: 2014, title: 'Scale-free brain activity: past, present, and future' },
  { n: 3, authors: 'Gao, R., Peterson, E. J. & Voytek, B.', journal: 'NeuroImage', year: 2017, title: 'Inferring synaptic excitation/inhibition balance from field potentials' },
  { n: 4, authors: 'Gao, R. et al.', journal: 'eLife', year: 2020, title: 'Neuronal timescales are functionally dynamic and shaped by cortical microarchitecture' },
  { n: 5, authors: 'Gerster, M. et al.', journal: 'Neuroinformatics', year: 2022, title: 'Separating neural oscillations from aperiodic 1/f activity: challenges and recommendations' },
]
const R = (n: number) => <Cite r={refs[n - 1]} />

const alpha = { cf: 10, pw: 0.75, bw: 1.4 }
const base: SpecParams = { exponent: 1.5, offset: 1.4, knee: 0, peaks: [alpha] }

const railItems = [
  { id: 's1', num: '9.1', title: 'From signal to spectrum' },
  { id: 's2', num: '9.2', title: 'Exponent: the slope' },
  { id: 's3', num: '9.3', title: 'Offset: the height' },
  { id: 's4', num: '9.4', title: 'Knee: the curvature' },
  { id: 's5', num: '9.5', title: 'Comparing spectra' },
  { id: 'review', num: 'R', title: 'What should remain' },
  { id: 'quiz', num: 'Q', title: 'Check your understanding' },
]

export default function Chapter09() {
  const ch = chapterById('09')!
  useEffect(() => () => setFocusMode(false), [])
  return (
    <article className="chapter-page">
      <SectionRail items={railItems} chapter={ch} />
      <ChapterOpening
        chapter={ch}
        summary="A neural spectrum can be described by an aperiodic background and a few peaks. This chapter introduces the three numbers that describe the background — and what changes when each one moves."
        readTime="≈ 25 min · 4 interactions"
      />
      <Scrolly />
      <ExponentSection />
      <OffsetSection />
      <KneeSection />
      <CompareSection />
      <Review />
      <Quiz />
      <References />
      <PrevNext chapter={ch} />
    </article>
  )
}

/* ---------- 9.1 Scrollytelling ---------- */
const steps: { viz: MiniKey; title: string; text: string; tag: string }[] = [
  { viz: 'waveform', tag: 'time domain', title: 'A signal over time', text: 'An EEG recording is a sequence of values: microvolts sampled hundreds of times per second. To the naked eye, it looks irregular.' },
  { viz: 'fourier', tag: 'decomposition', title: 'A sum of sinusoids', text: 'Fourier analysis allows a trace to be rewritten as a sum of sinusoids with different frequencies, amplitudes and phases.' },
  { viz: 'psd', tag: 'spectrum → PSD', title: 'Power by frequency', text: 'The power of each component, organized by frequency, forms the spectrum. Averaging across windows (Welch method) reduces variance, yielding the PSD.' },
  { viz: 'powerlaw', tag: 'log–log', title: 'A hidden straight line', text: 'On a log–log scale, the background becomes almost a straight line. A straight line in log–log space is the signature of a power law, 1/f^χ.' },
  { viz: 'decomp', tag: 'periodic + aperiodic', title: 'Peaks above a background', text: 'The spectrum has two parts: periodic peaks — oscillations — and an aperiodic background. This chapter is about the background.' },
]

function Scrolly() {
  const [step, setStep] = useState(0)
  const refsEl = useRef<(HTMLDivElement | null)[]>([])
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setStep(Number((e.target as HTMLElement).dataset.i))),
      { rootMargin: '-45% 0px -45% 0px' },
    )
    refsEl.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])
  return (
    <section aria-labelledby="s1-title">
      <SectionHead id="s1" num="9.1" kicker="Intuition" title="From signal to spectrum" />
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="grid grid-cols-12 gap-x-6 pt-16">
          <div className="col-span-12 md:col-span-7">
            <div className="sticky top-[16vh] h-[56vh] md:h-[68vh]">
              <div className="flex h-full flex-col justify-center">
                <div className="mb-6 flex items-center gap-3">
                  {steps.map((s, i) => (
                    <span key={i} className={`h-px transition-all duration-500 ${i <= step ? 'w-10 bg-ink' : 'w-6 bg-rule'}`} />
                  ))}
                  <span className="num ml-3 text-[11px] text-ink-2">{steps[step].tag}</span>
                </div>
                <MiniViz k={steps[step].viz} key={step} className="max-w-[620px]" />
                <p className="sr-only" aria-live="polite">
                  Figure: {steps[step].title}
                </p>
              </div>
            </div>
          </div>
          <div className="col-span-12 md:col-span-4 md:col-start-9">
            {steps.map((s, i) => (
              <div
                key={i}
                data-i={i}
                ref={(el) => {
                  refsEl.current[i] = el
                }}
                className={`flex min-h-[70vh] flex-col justify-center transition-opacity duration-500 ${i === step ? 'opacity-100' : 'opacity-25'}`}
              >
                <span className="num text-[11px] text-ink-3">0{i + 1}</span>
                <h3 id={i === 0 ? 's1-title' : undefined} className="mt-3 font-serif text-[26px] font-light leading-tight">
                  {s.title}
                </h3>
                <p className="mt-4 text-[16.5px] leading-relaxed text-ink-2">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- 9.2 Exponent: predict → move → compare ---------- */
function ExponentSection() {
  const [pred, setPred] = useState<string | null>(null)
  const [p, setP] = useState<SpecParams>(base)
  const [active, setActive] = useState(false)
  const moved = Math.abs(p.exponent - base.exponent) > 0.45
  const options = [
    { id: 'up', text: 'The entire spectrum shifts upward equally.' },
    { id: 'steep', text: 'It becomes steeper: high frequencies lose relative power.' },
    { id: 'narrow', text: 'The alpha peak becomes narrower.' },
  ]
  return (
    <section aria-labelledby="s2h">
      <SectionHead id="s2" num="9.2" kicker="Exponent · χ" title="Exponent: the background slope" />
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="grid grid-cols-12 gap-x-6 pt-14">
          <Prose className="col-span-12 md:col-span-6 md:col-start-4">
            <p id="s2h">
              The aperiodic background decreases with frequency according to a power law. The <em>exponent</em> χ describes how quickly this decay occurs: on a
              log–log scale, it is the negative of the slope of the line.{R(1)}
            </p>
            <p>Before moving anything, make a prediction.</p>
          </Prose>
          <div className="col-span-12 mt-10 md:col-span-2 md:col-start-10 md:mt-0">
            <Annotation>Exponent and slope have opposite signs. An exponent of 2 corresponds to a slope of −2.</Annotation>
          </div>
        </div>

        {/* prediction, inline — no popup */}
        <div className="grid grid-cols-12 gap-x-6 pt-16">
          <div className="col-span-12 md:col-span-6 md:col-start-4">
            <Stage>Predict before you move</Stage>
            <p className="mt-3 font-serif text-[24px] leading-snug">What happens to the spectrum when the exponent increases?</p>
            <div className="mt-6" role="radiogroup" aria-label="Your prediction">
              {options.map((o, i) => (
                <button
                  key={o.id}
                  role="radio"
                  aria-checked={pred === o.id}
                  disabled={!!pred && moved}
                  onClick={() => setPred(o.id)}
                  className={`flex w-full items-baseline gap-4 border-t border-rule py-3.5 text-left text-[15.5px] transition-colors last:border-b ${
                    pred === o.id ? 'text-ink' : pred ? 'text-ink-3' : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  <span className={`num grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] ${pred === o.id ? 'border-ink bg-ink text-paper' : 'border-rule'}`}>
                    {String.fromCharCode(65 + i)}
                  </span>
                  {o.text}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* interaction: text 40 / visualization 60 */}
        <div className={`grid grid-cols-12 gap-x-6 pt-16 transition-opacity duration-500 ${pred ? 'opacity-100' : 'opacity-35'}`} aria-disabled={!pred}>
          <div className="col-span-12 md:col-span-4 md:pt-10">
            <Stage>{pred ? 'Now drag exponent →' : 'Choose a hypothesis first'}</Stage>
            <div className="mt-6">
              <ParamSlider
                label="Exponent"
                symbol="χ"
                value={p.exponent}
                min={0.5}
                max={3.5}
                emphasis={active}
                locked={!pred}
                onActive={setActive}
                onChange={(v) => setP({ ...p, exponent: v })}
              />
            </div>
            <div className="mt-4 font-serif text-[30px] tracking-tight">
              P(f) ∝ 1 / f<sup className={`num text-[18px] transition-colors ${active ? 'text-param' : ''}`}>{p.exponent.toFixed(2)}</sup>
            </div>
            <dl className="num mt-8 grid grid-cols-2 gap-y-2 text-[12px]">
              <dt className="text-ink-2">slope (log–log)</dt>
              <dd className="text-right">−{fmt(p.exponent)}</dd>
              <dt className="text-ink-2">P(40 Hz) / P(4 Hz)</dt>
              <dd className="text-right">{Math.pow(10, aperiodic(40, p) - aperiodic(4, p)).toExponential(1)}</dd>
            </dl>

            {/* compare your prediction — integrated */}
            <div className={`mt-10 overflow-hidden transition-all duration-500 ${pred && moved ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`} aria-live="polite">
              <Stage>Compare your prediction</Stage>
              <p className="mt-3 text-[15px] leading-relaxed">
                {pred === 'steep' ? (
                  <>
                    <span className="font-medium">Correct.</span> The spectrum pivots around low frequencies: high frequencies lose power relative to low frequencies.
                  </>
                ) : (
                  <>
                    <span className="font-medium">Look again.</span> The spectrum does not shift uniformly or change the peak — it <em className="font-serif">rotates</em>,
                    becoming steeper. A uniform shift is the role of the offset.
                  </>
                )}
              </p>
            </div>
          </div>
          <div className="col-span-12 mt-8 md:col-span-8 md:mt-0">
            <SpectrumChart
              params={p}
              reference={moved ? base : null}
              referenceLabel="χ = 1.50"
              highlight={active ? 'exponent' : null}
              height={420}
              title="Interactive spectrum: exponent"
              description="Log–log power spectrum with an alpha peak. The exponent slider rotates the aperiodic background."
            />
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- 9.3 Offset: equation ↔ chart ---------- */
function OffsetSection() {
  const [p, setP] = useState<SpecParams>({ ...base, knee: 0 })
  const [hl, setHl] = useState<Highlight>(null)
  const [drag, setDrag] = useState(false)
  const tokens: { t: string; h: Highlight; tip: string; cls?: string }[] = [
    { t: 'L', h: 'P', tip: 'aperiodic log-power — vertical axis' },
    { t: '(', h: null, tip: '' },
    { t: 'f', h: 'f', tip: 'frequency — horizontal axis' },
    { t: ')', h: null, tip: '' },
    { t: ' = ', h: null, tip: '' },
    { t: 'b', h: 'offset', tip: 'offset — background height' },
    { t: ' − log(', h: null, tip: '' },
    { t: 'k', h: 'knee', tip: 'knee — curvature' },
    { t: ' + ', h: null, tip: '' },
    { t: 'f', h: 'f', tip: 'frequency' },
    { t: 'χ', h: 'exponent', tip: 'exponent — slope', cls: 'ml-[0.1em] align-super text-[0.6em]' },
    { t: ')', h: null, tip: '' },
  ]
  const hlEff: Highlight = drag ? 'offset' : hl
  return (
    <section aria-labelledby="s3h">
      <SectionHead id="s3" num="9.3" kicker="Offset · b" title="Offset: the height of the spectrum" />
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="grid grid-cols-12 gap-x-6 pt-14">
          <Prose className="col-span-12 md:col-span-5 md:col-start-2">
            <p id="s3h">
              While the exponent rotates the spectrum, the <em>offset</em> shifts it. It adds a constant to the entire curve in log-power and tracks broadband
              power — associated with population firing rate in invasive recordings.{R(3)}
            </p>
          </Prose>
        </div>

        {/* equation occupies its own space */}
        <div className="pt-24 text-center">
          <Stage>The aperiodic model · hover each symbol</Stage>
          <div className="mt-8 font-serif text-[clamp(34px,5.4vw,76px)] font-light leading-none tracking-tight" role="group" aria-label="L of f equals b minus log of k plus f to the chi">
            {tokens.map((tk, i) =>
              tk.h ? (
                <button
                  key={i}
                  onMouseEnter={() => setHl(tk.h)}
                  onMouseLeave={() => setHl(null)}
                  onFocus={() => setHl(tk.h)}
                  onBlur={() => setHl(null)}
                  onClick={() => setHl(hl === tk.h ? null : tk.h)}
                  aria-label={`${tk.t}: ${tk.tip}`}
                  className={`relative inline-block px-[0.04em] transition-colors duration-200 ${tk.cls ?? ''} ${
                    hlEff === tk.h ? 'text-param' : hlEff ? 'text-ink-3' : 'text-ink'
                  }`}
                >
                  {tk.t}
                  <span className={`absolute -bottom-2 left-1/2 h-px -translate-x-1/2 bg-param transition-all duration-300 ${hlEff === tk.h ? 'w-full' : 'w-0'}`} />
                </button>
              ) : (
                <span key={i} className={`transition-colors duration-200 ${hlEff ? 'text-ink-3' : ''}`}>
                  {tk.t}
                </span>
              ),
            )}
          </div>
          <p className="num mt-8 h-5 text-[12px] text-param">{hlEff ? tokens.find((t) => t.h === hlEff)?.tip : ''}</p>
        </div>

        {/* full-width figure with direct manipulation */}
        <div className="pt-10">
          <SpectrumChart
            params={p}
            reference={Math.abs(p.offset - base.offset) > 0.05 ? base : null}
            referenceLabel="b = 1.40"
            highlight={hlEff}
            height={440}
            yDomain={[-3.5, 3.5]}
            onDrag={({ dy }) => setP((q) => ({ ...q, offset: clamp(q.offset + dy, -0.5, 3) }))}
            onDragState={(d) => {
              setDrag(d)
              setFocusMode(d)
            }}
            title="Interactive spectrum: offset"
            description="Drag vertically to change the offset. The entire spectrum shifts in parallel."
          />
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-4">
            <p className="num text-[11.5px] text-ink-2">↕ drag the spectrum vertically · b = {fmt(p.offset)}</p>
            <div className="w-full max-w-[320px]">
              <ParamSlider label="Offset" symbol="b" value={p.offset} min={-0.5} max={3} onChange={(v) => setP({ ...p, offset: v })} onActive={setDrag} emphasis={drag} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-x-6 pt-16">
          <Prose className="col-span-12 md:col-span-5 md:col-start-2">
            <p>
              Notice that the curves remain <em>parallel</em>: the slope does not change. In practice, however, offset and exponent rarely vary independently — when a
              spectrum becomes steeper by pivoting around a high frequency, the offset rises too.
            </p>
          </Prose>
          <div className="col-span-12 mt-10 md:col-span-5 md:col-start-8 md:mt-0">
            <Expandable kind="Derivation" title="Why a power law is a straight line on a log–log scale">
              <div className="prose-sci max-w-[54ch]">
                <p>Starting from P(f) = 10ᵇ · f^−χ and taking log₁₀ of both sides:</p>
                <p className="py-3 text-center font-serif text-[24px]">log P = b − χ · log f</p>
                <p>
                  With y = log P and x = log f, we obtain y = b − χx: a straight line with intercept b and slope −χ. The offset is the value at f = 1 Hz (log f = 0).
                </p>
              </div>
            </Expandable>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- 9.4 Knee ---------- */
function KneeSection() {
  const [mode, setMode] = useState<'fixed' | 'knee'>('knee')
  const [p, setP] = useState<SpecParams>({ exponent: 2.2, offset: 2.4, knee: 60, peaks: [alpha] })
  const [active, setActive] = useState(false)
  const eff = mode === 'fixed' ? { ...p, knee: 0 } : p
  const fk = kneeFreq(eff)
  return (
    <section aria-labelledby="s4h">
      <SectionHead id="s4" num="9.4" kicker="Knee · k" title="Knee: where the spectrum bends" />
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="grid grid-cols-12 gap-x-6 pt-14">
          <div className="col-span-12 md:col-span-4 md:col-start-2">
            <Prose>
              <p id="s4h">
                Across broad frequency ranges — especially in intracranial recordings — the background is not a straight line: below a certain frequency, it
                <em> flattens</em>. The parameter k introduces this curvature.
              </p>
              <p>
                The knee frequency, f<sub>k</sub> = k<sup>1/χ</sup>, is related to a time constant of the activity: τ = 1/(2πf<sub>k</sub>).{R(4)}
              </p>
            </Prose>
            <div className="mt-10 flex items-center gap-4">
              <span className="label">Model</span>
              <Segmented
                label="Aperiodic model"
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'fixed', label: 'fixed' },
                  { value: 'knee', label: 'knee' },
                ]}
              />
            </div>
            <div className={`mt-8 transition-opacity ${mode === 'fixed' ? 'pointer-events-none opacity-30' : ''}`}>
              <ParamSlider label="Knee" symbol="k" value={p.knee} min={0} max={400} step={1} digits={0} emphasis={active} onActive={setActive} onChange={(v) => setP({ ...p, knee: v })} />
            </div>
            <dl className="num mt-4 grid grid-cols-[1fr_auto] gap-y-2 border-t border-rule pt-4 text-[12.5px]">
              <dt className="text-ink-2">knee frequency f_k</dt>
              <dd>{fk ? `${fmt(fk, 1)} Hz` : '—'}</dd>
              <dt className="text-ink-2">timescale τ</dt>
              <dd>{fk ? `${fmt(tauMs(fk), 1)} ms` : '—'}</dd>
              <dt className="text-ink-2">exponent χ</dt>
              <dd>{fmt(p.exponent)}</dd>
            </dl>
          </div>
          <div className="col-span-12 mt-10 md:col-span-6 md:col-start-7 md:mt-0">
            <SpectrumChart
              params={eff}
              reference={mode === 'knee' ? { ...p, knee: 0 } : null}
              referenceLabel="fixed"
              highlight={active ? 'knee' : null}
              fRange={[1, 100]}
              yDomain={[-3, 3]}
              height={400}
              title="Interactive spectrum: knee"
              description="The knee parameter bends the aperiodic component, flattening it below the knee frequency."
            />
            <div className="mt-10">
              <Expandable kind="Methodological note" title="When should you use knee mode?">
                <div className="prose-sci max-w-[54ch]">
                  <p>
                    In narrow ranges (e.g., 3–40 Hz in scalp EEG), <span className="num text-[14px]">fixed</span> mode is usually sufficient. Fitting a knee
                    that is not present produces unstable parameters; ignoring a real knee underestimates the exponent.{R(5)}
                  </p>
                  <p>Compare both modes and report the frequency range used — the exponent depends on it.</p>
                </div>
              </Expandable>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- 9.5 Side-by-side comparison ---------- */
function CompareSection() {
  const A: SpecParams = { exponent: 1.1, offset: 1.0, knee: 0, peaks: [alpha] }
  const B: SpecParams = { exponent: 2.0, offset: 1.0, knee: 0, peaks: [alpha] }
  const [showAp, setShowAp] = useState(false)
  const pa = bandPower((f) => full(f, A), 8, 12)
  const pb = bandPower((f) => full(f, B), 8, 12)
  return (
    <section aria-labelledby="s5h">
      <SectionHead id="s5" num="9.5" kicker="Comparison" title="Same oscillation, different power" />
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="grid grid-cols-12 gap-x-6 pt-14">
          <Prose className="col-span-12 md:col-span-6 md:col-start-4">
            <p id="s5h">
              The two spectra below have exactly the same alpha peak: the same frequency, height and width above the background. They differ only in exponent. Yet
              total alpha power — the most commonly used measure in frequency-band studies — is very different.
            </p>
          </Prose>
        </div>
        <div className="mt-14 flex justify-center">
          <LayerToggle on={showAp} onToggle={() => setShowAp((s) => !s)} label="aperiodic + periodic components" kind="aperiodic" />
        </div>
        <div className="grid grid-cols-1 gap-10 pt-8 md:grid-cols-2 md:gap-6">
          {[
            { k: 'A', p: A, pw: pa },
            { k: 'B', p: B, pw: pb },
          ].map(({ k, p, pw }) => (
            <div key={k}>
              <div className="mb-3 flex items-baseline justify-between">
                <span className="num text-[13px]">
                  {k} <span className="text-ink-3">· χ = {fmt(p.exponent)}</span>
                </span>
                <span className="num text-[12px] text-ink-2">
                  α power <span className="text-ink">{fmt(pw, 2)}</span> µV²
                </span>
              </div>
              <SpectrumChart
                params={p}
                band={[8, 12]}
                show={{ full: true, aperiodic: showAp, periodic: showAp }}
                highlight="band"
                height={300}
                title={`Spectrum ${k}`}
                description={`Spectrum ${k} with an identical alpha peak and exponent ${p.exponent}.`}
              />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-12 gap-x-6 pt-12">
          <div className="col-span-12 md:col-span-6 md:col-start-4">
            <p className="font-serif text-[24px] leading-snug">
              Alpha power in B is <span className="num text-[20px] text-param">{fmt((1 - pb / pa) * 100, 0)}%</span> lower — with no change in the oscillation.
            </p>
            <p className="mt-4 text-[15px] text-ink-2">That is why spectrum parameterization comes before interpreting band power.</p>
            <div className="mt-10">
              <Expandable kind="Limitation" title="Does relative power solve the problem?">
                <div className="prose-sci max-w-[54ch]">
                  <p>
                    Not completely. Normalizing by total power also depends on the exponent and the frequency range considered. A more robust approach is to measure the peak
                    <em> above</em> the fitted aperiodic background.
                  </p>
                </div>
              </Expandable>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- Review ---------- */
function Review() {
  const items: { k: string; s: string; text: string; viz: MiniKey }[] = [
    { k: 'Exponent', s: 'χ', text: 'describes how quickly power decreases with frequency — the slope of the background in log–log space.', viz: 'slope' },
    { k: 'Offset', s: 'b', text: 'describes the background height: a uniform shift in log-power, linked to broadband activity.', viz: 'offset' },
    { k: 'Knee', s: 'k', text: 'describes curvature at low frequencies; its frequency implies a time constant τ.', viz: 'knee' },
  ]
  return (
    <section id="review" className="mx-auto max-w-[1440px] scroll-mt-24 px-5 pt-44 md:px-10" aria-labelledby="rev">
      <div className="grid grid-cols-12 gap-x-6">
        <div className="col-span-12 md:col-span-3">
          <p className="label">Chapter 09</p>
          <h2 id="rev" className="mt-3 font-serif text-[34px] font-light leading-tight">
            what should remain
          </h2>
        </div>
        <div className="col-span-12 mt-10 md:col-span-8 md:col-start-5 md:mt-0">
          {items.map((it) => (
            <div key={it.k} className="grid grid-cols-[1fr] items-center gap-6 border-t border-rule py-8 md:grid-cols-[180px_1fr_160px]">
              <div>
                <span className="font-display text-[15px] font-medium uppercase tracking-[0.14em]">{it.k}</span>
                <span className="ml-3 font-serif text-[20px] text-ink-2">{it.s}</span>
              </div>
              <p className="text-[17px] leading-relaxed">{it.text}</p>
              <div className="hidden md:block">
                <MiniViz k={it.viz} />
              </div>
            </div>
          ))}
          <div className="rule" />
        </div>
      </div>
    </section>
  )
}

/* ---------- Quiz ---------- */
function Quiz() {
  return (
    <section id="quiz" className="mx-auto max-w-[1440px] scroll-mt-24 px-5 pt-40 md:px-10" aria-labelledby="quizh">
      <div className="grid grid-cols-12 gap-x-6">
        <div className="col-span-12 md:col-span-3">
          <h2 id="quizh" className="label !text-ink">
            Check your understanding
          </h2>
          <p className="mt-3 text-[13px] text-ink-2">Three problems. Feedback appears within each problem.</p>
        </div>
        <div className="col-span-12 mt-10 space-y-24 md:col-span-8 md:col-start-5 md:mt-0">
          <MatchProblem />
          <Choice
            n="02"
            q="Two spectra differ only in offset. On a log–log scale, they are…"
            options={['parallel lines', 'lines that cross at 10 Hz', 'lines with different slopes']}
            correct={0}
            explain="Offset adds a constant in log-power: the curves shift vertically and maintain the same slope."
            viz="offset"
          />
          <Choice
            n="03"
            q="With k = 100 and χ = 2, what is the knee frequency?"
            options={['10 Hz', '50 Hz', '100 Hz']}
            correct={0}
            explain="f_k = k^(1/χ) = 100^(1/2) = 10 Hz. The parameter k is not the knee frequency — it also depends on the exponent."
            viz="knee"
          />
        </div>
      </div>
    </section>
  )
}

function MatchProblem() {
  const target: SpecParams = { exponent: 2.3, offset: 1.6, knee: 0, peaks: [alpha] }
  const [p, setP] = useState<SpecParams>({ ...target, exponent: 1.2 })
  const [checked, setChecked] = useState(false)
  const err = Math.abs(p.exponent - target.exponent)
  const ok = err < 0.08
  return (
    <div>
      <div className="flex items-baseline gap-4">
        <span className="num text-[12px] text-ink-3">01</span>
        <p className="font-serif text-[23px] leading-snug">Adjust the exponent until the spectrum matches the dashed target.</p>
      </div>
      <div className="mt-8">
        <SpectrumChart
          params={p}
          target={target}
          height={300}
          highlight={checked && !ok ? 'exponent' : null}
          show={{ full: true, aperiodic: false, periodic: false }}
          title="Quiz: match the target spectrum"
          description="Adjust the exponent so that the solid spectrum matches the dashed target."
        />
      </div>
      <div className="mt-2 grid items-end gap-6 md:grid-cols-[1fr_auto]">
        <ParamSlider
          label="Exponent"
          symbol="χ"
          value={p.exponent}
          min={0.5}
          max={3.5}
          onChange={(v) => {
            setP({ ...p, exponent: v })
            setChecked(false)
          }}
        />
        <button onClick={() => setChecked(true)} className="mb-6 h-10 rounded-full border border-ink px-5 text-[13px] transition-colors hover:bg-ink hover:text-paper">
          Check
        </button>
      </div>
      <p aria-live="polite" className={`border-l pl-4 text-[15px] transition-all duration-300 ${checked ? 'opacity-100' : 'opacity-0'} ${ok ? 'border-ink' : 'border-param'}`}>
        {ok ? (
          <>
            <span className="font-medium">The slopes match.</span> χ = {fmt(p.exponent)} — the target was 2.30. Since the offset already matched, only rotation was needed.
          </>
        ) : (
          <>
            <span className="font-medium">Not yet.</span> An exponent difference of <span className="num">{fmt(err)}</span>.{' '}
            {p.exponent < target.exponent ? 'Your spectrum is less steep than the target.' : 'Your spectrum is steeper than the target.'}
          </>
        )}
      </p>
    </div>
  )
}

function References() {
  return (
    <section className="mx-auto max-w-[1440px] px-5 pt-40 md:px-10" aria-labelledby="refs">
      <div className="grid grid-cols-12 gap-x-6">
        <h2 id="refs" className="label col-span-12 md:col-span-3">
          References
        </h2>
        <ol className="col-span-12 mt-6 md:col-span-8 md:col-start-5 md:mt-0">
          {refs.map((r) => (
            <li key={r.n} className="grid grid-cols-[36px_1fr] gap-2 border-t border-rule py-4 text-[14px]">
              <span className="num text-ink-3">[{r.n}]</span>
              <span>
                {r.authors} <span className="text-ink-3">({r.year})</span>. <span className="font-serif ">{r.title}</span>. <span className="text-ink-2">{r.journal}.</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div className="mt-16 flex items-center justify-center gap-3 text-ink-3">
        <Motif />
        <Link to="/explorer" className="link-quiet text-[13px] text-ink-2 hover:text-ink">
          Continue in the Explorer
        </Link>
      </div>
    </section>
  )
}
