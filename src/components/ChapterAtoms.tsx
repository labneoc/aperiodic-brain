import { useEffect, useRef, useState, type ReactNode } from 'react'
import MiniViz, { type MiniKey } from './MiniViz'
import { Cite, Motif, MotifRule, type Ref } from './ui'
import { Link } from '@/lib/router'

/* Shared editorial atoms for every chapter. Chapter 09 is the reference implementation. */

export function SectionHead({ id, num, title, kicker }: { id: string; num: string; title: string; kicker: string }) {
  return (
    <div id={id} className="mx-auto max-w-[1440px] scroll-mt-24 px-5 pt-24 md:px-10 md:pt-28">
      <MotifRule className="mb-10" />
      <div className="grid grid-cols-12 gap-x-6">
        <div className="col-span-12 md:col-span-3 md:col-start-10 md:row-start-1">
          <span className="num text-[13px] text-ink">{num}</span>
          <span className="label ml-4">{kicker}</span>
        </div>
        <h2 className="col-span-12 mt-4 max-w-[24ch] font-serif text-[clamp(30px,3.4vw,48px)] font-light leading-[1.08] md:col-span-9 md:col-start-1 md:row-start-1 md:mt-0">{title}</h2>
      </div>
    </div>
  )
}

export const Wrap = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`mx-auto max-w-[1440px] px-5 md:px-10 ${className}`}>{children}</div>
)
export const Prose = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`prose-sci max-w-[76ch] ${className}`}>{children}</div>
)
export const Annotation = ({ children, label = 'Note' }: { children: ReactNode; label?: string }) => (
  <aside className="border-l border-rule pl-4 text-[13px] leading-relaxed text-ink-2">
    <span className="label mb-2 block !text-[9.5px]">{label}</span>
    {children}
  </aside>
)
export const Stage = ({ children }: { children: ReactNode }) => <span className="label !text-[9.5px] !text-ink-3">{children}</span>

/** Large standalone equation with breathing room. */
export function BigEquation({ children, caption, label }: { children: ReactNode; caption?: ReactNode; label?: string }) {
  return (
    <div className="py-20 text-center">
      {label && <Stage>{label}</Stage>}
      <div className="mt-6 font-serif text-[clamp(32px,5vw,68px)] font-light leading-none tracking-tight">{children}</div>
      {caption && <p className="mx-auto mt-8 max-w-[52ch] text-[15px] text-ink-2">{caption}</p>}
    </div>
  )
}

export const citer = (refs: Ref[]) => (n: number) => <Cite r={refs[n - 1]} />

/** Predict before you move — hypotheses inline, no popup. */
export function Predict({
  q,
  options,
  value,
  onChange,
  locked,
}: {
  q: string
  options: string[]
  value: number | null
  onChange: (i: number) => void
  locked?: boolean
}) {
  return (
    <div>
      <Stage>Predict before you move</Stage>
      <p className="mt-3 font-serif text-[24px] leading-snug">{q}</p>
      <div className="mt-6" role="radiogroup" aria-label="Your prediction">
        {options.map((o, i) => (
          <button
            key={o}
            role="radio"
            aria-checked={value === i}
            disabled={locked}
            onClick={() => onChange(i)}
            className={`flex w-full items-baseline gap-4 border-t border-rule py-3.5 text-left text-[15.5px] transition-colors last:border-b ${
              value === i ? 'text-ink' : value !== null ? 'text-ink-3' : 'text-ink-2 hover:text-ink'
            }`}
          >
            <span className={`num grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] ${value === i ? 'border-ink bg-ink text-paper' : 'border-rule'}`}>
              {String.fromCharCode(65 + i)}
            </span>
            {o}
          </button>
        ))}
      </div>
    </div>
  )
}

/** "Compare your prediction" — revealed in place once the phenomenon has been observed. */
export function Compare({ show, correct, right, wrong }: { show: boolean; correct: boolean; right: ReactNode; wrong: ReactNode }) {
  return (
    <div className={`overflow-hidden transition-all duration-500 ${show ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`} aria-live="polite">
      <Stage>Compare your prediction</Stage>
      <p className="mt-3 text-[15px] leading-relaxed">
        <span className="font-medium">{correct ? 'Correct. ' : 'Look again. '}</span>
        {correct ? right : wrong}
      </p>
    </div>
  )
}

