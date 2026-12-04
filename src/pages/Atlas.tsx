import { useMemo, useState } from 'react'
import { atlasCategories, conceptById, concepts, type Concept, type ConceptViz } from '@/data/atlas'
import { chapterById } from '@/data/chapters'
import { Link, useRouter } from '@/lib/router'
import MiniViz, { type MiniKey } from '@/components/MiniViz'
import { Icon, Segmented } from '@/components/ui'

const vizMap: Record<ConceptViz, MiniKey> = {
  slope: 'slope',
  offset: 'offset',
  knee: 'knee',
  peak: 'peak',
  sine: 'sine',
  sampling: 'sampling',
  psd: 'psd',
  fit: 'fit',
  decomp: 'decomp',
  waveform: 'waveform',
  ei: 'ei',
  fractal: 'fractal',
}

export default function Atlas({ id }: { id?: string }) {
  const { navigate } = useRouter()
  const [order, setOrder] = useState<'cat' | 'az'>('cat')
  const [hoverId, setHoverId] = useState<string | null>(null)
  const selected = (id && conceptById(id)) || null

  const groups = useMemo(() => {
    if (order === 'cat') return atlasCategories.map((c) => ({ name: c, items: concepts.filter((x) => x.category === c) }))
    const sorted = [...concepts].sort((a, b) => a.en.localeCompare(b.en))
    const letters = Array.from(new Set(sorted.map((c) => c.en[0].toUpperCase())))
    return letters.map((l) => ({ name: l, items: sorted.filter((c) => c.en[0].toUpperCase() === l) }))
  }, [order])

  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-32 md:px-10 md:pt-40">
      <header className="grid grid-cols-12 gap-x-6">
        <div className="col-span-12 md:col-span-5">
          <p className="label">Atlas</p>
          <h1 className="mt-4 font-serif text-[clamp(38px,4.4vw,60px)] font-light leading-[1.04]">Concepts, methods and definitions.</h1>
        </div>
        <div className="col-span-12 mt-6 flex items-end md:col-span-7 md:justify-end">
          <div className="flex items-center gap-3">
            <span className="num text-[11px] text-ink-3">{concepts.length} entries</span>
            <Segmented
              label="Order"
              value={order}
              onChange={setOrder}
              options={[
                { value: 'cat', label: 'by category' },
                { value: 'az', label: 'A–Z' },
              ]}
            />
          </div>
        </div>
      </header>

      <div className="mt-16 grid grid-cols-12 gap-x-6">
        {/* index */}
        <nav aria-label="Atlas index" className={`col-span-12 md:col-span-5 lg:col-span-4 ${selected ? 'hidden md:block' : ''}`}>
          {groups.map((g, gi) => (
            <div key={g.name} className="mb-10">
              <div className="mb-3 flex items-baseline gap-3">
                <span className="num text-[10.5px] text-ink-3">{order === 'cat' ? String(gi + 1).padStart(2, '0') : ''}</span>
                <span className="label">{g.name}</span>
              </div>
              <ul>
                {g.items.map((c) => {
                  const on = selected?.id === c.id
                  const related = hoverId && conceptById(hoverId)?.related.includes(c.id)
                  return (
                    <li key={c.id}>
                      <Link
                        to={`/atlas/${c.id}`}
                        onMouseEnter={() => setHoverId(c.id)}
                        onMouseLeave={() => setHoverId(null)}
                        aria-current={on ? 'true' : undefined}
                        className={`group flex items-baseline justify-between border-t border-rule-soft py-2.5 transition-colors ${on ? 'text-ink' : 'text-ink-2 hover:text-ink'}`}
                      >
                        <span className={`text-[16px] transition-transform duration-300 ${on ? 'translate-x-2' : 'group-hover:translate-x-1'}`}>
                          {on && <span className="absolute -ml-3.5 mt-[9px] h-1.5 w-1.5 rounded-full bg-ink" />}
                          {c.en}
                        </span>
                        <span className={`font-serif text-[13px] text-ink-3 transition-opacity ${related ? 'opacity-100 !text-param' : 'opacity-0 group-hover:opacity-100'}`}>
                          {related ? 'related' : c.term}
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* context */}
        <div className={`col-span-12 md:col-span-7 md:col-start-6 lg:col-span-7 lg:col-start-6 ${selected ? '' : 'hidden md:block'}`}>
          <div className="md:sticky md:top-24">
            {selected ? <ConceptDetail c={selected} key={selected.id} onBack={() => navigate('/atlas')} /> : <AtlasEmpty />}
          </div>
        </div>
      </div>
    </div>
  )
}

function AtlasEmpty() {
  const c = conceptById('spectral-exponent')!
  return (
    <div className="pt-4 anim-in">
      <p className="label">Select a concept</p>
      <p className="mt-4 max-w-[38ch] font-serif text-[22px] font-light leading-snug text-ink-2">
        Each entry links a definition, a figure, its equation and the concepts around it.
      </p>
      <div className="mt-10 opacity-40">
        <MiniViz k="decomp" />
      </div>
      <Link to={`/atlas/${c.id}`} className="link-quiet mt-6 inline-flex items-center gap-2 text-[14px]">
        Start with {c.en} {Icon.arrow()}
      </Link>
    </div>
  )
}

function ConceptDetail({ c, onBack }: { c: Concept; onBack: () => void }) {
  return (
    <article className="anim-in" aria-labelledby="concept-title">
      <button onClick={onBack} className="label mb-6 flex items-center gap-2 md:hidden">
        {Icon.arrowL()} Atlas
      </button>
      <p className="label">{c.category}</p>
      <h2 id="concept-title" className="mt-4 font-display text-[clamp(30px,3.4vw,46px)] font-light uppercase leading-none tracking-[0.06em]">
        {c.en}
      </h2>
      <p className="mt-2 font-serif text-[18px] text-ink-2">{c.term}</p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_300px]">
        <div>
          <p className="max-w-[48ch] text-[18px] leading-relaxed">{c.definition}</p>
          {c.equation && (
            <div className="mt-10">
              <span className="label !text-[9.5px]">Equation</span>
              <p className="mt-3 font-serif text-[30px] tracking-tight">{renderEq(c.equation)}</p>
            </div>
          )}
        </div>
        <figure>
          <MiniViz k={vizMap[c.viz]} />
          <figcaption className="num mt-2 text-[10.5px] text-ink-3">fig. · {c.en.toLowerCase()}</figcaption>
        </figure>
      </div>

      <Relations c={c} />

      {c.confusion && (
        <div className="mt-12 grid gap-3 border-t border-rule pt-6 md:grid-cols-[160px_1fr]">
          <span className="label !text-param">Common confusion</span>
          <p className="max-w-[56ch] text-[15.5px] leading-relaxed text-ink">{c.confusion}</p>
        </div>
      )}

      <div className="mt-8 grid gap-3 border-t border-rule pt-6 md:grid-cols-[160px_1fr]">
        <span className="label">Used in</span>
        <ul className="flex flex-col gap-2">
          {c.usedIn.map((id) => {
            const ch = chapterById(id)!
            return (
              <li key={id}>
                {ch.published ? (
                  <Link to={`/chapters/${id}`} className="group flex items-baseline gap-4 text-[15px]">
                    <span className="num text-[12px] text-ink-3">Chapter {id}</span>
                    <span className="link-quiet">{ch.title}</span>
                  </Link>
                ) : (
                  <span className="flex items-baseline gap-4 text-[15px]">
                    <span className="num text-[12px] text-ink-3">Chapter {id}</span>
                    <span className="text-ink-2">{ch.title}</span>
                    <span className="label !text-[9px] !text-ink-3">coming soon</span>
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </article>
  )
}

/** Local relations only — the concept, its parent and its immediate neighbours. */
function Relations({ c }: { c: Concept }) {
  const [hov, setHov] = useState<string | null>(null)
  const parent = c.parent ? conceptById(c.parent) : null
  const children = concepts.filter((x) => x.parent === c.id)
  const related = c.related.map(conceptById).filter((x): x is Concept => !!x && x.id !== c.parent && !children.some((ch) => ch.id === x.id))
  const rows: { kind: string; items: Concept[] }[] = [
    ...(children.length ? [{ kind: 'components', items: children }] : []),
    ...(related.length ? [{ kind: 'related', items: related }] : []),
  ]
  return (
    <div className="mt-14 border-t border-rule pt-6">
      <span className="label">Relations</span>
      <div className="num mt-6 text-[13px] leading-[2.1]">
        {parent && (
          <div className="text-ink-3">
            <Link to={`/atlas/${parent.id}`} className="hover:text-ink">
              {parent.en.toUpperCase()}
            </Link>
            <div className="pl-[0.6em]">│</div>
          </div>
        )}
        <div className="font-medium text-ink">
          {parent ? '└─ ' : ''}
          {c.en.toUpperCase()}
        </div>
        <div className={parent ? 'pl-[3ch]' : ''}>
          {rows.map((r, ri) => (
            <div key={r.kind}>
              <div className="pl-[0.6em] text-ink-3">│</div>
              {r.items.map((x, i) => {
                const last = ri === rows.length - 1 && i === r.items.length - 1
                return (
                  <div key={x.id} className="flex items-baseline">
                    <span className="text-ink-3">{last ? '└── ' : '├── '}</span>
                    <Link
                      to={`/atlas/${x.id}`}
                      onMouseEnter={() => setHov(x.id)}
                      onMouseLeave={() => setHov(null)}
                      onFocus={() => setHov(x.id)}
                      onBlur={() => setHov(null)}
                      className={`transition-colors ${hov && hov !== x.id ? 'text-ink-3' : 'text-ink'} hover:text-param`}
                    >
                      {x.en.toLowerCase()}
                    </Link>
                    <span className={`ml-3 font-sans text-[12px] text-ink-2 transition-opacity duration-200 ${hov === x.id ? 'opacity-100' : 'opacity-0'}`}>
                      {r.kind === 'components' ? 'component' : 'related'} · {x.term}
                    </span>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Renders a^b and a^(…) as superscripts, and x_k as subscripts. */
function renderEq(eq: string) {
  const out: React.ReactNode[] = []
  const re = /([\^_])(\(([^)]*)\)|[^\s)]+)/g
  let last = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(eq))) {
    out.push(eq.slice(last, m.index))
    const body = m[3] ?? m[2]
    out.push(m[1] === '^' ? <sup key={i++} className="text-[0.6em]">{body}</sup> : <sub key={i++} className="text-[0.6em]">{body}</sub>)
    last = m.index + m[0].length
  }
  out.push(eq.slice(last))
  return out
}
