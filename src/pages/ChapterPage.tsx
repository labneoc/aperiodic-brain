import { useEffect, type ComponentType } from 'react'
import MdxChapter, { type MdxModule } from '@/components/MdxChapter'
import { chapterById } from '@/data/chapters'
import { ChapterGeneric, NotFound } from '@/pages/ChapterGeneric'

/*
 * Chapter content is discovered from src/chapters/<NN-slug>/:
 *   index.mdx → rendered with the shared MDX chapter layout
 *   index.tsx → a fully custom page (default export)
 *   neither   → the "in preparation" page built from meta.ts
 * Chapters without `published: true` in meta.ts cannot be opened: the URL redirects to the chapter list.
 */
const mdx = import.meta.glob<MdxModule>('../chapters/[0-9][0-9]-*/index.mdx', { eager: true })
const tsx = import.meta.glob<{ default: ComponentType }>('../chapters/[0-9][0-9]-*/index.tsx', { eager: true })

export default function ChapterPage({ id }: { id: string }) {
  const ch = chapterById(id)
  const closed = !!ch && !ch.published
  useEffect(() => {
    if (closed) window.location.replace('#/chapters')
  }, [closed])
  if (!ch) return <NotFound />
  if (closed) return null
  const custom = tsx[`../chapters/${ch.folder}/index.tsx`]
  if (custom) return <custom.default />
  const written = mdx[`../chapters/${ch.folder}/index.mdx`]
  if (written) return <MdxChapter chapter={ch} mod={written} />
  return <ChapterGeneric id={id} />
}
