# Writing a chapter

Each chapter lives in its own folder. To add a chapter you add a folder. You don't
touch the router, the home page, the chapter list or the search, because they all
read the chapter folders on their own.

```
src/chapters/
├── _template/                  ← copy this to start a chapter
├── 01-what-is-a-signal/
│   └── meta.ts                 ← title, part, sections (no text yet → "in preparation" page)
├── 04-sinusoids/
│   ├── meta.ts
│   └── index.mdx               ← the chapter text
└── 10-periodic-vs-aperiodic/
    ├── meta.ts
    └── index.tsx               ← or a fully custom React page (advanced)
```

## 1. Set up (once)

You need [Node.js 22+](https://nodejs.org), pnpm (`npm install -g pnpm`) and
[Git LFS](https://git-lfs.com), because images are stored with Git LFS.

```bash
git lfs install
git clone <repository-url>
cd <repository-folder>
pnpm install
```

## 2. Start your chapter

Work on a branch, never on `main`:

```bash
git switch -c chapter-04
```

If the chapter folder already exists (chapters 01–15 do), add an `index.mdx` to it.
You can copy `src/chapters/_template/index.mdx` to start.

For a new chapter number:

```bash
pnpm new-chapter 16 cross-frequency-coupling
```

The folder name is `NN-slug`:

- `NN` is the chapter number. It sets the chapter's order and its address (`#/chapters/16`).
- `slug` is a short lowercase name made of words joined by `-`.

## 3. Preview while you write

```bash
pnpm dev
```

Open `http://localhost:8443/#/chapters/NN`. The page reloads every time you save.

## 4. Fill in `meta.ts`

```ts
export default defineChapter({
  part: 1,                       // 1 Fundamentals · 2 Aperiodic Core · 3 Advanced Neurophysiology
  title: 'Sinusoids, frequency, amplitude and phase',
  micro: 'The three numbers that describe an oscillation.',  // cards and search
  viz: 'sine',                   // small illustration on cards (see VizKey in src/lib/chapter.ts)
  sections: ['The sinusoid', 'Frequency', 'Amplitude', 'Phase', 'Adding sinusoids'],
  summary: 'Longer introduction under the title.',           // optional
  readTime: '≈ 20 min · 2 interactions',                     // optional
  authors: ['Ana Silva'],                                     // optional, not displayed
  published: false,              // true = readers can open it; false = "coming soon"
})
```

### Coming soon vs. published

Chapters are **coming soon** until their `meta.ts` says `published: true`. A coming-soon
chapter is listed on the home page and the chapter list with a "coming soon" label. It
can't be opened, it's left out of search, and its URL sends readers back to the chapter list.

You can still read your draft while you write: temporarily set `published: true` locally,
or keep it `false` in your pull request until the chapter is ready. A maintainer flips it to
`true` when the chapter goes live.

Your editor flags a missing or misspelled field, and so does `pnpm check`.

## 5. Write `index.mdx`

MDX is Markdown that can also hold components. Write normal paragraphs, `*emphasis*`,
`**bold**`, `### sub-headings`, lists and `[links](/atlas)`. Put the chapter
inside `<Section>` blocks:

```mdx
import { refList } from '@/components/ChapterAtoms'
export const refs = refList('donoghue', 'he')

<Section n={1} kicker="Intuition">

Plain Markdown paragraphs go here.<Ref n={1} />

<Aside>A margin note next to the paragraphs above.</Aside>

<Figure caption="fig. 04.1">
  <MiniViz k="sine" />
</Figure>

</Section>
```

**Leave a blank line** after the opening `<Section …>` and before `</Section>`.
Without it, MDX doesn't treat the text inside as Markdown.

### Layout components

All of these work without an import.

| Component | What it does |
|---|---|
| `<Section n={1} kicker="Intuition">` | Numbered section. The title comes from `sections[n-1]` in `meta.ts`. Add `title="…"` to override it. |
| `<Aside label="Note">` | Margin note next to the paragraphs before it. |
| `<Figure caption="…">` | Wide figure row. |
| `<Wide>` | Full-width row, for interactive figures and custom layouts. |
| `<Column>` | Separate block in the reading column. |
| `<Equation label="…" caption="…">` | Large centred equation. |
| `<Ref n={1} />` | Citation marker. Cites `refs[0]`. |
| `<Review items={[…]} />` | "What should remain" summary. |
| `<Quiz>` … `</Quiz>` | "Check your understanding". Put `<Choice … />` items inside. |
| `<References />` | Reference list built from `refs`. |

### Existing figures and widgets

These are also available without an import:

- **Charts:** `<SpectrumChart>`, `<MiniViz k="…">`
- **Interactive figures:** `<SineComposer>`, `<ColoredNoise>`, `<IrasaFigure>`, `<FitRangeFigure>`, `<FourierMorph step={…}>`, `<FitStepper step={…}>`, `<ResolutionFigure>`
- **Interaction pieces:** `<Scrolly>`, `<Predict>`, `<Compare>`, `<Choice>`
- **Controls:** `<ParamSlider>`, `<Segmented>`, `<LayerToggle>`, `<Expandable>`

They are defined in `src/components/figures.tsx`, `ChapterAtoms.tsx` and `ui.tsx`.

### References

`refList('donoghue', 'he', …)` takes keys from the shared bibliography (`bib` in
`src/components/ChapterAtoms.tsx`). To cite a new paper, add it to `bib` in the same
pull request.

### Need something custom?

- **A new figure:** write it as a component in your chapter folder, for example
  `src/chapters/04-sinusoids/PhaseDial.tsx`, and import it in `index.mdx`:
  `import PhaseDial from './PhaseDial'`. Reuse the existing classes and colour tokens.
  The site's look comes from `src/index.css` and the shared components, so don't add
  new colours, fonts or global CSS.
- **A fully hand-built page:** write `index.tsx` instead of `index.mdx`. It must default-export a React component.

## 6. Check and send

```bash
pnpm check        # chapter folder rules + TypeScript
pnpm build        # the same build GitHub runs
git add src/chapters/04-sinusoids
git commit -m "Chapter 04: sinusoids"
git push -u origin chapter-04
```

Then open a pull request on GitHub:

1. GitHub runs the **Check** workflow on it. The pull request can't be merged until the check passes.
2. A maintainer reviews it and merges.
3. Merging into `main` runs **Deploy to GitHub Pages**. The site updates about a minute later.

## Rules of thumb

- Change only your chapter folder. If you need to change shared components, the
  bibliography or the design, say so in the pull request description.
- Don't change `src/index.css`, the colour tokens or shared components just to make one
  chapter look different. The site should look the same in every chapter.
- Images go in your chapter folder. Import them in MDX:
  `import diagram from './diagram.png'`, then `<img src={diagram} alt="…" />`.
- Write alt text for every figure.
