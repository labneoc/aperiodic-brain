import { useEffect, useRef, useState } from 'react'
import { clamp, gauss, rng } from '@/lib/spectrum'
import { useReducedMotion } from '@/lib/hooks'

const N = 1100
const BRAIN_N = N * 3
const F0 = 1
const F1 = 100
const PIVOT = 8 // the curve tilts around this frequency, like a spectrum changing exponent

type Particle = { lf: number; g: number; ph: number; sp: number; size: number }

const ease = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t))
const seg = (p: number, a: number, b: number) => ease((p - a) / (b - a))

export default function Hero() {
  const section = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const [prog, setProg] = useState(0)
  const progRef = useRef(0)
  const mouse = useRef({ x: 0.62, y: 0.45, tx: 0.62, ty: 0.45, active: 0, last: 0 })

  // scroll progress through the sticky hero
  useEffect(() => {
    const on = () => {
      const el = section.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const total = el.offsetHeight - window.innerHeight
      // Layout can temporarily have no scrollable range during initialization.
      const p = total > 0 ? clamp(-r.top / total, 0, 1) : 0
      progRef.current = p
      setProg(p)
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => {
      window.removeEventListener('scroll', on)
      window.removeEventListener('resize', on)
    }
  }, [])

  useEffect(() => {
    const c = canvas.current!
    const ctx = c.getContext('2d')!
    const r = rng(42)
    const parts: Particle[] = Array.from({ length: BRAIN_N }, () => ({
      lf: Math.log10(F0) + Math.pow(r(), 0.9) * (Math.log10(F1) - Math.log10(F0)),
      g: gauss(r),
      ph: r() * Math.PI * 2,
      sp: 0.3 + r() * 0.9,
      size: 1 + r() * 1.4,
    }))
    // Sample the existing brain engraving so the same particles become the spectrum.
    const brain = new Image()
    let brainPoints: { x: number; y: number }[] = []
    let brainBounds = { x: 0, y: 0, w: 1, h: 1 }
    let disposed = false
    brain.onload = () => {
      if (disposed) return
      const sample = document.createElement('canvas')
      sample.width = 240
      sample.height = Math.round(240 * brain.naturalHeight / brain.naturalWidth)
      const ink = sample.getContext('2d')
      if (!ink) return
      ink.drawImage(brain, 0, 0, sample.width, sample.height)
      const pixels = ink.getImageData(0, 0, sample.width, sample.height).data
      const points: { x: number; y: number }[] = []
      let minX = sample.width, minY = sample.height, maxX = 0, maxY = 0
      for (let y = 0; y < sample.height; y++) {
        for (let x = 0; x < sample.width; x++) {
          const i = (y * sample.width + x) * 4
          if (pixels[i + 3] < 80 || pixels[i] > 140) continue
          points.push({ x, y })
          minX = Math.min(minX, x)
          minY = Math.min(minY, y)
          maxX = Math.max(maxX, x)
          maxY = Math.max(maxY, y)
        }
      }
      if (!points.length) return
      const width = Math.max(1, maxX - minX)
      const height = Math.max(1, maxY - minY)
      brainBounds = {
        x: minX / sample.width * brain.naturalWidth,
        y: minY / sample.height * brain.naturalHeight,
        w: width / sample.width * brain.naturalWidth,
        h: height / sample.height * brain.naturalHeight,
      }
      points.sort((a, b) => a.x - b.x || a.y - b.y)
      parts.sort((a, b) => a.lf - b.lf)
      brainPoints = parts.map((_, i) => {
        const point = points[Math.floor((i + 0.5) / BRAIN_N * points.length)]
        return { x: (point.x - minX) / width, y: (point.y - minY) / height }
      })
    }
    brain.src = `${import.meta.env.BASE_URL}brand/brain-vertical.png`
    let dpr = Math.min(2, window.devicePixelRatio || 1)
    let W = 0
    let H = 0
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1)
      W = c.clientWidth
      H = c.clientHeight
      c.width = W * dpr
      c.height = H * dpr
    }
    resize()
    window.addEventListener('resize', resize)

    const onMove = (e: PointerEvent) => {
      const rect = c.getBoundingClientRect()
      mouse.current.tx = (e.clientX - rect.left) / rect.width
      mouse.current.ty = (e.clientY - rect.top) / rect.height
      mouse.current.last = performance.now()
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    let raf = 0
    const t0 = performance.now()
    const frame = (now: number) => {
      // Never show the spectrum as a loading fallback for the brain.
      if (!brainPoints.length) {
        raf = requestAnimationFrame(frame)
        return
      }
      const t = (now - t0) / 1000
      const p = progRef.current
      const m = mouse.current
      const idle = now - m.last > 2600
      if (idle && !reduced) {
        // gentle autonomous drift so the figure stays alive on touch devices
        m.tx = 0.55 + Math.sin(t * 0.21) * 0.22
        m.ty = 0.45 + Math.sin(t * 0.13 + 1) * 0.16
      }
      m.x += (m.tx - m.x) * 0.06
      m.y += (m.ty - m.y) * 0.06
      m.active += ((idle ? 0.55 : 1) - m.active) * 0.04

      // layout: the plot box rescales from full-bleed to the right editorial column
      const dock = seg(p, 0.72, 1)
      const mob = W < 768
      const boxL = W * (mob ? 0.06 : 0.06 + dock * 0.38)
      const boxR = W * (mob ? 0.94 : 0.94 - dock * 0.02)
      const boxT = H * (mob ? 0.2 + dock * 0.22 : 0.16 + dock * 0.1)
      const boxB = H * (mob ? 0.66 + dock * 0.2 : 0.74 + dock * 0.06)
      const lf0 = Math.log10(F0)
      const lf1 = Math.log10(F1)
      const X = (lf: number) => boxL + ((lf - lf0) / (lf1 - lf0)) * (boxR - boxL)
      const yLo = -3.4
      const yHi = 1.6
      const Y = (v: number) => boxT + (1 - (v - yLo) / (yHi - yLo)) * (boxB - boxT)

      // cursor → parameters
      const chi = 1.05 + clamp(m.y, 0, 1) * 1.5
      const lfc = lf0 + clamp((m.x * W - boxL) / (boxR - boxL), 0.02, 0.98) * (lf1 - lf0)
      const fc = Math.pow(10, lfc)
      const peakAmp = 0.85 * m.active * (1 - seg(p, 0.55, 0.9) * 0.4)
      const bw = 0.07
      const ap = (lf: number) => -0.2 - chi * (lf - Math.log10(PIVOT))
      const pk = (lf: number) => peakAmp * Math.exp(-((lf - lfc) ** 2) / (2 * bw * bw))
      const spec = (lf: number) => ap(lf) + pk(lf)

      const condense = seg(p, 0.05, 0.45)
      const scatter = 0.42 * (1 - condense) + 0.03
      const axesIn = seg(p, 0.25, 0.55)
      const labelsIn = seg(p, 0.45, 0.75)
      const unfold = seg(p, 0.04, 0.38)
      const brainW = Math.min(W * (mob ? 0.94 : 0.88), H * (mob ? 0.82 : 0.92) * brainBounds.w / brainBounds.h)
      const brainH = brainW * brainBounds.h / brainBounds.w
      const brainL = (W - brainW) / 2
      const brainT = H * (mob ? 0.4 : 0.49) - brainH / 2

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)

      if (brainPoints.length && unfold < 1) {
        ctx.save()
        ctx.globalAlpha = 0.32 * (1 - unfold) ** 2
        ctx.drawImage(brain, brainBounds.x, brainBounds.y, brainBounds.w, brainBounds.h, brainL, brainT, brainW, brainH)
        ctx.restore()
      }

      // axes draw in
      if (axesIn > 0) {
        ctx.strokeStyle = 'rgba(30,30,30,0.85)'
        ctx.lineWidth = 0.8
        ctx.beginPath()
        ctx.moveTo(boxL, boxB)
        ctx.lineTo(boxL + (boxR - boxL) * axesIn, boxB)
        ctx.moveTo(boxL, boxB)
        ctx.lineTo(boxL, boxB - (boxB - boxT) * axesIn)
        ctx.stroke()
        // grid + ticks
        ctx.font = '400 10.5px "Public Sans", sans-serif'
        ctx.textAlign = 'center'
        for (const f of [1, 2, 5, 10, 20, 50, 100]) {
          const x = X(Math.log10(f))
          ctx.strokeStyle = `rgba(30,30,30,${0.06 * axesIn})`
          ctx.beginPath()
          ctx.moveTo(x, boxT)
          ctx.lineTo(x, boxB)
          ctx.stroke()
          ctx.strokeStyle = `rgba(30,30,30,${0.8 * axesIn})`
          ctx.beginPath()
          ctx.moveTo(x, boxB)
          ctx.lineTo(x, boxB + 4)
          ctx.stroke()
          ctx.fillStyle = `rgba(104,102,96,${labelsIn})`
          ctx.fillText(String(f), x, boxB + 17)
        }
        ctx.textAlign = 'right'
        for (let v = -3; v <= 1; v++) {
          const y = Y(v)
          ctx.fillStyle = `rgba(104,102,96,${labelsIn})`
          ctx.fillText(v === 0 ? '1' : v === 1 ? '10' : `10⁻${'⁰¹²³⁴'[-v]}`, boxL - 8, y + 3.5)
          ctx.strokeStyle = `rgba(30,30,30,${0.05 * axesIn})`
          ctx.beginPath()
          ctx.moveTo(boxL, y)
          ctx.lineTo(boxR, y)
          ctx.stroke()
        }
        ctx.textAlign = 'right'
        ctx.fillStyle = `rgba(104,102,96,${labelsIn})`
        ctx.fillText('f · frequency (Hz)', boxR, boxB + 34)
        ctx.save()
        ctx.translate(boxL - 44, boxT)
        ctx.rotate(-Math.PI / 2)
        ctx.fillText('P · power (µV²/Hz)', 0, 0)
        ctx.restore()
      }

      // particles: periodogram estimates scattering around the true spectrum
      const mx = m.x * W
      const my = m.y * H
      for (let i = 0; i < BRAIN_N; i++) {
        // Extra brain detail dissolves as the original spectrum density returns.
        const visibility = i % 3 === 0 ? 1 : 1 - unfold
        if (visibility <= 0) continue
        const q = parts[i]
        const flick = reduced ? q.g : q.g * 0.75 + Math.sin(t * q.sp + q.ph) * 0.55
        const v = spec(q.lf) + flick * scatter
        const origin = brainPoints[i]
        const drift = reduced ? 0 : Math.sin(t * q.sp + q.ph) * 1.8
        const bx = origin ? brainL + origin.x * brainW + drift : X(q.lf)
        const by = origin ? brainT + origin.y * brainH + drift * 0.6 : Y(v)
        const x = bx + (X(q.lf) - bx) * unfold
        const y = by + (Y(v) - by) * unfold
        const d = Math.hypot(x - mx, y - my)
        const near = Math.max(0, 1 - d / 140) * m.active
        const a = 0.34 + near * 0.55 + condense * 0.12
        ctx.fillStyle = unfold > 0.5 && pk(q.lf) > 0.12 ? `rgba(160,71,42,${Math.min(1, a + 0.25) * visibility})` : `rgba(30,30,30,${a * visibility})`
        const s = q.size * (1 + near * 0.9) * (1 - condense * 0.35)
        ctx.fillRect(x - s / 2, y - s / 2, s, s)
      }

      // the precise spectrum line appears as estimates condense
      const lineA = (0.22 + condense * 0.72) * unfold
      ctx.lineWidth = 1.1 + condense * 0.6
      ctx.strokeStyle = `rgba(30,30,30,${lineA})`
      ctx.beginPath()
      for (let i = 0; i <= 260; i++) {
        const lf = lf0 + (i / 260) * (lf1 - lf0)
        const x = X(lf)
        const y = Y(spec(lf))
        if (i) ctx.lineTo(x, y)
        else ctx.moveTo(x, y)
      }
      ctx.stroke()
      // aperiodic fit, dashed, once the frame becomes a figure
      if (labelsIn > 0) {
        ctx.setLineDash([6, 4])
        ctx.strokeStyle = `rgba(52,83,110,${0.8 * labelsIn})`
        ctx.lineWidth = 1.3
        ctx.beginPath()
        ctx.moveTo(X(lf0), Y(ap(lf0)))
        ctx.lineTo(X(lf1), Y(ap(lf1)))
        ctx.stroke()
        ctx.setLineDash([])
      }

      // inspection label at the cursor frequency
      const lx = X(lfc)
      const ly = Y(spec(lfc))
      const labA = Math.min(1, m.active * 1.4) * (0.7 + 0.3 * (1 - condense)) * unfold
      ctx.strokeStyle = `rgba(30,30,30,${0.18 * labA})`
      ctx.lineWidth = 0.6
      ctx.beginPath()
      ctx.moveTo(lx, ly - 18)
      ctx.lineTo(lx, boxB)
      ctx.stroke()
      ctx.fillStyle = `rgba(255,254,250,${unfold})`
      ctx.strokeStyle = `rgba(30,30,30,${labA})`
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.arc(lx, ly, 3.4, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.textAlign = 'left'
      ctx.font = '400 11px "Public Sans", sans-serif'
      ctx.fillStyle = `rgba(30,30,30,${labA})`
      const flip = lx > W - 170
      ctx.textAlign = flip ? 'right' : 'left'
      const ox = flip ? -12 : 12
      ctx.fillText(`f  = ${fc.toFixed(1)} Hz`, lx + ox, ly - 30)
      ctx.fillStyle = `rgba(138,106,31,${labA})`
      ctx.fillText(`χ  = ${chi.toFixed(2)}`, lx + ox, ly - 16)

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      disposed = true
      brain.onload = null
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
    }
  }, [reduced])

  const titleOut = 1 - seg(prog, 0.08, 0.3)
  const caption = seg(prog, 0.3, 0.5) * (1 - seg(prog, 0.66, 0.76))
  const prologue = seg(prog, 0.8, 1)

  return (
    <section ref={section} className="relative h-[260vh]" aria-label="Aperiodic Brain — interactive spectrum">
      <div className="sticky top-0 h-screen overflow-hidden">
        <canvas
          ref={canvas}
          className="hero-signal absolute inset-0 h-full w-full"
          role="img"
          aria-label="A brain engraving made of sampled points transforms into a power spectrum as you scroll, then condenses into a precise 1 over f curve with frequency and power axes. Moving the pointer vertically changes the spectral exponent; moving it horizontally reveals a periodic peak at that frequency."
        />

        {/* identity */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-[9vh] mx-auto max-w-[1440px] px-5 md:px-10"
          style={{ opacity: titleOut, transform: `translateY(${(1 - titleOut) * -14}px)` }}
        >
          <h1 className="-ml-4 w-fit bg-linear-to-r from-paper via-paper/95 to-paper/0 px-4 py-3 font-display text-[65px] font-bold uppercase leading-[0.95] tracking-[0.06em] text-ink" style={{ fontFamily: '"Google Sans Flex", Arial, sans-serif' }}>
            Aperiodic
            <br />
            Brain
          </h1>
          <div className="mt-1 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <p className="w-fit max-w-full border-l-2 border-ink bg-paper/95 py-2 pl-4 pr-5 font-montserrat text-[19px] leading-relaxed text-ink">A practical guide to neural aperiodic activity</p>
            <p className="num flex items-center gap-2.5 text-[11px] text-ink-2">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-ink" />
              <span className="hidden md:inline">move to explore</span>
              <span className="md:hidden">touch to explore</span>
              <span className="text-ink-3">· scroll to transform</span>
            </p>
          </div>
        </div>

        {/* transformation caption */}
        <div className="pointer-events-none absolute left-1/2 top-[9vh] -translate-x-1/2 text-center" style={{ opacity: caption }}>
          <p className="label">from signals to spectra</p>
          <p className="mt-2 font-microsoft text-[14px] italic text-ink-2">noisy estimates condense into a power law</p>
        </div>

        {/* prologue integrating the figure into the editorial layout */}
        <div
          className="absolute inset-x-0 top-[14vh] mx-auto max-w-[1440px] px-5 md:top-[24vh] md:px-10"
          style={{ opacity: prologue, transform: `translateY(${(1 - prologue) * 16}px)`, pointerEvents: prologue > 0.5 ? 'auto' : 'none' }}
        >
          <div className="md:w-[31%]">
            <p className="label">Prologue</p>
            <p className="mt-5 font-serif text-[clamp(24px,2.3vw,34px)] font-light leading-[1.18] text-ink">
              Beneath every brain rhythm lies a background that does not oscillate.
            </p>
            <p className="mt-5 max-w-[34ch] text-[15px] leading-relaxed text-ink-2">
              Its shape, a power law, <span className="num text-[13px] text-ink">P(f) ∝ 1/f<sup>χ</sup></span> carries information about the neural
              populations that produce it.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
