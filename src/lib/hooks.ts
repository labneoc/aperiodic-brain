import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { SpecParams } from './spectrum'
import { lerp } from './spectrum'

export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    setSize({ w: el.clientWidth, h: el.clientHeight })
    return () => ro.disconnect()
  }, [])
  return [ref, size] as const
}

export function useReducedMotion() {
  const [r, setR] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setR(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return r
}

/** Eases a number toward its target (exponential smoothing, no overshoot). */
export function useTween(target: number, speed = 0.18) {
  const [v, setV] = useState(target)
  const cur = useRef(target)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced) {
      cur.current = target
      setV(target)
      return
    }
    let raf = 0
    const tick = () => {
      const d = target - cur.current
      if (Math.abs(d) < 1e-4) {
        cur.current = target
        setV(target)
        return
      }
      cur.current += d * speed
      setV(cur.current)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, speed, reduced])
  return v
}

/** Smoothly interpolates spectral parameters so jumps (reset, presets) morph instead of snapping. */
export function useTweenParams(p: SpecParams, speed = 0.22): SpecParams {
  const [v, setV] = useState(p)
  const cur = useRef(p)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced || cur.current.peaks.length !== p.peaks.length) {
      cur.current = p
      setV(p)
      return
    }
    let raf = 0
    const tick = () => {
      const c = cur.current
      const n: SpecParams = {
        exponent: lerp(c.exponent, p.exponent, speed),
        offset: lerp(c.offset, p.offset, speed),
        knee: lerp(c.knee, p.knee, speed),
        peaks: c.peaks.map((pk, i) => ({
          cf: lerp(pk.cf, p.peaks[i].cf, speed),
          pw: lerp(pk.pw, p.peaks[i].pw, speed),
          bw: lerp(pk.bw, p.peaks[i].bw, speed),
        })),
      }
      const done =
        Math.abs(n.exponent - p.exponent) < 1e-3 &&
        Math.abs(n.offset - p.offset) < 1e-3 &&
        Math.abs(n.knee - p.knee) < 1e-2 &&
        n.peaks.every((pk, i) => Math.abs(pk.pw - p.peaks[i].pw) < 1e-3 && Math.abs(pk.cf - p.peaks[i].cf) < 1e-2)
      cur.current = done ? p : n
      setV(cur.current)
      if (!done) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [p, speed, reduced])
  return v
}

/** Marks the document as being in "lab focus" while a key interaction is active. */
export function setFocusMode(on: boolean) {
  document.documentElement.dataset.focus = on ? 'on' : 'off'
}

export function useInView<T extends HTMLElement>(threshold = 0.3) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold })
    io.observe(el)
    return () => io.disconnect()
  }, [threshold])
  return [ref, seen] as const
}
