import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useRouter } from '@/lib/router'
import { Icon, Motif } from './ui'
import { chapters } from '@/data/chapters'
import { concepts } from '@/data/atlas'
import { ReadingSettings, ThemeToggle } from './Appearance'

export const openSearch = () => window.dispatchEvent(new CustomEvent('ab:search'))

export function Header() {
  const { path } = useRouter()
  const home = path === '/'
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  const navVisible = !home || scrolled
  const nav = [
    { to: '/chapters', label: 'Chapters', match: '/chapters' },
    { to: '/atlas', label: 'Atlas', match: '/atlas' },
    { to: '/explorer', label: 'Explorer', match: '/explorer' },
  ]
  return (
    <header
      className={`recede fixed inset-x-0 top-0 z-40 transition-[background,border-color,backdrop-filter] duration-300 ${
        scrolled ? 'border-b border-rule/70 bg-paper/70 backdrop-blur-md' : 'border-b border-transparent'
      }`}
    >
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-5 md:px-10">
        <Link to="/" className="site-identity group flex items-center gap-2.5" aria-label="Aperiodic Brain — home">
          <img src={`${import.meta.env.BASE_URL}brand/nexus-wordmark.png`} alt="NEXUS" className="h-[11px] w-auto opacity-85 transition-opacity group-hover:opacity-100" />
          <span className="text-ink-3">/</span>
          <span className="font-display text-[12.5px] font-medium uppercase tracking-[0.2em] text-ink">Aperiodic Brain</span>
        </Link>
        <div className="flex items-center gap-1">
        <nav
          aria-label="Primary"
          className={`flex items-center gap-1 transition-all duration-500 md:gap-6 ${navVisible ? 'opacity-100' : 'pointer-events-none -translate-y-1 opacity-0'}`}
        >
          <div className="hidden items-center gap-6 md:flex">
            {nav.map((n) => {
              const active = path.startsWith(n.match)
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  aria-current={active ? 'page' : undefined}
                  className={`relative text-[13px] transition-colors ${active ? 'text-ink' : 'text-ink-2 hover:text-ink'}`}
                >
                  {n.label}
                  {active && <span className="absolute -bottom-1.5 left-0 right-0 h-px bg-ink" />}
                </Link>
              )
            })}
          </div>
          <button
            onClick={openSearch}
            className="ml-2 flex h-9 items-center gap-2 rounded-full px-2.5 text-ink-2 transition-colors hover:bg-hover hover:text-ink"
            aria-label="Search (Command K)"
          >
            {Icon.search()}
            <kbd className="num hidden text-[10.5px] text-ink-3 lg:inline">⌘K</kbd>
          </button>
          <div className="num hidden items-center gap-1 text-[10.5px] md:flex" aria-label="Language">
            <span className="text-ink" aria-current="true">
              PT
            </span>
            <span className="text-ink-3">/</span>
            <span className="text-ink-3" title="English edition in preparation">
              EN
            </span>
          </div>
          <MobileMenu items={nav} />
        </nav>
        {/^\/chapters\/[^/]+/.test(path) && <ReadingSettings key={path} />}
        <ThemeToggle />
        </div>
      </div>
    </header>
  )
}

