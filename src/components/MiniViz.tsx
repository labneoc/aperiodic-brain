import { aperiodic, full, gauss, rng, toPath, type SpecParams } from '@/lib/spectrum'

export type MiniKey =
  | 'waveform'
  | 'neuron'
  | 'sampling'
  | 'sine'
  | 'fourier'
  | 'psd'
  | 'decomp'
  | 'powerlaw'
  | 'params'
  | 'fit'
  | 'ei'
  | 'states'
  | 'artifact'
  | 'fractal'
  | 'biomarker'
  | 'slope'
  | 'offset'
  | 'knee'
  | 'peak'

const W = 360
const H = 220
const P = { l: 18, r: 18, t: 22, b: 30 }

// log–log spectrum mapping into the mini canvas
const sx = (f: number) => P.l + (Math.log10(f) / Math.log10(50)) * (W - P.l - P.r)
const sy = (v: number, lo = -2.6, hi = 1.8) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b)
const fs = Array.from({ length: 90 }, (_, i) => Math.pow(10, (i / 89) * Math.log10(50)))
const spec = (p: SpecParams, comp: 'full' | 'ap' = 'full', lo?: number, hi?: number) =>
  toPath(fs.map((f) => [sx(f), sy(comp === 'full' ? full(f, p) : aperiodic(f, p), lo, hi)]))
const base: SpecParams = { exponent: 1.5, offset: 1.2, knee: 0, peaks: [{ cf: 10, pw: 0.7, bw: 1.5 }] }

const timeTrace = (seed: number, amp = 28, alpha = 0.6, n = 220, y0 = H / 2) => {
  const r = rng(seed)
  let brown = 0
  const pts: [number, number][] = []
  for (let i = 0; i < n; i++) {
    brown = brown * 0.94 + gauss(r) * 0.55
    const t = i / (n - 1)
    const v = brown * 0.5 + Math.sin(t * Math.PI * 2 * 9) * alpha + gauss(r) * 0.12
    pts.push([P.l + t * (W - P.l - P.r), y0 - v * amp * 0.5])
  }
  return toPath(pts)
}

const D = (props: React.SVGProps<SVGPathElement> & { delay?: number }) => {
  const { delay = 0, style, ...rest } = props
  const dashed = rest.strokeDasharray !== undefined
  return (
    <path
      pathLength={dashed ? undefined : 1}
      className={dashed ? 'anim-in' : 'draw'}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ ['--len' as string]: 1, animationDelay: `${delay}ms`, ...style }}
      {...rest}
    />
  )
}
const T = ({ x, y, children, c = 'var(--color-ink-2)', a = 'start' }: { x: number; y: number; children: React.ReactNode; c?: string; a?: 'start' | 'end' | 'middle' }) => (
  <text x={x} y={y} className="num anim-in" fontSize="10.5" fill={c} textAnchor={a} style={{ animationDelay: '350ms' }}>
    {children}
  </text>
)
const Axes = () => (
  <g stroke="var(--color-ink)" strokeWidth="0.7" opacity="0.7">
    <line x1={P.l} y1={H - P.b} x2={W - P.r} y2={H - P.b} />
    <line x1={P.l} y1={P.t - 6} x2={P.l} y2={H - P.b} />
  </g>
)

export default function MiniViz({ k, className = '' }: { k: MiniKey; className?: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`w-full overflow-visible ${className}`} aria-hidden="true" key={k}>
      {render(k)}
    </svg>
  )
}

