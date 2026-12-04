/*
 * Chapter contract shared by every chapter folder in src/chapters/.
 *
 * Each chapter lives in its own folder named `NN-short-slug` (e.g. `04-sinusoids`).
 * The two-digit prefix is the chapter number and its URL (#/chapters/04).
 * The folder contains:
 *   meta.ts      – required. `export default defineChapter({ ... })`
 *   index.mdx    – optional. Chapter text written in MDX (recommended).
 *   index.tsx    – optional. A fully custom React page (advanced).
 * With neither index file the chapter shows the "in preparation" page.
 * A chapter is only reachable once its meta.ts sets `published: true`; otherwise it is "coming soon".
 */

export type VizKey =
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

export type ChapterMeta = {
  /** Which part of the course: 1 Fundamentals, 2 Aperiodic Core, 3 Advanced Neurophysiology. */
  part: 1 | 2 | 3
  title: string
  /** One-line description shown on cards, search and the chapter list. */
  micro: string
  /** Small illustration used on cards and the "in preparation" page. */
  viz: VizKey
  /** Section titles, in order. MDX <Section n={1}> uses sections[0], and so on. */
  sections: string[]
  /** Longer introduction under the chapter title. Defaults to `micro`. */
  summary?: string
  /** e.g. "≈ 20 min · 2 interactions". */
  readTime?: string
  /** Who wrote / maintains the chapter (not displayed; for contributors). */
  authors?: string[]
  /**
   * Make the chapter readable on the site. Until then it is listed as "coming soon":
   * it cannot be opened, is left out of search, and its URL redirects to the chapter list.
   */
  published?: boolean
}

export type Chapter = ChapterMeta & {
  /** Chapter number, from the folder prefix. */
  n: number
  /** Two-digit id used in URLs, from the folder prefix. */
  id: string
  /** Folder name inside src/chapters/. */
  folder: string
  published: boolean
}

/** Identity helper that gives chapter authors autocompletion and type checking in meta.ts. */
export const defineChapter = (meta: ChapterMeta): ChapterMeta => meta