function MobileMenu({ items }: { items: { to: string; label: string }[] }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="md:hidden">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex h-10 w-10 items-center justify-center" aria-label="Menu">
        <span className="relative block h-2.5 w-5">
          <span className={`absolute left-0 h-px w-5 bg-ink transition-transform duration-300 ${open ? 'top-1 rotate-45' : 'top-0'}`} />
          <span className={`absolute left-0 h-px w-5 bg-ink transition-transform duration-300 ${open ? 'top-1 -rotate-45' : 'top-2.5'}`} />
        </span>
      </button>
      {open && (
        <div className="glass anim-in fixed inset-x-3 top-16 rounded-lg p-2">
          {items.map((i, n) => (
            <Link key={i.to} to={i.to} onClick={() => setOpen(false)} className="flex items-baseline gap-4 rounded px-3 py-3.5 hover:bg-hover">
              <span className="num text-[11px] text-ink-3">0{n + 1}</span>
              <span className="font-serif text-[22px]">{i.label}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export function Footer() {
  return (
    <footer className="recede mx-auto mt-40 max-w-[1440px] px-5 pb-14 md:px-10">
      <div className="rule" />
      <div className="flex flex-col gap-10 pt-10 md:flex-row md:items-end md:justify-between">
        <div className="flex items-center gap-5">
          <img src={`${import.meta.env.BASE_URL}brand/nexus-mark.png`} alt="" className="h-11 w-11 opacity-90" />
          <div>
            <div className="font-display text-[12px] font-bold uppercase tracking-[0.2em]">Aperiodic Brain</div>
            <div className="font-montserrat text-[13px] text-ink-2">A practical guide to neural aperiodic activity</div>
          </div>
        </div>
        <div className="flex items-center gap-8 text-[13px] text-ink-2">
          <img
            src={`${import.meta.env.BASE_URL}brand/nexus-wordmark.png`}
            alt="NEXUS"
            className="h-[10px] w-auto cursor-pointer"
            role="link"
            tabIndex={0}
            onClick={() => {
              window.location.hash = '/'
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                window.location.hash = '/'
              }
            }}
          />
          <Link to="/about" className="link-quiet hover:text-ink">
            About
          </Link>
          <Link to="/contact" className="link-quiet hover:text-ink">
            Contact
          </Link>
          <Link to="/privacy" className="link-quiet hover:text-ink">
            Privacy
          </Link>
        </div>
      </div>
    </footer>
  )
}

/* ---------------- Search ---------------- */
type Result = { kind: string; title: string; sub: string; to: string }

const index: Result[] = [
  ...concepts.map((c) => ({ kind: 'Concept', title: c.en, sub: c.term, to: `/atlas/${c.id}` })),
  ...chapters.map((c) => ({ kind: `Chapter ${c.id}`, title: c.title, sub: c.micro, to: `/chapters/${c.id}` })),
  ...chapters.flatMap((c) =>
    c.sections.map((s, i) => ({ kind: `Chapter ${c.id} · ${c.n}.${i + 1}`, title: s, sub: c.title, to: c.id === '09' ? `/chapters/09#s${i + 1}` : `/chapters/${c.id}` })),
  ),
  { kind: 'Tool', title: 'Aperiodic Spectrum Explorer', sub: 'Manipulate exponent, offset, knee and peaks', to: '/explorer' },
]
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function SearchOverlay() {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const { navigate } = useRouter()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((o) => !o)
      }
      if (e.key === 'Escape') setOpen(false)
    }
    const onOpen = () => setOpen(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener('ab:search', onOpen)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('ab:search', onOpen)
    }
  }, [])
  useEffect(() => {
    if (open) {
      setTimeout(() => input.current?.focus(), 30)
      setSel(0)
    }
  }, [open])

  const results = useMemo(() => {
    const n = norm(q.trim())
    if (!n) return []
    return index
      .map((r) => {
        const t = norm(r.title)
        const s = norm(r.sub)
        const score = t.startsWith(n) ? 3 : t.includes(n) ? 2 : s.includes(n) ? 1 : 0
        return { r, score: score ? score + (r.kind === 'Concept' ? 1.5 : 0) : 0 }
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || (a.r.kind === 'Concept' ? -1 : 1))
      .slice(0, 9)
      .map((x) => x.r)
  }, [q])

  const go = (r: Result) => {
    setOpen(false)
    setQ('')
    navigate(r.to)
  }

  if (!open) return null
  const suggestions = ['exponent', 'knee', 'specparam', 'Fourier', 'alpha']
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Search">
      <div className="absolute inset-0 bg-paper/55 backdrop-blur-[3px] anim-in" style={{ animationDuration: '200ms' }} onClick={() => setOpen(false)} />
      <div className="glass anim-in relative w-full max-w-[640px] overflow-hidden rounded-xl" style={{ animationDuration: '240ms' }}>
        <div className="flex items-center gap-3 border-b border-rule px-5">
          <span className="text-ink-2">{Icon.search()}</span>
          <input
            ref={input}
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setSel(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setSel((s) => Math.min(results.length - 1, s + 1))
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault()
                setSel((s) => Math.max(0, s - 1))
              }
              if (e.key === 'Enter' && results[sel]) go(results[sel])
            }}
            placeholder="Search concepts, chapters, sections…"
            className="h-14 flex-1 bg-transparent font-serif text-[20px] text-ink outline-none placeholder:text-ink-3"
            aria-label="Search query"
            aria-controls="search-results"
          />
          <kbd className="num text-[10.5px] text-ink-3">esc</kbd>
        </div>
        <div id="search-results" role="listbox" className="max-h-[56vh] overflow-y-auto">
          {q && results.length === 0 && <div className="px-5 py-8 text-[14px] text-ink-2">No entries for “{q}”. Try a concept such as exponent or knee.</div>}
          {!q && (
            <div className="flex flex-wrap items-center gap-2 px-5 py-5">
              <span className="label mr-2">Try</span>
              {suggestions.map((s) => (
                <button key={s} onClick={() => setQ(s)} className="rounded-full border border-rule px-3 py-1 text-[12.5px] text-ink-2 hover:bg-hover hover:text-ink">
                  {s}
                </button>
              ))}
            </div>
          )}
          {results.map((r, i) => (
            <button
              key={r.kind + r.title}
              role="option"
              aria-selected={i === sel}
              onMouseEnter={() => setSel(i)}
              onClick={() => go(r)}
              className={`grid w-full grid-cols-[150px_1fr_auto] items-baseline gap-4 border-b border-rule-soft px-5 py-3.5 text-left last:border-0 ${i === sel ? 'bg-hover/80' : ''}`}
            >
              <span className="label !text-[10px]">{r.kind}</span>
              <span>
                <span className="block text-[15px] text-ink">{highlight(r.title, q)}</span>
                <span className="block truncate text-[12.5px] text-ink-2">{r.sub}</span>
              </span>
              <span className={`text-ink-3 transition-opacity ${i === sel ? 'opacity-100' : 'opacity-0'}`}>{Icon.arrow()}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-rule px-5 py-2.5 text-ink-3">
          <Motif className="text-ink-3" />
          <span className="num text-[10.5px]">↑↓ navigate · ↵ open</span>
        </div>
      </div>
    </div>
  )
}

function highlight(t: string, q: string) {
  const i = norm(t).indexOf(norm(q.trim()))
  if (i < 0 || !q.trim()) return t
  const n = q.trim().length
  return (
    <>
      {t.slice(0, i)}
      <mark className="bg-transparent text-ink underline decoration-param decoration-1 underline-offset-4">{t.slice(i, i + n)}</mark>
      {t.slice(i + n)}
    </>
  )
}
