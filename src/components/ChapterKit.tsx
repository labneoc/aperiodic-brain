import { useEffect, useRef, useState } from 'react'
import type { Chapter } from '@/data/chapters'
import { chapterTotal, parts, publishedChapters } from '@/data/chapters'
import { Link } from '@/lib/router'
import { Icon } from './ui'

export type RailItem = { id: string; num: string; title: string }

/** Tracks the active section and overall chapter reading progress. */
export function useSectionProgress(ids: string[]) {
  const [active, setActive] = useState(0)
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    const on = () => {
      const mid = window.innerHeight * 0.4
      let a = 0
      ids.forEach((id, i) => {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top < mid) a = i
      })
      setActive(a)
      const h = document.documentElement.scrollHeight - window.innerHeight
      setProgress(h > 0 ? window.scrollY / h : 0)
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [ids.join()])
  return { active, progress }
}

export function SectionRail({ items, chapter }: { items: RailItem[]; chapter: Chapter }) {
  const { active, progress } = useSectionProgress(items.map((i) => i.id))
  const [awake, setAwake] = useState(true)
  const [hover, setHover] = useState(false)
  const timer = useRef<number>(0)
  useEffect(() => {
    const wake = () => {
      setAwake(true)
      clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setAwake(false), 1800)
    }
    wake()
    window.addEventListener('scroll', wake, { passive: true })
    return () => {
      window.removeEventListener('scroll', wake)
      clearTimeout(timer.current)
    }
  }, [])
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const visible = progress > 0.03

  return (
    <>
      {/* desktop rail */}
      <nav
        aria-label={`Chapter ${chapter.id} sections`}
        className={`recede fixed left-5 top-1/2 z-30 hidden -translate-y-1/2 transition-opacity duration-500 xl:block ${
          visible ? (awake || hover ? 'opacity-100' : 'opacity-35') : 'pointer-events-none opacity-0'
        }`}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
      >
        <div className={`relative rounded-lg py-3 pl-4 pr-4 transition-colors duration-300 ${hover ? 'glass' : ''}`}>
          <div className="absolute bottom-3 left-0 top-3 w-px bg-rule" />
          <div className="absolute left-0 top-3 w-px bg-ink transition-[height] duration-200" style={{ height: `calc(${progress} * (100% - 24px))` }} />
          <div className="num mb-4 text-[10px] text-ink-3">{chapter.id} / {chapterTotal}</div>
          <ul className="space-y-1.5">
            {items.map((it, i) => {
              const on = i === active
              return (
                <li key={it.id}>
                  <button onClick={() => go(it.id)} className="group flex h-7 items-center gap-3 text-left" aria-current={on ? 'step' : undefined}>
                    <span className={`num w-7 text-[11px] transition-colors ${on ? 'text-ink' : 'text-ink-3 group-hover:text-ink'}`}>{it.num}</span>
                    <span
                      className={`max-w-[190px] truncate text-[12.5px] transition-all duration-300 ${
                        hover ? (on ? 'translate-x-0 text-ink opacity-100' : 'translate-x-0 text-ink-2 opacity-100') : on && awake ? 'translate-x-0 text-ink opacity-100' : 'pointer-events-none -translate-x-1 opacity-0'
                      }`}
                    >
                      {it.title}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </nav>

      {/* compact indicator for small screens */}
      <MobileIndicator items={items} active={active} progress={progress} chapter={chapter} visible={visible} go={go} />
    </>
  )
}

function MobileIndicator({
  items,
  active,
  progress,
  chapter,
  visible,
  go,
}: {
  items: RailItem[]
  active: number
  progress: number
  chapter: Chapter
  visible: boolean
  go: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const sectionCount = items.filter((i) => i.num.includes('.')).length
  const cur = items[active]
  const label = cur?.num.includes('.') ? `Section ${active + 1} / ${sectionCount}` : cur?.title
  return (
    <div className={`recede fixed inset-x-3 bottom-3 z-30 transition-all duration-300 xl:hidden ${visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'}`}>
      {open && (
        <div className="glass anim-in mb-2 rounded-lg p-1.5">
          {items.map((it, i) => (
            <button
              key={it.id}
              onClick={() => {
                go(it.id)
                setOpen(false)
              }}
              className={`flex min-h-11 w-full items-center gap-4 rounded px-3 text-left ${i === active ? 'bg-hover' : ''}`}
            >
              <span className="num w-8 text-[11px] text-ink-3">{it.num}</span>
              <span className="text-[14px]">{it.title}</span>
            </button>
          ))}
        </div>
      )}
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="glass relative flex h-12 w-full items-center justify-between overflow-hidden rounded-full px-5">
        <span className="num text-[11.5px] text-ink">
          {chapter.id} <span className="text-ink-3">/ {chapterTotal}</span>
        </span>
        <span className="text-[12.5px] text-ink-2">{label}</span>
        <span className="absolute bottom-0 left-0 h-px bg-ink" style={{ width: `${progress * 100}%` }} />
      </button>
    </div>
  )
}

export function ChapterOpening({ chapter, summary, readTime }: { chapter: Chapter; summary: string; readTime: string }) {
  const part = parts.find((p) => p.n === chapter.part)!
  return (
    <header className="mx-auto max-w-[1440px] px-5 pt-32 md:px-10 md:pt-44">
      <div className="grid grid-cols-12 gap-x-6">
        <div className="col-span-12 md:col-span-2 md:col-start-11 md:row-start-1">
          <div className="num text-[64px] font-light leading-none text-ink-3/60 md:text-[88px]" aria-hidden="true">
            {chapter.id}
          </div>
        </div>
        <div className="col-span-12 mt-8 md:col-span-9 md:col-start-1 md:row-start-1 md:mt-0">
          <p className="label anim-in">
            Chapter {chapter.id} <span className="mx-1.5 text-ink-3">/</span> {part.name}
          </p>
          <h1 className="anim-in mt-6 max-w-[16ch] font-serif text-[clamp(40px,5.4vw,76px)] font-light leading-[1.02] tracking-[-0.01em]" style={{ animationDelay: '80ms' }}>
            {chapter.title}
          </h1>
          <p className="anim-in mt-8 max-w-[52ch] text-[18px] leading-relaxed text-ink-2" style={{ animationDelay: '160ms' }}>
            {summary}
          </p>
          <div className="anim-in mt-10 flex items-center gap-8" style={{ animationDelay: '240ms' }}>
            <span className="num text-[11.5px] text-ink">
              01 <span className="text-ink-3">/ 05 sections</span>
            </span>
            <span className="num text-[11.5px] text-ink-3">{readTime}</span>
            <span className="h-px w-16 bg-rule" />
          </div>
        </div>
      </div>
    </header>
  )
}

export function PrevNext({ chapter }: { chapter: Chapter }) {
  // Only link to chapters that are open; "coming soon" chapters are skipped.
  const prev = [...publishedChapters].reverse().find((c) => c.n < chapter.n)
  const next = publishedChapters.find((c) => c.n > chapter.n)
  return (
    <nav aria-label="Chapter navigation" className="mx-auto mt-32 max-w-[1440px] px-5 md:px-10">
      <div className="rule" />
      <div className="grid grid-cols-2 gap-6 pt-8">
        {prev ? (
          <Link to={`/chapters/${prev.id}`} className="group">
            <span className="label flex items-center gap-2">
              {Icon.arrowL('transition-transform group-hover:-translate-x-1')} previous chapter
            </span>
            <span className="mt-3 block max-w-[30ch] font-serif text-[20px] leading-snug">
              <span className="num mr-2 text-[13px] text-ink-3">{prev.id}</span>
              {prev.title}
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link to={`/chapters/${next.id}`} className="group text-right">
            <span className="label flex items-center justify-end gap-2">
              next chapter {Icon.arrow('transition-transform group-hover:translate-x-1')}
            </span>
            <span className="ml-auto mt-3 block max-w-[30ch] font-serif text-[20px] leading-snug">
              <span className="num mr-2 text-[13px] text-ink-3">{next.id}</span>
              {next.title}
            </span>
          </Link>
        )}
      </div>
    </nav>
  )
}
