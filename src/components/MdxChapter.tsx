import { Children, createContext, isValidElement, useContext, useEffect, useState, type ComponentType, type ReactNode } from 'react'
import type { MDXComponents } from 'mdx/types'
import { ChapterOpening, PrevNext, SectionRail, type RailItem } from '@/components/ChapterKit'
import * as Atoms from '@/components/ChapterAtoms'
import * as Figures from '@/components/figures'
import * as UI from '@/components/ui'
import MiniViz from '@/components/MiniViz'
import SpectrumChart from '@/components/SpectrumChart'
import type { Chapter } from '@/data/chapters'
import { setFocusMode } from '@/lib/hooks'
import { Link } from '@/lib/router'

/*
 * Layout for chapters written in MDX (src/chapters/<NN-slug>/index.mdx).
 * It reproduces the editorial grid used by chapter 09 so that MDX authors only
 * write text and drop in components — every visual decision lives in the shared
 * components below. See CONTRIBUTING.md for the authoring guide.
 */

type Ref = UI.Ref
const ChapterCtx = createContext<{ chapter: Chapter; refs: Ref[] } | null>(null)
const useChapter = () => {
  const ctx = useContext(ChapterCtx)
  if (!ctx) throw new Error('Chapter components must be used inside an MDX chapter')
  return ctx
}

/* ---------- section + grid blocks ---------- */

type BlockKind = 'aside' | 'row'
const block = <P,>(kind: BlockKind, C: ComponentType<P>) => Object.assign(C, { mdxBlock: kind })
const kindOf = (node: ReactNode): BlockKind | null =>
  isValidElement(node) && typeof node.type !== 'string' ? ((node.type as { mdxBlock?: BlockKind }).mdxBlock ?? null) : null

/** Side note shown in the margin next to the paragraph(s) before it. */
const Aside = block('aside', ({ children, label }: { children: ReactNode; label?: string }) => <Atoms.Annotation label={label}>{children}</Atoms.Annotation>)

/** Wide figure (9 of 12 columns) with an optional caption. */
const Figure = block('row', ({ children, caption }: { children: ReactNode; caption?: ReactNode }) => (
  <div className="grid grid-cols-12 gap-x-6 pt-16">
    <figure className="col-span-12 md:col-span-9">
      {children}
      {caption && <figcaption className="num mt-3 text-[11px] text-ink-3">{caption}</figcaption>}
    </figure>
  </div>
))

/** Full-width row (12 columns) for interactive pieces: Choice, SineComposer, custom layouts. */
const Wide = block('row', ({ children }: { children: ReactNode }) => (
  <div className="grid grid-cols-12 gap-x-6 pt-16">
    <div className="col-span-12">{children}</div>
  </div>
))

/** Reading-column row: same width as the text, separated like chapter 09's "Predict" block. */
const Column = block('row', ({ children }: { children: ReactNode }) => (
  <div className="grid grid-cols-12 gap-x-6 pt-16">
    <div className="col-span-12 md:col-span-6 md:col-start-4">{children}</div>
  </div>
))

/** Large centred equation. */
const Equation = block('row', (props: { children: ReactNode; caption?: ReactNode; label?: string }) => <Atoms.BigEquation {...props} />)

/**
 * A numbered chapter section. `n` is 1-based; the title defaults to `sections[n-1]` from meta.ts.
 * Markdown inside is laid out in the reading column; <Aside> goes in the margin;
 * <Figure>, <Wide>, <Column> and <Equation> get their own rows.
 */
function Section({ n, kicker, title, children }: { n: number; kicker: string; title?: string; children?: ReactNode }) {
  const { chapter } = useChapter()
  const rows: { prose: ReactNode[]; aside: ReactNode[] }[] = []
  const out: ReactNode[] = []
  let cur: { prose: ReactNode[]; aside: ReactNode[] } | null = null
  const flush = () => {
    if (cur) {
      const r = cur
      const first = rows.length === 0 && out.length === 0
      out.push(
        <div key={`r${out.length}`} className={`grid grid-cols-12 gap-x-6 ${first ? 'pt-14' : 'pt-16'}`}>
          <Atoms.Prose className="col-span-12 md:col-span-6 md:col-start-4">{r.prose}</Atoms.Prose>
          {r.aside.length > 0 && <div className="col-span-12 mt-10 space-y-6 md:col-span-2 md:col-start-10 md:mt-0">{r.aside}</div>}
        </div>,
      )
      rows.push(r)
      cur = null
    }
  }
  Children.forEach(children, (c) => {
    if (typeof c === 'string' && !c.trim()) return
    const k = kindOf(c)
    if (k === 'row') {
      flush()
      out.push(<div key={`b${out.length}`}>{c}</div>)
    } else if (k === 'aside') {
      if (!cur) cur = { prose: [], aside: [] }
      cur.aside.push(<div key={cur.aside.length}>{c}</div>)
    } else {
      if (!cur) cur = { prose: [], aside: [] }
      cur.prose.push(c)
    }
  })
  flush()
  return (
    <section aria-label={title ?? chapter.sections[n - 1]}>
      <Atoms.SectionHead id={`s${n}`} num={`${chapter.n}.${n}`} kicker={kicker} title={title ?? chapter.sections[n - 1] ?? ''} />
      <Atoms.Wrap>{out}</Atoms.Wrap>
    </section>
  )
}

