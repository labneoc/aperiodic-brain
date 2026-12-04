#!/usr/bin/env node
// Validates the layout of src/chapters/ so a broken chapter folder fails CI with a clear message.
// Run: pnpm check:chapters
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('../src/chapters/', import.meta.url).pathname
const errors = []
const warnings = []
const pending = []
const seen = new Map()

for (const name of readdirSync(root).sort()) {
  const dir = join(root, name)
  if (!statSync(dir).isDirectory() || name.startsWith('_')) continue
  if (!/^\d\d-[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
    errors.push(`${name}: folder must be named NN-lowercase-slug (e.g. 04-sinusoids)`)
    continue
  }
  const id = name.slice(0, 2)
  if (seen.has(id)) errors.push(`${name}: chapter number ${id} is already used by ${seen.get(id)}`)
  seen.set(id, name)

  const metaPath = join(dir, 'meta.ts')
  if (!existsSync(metaPath)) {
    errors.push(`${name}: missing meta.ts (copy it from src/chapters/_template)`)
    continue
  }
  const meta = readFileSync(metaPath, 'utf8')
  if (!/export default defineChapter\(/.test(meta)) errors.push(`${name}/meta.ts: must \`export default defineChapter({ ... })\``)
  const sectionCount = (meta.match(/sections:\s*\[([\s\S]*?)\]/)?.[1].match(/['"`][^'"`]+['"`]/g) ?? []).length

  const hasMdx = existsSync(join(dir, 'index.mdx'))
  const hasTsx = existsSync(join(dir, 'index.tsx'))
  if (hasMdx && hasTsx) errors.push(`${name}: has both index.mdx and index.tsx — keep only one`)
  if (hasMdx) {
    const mdx = readFileSync(join(dir, 'index.mdx'), 'utf8')
    for (const m of mdx.matchAll(/<Section\s+[^>]*n=\{(\d+)\}/g)) {
      const n = Number(m[1])
      if (n < 1 || n > sectionCount) errors.push(`${name}/index.mdx: <Section n={${n}}> but meta.ts lists ${sectionCount} section(s)`)
    }
  }
  if (!hasMdx && !hasTsx) pending.push(id)
}

const ids = [...seen.keys()].map(Number)
ids.forEach((n, i) => {
  if (i > 0 && n !== ids[i - 1] + 1) warnings.push(`chapter numbers jump from ${ids[i - 1]} to ${n}`)
})

if (pending.length) console.log(`  note  in preparation (no index.mdx yet): ${pending.join(', ')}`)
warnings.forEach((w) => console.log(`  note  ${w}`))
if (errors.length) {
  errors.forEach((e) => console.error(`  error ${e}`))
  console.error(`\n${errors.length} chapter problem(s). See CONTRIBUTING.md.`)
  process.exit(1)
}
console.log(`✓ ${seen.size} chapters OK`)
