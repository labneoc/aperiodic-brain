import { createContext, useContext, useEffect, useState, type ReactNode, type MouseEvent } from 'react'

// Minimal hash router: #/path/segments — keeps the project dependency-free.
type RouterCtx = { path: string; navigate: (to: string) => void }
const Ctx = createContext<RouterCtx>({ path: '/', navigate: () => {} })

const read = () => {
  const h = window.location.hash.replace(/^#/, '')
  return h.startsWith('/') ? h.split('?')[0] : '/'
}

export function RouterProvider({ children }: { children: ReactNode }) {
  const [path, setPath] = useState(read)
  useEffect(() => {
    const on = () => {
      const next = read()
      setPath((prev) => {
        if (prev !== next) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
        return next
      })
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const navigate = (to: string) => {
    if (to.includes('#') && !to.startsWith('#')) {
      // path + in-page anchor, e.g. /chapters/09#s3
      const [p, anchor] = to.split('#')
      if (read() === p) {
        document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' })
        return
      }
      window.location.hash = p
      setTimeout(() => document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' }), 120)
      return
    }
    window.location.hash = to
  }
  return <Ctx.Provider value={{ path, navigate }}>{children}</Ctx.Provider>
}

export const useRouter = () => useContext(Ctx)

export function Link({
  to,
  children,
  className,
  onClick,
  ...rest
}: { to: string; children: ReactNode; className?: string; onClick?: () => void } & Omit<
  React.AnchorHTMLAttributes<HTMLAnchorElement>,
  'onClick' | 'href'
>) {
  const { navigate } = useRouter()
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    onClick?.()
    navigate(to)
  }
  return (
    <a href={`#${to}`} onClick={handle} className={className} {...rest}>
      {children}
    </a>
  )
}
