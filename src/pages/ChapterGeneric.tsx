import { ChapterOpening, PrevNext } from '@/components/ChapterKit'
import MiniViz from '@/components/MiniViz'
import { MotifRule } from '@/components/ui'
import { chapterById, type Chapter } from '@/data/chapters'
import { concepts } from '@/data/atlas'
import { Link } from '@/lib/router'
import { ChapterPathway } from '@/components/HomeSections'

export function ChapterGeneric({ id }: { id: string }) {
  const ch = chapterById(id) as Chapter | undefined
  if (!ch) return <NotFound />
  const related = concepts.filter((c) => c.usedIn.includes(ch.id))
  return (
    <article className="chapter-page">
      <ChapterOpening chapter={ch} summary={ch.micro} readTime="in preparation" />
      <div className="mx-auto max-w-[1440px] px-5 pt-24 md:px-10">
        <MotifRule className="mb-14" />
        <div className="grid grid-cols-12 gap-x-6">
          <div className="col-span-12 md:col-span-9">
            <MiniViz k={ch.viz} />
            <p className="num mt-3 text-[11px] text-ink-3">fig. {ch.id}.0</p>
          </div>
        </div>
        <div className="grid grid-cols-12 gap-x-6 pt-20">
          <p className="label col-span-12 md:col-span-3 md:col-start-10 md:row-start-1">Sections</p>
          <ol className="col-span-12 mt-6 md:col-span-9 md:col-start-1 md:row-start-1 md:mt-0">
            {ch.sections.map((s, i) => (
              <li key={s} className="grid grid-cols-[48px_1fr] border-t border-rule py-4">
                <span className="num text-[12px] text-ink-3">
                  {ch.n}.{i + 1}
                </span>
                <span className="text-[17px]">{s}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="grid grid-cols-12 gap-x-6 pt-16">
          <div className="col-span-12 md:col-span-9">
            <p className="border-l border-rule pl-4 text-[14.5px] leading-relaxed text-ink-2">
              This chapter is being written.{' '}
              <Link to="/chapters/09" className="text-ink underline decoration-rule underline-offset-4 hover:decoration-ink">
                Chapter 09 — Exponent, Offset and Knee
              </Link>{' '}
              is the reference prototype for the editorial approach used throughout the chapters.
            </p>
            {related.length > 0 && (
              <div className="mt-12">
                <p className="label">Concepts in this chapter</p>
                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
                  {related.map((c) => (
                    <Link key={c.id} to={`/atlas/${c.id}`} className="link-quiet font-serif text-[18px] ">
                      {c.en}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <PrevNext chapter={ch} />
    </article>
  )
}

export function ChaptersIndex() {
  return (
    <div className="pt-20">
      <header className="mx-auto max-w-[1440px] px-5 pt-20 md:px-10">
        <p className="label">Chapters</p>
        <h1 className="mt-5 max-w-[18ch] font-serif text-[clamp(38px,4.6vw,64px)] font-light leading-[1.05]">A guided path from signals to aperiodic neural dynamics.</h1>
      </header>
      <ChapterPathway heading={false} />
    </div>
  )
}

export function NotFound() {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-48 md:px-10">
      <p className="label">404</p>
      <h1 className="mt-4 font-serif text-[48px] font-light">No signal at this frequency.</h1>
      <Link to="/" className="link-quiet mt-8 inline-block text-ink-2">
        Return home
      </Link>
    </div>
  )
}
