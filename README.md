# Aperiodic Brain: A Practical Guide

An interactive course on aperiodic neural activity, 1/f dynamics and spectral analysis.
The site is built with React, Vite and Tailwind CSS, and GitHub Pages hosts it.

**Writing a chapter?** Read [CONTRIBUTING.md](CONTRIBUTING.md).

## Run locally

```bash
pnpm install
pnpm dev          # http://localhost:8443
```

| Command | What it does |
|---|---|
| `pnpm dev` | Development server with live reload |
| `pnpm check` | Validates chapter folders and type-checks |
| `pnpm build` | Production build into `dist/` |
| `pnpm preview` | Serves the production build |
| `pnpm new-chapter <n> <slug>` | Creates `src/chapters/NN-slug/` from the template |

## How it is organised

```
src/
├── chapters/          one folder per chapter (meta.ts + index.mdx or index.tsx)
├── components/        shared design: chapter layout, figures, charts, UI atoms
├── data/              chapter registry (auto-discovered), atlas entries
├── lib/               router, spectrum maths, chapter types
└── pages/             home, atlas, explorer, static pages
```

## Build and hosting

Two GitHub Actions workflows handle the checks and the hosting:

| Workflow | When it runs | What it does |
|---|---|---|
| `.github/workflows/ci.yml` | Every pull request | `pnpm check` and `pnpm build`. A broken chapter can't be merged. |
| `.github/workflows/deploy.yml` | Every push to `main` | Builds the site and publishes it to GitHub Pages. |

The deploy workflow sets the site's base path on its own. This covers a project site
(`https://<user>.github.io/<repo>/`) as well as a user site or custom domain. Routing
uses `#/…` URLs, so deep links work on GitHub Pages without server rewrites.

**One-time setup on GitHub:**

1. Go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
2. Optionally protect `main`: go to **Settings → Branches → Add rule**, require a pull request,
   and require the **Check** status check.

The site is set to *not* be indexed by search engines (`robots.index: false` in
`.figma/make/site.json`). Change it there when the site is ready to be public.