/* ---------- chapter-level blocks ---------- */

/** Citation marker: <Ref n={1} /> cites refs[0] from `export const refs = refList(...)`. */
function Ref({ n }: { n: number }) {
  const { refs } = useChapter()
  const r = refs[n - 1]
  return r ? <UI.Cite r={r} /> : null
}

/** "What should remain" summary at the end of the chapter. */
function Review({ items }: { items: Atoms.ReviewItem[] }) {
  const { chapter } = useChapter()
  return <Atoms.ReviewBlock chapterId={chapter.id} items={items} />
}

/** "Check your understanding" block; put <Choice> items inside. */
const Quiz = Atoms.QuizBlock

/** Reference list built from the MDX file's `refs` export. */
function References({ next }: { next?: { to: string; label: string } }) {
  const { refs } = useChapter()
  return refs.length ? <Atoms.ReferencesBlock refs={refs} next={next} /> : null
}

/* ---------- markdown element mapping (reuses existing styles only) ---------- */

const linkClass = 'text-ink underline decoration-rule underline-offset-4 hover:decoration-ink'

/** Only the capitalised function exports of a module (i.e. React components). */
const componentsOf = (mod: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(mod).filter(([k, v]) => /^[A-Z]/.test(k) && typeof v === 'function')) as MDXComponents

export const mdxComponents: MDXComponents = {
  // Existing building blocks, usable in MDX without importing them
  ...componentsOf(Atoms),
  ...componentsOf(Figures),
  ...componentsOf(UI),
  MiniViz,
  SpectrumChart,
  // Markdown elements
  a: ({ href = '', children }) =>
    href.startsWith('/') ? (
      <Link to={href} className={linkClass}>
        {children}
      </Link>
    ) : (
      <a href={href} className={linkClass} target="_blank" rel="noreferrer">
        {children}
      </a>
    ),
  h3: ({ children }) => <h3 className="mt-12 font-serif text-[26px] font-light leading-tight">{children}</h3>,
  strong: ({ children }) => <span className="font-medium">{children}</span>,
  ul: ({ children }) => <ul className="mt-4 list-disc space-y-2 pl-5 text-[17px] leading-relaxed">{children}</ul>,
  ol: ({ children }) => <ol className="mt-4 list-decimal space-y-2 pl-5 text-[17px] leading-relaxed">{children}</ol>,
  // Layout
  Section,
  Aside,
  Figure,
  Wide,
  Column,
  Equation,
  // Chapter blocks
  Ref,
  Review,
  Quiz,
  References,
}

/* ---------- page ---------- */

export type MdxModule = { default: ComponentType<{ components?: MDXComponents }>; refs?: Ref[] }

export default function MdxChapter({ chapter, mod }: { chapter: Chapter; mod: MdxModule }) {
  useEffect(() => () => setFocusMode(false), [])
  // Rail: one entry per section, plus Review / Quiz when the chapter has them.
  const [extra, setExtra] = useState<RailItem[]>([])
  useEffect(() => {
    const e: RailItem[] = []
    if (document.getElementById('review')) e.push({ id: 'review', num: 'R', title: 'What should remain' })
    if (document.getElementById('quiz')) e.push({ id: 'quiz', num: 'Q', title: 'Check your understanding' })
    setExtra(e)
  }, [chapter.id])
  const rail: RailItem[] = [...chapter.sections.map((t, i) => ({ id: `s${i + 1}`, num: `${chapter.n}.${i + 1}`, title: t })), ...extra]
  const Content = mod.default
  return (
    <article className="chapter-page">
      <SectionRail items={rail} chapter={chapter} />
      <ChapterOpening chapter={chapter} summary={chapter.summary ?? chapter.micro} readTime={chapter.readTime ?? ''} />
      <ChapterCtx.Provider value={{ chapter, refs: mod.refs ?? [] }}>
        <Content components={mdxComponents} />
      </ChapterCtx.Provider>
      <PrevNext chapter={chapter} />
    </article>
  )
}