function render(k: MiniKey) {
  switch (k) {
    case 'waveform':
      return (
        <>
          <line x1={P.l} x2={W - P.r} y1={H / 2} y2={H / 2} stroke="var(--color-rule)" />
          <D d={timeTrace(3, 40)} stroke="var(--color-signal)" strokeWidth="1.3" />
          <T x={P.l} y={H - 8}>
            t →
          </T>
          <T x={W - P.r} y={P.t} a="end">
            x(t) · µV
          </T>
        </>
      )
    case 'neuron': {
      // dipole: current sink/source and resulting field potential
      return (
        <>
          <D d={`M180 40 L180 150`} stroke="var(--color-ink)" strokeWidth="2" />
          <D d="M180 150 L150 185 M180 150 L210 185 M180 150 L180 190" stroke="var(--color-ink)" strokeWidth="1.2" delay={150} />
          <circle cx="180" cy="150" r="9" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="1.4" />
          {[0, 1, 2].map((i) => (
            <D key={i} d={`M${180 - 26 - i * 22} ${60 - i * 6} Q 180 ${10 - i * 16} ${180 + 26 + i * 22} ${60 - i * 6}`} stroke="var(--color-aperiodic)" strokeWidth="0.9" strokeDasharray="3 3" delay={200 + i * 120} />
          ))}
          <T x={196} y={52}>
            − sink
          </T>
          <T x={196} y={140}>
            + source
          </T>
          <D d={timeTrace(11, 20, 0.2, 80, 200).replace(/M[^L]+/, 'M18,200')} stroke="var(--color-signal)" strokeWidth="1" transform="translate(0,-4) scale(1,1)" />
        </>
      )
    }
    case 'sampling': {
      const n = 22
      const pts = Array.from({ length: n }, (_, i) => {
        const t = i / (n - 1)
        return [P.l + t * (W - P.l - P.r), H / 2 - Math.sin(t * Math.PI * 2 * 2.4) * 52] as [number, number]
      })
      const curve = toPath(
        Array.from({ length: 200 }, (_, i) => {
          const t = i / 199
          return [P.l + t * (W - P.l - P.r), H / 2 - Math.sin(t * Math.PI * 2 * 2.4) * 52] as [number, number]
        }),
      )
      return (
        <>
          <D d={curve} stroke="var(--color-ink-3)" strokeWidth="1" />
          {pts.map(([x, y], i) => (
            <g key={i} className="anim-in" style={{ animationDelay: `${i * 30}ms` }}>
              <line x1={x} x2={x} y1={H / 2} y2={y} stroke="var(--color-ink)" strokeWidth="0.6" opacity="0.45" />
              <circle cx={x} cy={y} r="2.6" fill="var(--color-ink)" />
            </g>
          ))}
          <T x={P.l} y={H - 8}>
            fs = 22 samples · Δt = 1/fs
          </T>
        </>
      )
    }
    case 'sine': {
      const s = (f: number, a: number, ph: number) =>
        toPath(Array.from({ length: 200 }, (_, i) => [P.l + (i / 199) * (W - P.l - P.r), H / 2 - Math.sin((i / 199) * Math.PI * 2 * f + ph) * a] as [number, number]))
      return (
        <>
          <line x1={P.l} x2={W - P.r} y1={H / 2} y2={H / 2} stroke="var(--color-rule)" />
          <D d={s(2, 62, 0)} stroke="var(--color-ink)" strokeWidth="1.5" />
          <D d={s(2, 62, 1.1)} stroke="var(--color-ink-3)" strokeWidth="1" strokeDasharray="3 3" delay={250} />
          <line x1={P.l + 4} x2={P.l + 4} y1={H / 2} y2={H / 2 - 62} stroke="var(--color-param)" strokeWidth="1" />
          <T x={P.l + 10} y={H / 2 - 50} c="var(--color-param)">
            A
          </T>
          <T x={W - P.r} y={H - 8} a="end">
            f = 2 Hz · φ = 1.1 rad
          </T>
        </>
      )
    }
    case 'fourier': {
      const comps = [
        { f: 1, a: 18 },
        { f: 3, a: 10 },
        { f: 7, a: 6 },
      ]
      const half = 190
      const row = (c: { f: number; a: number }, y: number) =>
        toPath(Array.from({ length: 120 }, (_, i) => [P.l + (i / 119) * (half - P.l - 10), y - Math.sin((i / 119) * Math.PI * 2 * c.f) * c.a] as [number, number]))
      const sum = toPath(
        Array.from({ length: 160 }, (_, i) => {
          const t = i / 159
          return [P.l + t * (half - P.l - 10), 50 - comps.reduce((s, c) => s + Math.sin(t * Math.PI * 2 * c.f) * c.a * 0.6, 0)] as [number, number]
        }),
      )
      return (
        <>
          <D d={sum} stroke="var(--color-signal)" strokeWidth="1.4" />
          {comps.map((c, i) => (
            <D key={i} d={row(c, 108 + i * 36)} stroke="var(--color-ink-3)" strokeWidth="1" delay={200 + i * 120} />
          ))}
          <D d={`M${half} 110 L${half + 22} 110`} stroke="var(--color-ink)" strokeWidth="1" delay={500} />
          <line x1={half + 40} x2={W - P.r} y1={H - P.b} y2={H - P.b} stroke="var(--color-ink)" strokeWidth="0.7" />
          {comps.map((c, i) => {
            const x = half + 50 + i * 44
            return (
              <g key={i} className="anim-in" style={{ animationDelay: `${600 + i * 100}ms` }}>
                <line x1={x} x2={x} y1={H - P.b} y2={H - P.b - c.a * 6} stroke="var(--color-ink)" strokeWidth="2" />
                <text x={x} y={H - P.b + 14} className="num" fontSize="10" textAnchor="middle" fill="var(--color-ink-2)">
                  {c.f}
                </text>
              </g>
            )
          })}
          <T x={P.l} y={22}>
            time
          </T>
          <T x={W - P.r} y={P.t + 8} a="end">
            frequency
          </T>
        </>
      )
    }
    case 'psd': {
      const r = rng(5)
      const noisy = toPath(fs.map((f) => [sx(f), sy(full(f, base) + gauss(r) * 0.14)]))
      return (
        <>
          <Axes />
          <D d={noisy} stroke="var(--color-ink-3)" strokeWidth="0.9" />
          <D d={spec(base)} stroke="var(--color-full)" strokeWidth="1.7" delay={250} />
          <T x={W - P.r} y={H - 10} a="end">
            f (Hz) · log
          </T>
          <T x={P.l + 6} y={P.t}>
            µV²/Hz
          </T>
        </>
      )
    }
    case 'decomp':
    case 'peak': {
      const area =
        toPath(fs.map((f) => [sx(f), sy(full(f, base))])) +
        toPath([...fs].reverse().map((f) => [sx(f), sy(aperiodic(f, base))])).replace('M', 'L') +
        'Z'
      return (
        <>
          <defs>
            <pattern id="mh" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="5" stroke="var(--color-periodic)" strokeWidth="1" opacity="0.55" />
            </pattern>
          </defs>
          <Axes />
          <path d={area} fill="url(#mh)" className="anim-in" style={{ animationDelay: '450ms' }} />
          <D d={spec(base, 'ap')} stroke="var(--color-aperiodic)" strokeWidth="1.4" strokeDasharray="6 4" />
          <D d={spec(base)} stroke="var(--color-full)" strokeWidth="1.6" delay={200} />
          <T x={sx(10) + 10} y={sy(full(10, base)) - 6} c="var(--color-periodic)">
            {k === 'peak' ? 'cf · pw · bw' : 'periodic'}
          </T>
          <T x={sx(30)} y={sy(aperiodic(30, base)) + 18} c="var(--color-aperiodic)">
            aperiodic
          </T>
        </>
      )
    }
    case 'powerlaw':
    case 'slope': {
      const p2 = { ...base, peaks: [] }
      return (
        <>
          <Axes />
          {[1, 2, 3].map((c, i) => (
            <D key={c} d={spec({ ...p2, exponent: c }, 'ap', -4, 1.8)} stroke={c === 2 ? 'var(--color-ink)' : 'var(--color-ink-3)'} strokeWidth={c === 2 ? 1.6 : 0.9} delay={i * 120} />
          ))}
          {k === 'slope' && (
            <path
              d={`M${sx(3)},${sy(aperiodic(3, { ...p2, exponent: 2 }), -4, 1.8)} H${sx(25)} V${sy(aperiodic(25, { ...p2, exponent: 2 }), -4, 1.8)}`}
              stroke="var(--color-param)"
              fill="none"
              className="anim-in"
              style={{ animationDelay: '500ms' }}
            />
          )}
          <T x={W - P.r} y={P.t + 8} a="end">
            1/f^χ · χ = 1, 2, 3
          </T>
          <T x={W - P.r} y={H - 10} a="end">
            log f
          </T>
        </>
      )
    }
    case 'offset':
      return (
        <>
          <Axes />
          {[0.4, 1.2].map((b, i) => (
            <D key={b} d={spec({ ...base, peaks: [], offset: b }, 'ap')} stroke={i ? 'var(--color-ink)' : 'var(--color-ink-3)'} strokeWidth={i ? 1.6 : 1} delay={i * 150} />
          ))}
          <path d={`M${sx(1.5)},${sy(0.4 - 0.26)} V${sy(1.2 - 0.26) + 6}`} stroke="var(--color-param)" markerEnd="" className="anim-in" />
          <T x={sx(1.5) + 8} y={sy(0.8 - 0.26)} c="var(--color-param)">
            Δb
          </T>
        </>
      )
    case 'knee':
    case 'params': {
      const pk = { ...base, peaks: [], knee: 30, exponent: 2 }
      return (
        <>
          <Axes />
          <D d={spec({ ...pk, knee: 0 }, 'ap', -3.5, 1.8)} stroke="var(--color-ink-3)" strokeWidth="1" strokeDasharray="4 3" />
          <D d={spec(pk, 'ap', -3.5, 1.8)} stroke="var(--color-ink)" strokeWidth="1.6" delay={150} />
          <line x1={sx(Math.sqrt(30))} x2={sx(Math.sqrt(30))} y1={P.t} y2={H - P.b} stroke="var(--color-param)" strokeDasharray="2 3" className="anim-in" />
          <T x={sx(Math.sqrt(30)) + 6} y={P.t + 6} c="var(--color-param)">
            knee
          </T>
          {k === 'params' && (
            <>
              <T x={P.l + 6} y={sy(pk.offset - Math.log10(31), -3.5, 1.8) - 8} c="var(--color-param)">
                offset
              </T>
              <T x={sx(26)} y={sy(aperiodic(26, pk), -3.5, 1.8) - 10} c="var(--color-param)">
                exponent
              </T>
            </>
          )}
        </>
      )
    }
    case 'fit': {
      const r = rng(9)
      return (
        <>
          <Axes />
          {fs.filter((_, i) => i % 2 === 0).map((f, i) => (
            <circle key={i} cx={sx(f)} cy={sy(full(f, base) + gauss(r) * 0.12)} r="1.7" fill="var(--color-ink-2)" className="anim-in" style={{ animationDelay: `${i * 8}ms` }} />
          ))}
          <D d={spec(base)} stroke="var(--color-full)" strokeWidth="1.5" delay={420} />
          <D d={spec(base, 'ap')} stroke="var(--color-aperiodic)" strokeWidth="1.2" delay={600} />
          <T x={W - P.r} y={P.t + 8} a="end">
            R² = 0.98
          </T>
        </>
      )
    }
    case 'ei':
      return (
        <>
          <Axes />
          <D d={spec({ ...base, peaks: [], exponent: 1.1 }, 'ap', -3, 1.8)} stroke="var(--color-ink-3)" strokeWidth="1.1" />
          <D d={spec({ ...base, peaks: [], exponent: 2.2, offset: 1.8 }, 'ap', -3, 1.8)} stroke="var(--color-ink)" strokeWidth="1.6" delay={180} />
          <T x={W - P.r} y={sy(aperiodic(40, { ...base, exponent: 1.1 }), -3, 1.8) - 8} a="end">
            E &gt; I · flatter
          </T>
          <T x={W - P.r} y={sy(aperiodic(40, { ...base, exponent: 2.2, offset: 1.8 }), -3, 1.8) + 16} a="end" c="var(--color-ink)">
            I &gt; E · steeper
          </T>
        </>
      )
    case 'states': {
      const st = [
        { n: 'wake', e: 1.2 },
        { n: 'N3 sleep', e: 2.0 },
        { n: 'propofol', e: 2.6 },
      ]
      return (
        <>
          <Axes />
          {st.map((s, i) => (
            <g key={s.n}>
              <D d={spec({ ...base, peaks: [], exponent: s.e, offset: 1 + s.e * 0.3 }, 'ap', -3, 2.2)} stroke="var(--color-ink)" strokeWidth={1.6 - i * 0.3} opacity={1 - i * 0.25} delay={i * 140} />
              <T x={W - P.r - 4} y={sy(aperiodic(48, { ...base, exponent: s.e, offset: 1 + s.e * 0.3 }), -3, 2.2) - 4} a="end">
                {s.n}
              </T>
            </g>
          ))}
        </>
      )
    }
    case 'artifact': {
      const emg = toPath(fs.map((f) => [sx(f), sy(full(f, base) + Math.max(0, Math.log10(f) - 1.1) * 1.2)]))
      return (
        <>
          <Axes />
          <D d={spec(base)} stroke="var(--color-ink)" strokeWidth="1.5" />
          <D d={emg} stroke="var(--color-periodic)" strokeWidth="1.2" strokeDasharray="2 3" delay={240} />
          <T x={sx(22)} y={sy(full(28, base) + 0.6) - 18} c="var(--color-periodic)">
            EMG flattens slope
          </T>
        </>
      )
    }
    case 'fractal': {
      // avalanche raster: bursts of different sizes, size distribution ∝ s^−1.5
      const r = rng(21)
      const dots: [number, number][] = []
      let x = P.l
      while (x < W - P.r) {
        const size = Math.floor(Math.pow(1 - r(), -1 / 0.5))
        const len = Math.min(size, 40)
        for (let i = 0; i < len; i++) dots.push([x + i * 2.2, P.t + 10 + r() * (H - P.t - P.b - 20)])
        x += len * 2.2 + 6 + r() * 10
      }
      return (
        <>
          {dots.map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="1.1" fill="var(--color-ink)" className="anim-in" style={{ animationDelay: `${(cx / W) * 500}ms` }} />
          ))}
          <T x={P.l} y={H - 8}>
            neuronal avalanches · P(s) ∝ s^−1.5
          </T>
        </>
      )
    }
    case 'biomarker': {
      const r = rng(31)
      const groups = [
        { x: 120, m: 1.45, n: 'control' },
        { x: 240, m: 1.15, n: 'clinical' },
      ]
      const y = (v: number) => P.t + (1 - (v - 0.6) / 1.4) * (H - P.t - P.b)
      return (
        <>
          <line x1={P.l + 30} x2={P.l + 30} y1={P.t} y2={H - P.b} stroke="var(--color-ink)" strokeWidth="0.7" />
          {groups.map((g, gi) => (
            <g key={g.n}>
              {Array.from({ length: 26 }, (_, i) => (
                <circle key={i} cx={g.x + gauss(r) * 14} cy={y(g.m + gauss(r) * 0.16)} r="2.1" fill={gi ? 'var(--color-ink)' : 'var(--color-paper)'} stroke="var(--color-ink)" strokeWidth="0.8" className="anim-in" style={{ animationDelay: `${i * 14 + gi * 160}ms` }} />
              ))}
              <line x1={g.x - 30} x2={g.x + 30} y1={y(g.m)} y2={y(g.m)} stroke="var(--color-param)" strokeWidth="1.4" />
              <T x={g.x} y={H - 10} a="middle">
                {g.n}
              </T>
            </g>
          ))}
          <T x={P.l + 36} y={P.t + 4}>
            χ
          </T>
        </>
      )
    }
  }
}
