#!/usr/bin/env node
// Creates a new chapter folder from the template.
// Usage: pnpm new-chapter 16 my-chapter-slug
import { cpSync, existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const [num, slug] = process.argv.slice(2)
if (!/^\d{1,2}$/.test(num ?? '') || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? '')) {
  console.error('Usage: pnpm new-chapter <number> <lowercase-slug>\n  e.g. pnpm new-chapter 16 cross-frequency-coupling')
  process.exit(1)
}
const id = num.padStart(2, '0')
const root = new URL('../src/chapters/', import.meta.url).pathname
const clash = readdirSync(root).find((d) => d.startsWith(`${id}-`))
if (clash) {
  console.error(`Chapter ${id} already exists: src/chapters/${clash}`)
  process.exit(1)
}
const dest = join(root, `${id}-${slug}`)
if (existsSync(dest)) process.exit(1)
cpSync(join(root, '_template'), dest, { recursive: true })
console.log(`Created src/chapters/${id}-${slug}/
  1. Edit meta.ts (title, part, sections…)
  2. Write index.mdx
  3. Set published: true in meta.ts to preview it, then pnpm dev  →  http://localhost:8443/#/chapters/${id}`)
