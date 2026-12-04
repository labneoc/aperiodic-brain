import { createContext, useContext, useLayoutEffect, useRef, useState, useEffect, type ReactNode } from 'react'
import { useRouter } from '@/lib/router'
import { Icon, QuietButton } from './ui'

type Background = 'white' | 'black' | 'blue' | 'yellow'
type Preferences = { night: boolean; background: Background | null; paper: boolean; size: number }
const defaults: Preferences = { night: false, background: null, paper: false, size: 17 }
const storageKey = 'aperiodic-brain:appearance'
const backgrounds: { value: Background; label: string }[] = [
  { value: 'white', label: 'White' },
  { value: 'black', label: 'Black' },
  { value: 'blue', label: 'Midnight blue' },
  { value: 'yellow', label: 'Warm light' },
]

function load(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}')
    return {
      night: saved.night === true,
      background: backgrounds.some((b) => b.value === saved.background) ? saved.background : null,
      paper: saved.paper === true,
      size: Number.isInteger(saved.size) ? Math.max(15, Math.min(23, saved.size)) : 17,
    }
  } catch {
    return defaults
  }
}

const AppearanceContext = createContext({
  preferences: defaults,
  update: (_patch: Partial<Preferences>) => {},
})

export default function AppearanceProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState(load)
  const { path } = useRouter()
  const chapter = /^\/chapters\/[^/]+/.test(path)
  const palette = chapter && preferences.background ? preferences.background : preferences.night ? 'black' : 'white'
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.palette = palette
    root.dataset.readingPaper = String(chapter && preferences.paper)
    root.style.setProperty('--reading-size', `${preferences.size}px`)
    try {
      localStorage.setItem(storageKey, JSON.stringify(preferences))
    } catch {
      // Reading preferences still work when browser storage is unavailable.
    }
  }, [preferences, palette, chapter])
  return (
    <AppearanceContext.Provider value={{ preferences, update: (patch) => setPreferences((p) => ({ ...p, ...patch })) }}>
      {children}
    </AppearanceContext.Provider>
  )
}

export function ThemeToggle() {
  const { preferences, update } = useContext(AppearanceContext)
  const { path } = useRouter()
  const chapter = /^\/chapters\/[^/]+/.test(path)
  const palette = chapter && preferences.background ? preferences.background : preferences.night ? 'black' : 'white'
  const dark = palette === 'black' || palette === 'blue'
  const toggle = () => {
    update(chapter
      ? { night: !dark, background: dark ? 'white' : 'black' }
      : { night: !preferences.night })
  }
  return (
    <QuietButton
      onClick={toggle}
      aria-label={dark ? 'Switch to light mode' : 'Switch to night mode'}
      aria-pressed={dark}
      title={dark ? 'Light mode' : 'Night mode'}
    >
      <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        {dark ? (
          <g stroke="currentColor" strokeWidth="1.2">
            <circle cx="10" cy="10" r="3.5" />
            <path d="M10 1v2M10 17v2M1 10h2M17 10h2M3.6 3.6 5 5M15 15l1.4 1.4M3.6 16.4 5 15M15 5l1.4-1.4" />
          </g>
        ) : <path d="M16.8 12A7 7 0 0 1 8 3.2 7 7 0 1 0 16.8 12Z" stroke="currentColor" strokeWidth="1.2" />}
      </svg>
    </QuietButton>
  )
}

export function ReadingSettings() {
  const { preferences, update } = useContext(AppearanceContext)
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const palette = preferences.background || (preferences.night ? 'black' : 'white')
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => {
      if (!container.current?.contains(e.target as Node)) setOpen(false)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  return (
    <div ref={container} className="reading-settings">
      <QuietButton ref={trigger} onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="reading-preferences" aria-label="Reading appearance" title="Reading appearance">
        <span className="font-serif">Aa</span>
      </QuietButton>
      {open && (
        <div id="reading-preferences" role="region" aria-label="Reading appearance" className="reading-panel anim-in">
          <div className="flex items-center justify-between">
            <span className="label">Reading appearance</span>
            <QuietButton aria-label="Close reading preferences" onClick={() => { setOpen(false); trigger.current?.focus() }}>{Icon.close()}</QuietButton>
          </div>
          <div className="reading-group">
            <span className="reading-label">Page background</span>
            <div className="reading-swatches" role="group" aria-label="Page background">
              {backgrounds.map((b) => (
                <QuietButton key={b.value} className={`reading-swatch swatch-${b.value}`} aria-pressed={palette === b.value} aria-label={b.label} title={b.label} onClick={() => update({ background: b.value })}>
                  {palette === b.value ? (
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="m3 8 3 3 7-7" stroke="currentColor" strokeWidth="1.3" />
                    </svg>
                  ) : <span aria-hidden="true">Aa</span>}
                </QuietButton>
              ))}
            </div>
            <span className="reading-hint">{backgrounds.find((b) => b.value === palette)?.label}</span>
          </div>
          <div className="reading-group flex items-center justify-between gap-4">
            <div>
              <span className="reading-label">Paper texture</span>
              <span className="reading-hint">A subtle, tactile page finish</span>
            </div>
            <QuietButton className="paper-toggle" aria-pressed={preferences.paper} onClick={() => update({ paper: !preferences.paper })}>
              {preferences.paper ? 'On' : 'Off'}
            </QuietButton>
          </div>
          <div className="reading-group">
            <div className="flex items-center justify-between">
              <span className="reading-label">Text size</span>
              <span className="reading-hint num" aria-live="polite">{preferences.size} px</span>
            </div>
            <div className="reading-size-control">
              <QuietButton aria-label="Decrease text size" disabled={preferences.size <= 15} onClick={() => update({ size: preferences.size - 1 })}>A−</QuietButton>
              <span className="reading-sample font-serif">Aperiodic activity</span>
              <QuietButton aria-label="Increase text size" disabled={preferences.size >= 23} onClick={() => update({ size: preferences.size + 1 })}>A+</QuietButton>
            </div>
          </div>
          <div className="reading-group flex items-center justify-between">
            <span className="reading-hint">Saved on this device</span>
            <QuietButton className="reading-reset" onClick={() => update({ background: null, paper: false, size: 17 })}>Reset</QuietButton>
          </div>
        </div>
      )}
    </div>
  )
}