export function Choice({ n, q, options, correct, explain, viz }: { n: string; q: string; options: string[]; correct: number; explain: string; viz?: MiniKey }) {
  const [sel, setSel] = useState<number | null>(null)
  const done = sel !== null
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_220px]">
      <div>
        <div className="flex items-baseline gap-4">
          <span className="num text-[12px] text-ink-3">{n}</span>
          <p className="font-serif text-[23px] leading-snug">{q}</p>
        </div>
        <div className="mt-6 md:pl-8" role="radiogroup" aria-label={q}>
          {options.map((o, i) => {
            const isSel = sel === i
            const isRight = i === correct
            return (
              <button
                key={o}
                role="radio"
                aria-checked={isSel}
                onClick={() => setSel(i)}
                className={`flex min-h-11 w-full items-baseline gap-4 border-t border-rule py-3.5 text-left text-[15.5px] transition-colors last:border-b ${
                  done ? (isRight ? 'text-ink' : isSel ? 'text-param line-through decoration-1' : 'text-ink-3') : 'text-ink-2 hover:text-ink'
                }`}
              >
                <span className={`num grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] ${done && isRight ? 'border-ink bg-ink text-paper' : 'border-rule'}`}>
                  {done && isRight ? '✓' : String.fromCharCode(65 + i)}
                </span>
                {o}
              </button>
            )
          })}
        </div>
        <p aria-live="polite" className={`mt-5 overflow-hidden text-[15px] leading-relaxed transition-all duration-500 md:pl-8 ${done ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'}`}>
          <span className="font-medium">{sel === correct ? 'Correct. ' : 'Not quite. '}</span>
          {explain}
        </p>
      </div>
      <div className={`hidden transition-opacity duration-500 md:block ${done ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true">
        {done && viz && <MiniViz k={viz} />}
      </div>
    </div>
  )
}

export type ReviewItem = { k: string; s?: string; text: string; viz: MiniKey }

export function ReviewBlock({ chapterId, items }: { chapterId: string; items: ReviewItem[] }) {
  return (
    <section id="review" className="mx-auto max-w-[1440px] scroll-mt-24 px-5 pt-44 md:px-10" aria-labelledby="rev">
      <div className="grid grid-cols-12 gap-x-6">
        <div className="col-span-12 md:col-span-3">
          <p className="label">Chapter {chapterId}</p>
          <h2 id="rev" className="mt-3 font-serif text-[34px] font-light leading-tight">
            what should remain
          </h2>
        </div>
        <div className="col-span-12 mt-10 md:col-span-8 md:col-start-5 md:mt-0">
          {items.map((it) => (
            <div key={it.k} className="grid grid-cols-[1fr] items-center gap-6 border-t border-rule py-8 md:grid-cols-[200px_1fr_160px]">
              <div>
                <span className="font-display text-[15px] font-medium uppercase tracking-[0.14em]">{it.k}</span>
                {it.s && <span className="ml-3 font-serif text-[20px] text-ink-2">{it.s}</span>}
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

export function QuizBlock({ children }: { children: ReactNode }) {
  return (
    <section id="quiz" className="mx-auto max-w-[1440px] scroll-mt-24 px-5 pt-40 md:px-10" aria-labelledby="quizh">
      <div className="grid grid-cols-12 gap-x-6">
        <div className="col-span-12 md:col-span-3">
          <h2 id="quizh" className="label !text-ink">
            Check your understanding
          </h2>
          <p className="mt-3 text-[13px] text-ink-2">Feedback appears within each problem.</p>
        </div>
        <div className="col-span-12 mt-10 space-y-24 md:col-span-8 md:col-start-5 md:mt-0">{children}</div>
      </div>
    </section>
  )
}

export function ReferencesBlock({ refs, next }: { refs: Ref[]; next?: { to: string; label: string } }) {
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
        <Link to={next?.to ?? '/explorer'} className="link-quiet text-[13px] text-ink-2 hover:text-ink">
          {next?.label ?? 'Continue in the Explorer'}
        </Link>
      </div>
    </section>
  )
}

/** Shared bibliography so citation numbers stay stable per chapter. */
export const bib = {
  donoghue: { authors: 'Donoghue, T. et al.', journal: 'Nature Neuroscience', year: 2020, title: 'Parameterizing neural power spectra into periodic and aperiodic components' },
  he: { authors: 'He, B. J.', journal: 'Trends in Cognitive Sciences', year: 2014, title: 'Scale-free brain activity: past, present, and future' },
  gao17: { authors: 'Gao, R., Peterson, E. J. & Voytek, B.', journal: 'NeuroImage', year: 2017, title: 'Inferring synaptic excitation/inhibition balance from field potentials' },
  welch: { authors: 'Welch, P.', journal: 'IEEE Transactions on Audio and Electroacoustics', year: 1967, title: 'The use of fast Fourier transform for the estimation of power spectra' },
  cohen: { authors: 'Cohen, M. X.', journal: 'MIT Press', year: 2014, title: 'Analyzing Neural Time Series Data: Theory and Practice' },
  wen: { authors: 'Wen, H. & Liu, Z.', journal: 'Brain Topography', year: 2016, title: 'Separating fractal and oscillatory components in the power spectrum of neurophysiological signal' },
  gerster: { authors: 'Gerster, M. et al.', journal: 'Neuroinformatics', year: 2022, title: 'Separating neural oscillations from aperiodic 1/f activity: challenges and recommendations' },
  buzsaki: { authors: 'Buzsáki, G., Anastassiou, C. A. & Koch, C.', journal: 'Nature Reviews Neuroscience', year: 2012, title: 'The origin of extracellular fields and currents — EEG, ECoG, LFP and spikes' },
  donoghue22: { authors: 'Donoghue, T., Schaworonkow, N. & Voytek, B.', journal: 'European Journal of Neuroscience', year: 2022, title: 'Methodological considerations for studying neural oscillations' },
  miller: { authors: 'Miller, K. J. et al.', journal: 'PLoS Computational Biology', year: 2009, title: 'Power-law scaling in the brain surface electric potential' },
}
export const refList = (...keys: (keyof typeof bib)[]): Ref[] => keys.map((k, i) => ({ n: i + 1, ...bib[k] }))

/** Sticky figure on one side, short explanation blocks on the other; the figure follows the active step. */
export function Scrolly({
  steps,
  figure,
  side = 'left',
}: {
  steps: { tag: string; title: string; text: ReactNode }[]
  figure: (step: number) => ReactNode
  side?: 'left' | 'right'
}) {
  const [step, setStep] = useState(0)
  const els = useRef<(HTMLDivElement | null)[]>([])
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setStep(Number((e.target as HTMLElement).dataset.i))), {
      rootMargin: '-45% 0px -45% 0px',
    })
    els.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])
  const fig = (
    <div className={`col-span-12 md:col-span-7 ${side === 'right' ? 'md:order-2 md:col-start-6' : ''}`}>
      <div className="sticky top-[14vh] flex h-[58vh] flex-col justify-center md:h-[72vh]">
        <div className="mb-6 flex items-center gap-3">
          {steps.map((_, i) => (
            <span key={i} className={`h-px transition-all duration-500 ${i <= step ? 'w-10 bg-ink' : 'w-6 bg-rule'}`} />
          ))}
          <span className="num ml-3 text-[11px] text-ink-2">{steps[step].tag}</span>
        </div>
        {figure(step)}
        <p className="sr-only" aria-live="polite">
          Figure step {step + 1}: {steps[step].title}
        </p>
      </div>
    </div>
  )
  const text = (
    <div className={`col-span-12 md:col-span-4 ${side === 'right' ? 'md:order-1 md:col-start-1' : 'md:col-start-9'}`}>
      {steps.map((s, i) => (
        <div
          key={i}
          data-i={i}
          ref={(el) => {
            els.current[i] = el
          }}
          className={`flex min-h-[70vh] flex-col justify-center transition-opacity duration-500 ${i === step ? 'opacity-100' : 'opacity-25'}`}
        >
          <span className="num text-[11px] text-ink-3">0{i + 1}</span>
          <h3 className="mt-3 font-serif text-[26px] font-light leading-tight">{s.title}</h3>
          <div className="mt-4 text-[16.5px] leading-relaxed text-ink-2">{s.text}</div>
        </div>
      ))}
    </div>
  )
  return (
    <Wrap>
      <div className="grid grid-cols-12 gap-x-6 pt-16">
        {fig}
        {text}
      </div>
    </Wrap>
  )
}
