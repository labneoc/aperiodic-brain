import { useId, useState, type ReactNode, type ButtonHTMLAttributes, type Ref as ReactRef } from 'react'
import { setFocusMode } from '@/lib/hooks'

/** Quiet utility control shared by appearance and reading preferences. */
export function QuietButton({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { ref?: ReactRef<HTMLButtonElement> }) {
  return <button type="button" className={`quiet-button ${className}`} {...props} />
}

/* ---------- Icons (functional only) ---------- */
export const Icon = {
  search: (c = '') => (
    <svg className={c} width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.3" />
      <path d="M10.6 10.6 14 14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  ),
  arrow: (c = '') => (
    <svg className={c} width="16" height="10" viewBox="0 0 16 10" fill="none" aria-hidden="true">
      <path d="M0 5h14.5M10.5 1l4 4-4 4" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  ),
  arrowL: (c = '') => (
    <svg className={c} width="16" height="10" viewBox="0 0 16 10" fill="none" aria-hidden="true">
      <path d="M16 5H1.5M5.5 1l-4 4 4 4" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  ),
  lock: (closed: boolean, c = '') => (
    <svg className={c} width="12" height="13" viewBox="0 0 12 13" fill="none" aria-hidden="true">
      <rect x="1.5" y="5.5" width="9" height="6.5" rx="1" stroke="currentColor" strokeWidth="1.1" />
      <path d={closed ? 'M3.5 5.5V3.8a2.5 2.5 0 0 1 5 0v1.7' : 'M3.5 5.5V3.8a2.5 2.5 0 0 1 4.9-.7'} stroke="currentColor" strokeWidth="1.1" />
    </svg>
  ),
  reset: (c = '') => (
    <svg className={c} width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2.5 7a4.5 4.5 0 1 0 1.4-3.3M2.5 1.8v2.4h2.4" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  ),
  close: (c = '') => (
    <svg className={c} width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M1 1l10 10M11 1 1 11" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  ),
}

/* ---------- 1/f motif ---------- */
export function Motif({ w = 28, h = 16, className = '', chi = 1.4 }: { w?: number; h?: number; className?: string; chi?: number }) {
  const pts = Array.from({ length: 24 }, (_, i) => {
    const f = 1 + (i / 23) * 9
    const y = 1 / Math.pow(f, chi)
    return `${i ? 'L' : 'M'}${((i / 23) * (w - 2) + 1).toFixed(1)},${(h - 1 - y * (h - 3)).toFixed(1)}`
  }).join('')
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className={className} aria-hidden="true">
      <path d={pts} fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="1.6" cy="2.2" r="1.4" fill="currentColor" />
    </svg>
  )
}

/** Long separator: a straight hairline. */
export function MotifRule({ className = '' }: { className?: string }) {
  return <div className={`h-px bg-rule ${className}`} aria-hidden="true" />
}

/* ---------- Parameter slider ----------
   EXPONENT
   1.00 ─────●────── 3.50
             2.14                            */
export function ParamSlider({
  label,
  symbol,
  value,
  min,
  max,
  step = 0.01,
  unit = '',
  digits = 2,
  onChange,
  onActive,
  dim = false,
  emphasis = false,
  locked,
  onLock,
}: {
  label: string
  symbol?: string
  value: number
  min: number
  max: number
  step?: number
  unit?: string
  digits?: number
  onChange: (v: number) => void
  onActive?: (active: boolean) => void
  dim?: boolean
  emphasis?: boolean
  locked?: boolean
  onLock?: () => void
}) {
  const id = useId()
  const t = (value - min) / (max - min)
  const start = () => {
    setFocusMode(true)
    onActive?.(true)
  }
  const end = () => {
    setFocusMode(false)
    onActive?.(false)
  }
  return (
    <div className={`transition-opacity duration-300 ${dim ? 'opacity-30' : 'opacity-100'}`}>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className={`label ${emphasis ? '!text-ink' : ''}`}>
          {label}
          {symbol && <span className="ml-1.5 font-serif text-[13px] normal-case tracking-normal text-ink-2">{symbol}</span>}
        </label>
        {onLock && (
          <button
            onClick={onLock}
            className={`-m-2 p-2 ${locked ? 'text-ink' : 'text-ink-3 hover:text-ink'}`}
            aria-pressed={locked}
            aria-label={`${locked ? 'Unlock' : 'Lock'} ${label}`}
            title={locked ? 'Locked for comparison' : 'Lock parameter'}
          >
            {Icon.lock(!!locked)}
          </button>
        )}
      </div>
      <div className="mt-1 flex items-center gap-3">
        <span className="num w-9 text-[10.5px] text-ink-3">{min.toFixed(digits === 0 ? 0 : 1)}</span>
        <div className="relative flex-1">
          <input
            id={id}
            type="range"
            className="param-range"
            min={min}
            max={max}
            step={step}
            value={value}
            disabled={locked}
            onChange={(e) => onChange(parseFloat(e.target.value))}
            onPointerDown={start}
            onPointerUp={end}
            onPointerCancel={end}
            onFocus={() => onActive?.(true)}
            onBlur={() => onActive?.(false)}
            aria-valuetext={`${value.toFixed(digits)} ${unit}`}
          />
          <span
            className={`num pointer-events-none absolute top-[24px] -translate-x-1/2 text-[12px] ${emphasis ? 'text-param' : 'text-ink'}`}
            style={{ left: `calc(${t * 100}% + ${(0.5 - t) * 11}px)` }}
          >
            {value.toFixed(digits)}
            {unit && <span className="ml-0.5 text-ink-3">{unit}</span>}
          </span>
        </div>
        <span className="num w-9 text-right text-[10.5px] text-ink-3">{max.toFixed(digits === 0 ? 0 : 1)}</span>
      </div>
      <div className="h-5" />
    </div>
  )
}

/* ---------- Segmented control ---------- */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className = '',
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
  label: string
  className?: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className={`inline-flex items-center gap-0.5 rounded-full border border-rule p-0.5 ${className}`}>
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`num rounded-full px-2.5 py-1 text-[11px] transition-colors duration-200 ${
            value === o.value ? 'bg-ink text-paper' : 'text-ink-2 hover:bg-hover hover:text-ink'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ---------- Layer toggle (line sample + label) ---------- */
export function LayerToggle({
  on,
  onToggle,
  label,
  kind,
}: {
  on: boolean
  onToggle: () => void
  label: string
  kind: 'full' | 'aperiodic' | 'periodic' | 'ghost'
}) {
  const sample = {
    full: <line x1="0" y1="5" x2="22" y2="5" stroke="var(--color-full)" strokeWidth="1.7" />,
    aperiodic: <line x1="0" y1="5" x2="22" y2="5" stroke="var(--color-aperiodic)" strokeWidth="1.4" strokeDasharray="5 3" />,
    periodic: (
      <g>
        <rect x="0" y="1" width="22" height="8" fill="none" />
        {[0, 5, 10, 15, 20].map((x) => (
          <line key={x} x1={x} y1="9" x2={x + 5} y2="1" stroke="var(--color-periodic)" strokeWidth="1" />
        ))}
      </g>
    ),
    ghost: <line x1="0" y1="5" x2="22" y2="5" stroke="var(--color-ghost)" strokeWidth="1.4" strokeDasharray="1.5 3" strokeLinecap="round" />,
  }[kind]
  return (
    <button
      onClick={onToggle}
      aria-pressed={on}
      className={`group inline-flex min-h-8 items-center gap-2 text-[12px] transition-opacity duration-200 ${on ? 'opacity-100' : 'opacity-40 hover:opacity-70'}`}
    >
      <svg width="22" height="10" aria-hidden="true">
        {sample}
      </svg>
      <span className={on ? 'text-ink' : 'text-ink-2 line-through decoration-ink-3'}>{label}</span>
    </button>
  )
}

/* ---------- Expandable note: typography + hairline + sign ---------- */
export function Expandable({ kind, title, children }: { kind: string; title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div className="border-t border-rule">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={id}
        className="group flex w-full items-baseline gap-5 py-4 text-left"
      >
        <span className="label w-40 shrink-0">{kind}</span>
        <span className="flex-1 font-serif text-[19px] leading-snug text-ink group-hover:text-ink">{title}</span>
        <span
          className="num relative h-3 w-3 shrink-0 self-center text-ink-2 transition-transform duration-300"
          style={{ transform: open ? 'rotate(45deg)' : 'none' }}
          aria-hidden="true"
        >
          <span className="absolute left-0 top-1/2 h-px w-3 bg-current" />
          <span className="absolute left-1/2 top-0 h-3 w-px bg-current" />
        </span>
      </button>
      <div
        id={id}
        className="grid transition-[grid-template-rows] duration-400 ease-[var(--ease-signal)]"
        style={{ gridTemplateRows: open ? '1fr' : '0fr' }}
      >
        <div className="overflow-hidden">
          <div className="pb-7 md:pl-45">{children}</div>
        </div>
      </div>
    </div>
  )
}

/* ---------- Citation ---------- */
export type Ref = { n: number; authors: string; journal: string; year: number; title: string }
export function Cite({ r }: { r: Ref }) {
  const [open, setOpen] = useState(false)
  return (
    <span className="relative inline-block">
      <button
        className="num align-super text-[10.5px] text-aperiodic hover:text-ink"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((o) => !o)}
        aria-label={`Reference ${r.n}: ${r.authors}, ${r.journal} ${r.year}`}
      >
        [{r.n}]
      </button>
      {open && (
        <span
          role="tooltip"
          className="glass anim-in absolute bottom-full left-1/2 z-30 mb-2 block w-64 -translate-x-1/2 rounded-md px-3.5 py-3 text-left"
          style={{ animationDuration: '180ms' }}
        >
          <span className="block text-[13px] font-medium text-ink">{r.authors}</span>
          <span className="num block text-[11px] text-ink-2">
            {r.journal}, {r.year}
          </span>
          <span className="mt-1.5 block font-serif text-[14px] leading-snug text-ink">{r.title}</span>
        </span>
      )}
    </span>
  )
}
