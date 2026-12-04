import { useEffect, useRef, useState } from 'react'
import { RouterProvider, useRouter } from '@/lib/router'
import { Footer, Header, SearchOverlay } from '@/components/Chrome'
import Hero from '@/components/Hero'
import { ChapterPathway, Destinations } from '@/components/HomeSections'
import ChapterPage from '@/pages/ChapterPage'
import { ChaptersIndex, NotFound } from '@/pages/ChapterGeneric'
import Atlas from '@/pages/Atlas'
import Explorer from '@/pages/Explorer'
import { About, Contact, Privacy } from '@/pages/Static'
import AppearanceProvider from '@/components/Appearance'

function Home() {
  return (
    <>
      <Hero />
      <Destinations />
      <ChapterPathway />
    </>
  )
}

function Routes() {
  const { path } = useRouter()
  const seg = path.split('/').filter(Boolean)
  const page = (() => {
    if (seg.length === 0) return <Home />
    if (seg[0] === 'chapters' && !seg[1]) return <ChaptersIndex />
    if (seg[0] === 'chapters') return <ChapterPage id={seg[1]} />
    if (seg[0] === 'atlas') return <Atlas id={seg[1]} />
    if (seg[0] === 'explorer') return <Explorer />
    if (seg[0] === 'about') return <About />
    if (seg[0] === 'contact') return <Contact />
    if (seg[0] === 'privacy') return <Privacy />
    return <NotFound />
  })()
  // Atlas entries swap in place; other routes get a page transition
  const key = seg[0] === 'atlas' ? 'atlas' : path
  return (
    <>
      <RouteLine k={key} />
      <main key={key} id="main" tabIndex={-1} className={`${seg.length === 0 ? '' : 'page-in '}min-h-screen outline-none`}>
        {page}
      </main>
    </>
  )
}

/** Transition indicator: a hairline that sweeps across the top on route change. */
function RouteLine({ k }: { k: string }) {
  const first = useRef(k)
  const [n, setN] = useState(0)
  useEffect(() => {
    if (k !== first.current) setN((x) => x + 1)
  }, [k])
  if (!n) return null
  return (
    <div
      key={n}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-50 h-px w-full origin-left bg-ink"
      style={{ animation: 'sweep 700ms var(--ease-signal) both, fade-out 400ms 650ms both' }}
    />
  )
}

export default function App() {
  return (
    <RouterProvider>
      <AppearanceProvider>
      <button
        onClick={() => document.getElementById('main')?.focus()}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded focus:bg-paper focus:px-3 focus:py-2"
      >
        Skip to content
      </button>
      <Header />
      <Routes />
      <Footer />
      <SearchOverlay />
      </AppearanceProvider>
    </RouterProvider>
  )
}
