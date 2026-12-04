// @refresh reset
// Remount after visual-editor changes that may replace React-managed text nodes.
import type { ReactNode } from 'react'
import { MotifRule } from '@/components/ui'
import mainElement from '@/imports/elemento_principal_-_fundo_branco-1.png'

function Page({ label, title, children, aside }: { label: string; title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-36 md:px-10 md:pt-44">
      <div className="grid grid-cols-12 gap-x-6">
        <div className="col-span-12 md:col-span-3">
          <p className="label">{label}</p>
        </div>
        <div className="col-span-12 mt-4 md:col-span-6 md:mt-0">
          <h1 className="anim-in max-w-[18ch] font-serif text-[clamp(36px,4.2vw,58px)] font-light leading-[1.05]">{title}</h1>
          <MotifRule className="my-12" />
          <div className="prose-sci anim-in" style={{ animationDelay: '120ms' }}>
            {children}
          </div>
        </div>
        {aside && <div className="col-span-12 mt-16 md:col-span-3 md:mt-0">{aside}</div>}
      </div>
    </div>
  )
}

export function About() {
  const people = [
    { n: 'Scientific coordination', r: 'Professor Bruno Duarte Gomes, PhD' },
    { n: 'Design and visualization', r: 'Ana Luiza S. Tavares' },
  ]
  return (
    <Page
      label="About"
      title="A guide to the part of the spectrum that does not oscillate."
      aside={
        <figure className="md:sticky md:top-28">
          <img src={mainElement} alt="Stippled ink drawing of a human brain, lateral view — NEXUS identity element" className="w-full max-w-[280px] opacity-90" />
        </figure>
      }
    >
      <p className="font-montserrat">
        <em>Aperiodic Brain</em> is a practical, interactive guide to neural aperiodic activity: the 1/f background present in every electrophysiological recording,
        traditionally treated as noise and now recognized as a source of physiological information.
      </p>
      <p className="font-montserrat">
        The project is an educational initiative of <span className="font-medium fg-inline-bold">NEXUS</span> — Neural Electrophysiology eXploration: Understanding dynamics in
        brain States. A research program in aperiodic neural dynamics.
      </p>
      <p className="font-montserrat">
        The goal is to make abstract concepts observable. Each chapter combines reading, visualization and hands-on exploration, helping students with no prior
        background in signal processing build a solid intuition before moving on to formal explanations.
      </p>
      <h2 className="label !mt-14 !mb-5">Authors</h2>
      <p className="font-montserrat" style={{ fontSize: '13px' }}>
        Research and content developed by the authors below.
      </p>
      <div className="mt-8">
        {[
          { name: 'Ana Luiza S. Tavares', initials: 'AT', qualification: 'M.Sc. student in Electrical Engineering, B.Sc. in Biotechnology' },
          { name: 'Artur Pedro M. Neto', initials: 'AN', qualification: 'M.Sc. student in Electrical Engineering, B.Sc. in Biotechnology' },
          { name: 'Letícia S. Mangrich', initials: 'LP', qualification: 'Undergraduate Student in Computer Science' },
        ].map((author) => (
          <div key={author.name} className="flex items-center gap-5 border-t border-rule py-6">
            <div
              role="img"
              aria-label={`Photo placeholder for ${author.name}`}
              className="flex size-20 shrink-0 flex-col items-center justify-center rounded-full border border-rule bg-paper-2 text-ink-3"
            >
              <span className="font-serif text-xl" aria-hidden="true">{author.initials}</span>
              <span className="num mt-1 text-xs" aria-hidden="true">Photo</span>
            </div>
            <div className="min-w-0">
              <strong className="block font-semibold text-ink">{author.name}</strong>
              <span className="mt-2 block text-sm leading-relaxed text-ink-2">{author.qualification}</span>
            </div>
          </div>
        ))}
      </div>
      <dl className="!mt-0">
        {people.map((p) => (
          <div key={p.n} className="grid gap-1 border-t border-rule py-4 md:grid-cols-[220px_1fr]">
            <dt className="text-[14px] font-medium">{p.n}</dt>
            <dd className="text-[14px] text-ink-2">{p.r}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-14 flex items-center gap-4">
        <img src={`${import.meta.env.BASE_URL}brand/nexus-lateral.png`} alt="NEXUS — Research program in aperiodic neural dynamics. Neural electrophysiology exploration: understanding dynamics in brain states." className="mx-auto h-14 w-auto" />
      </div>
    </Page>
  )
}

export function Contact() {
  return (
    <Page label="Contact" title="Write to the NEXUS team.">
      <p>For content questions, chapter suggestions, scientific corrections or institutional collaborations.</p>
      <dl className="!mt-10">
        {[
          ['General', 'contato@nexus-aperiodic.org'],
          ['Content & corrections', 'conteudo@nexus-aperiodic.org'],
          ['Institutional', 'NEXUS — Research program in aperiodic neural dynamics'],
        ].map(([k, v]) => (
          <div key={k} className="grid gap-1 border-t border-rule py-4 md:grid-cols-[220px_1fr]">
            <dt className="label pt-1">{k}</dt>
            <dd className="text-[16px]">
              {v.includes('@') ? (
                <a href={`mailto:${v}`} className="link-quiet num text-[15px]">
                  {v}
                </a>
              ) : (
                v
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="!mt-10 text-[14px] text-ink-2">We respond within five business days.</p>
    </Page>
  )
}

export function Privacy() {
  return (
    <Page label="Privacy" title="Privacy policy.">
      <p>
        Aperiodic Brain requires no registration and collects no personal data. Interactions — predictions, answers and Explorer parameters — remain in your
        browser and are not sent to any server.
      </p>
      <p>
        We may record aggregated, anonymous usage metrics, without tracking cookies, solely to understand which chapters are used most and to improve the
        content.
      </p>
      <p>Fonts are loaded from Google Fonts, subject to the Google privacy policy.</p>
      <p className="num !mt-10 text-[12px] text-ink-3">Last updated · 2025</p>
    </Page>
  )
}
