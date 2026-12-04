import type { Chapter, ChapterMeta } from '@/lib/chapter'

export type { Chapter, ChapterMeta, VizKey } from '@/lib/chapter'

export const parts = [
  { n: 1, roman: 'I', name: 'Fundamentals', sub: 'From signals to spectra' },
  { n: 2, roman: 'II', name: 'Aperiodic Core', sub: 'Discovering aperiodic components' },
  { n: 3, roman: 'III', name: 'Advanced Neurophysiology', sub: 'Aperiodic dynamics and applications' },
] as const

/*
 * Chapters are discovered automatically from src/chapters/<NN-slug>/meta.ts.
 * Adding a folder adds the chapter everywhere (home, chapter list, search, navigation).
 * Folders that do not start with two digits (e.g. `_template`) are ignored.
 */
const metas = import.meta.glob<{ default: ChapterMeta }>('../chapters/[0-9][0-9]-*/meta.ts', { eager: true })

export const chapters: Chapter[] = Object.entries(metas)
  .map(([file, mod]) => {
    const segs = file.split('/')
    const folder = segs[segs.length - 2]
    const id = folder.slice(0, 2)
    return { ...mod.default, n: Number(id), id, folder, published: mod.default.published === true }
  })
  .sort((a, b) => a.n - b.n)

/** Total chapter count, zero-padded like chapter ids ("15"). */
export const chapterTotal = String(chapters.length).padStart(2, '0')

export const chapterById = (id: string) => chapters.find((c) => c.id === id)

/** Chapters readers can open (meta.ts has `published: true`). The rest are shown as "coming soon". */
export const publishedChapters = chapters.filter((c) => c.published)
